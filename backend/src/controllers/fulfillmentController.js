import crypto from 'crypto';
import supabase from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

// ==================== DOWNLOADS (PROTECTED PRIVATE STORAGE) ====================

export const listCustomerDownloads = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('downloads')
    .select(`
      id, order_id, download_count, download_limit, expires_at, is_revoked, created_at,
      order:orders(order_number, created_at, payment_status),
      product:products(id, title, slug, thumbnail_url),
      asset:product_assets(id, file_name, file_size_bytes, version, changelog)
    `)
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) throw new AppError('Failed to fetch downloads', 500);
  return sendSuccess(res, data || []);
});

export const generateSignedDownloadUrl = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: dl, error } = await supabase
    .from('downloads')
    .select(`
      *,
      order:orders(id, payment_status, status),
      asset:product_assets(id, file_name, storage_bucket, storage_path, is_active)
    `)
    .eq('id', id)
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (error || !dl) {
    throw new AppError('Download record not found or unauthorized.', 404);
  }
  if (dl.is_revoked) {
    throw new AppError('Download access for this product has been revoked.', 403);
  }
  if (!dl.order || dl.order.payment_status !== 'paid') {
    throw new AppError('Payment must be verified before downloading this product.', 403);
  }
  if (dl.expires_at && new Date(dl.expires_at) < new Date()) {
    throw new AppError('Your download link has expired. Contact support for assistance.', 403);
  }
  if (dl.download_limit !== null && dl.download_count >= dl.download_limit) {
    throw new AppError('You have reached the maximum download limit for this file.', 403);
  }
  if (!dl.asset || !dl.asset.is_active) {
    throw new AppError('This file asset is currently unavailable.', 404);
  }

  // Generate short-lived signed URL (5 minutes) from PRIVATE Supabase Storage bucket
  const { data: signed, error: signErr } = await supabase.storage
    .from(dl.asset.storage_bucket || env.supabase.privateBucket)
    .createSignedUrl(dl.asset.storage_path, 300, {
      download: dl.asset.file_name,
    });

  if (signErr || !signed?.signedUrl) {
    throw new AppError('Failed to generate secure download link.', 500);
  }

  // Increment download_count and write audit log
  await supabase
    .from('downloads')
    .update({ download_count: dl.download_count + 1 })
    .eq('id', dl.id);

  await supabase.from('download_logs').insert({
    download_id: dl.id,
    user_id: req.user.id,
    ip_address: req.ip || '',
    user_agent: req.headers['user-agent'] || '',
  });

  return sendSuccess(res, {
    url: signed.signedUrl,
    file_name: dl.asset.file_name,
    expires_in_seconds: 300,
    remaining_downloads:
      dl.download_limit !== null ? Math.max(0, dl.download_limit - (dl.download_count + 1)) : null,
  });
});

export const adminUploadProductAsset = asyncHandler(async (req, res) => {
  const { product_id, version = '1.0.0', changelog = '' } = req.body;
  if (!product_id || !req.file) {
    throw new AppError('product_id and file are required.', 400);
  }

  const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `products/${product_id}/${Date.now()}-${safeName}`;

  const { error: uploadErr } = await supabase.storage
    .from(env.supabase.privateBucket)
    .upload(storagePath, req.file.buffer, {
      contentType: req.file.mimetype,
      upsert: false,
    });

  if (uploadErr) {
    throw new AppError(`Storage upload failed: ${uploadErr.message}`, 500);
  }

  const { data: asset, error } = await supabase
    .from('product_assets')
    .insert({
      product_id,
      file_name: req.file.originalname,
      storage_bucket: env.supabase.privateBucket,
      storage_path: storagePath,
      file_size_bytes: req.file.size,
      mime_type: req.file.mimetype,
      version,
      changelog,
      uploaded_by: req.user.id,
    })
    .select('*')
    .single();

  if (error) throw new AppError('Failed to save product asset metadata', 500);

  await logAudit({ req, action: 'asset.upload', entityType: 'product_asset', entityId: asset.id, details: { product_id, file_name: asset.file_name } });
  return sendSuccess(res, asset, 'Digital asset uploaded to private storage', 201);
});

export const listAdminAssetsAndDeliveries = asyncHandler(async (_req, res) => {
  const [assetsRes, deliveriesRes, downloadsRes] = await Promise.all([
    supabase
      .from('product_assets')
      .select('id, product_id, file_name, file_size_bytes, version, is_active, created_at, product:products(title)')
      .order('created_at', { ascending: false }),
    supabase
      .from('delivery_records')
      .select('*, order:orders(order_number, customer_name, customer_email)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('downloads')
      .select('id, download_count, download_limit, expires_at, is_revoked, user:profiles(full_name, email), product:products(title), asset:product_assets(file_name)')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  return sendSuccess(res, {
    assets: assetsRes.data || [],
    deliveries: deliveriesRes.data || [],
    downloads: downloadsRes.data || [],
  });
});

export const adminManualFulfillDelivery = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status = 'delivered', delivery_notes = '', payload = {} } = req.body;

  const { data: delivery, error } = await supabase
    .from('delivery_records')
    .update({
      status,
      delivery_notes,
      payload,
      delivered_by: req.user.id,
      delivered_at: status === 'delivered' ? new Date().toISOString() : null,
    })
    .eq('id', id)
    .select('*, order:orders(id, order_number, user_id)')
    .single();

  if (error || !delivery) throw new AppError('Delivery record not found', 404);

  if (status === 'delivered' && delivery.order?.user_id) {
    await supabase.from('notifications').insert({
      user_id: delivery.order.user_id,
      type: 'delivery',
      title: `Order ${delivery.order.order_number} Fulfilled`,
      message: delivery_notes || 'Your digital order has been fulfilled. Check your dashboard for details.',
      link: `/customer/orders/${delivery.order.id}`,
    });
  }

  await logAudit({ req, action: 'delivery.update', entityType: 'delivery_record', entityId: id, details: { status } });
  return sendSuccess(res, delivery, 'Delivery record updated');
});

export const adminToggleDownloadRevoke = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { is_revoked, revoked_reason = '' } = req.body;

  const { data, error } = await supabase
    .from('downloads')
    .update({ is_revoked: Boolean(is_revoked), revoked_reason })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to update download access', 400);
  await logAudit({ req, action: 'download.revoke_toggle', entityType: 'download', entityId: id, details: { is_revoked } });
  return sendSuccess(res, data, is_revoked ? 'Download access revoked' : 'Download access restored');
});

// ==================== SUBSCRIPTIONS ====================

export const listCustomerSubscriptions = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*, product:products(id, title, slug, thumbnail_url, activation_instructions), order:orders(order_number)')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) throw new AppError('Failed to fetch subscriptions', 500);
  return sendSuccess(res, data || []);
});

export const listAdminSubscriptions = asyncHandler(async (_req, res) => {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*, user:profiles(full_name, email), product:products(title), order:orders(order_number)')
    .order('created_at', { ascending: false });

  if (error) throw new AppError('Failed to fetch subscriptions', 500);
  return sendSuccess(res, data || []);
});

export const updateAdminSubscription = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, fulfillment_status, expires_at, activation_details, notes, extend_days } = req.body;

  const { data: existing, error: findErr } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('id', id)
    .single();
  if (findErr || !existing) throw new AppError('Subscription not found', 404);

  const updates = {};
  if (status) updates.status = status;
  if (fulfillment_status) updates.fulfillment_status = fulfillment_status;
  if (activation_details) updates.activation_details = activation_details;
  if (notes !== undefined) updates.notes = notes;
  if (expires_at) updates.expires_at = expires_at;
  if (extend_days && Number(extend_days) > 0) {
    const base = existing.expires_at ? new Date(existing.expires_at) : new Date();
    updates.expires_at = new Date(base.getTime() + Number(extend_days) * 86400000).toISOString();
    updates.status = 'active';
  }

  const { data: updated, error } = await supabase
    .from('subscriptions')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to update subscription', 400);

  await supabase.from('subscription_events').insert({
    subscription_id: id,
    event_type: extend_days ? 'extended' : 'updated',
    description: notes || `Updated status to ${updated.status}`,
    actor_id: req.user.id,
    metadata: updates,
  });

  if (updated.status === 'active' && existing.status !== 'active') {
    await supabase.from('notifications').insert({
      user_id: updated.user_id,
      type: 'subscription',
      title: `Subscription Activated: ${updated.plan_name}`,
      message: 'Your subscription is now active! Open My Subscriptions in your dashboard to view activation details.',
      link: '/customer/subscriptions',
    });
  }

  await logAudit({ req, action: 'subscription.update', entityType: 'subscription', entityId: id, details: updates });
  return sendSuccess(res, updated, 'Subscription updated');
});

// ==================== LICENSE KEYS ====================

export const listCustomerLicenses = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('license_keys')
    .select('id, license_key, status, activation_limit, activation_count, assigned_at, expires_at, product:products(id, title, slug, activation_instructions), order:orders(order_number)')
    .eq('assigned_user_id', req.user.id)
    .order('assigned_at', { ascending: false });

  if (error) throw new AppError('Failed to fetch license keys', 500);
  return sendSuccess(res, data || []);
});

export const listAdminLicenses = asyncHandler(async (req, res) => {
  const { product_id, status } = req.query;
  let query = supabase
    .from('license_keys')
    .select('*, product:products(title), user:profiles(full_name, email), order:orders(order_number)')
    .order('created_at', { ascending: false })
    .limit(200);

  if (product_id) query = query.eq('product_id', product_id);
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new AppError('Failed to fetch license keys', 500);
  return sendSuccess(res, data || []);
});

export const adminCreateOrBulkLicenses = asyncHandler(async (req, res) => {
  const { product_id, keys = [], generate_count = 0, prefix = 'BPT', activation_limit = 1, notes = '' } = req.body;
  if (!product_id) throw new AppError('product_id is required', 400);

  const finalKeys = [];
  for (const k of keys) {
    const clean = String(k).trim();
    if (clean) finalKeys.push(clean);
  }

  const genCount = Math.min(200, Math.max(0, parseInt(generate_count, 10) || 0));
  for (let i = 0; i < genCount; i++) {
    const seg = () => crypto.randomBytes(2).toString('hex').toUpperCase();
    finalKeys.push(`${prefix}-${seg()}-${seg()}-${seg()}-${seg()}`);
  }

  if (finalKeys.length === 0) {
    throw new AppError('Provide license keys or set generate_count > 0.', 400);
  }

  const rows = finalKeys.map((license_key) => ({
    product_id,
    license_key,
    status: 'available',
    activation_limit,
    notes,
  }));

  const { data, error } = await supabase
    .from('license_keys')
    .upsert(rows, { onConflict: 'license_key', ignoreDuplicates: true })
    .select('*');

  if (error) throw new AppError(error.message || 'Failed to add license keys', 400);

  await logAudit({ req, action: 'license.bulk_add', entityType: 'license_key', entityId: product_id, details: { count: (data || []).length } });
  return sendSuccess(res, data || [], `${(data || []).length} license key(s) added`, 201);
});

export const adminUpdateLicense = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, assigned_user_id, expires_at, notes } = req.body;
  const updates = {};
  if (status) updates.status = status;
  if (assigned_user_id !== undefined) {
    updates.assigned_user_id = assigned_user_id || null;
    if (assigned_user_id) updates.assigned_at = new Date().toISOString();
  }
  if (expires_at !== undefined) updates.expires_at = expires_at;
  if (notes !== undefined) updates.notes = notes;

  const { data, error } = await supabase
    .from('license_keys')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to update license key', 400);
  await logAudit({ req, action: 'license.update', entityType: 'license_key', entityId: id, details: updates });
  return sendSuccess(res, data, 'License key updated');
});
