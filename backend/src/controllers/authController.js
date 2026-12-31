import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import supabase from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { loadUserWithRolesById } from '../middleware/auth.js';
import { signAuthToken } from '../utils/jwt.js';
import { sendSuccess } from '../utils/response.js';

function parseUserAgentDevice(req) {
  const ua = String(req.headers['user-agent'] || 'Unknown Device');
  let browser = 'Unknown Browser';
  if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Google Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Apple Safari';

  let os = 'Unknown OS';
  if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iOS/i.test(ua)) os = 'iOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  const deviceType = /Mobile|Android|iPhone/i.test(ua)
    ? 'Mobile'
    : /iPad|Tablet/i.test(ua)
      ? 'Tablet'
      : 'Desktop';

  const ip =
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    '127.0.0.1';

  return {
    id: crypto.createHash('md5').update(`${browser}|${os}|${deviceType}|${ip}`).digest('hex').slice(0, 12),
    browser,
    os,
    device_type: deviceType,
    ip,
    last_active_at: new Date().toISOString(),
  };
}

function mergeLoginDevice(existingMetadata = {}, req) {
  const meta = existingMetadata && typeof existingMetadata === 'object' ? { ...existingMetadata } : {};
  const list = Array.isArray(meta.login_devices) ? [...meta.login_devices] : [];
  const current = parseUserAgentDevice(req);
  const filtered = list.filter((d) => d.id !== current.id);
  meta.login_devices = [current, ...filtered].slice(0, 10);
  return meta;
}

export const registerWithJwt = asyncHandler(async (req, res) => {
  const fullName = String(req.body.full_name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const phone = String(req.body.phone || '').trim();
  const firebaseUid = req.body.firebase_uid || `local_${crypto.randomUUID()}`;

  if (!email || !email.includes('@')) throw new AppError('Valid email is required.', 400);
  if (password.length < 6) throw new AppError('Password must be at least 6 characters.', 400);

  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    throw new AppError('An account with this email already exists. Please sign in.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const metadata = mergeLoginDevice({ password_hash: passwordHash }, req);

  const { data: created, error } = await supabase
    .from('profiles')
    .insert({
      firebase_uid: firebaseUid,
      email,
      full_name: fullName || email.split('@')[0],
      phone,
      metadata,
      last_login_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) throw new AppError(error.message || 'Failed to create account.', 400);

  const { data: customerRole } = await supabase
    .from('admin_roles')
    .select('id')
    .eq('slug', 'customer')
    .maybeSingle();

  if (customerRole) {
    await supabase
      .from('user_roles')
      .upsert({ user_id: created.id, role_id: customerRole.id }, { onConflict: 'user_id,role_id' });
  }

  const user = await loadUserWithRolesById(created.id);
  const token = signAuthToken(user);

  return sendSuccess(res, { user, token }, 'Account created successfully', 201);
});

export const loginWithJwt = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) throw new AppError('Email and password are required.', 400);

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', email)
    .maybeSingle();

  if (!profile) {
    throw new AppError('Invalid email or password.', 401);
  }

  const storedHash = profile.metadata?.password_hash;
  if (!storedHash) {
    throw new AppError('Please sign in with Google or reset your password.', 401);
  }

  const valid = await bcrypt.compare(password, storedHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const nextMetadata = mergeLoginDevice(profile.metadata, req);
  await supabase
    .from('profiles')
    .update({ last_login_at: new Date().toISOString(), metadata: nextMetadata })
    .eq('id', profile.id);
  const user = await loadUserWithRolesById(profile.id);
  const token = signAuthToken(user);

  return sendSuccess(res, { user, token }, 'Signed in successfully');
});

export const syncProfile = asyncHandler(async (req, res) => {
  const { full_name, phone, avatar_url } = req.body || {};
  const updates = {
    last_login_at: new Date().toISOString(),
    metadata: mergeLoginDevice(req.user.metadata, req),
  };
  if (full_name) updates.full_name = full_name;
  if (phone) updates.phone = phone;
  // Auto-populate Google profile picture if user doesn't have a custom avatar yet
  if (avatar_url && !req.user.avatar_url) updates.avatar_url = avatar_url;

  const { data: updated, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', req.user.id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to sync profile', 500);

  const user = { ...updated, roles: req.user.roles, permissions: req.user.permissions, isAdmin: req.user.isAdmin };
  const token = signAuthToken(user);

  return sendSuccess(res, { ...user, token }, 'Profile synchronized');
});

export const uploadCustomerAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Avatar image file is required', 400);
  const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `avatars/${req.user.id}-${Date.now()}-${safeName}`;

  const { error: upErr } = await supabase.storage
    .from(env.supabase.publicBucket)
    .upload(filePath, req.file.buffer, { contentType: req.file.mimetype, upsert: true });

  if (upErr) throw new AppError(`Avatar upload failed: ${upErr.message}`, 500);

  const { data: pub } = supabase.storage.from(env.supabase.publicBucket).getPublicUrl(filePath);
  const { data: updated, error } = await supabase
    .from('profiles')
    .update({ avatar_url: pub.publicUrl })
    .eq('id', req.user.id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to save avatar URL', 500);
  return sendSuccess(res, { url: pub.publicUrl, profile: updated }, 'Profile picture updated', 201);
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, req.user, 'Authenticated user loaded');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = {};
  if (req.body.full_name !== undefined) allowed.full_name = req.body.full_name;
  if (req.body.phone !== undefined) allowed.phone = req.body.phone;
  if (req.body.avatar_url !== undefined) allowed.avatar_url = req.body.avatar_url;
  if (req.body.billing_address !== undefined) allowed.billing_address = req.body.billing_address;

  const { data, error } = await supabase
    .from('profiles')
    .update(allowed)
    .eq('id', req.user.id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to update profile', 500);
  return sendSuccess(res, data, 'Profile updated successfully');
});

export const getCustomerOverview = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const [ordersRes, subsRes, downloadsRes, licensesRes, notifRes] = await Promise.all([
    supabase
      .from('orders')
      .select('id, order_number, total_amount, status, payment_status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('subscriptions')
      .select('id, status, expires_at')
      .eq('user_id', userId),
    supabase
      .from('downloads')
      .select('id, is_revoked, download_count, download_limit')
      .eq('user_id', userId)
      .eq('is_revoked', false),
    supabase
      .from('license_keys')
      .select('id, status')
      .eq('assigned_user_id', userId)
      .eq('status', 'assigned'),
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const orders = ordersRes.data || [];
  const subs = subsRes.data || [];
  const downloads = downloadsRes.data || [];
  const licenses = licensesRes.data || [];

  return sendSuccess(res, {
    stats: {
      totalOrders: orders.length,
      completedOrders: orders.filter((o) => o.status === 'completed').length,
      activeSubscriptions: subs.filter((s) => s.status === 'active').length,
      availableDownloads: downloads.length,
      activeLicenses: licenses.length,
    },
    recentOrders: orders.slice(0, 5),
    recentNotifications: notifRes.data || [],
  });
});

export const getNotifications = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw new AppError('Failed to fetch notifications', 500);
  return sendSuccess(res, data || []);
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (id === 'all') {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', req.user.id);
    return sendSuccess(res, null, 'All notifications marked as read');
  }

  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', req.user.id);

  return sendSuccess(res, null, 'Notification marked as read');
});

export const changeCustomerPassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.current_password || '');
  const newPassword = String(req.body.new_password || '');
  const confirmPassword = String(req.body.confirm_password || '');

  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters.', 400);
  }
  if (confirmPassword && newPassword !== confirmPassword) {
    throw new AppError('New password and confirm password do not match.', 400);
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, metadata')
    .eq('id', req.user.id)
    .single();

  if (error || !profile) throw new AppError('Account not found.', 404);

  const storedHash = profile.metadata?.password_hash;
  if (storedHash) {
    if (!currentPassword) {
      throw new AppError('Please enter your current password.', 400);
    }
    const valid = await bcrypt.compare(currentPassword, storedHash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400);
    }
  }

  const nextHash = await bcrypt.hash(newPassword, 10);
  const nextMetadata = {
    ...(profile.metadata && typeof profile.metadata === 'object' ? profile.metadata : {}),
    password_hash: nextHash,
    password_updated_at: new Date().toISOString(),
  };

  const { error: upErr } = await supabase
    .from('profiles')
    .update({ metadata: nextMetadata })
    .eq('id', req.user.id);

  if (upErr) throw new AppError('Failed to update password.', 500);
  return sendSuccess(res, { updated: true }, 'Password updated successfully');
});

export const getLoginDevices = asyncHandler(async (req, res) => {
  const { data: profile } = await supabase
    .from('profiles')
    .select('metadata, last_login_at')
    .eq('id', req.user.id)
    .maybeSingle();

  let devices = Array.isArray(profile?.metadata?.login_devices) ? profile.metadata.login_devices : [];
  if (devices.length === 0) {
    devices = [parseUserAgentDevice(req)];
  }
  const currentDeviceId = parseUserAgentDevice(req).id;

  return sendSuccess(res, {
    total: devices.length,
    current_device_id: currentDeviceId,
    devices: devices.map((d) => ({ ...d, is_current: d.id === currentDeviceId })),
  });
});
