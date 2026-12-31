import supabase from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

// ==================== HOMEPAGE & PUBLIC CMS ====================

export const getHomepagePayload = asyncHandler(async (_req, res) => {
  const [
    bannersRes,
    sectionsRes,
    categoriesRes,
    productsRes,
    testimonialsRes,
    faqsRes,
    settingsRes,
  ] = await Promise.all([
    supabase.from('banners').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
    supabase.from('homepage_sections').select('*').eq('is_visible', true).order('sort_order', { ascending: true }),
    supabase.from('categories').select('*, product_categories(count)').eq('is_visible', true).order('sort_order', { ascending: true }),
    supabase
      .from('products')
      .select(`
        id, title, slug, short_description, product_type, regular_price, sale_price, currency,
        stock_status, is_featured, is_trending, is_bestseller, thumbnail_url, rating_avg, review_count, sales_count,
        product_categories(category:categories(id, name, slug)),
        product_variations(id, name, regular_price, sale_price)
      `)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(32),
    supabase.from('testimonials').select('*').eq('is_featured', true).order('sort_order', { ascending: true }),
    supabase.from('faqs').select('*').eq('is_visible', true).order('sort_order', { ascending: true }),
    supabase.from('website_settings').select('key, value').eq('is_public', true),
  ]);

  const products = (productsRes.data || []).map((p) => {
    const vars = p.product_variations || [];
    const prices = vars.length
      ? vars.map((v) => Number(v.sale_price ?? v.regular_price))
      : [Number(p.sale_price ?? p.regular_price)];
    return {
      ...p,
      categories: (p.product_categories || []).map((pc) => pc.category).filter(Boolean),
      min_price: Math.min(...prices),
      max_price: Math.max(...prices),
    };
  });

  const categories = (categoriesRes.data || []).map((c) => ({
    ...c,
    product_count: c.product_categories?.[0]?.count || 0,
  }));

  const settings = {};
  for (const row of settingsRes.data || []) {
    settings[row.key] = row.value;
  }

  return sendSuccess(res, {
    banners: bannersRes.data || [],
    sections: sectionsRes.data || [],
    categories,
    trending: products.filter((p) => p.is_trending).slice(0, 8),
    bestsellers: products.filter((p) => p.is_bestseller).slice(0, 8),
    featured: products.filter((p) => p.is_featured).slice(0, 8),
    newArrivals: products.slice(0, 8),
    discounted: products.filter((p) => p.sale_price && Number(p.sale_price) < Number(p.regular_price)).slice(0, 8),
    aiTools: products.filter((p) => p.categories.some((c) => c.slug === 'ai-tools')).slice(0, 8),
    wordpressProducts: products
      .filter((p) =>
        p.categories.some((c) => ['wordpress-themes', 'wordpress-plugins', 'website-templates'].includes(c.slug))
      )
      .slice(0, 8),
    testimonials: testimonialsRes.data || [],
    faqs: faqsRes.data || [],
    settings,
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) throw new AppError('Valid email address is required.', 400);

  await supabase.from('newsletter_subscribers').upsert({ email, is_active: true }, { onConflict: 'email' });
  return sendSuccess(res, { subscribed: true }, 'Subscribed to newsletter!', 201);
});

export const submitContactForm = asyncHandler(async (req, res) => {
  const { name, email, subject = '', message } = req.body;
  if (!name || !email || !message) {
    throw new AppError('Name, email, and message are required.', 400);
  }
  await supabase.from('contact_messages').insert({ name, email, subject, message });
  return sendSuccess(res, { submitted: true }, 'Your message has been sent. We will reply shortly.', 201);
});

// Admin Homepage CMS CRUD
export const getAdminHomepageResources = asyncHandler(async (_req, res) => {
  const [banners, sections, testimonials, faqs] = await Promise.all([
    supabase.from('banners').select('*').order('sort_order', { ascending: true }),
    supabase.from('homepage_sections').select('*').order('sort_order', { ascending: true }),
    supabase.from('testimonials').select('*').order('sort_order', { ascending: true }),
    supabase.from('faqs').select('*').order('sort_order', { ascending: true }),
  ]);
  return sendSuccess(res, {
    banners: banners.data || [],
    sections: sections.data || [],
    testimonials: testimonials.data || [],
    faqs: faqs.data || [],
  });
});

export const upsertBanner = asyncHandler(async (req, res) => {
  const { id, ...payload } = req.body;
  const query = id
    ? supabase.from('banners').update(payload).eq('id', id).select('*').single()
    : supabase.from('banners').insert(payload).select('*').single();
  const { data, error } = await query;
  if (error) throw new AppError(error.message || 'Failed to save banner', 400);
  return sendSuccess(res, data, 'Banner saved');
});

export const deleteBanner = asyncHandler(async (req, res) => {
  await supabase.from('banners').delete().eq('id', req.params.id);
  return sendSuccess(res, null, 'Banner deleted');
});

export const updateHomepageSection = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('homepage_sections')
    .update(req.body)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError('Failed to update homepage section', 400);
  return sendSuccess(res, data, 'Homepage section updated');
});

export const upsertFaq = asyncHandler(async (req, res) => {
  const { id, ...payload } = req.body;
  const query = id
    ? supabase.from('faqs').update(payload).eq('id', id).select('*').single()
    : supabase.from('faqs').insert(payload).select('*').single();
  const { data, error } = await query;
  if (error) throw new AppError('Failed to save FAQ', 400);
  return sendSuccess(res, data, 'FAQ saved');
});

export const deleteFaq = asyncHandler(async (req, res) => {
  await supabase.from('faqs').delete().eq('id', req.params.id);
  return sendSuccess(res, null, 'FAQ deleted');
});

export const upsertTestimonial = asyncHandler(async (req, res) => {
  const { id, ...payload } = req.body;
  const query = id
    ? supabase.from('testimonials').update(payload).eq('id', id).select('*').single()
    : supabase.from('testimonials').insert(payload).select('*').single();
  const { data, error } = await query;
  if (error) throw new AppError('Failed to save testimonial', 400);
  return sendSuccess(res, data, 'Testimonial saved');
});

export const deleteTestimonial = asyncHandler(async (req, res) => {
  await supabase.from('testimonials').delete().eq('id', req.params.id);
  return sendSuccess(res, null, 'Testimonial deleted');
});

// ==================== SEO & SETTINGS ====================

export const listSeoMetadata = asyncHandler(async (_req, res) => {
  const { data, error } = await supabase.from('seo_metadata').select('*').order('page_key');
  if (error) throw new AppError('Failed to fetch SEO metadata', 500);
  return sendSuccess(res, data || []);
});

export const getSeoByKey = asyncHandler(async (req, res) => {
  const { data } = await supabase
    .from('seo_metadata')
    .select('*')
    .eq('page_key', req.params.pageKey)
    .maybeSingle();
  return sendSuccess(res, data || null);
});

export const upsertSeoMetadata = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('seo_metadata')
    .upsert(req.body, { onConflict: 'page_key' })
    .select('*')
    .single();
  if (error) throw new AppError('Failed to save SEO metadata', 400);

  await logAudit({ req, action: 'seo.update', entityType: 'seo_metadata', entityId: data.page_key });
  return sendSuccess(res, data, 'SEO metadata saved');
});

export const getSitemapData = asyncHandler(async (_req, res) => {
  const [products, categories, posts] = await Promise.all([
    supabase.from('products').select('slug, updated_at').eq('status', 'published'),
    supabase.from('categories').select('slug, updated_at').eq('is_visible', true),
    supabase.from('blog_posts').select('slug, updated_at').eq('status', 'published'),
  ]);
  return sendSuccess(res, {
    products: products.data || [],
    categories: categories.data || [],
    posts: posts.data || [],
  });
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const { data } = await supabase.from('website_settings').select('key, value').eq('is_public', true);
  const map = {};
  for (const row of data || []) map[row.key] = row.value;
  return sendSuccess(res, map);
});

export const getAdminSettings = asyncHandler(async (_req, res) => {
  const { data } = await supabase.from('website_settings').select('*').order('group_name');
  return sendSuccess(res, data || []);
});

export const updateAdminSetting = asyncHandler(async (req, res) => {
  const { key, value, group_name = 'general', is_public = false } = req.body;
  if (!key) throw new AppError('Setting key is required', 400);

  const { data, error } = await supabase
    .from('website_settings')
    .upsert({ key, value, group_name, is_public }, { onConflict: 'key' })
    .select('*')
    .single();
  if (error) throw new AppError('Failed to update setting', 400);

  await logAudit({ req, action: 'settings.update', entityType: 'website_settings', entityId: key });
  return sendSuccess(res, data, 'Setting saved');
});

// ==================== ADMIN OVERVIEW, CUSTOMERS, ROLES, REPORTS, UPLOADS ====================

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [ordersRes, customersRes, productsRes, subsRes, paymentsRes] = await Promise.all([
    supabase.from('orders').select('id, order_number, customer_name, customer_email, total_amount, status, payment_status, created_at').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, full_name, email, status, created_at').order('created_at', { ascending: false }),
    supabase.from('products').select('id, title, slug, sales_count, regular_price, sale_price, status').order('sales_count', { ascending: false }),
    supabase.from('subscriptions').select('id, status'),
    supabase.from('payments').select('id, status, amount'),
  ]);

  const orders = ordersRes.data || [];
  const customers = customersRes.data || [];
  const products = productsRes.data || [];
  const subs = subsRes.data || [];
  const payments = paymentsRes.data || [];

  const paidOrders = orders.filter((o) => o.payment_status === 'paid');
  const totalRevenue = paidOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);

  // Build last 7 days revenue chart data from real orders
  const dailyMap = new Map();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    dailyMap.set(d, { date: d, revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    const day = String(o.created_at || '').slice(0, 10);
    if (dailyMap.has(day)) {
      const entry = dailyMap.get(day);
      entry.orders += 1;
      if (o.payment_status === 'paid') entry.revenue += Number(o.total_amount || 0);
    }
  }

  return sendSuccess(res, {
    kpis: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalOrders: orders.length,
      totalCustomers: customers.length,
      totalProducts: products.length,
      pendingOrders: orders.filter((o) => o.status === 'pending').length,
      completedOrders: orders.filter((o) => o.status === 'completed').length,
      failedPayments: payments.filter((p) => p.status === 'failed').length,
      activeSubscriptions: subs.filter((s) => s.status === 'active').length,
    },
    salesChart: Array.from(dailyMap.values()),
    recentOrders: orders.slice(0, 8),
    recentCustomers: customers.slice(0, 6),
    topProducts: products.slice(0, 6),
  });
});

export const listAdminCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  let query = supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (search) {
    query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`);
  }

  const [{ data, error }, { data: userRoles }, { data: orders }] = await Promise.all([
    query,
    supabase.from('user_roles').select('user_id, role:admin_roles(id, name, slug)'),
    supabase.from('orders').select('user_id, total_amount, payment_status'),
  ]);
  if (error) throw new AppError(`Failed to fetch customers: ${error.message}`, 500);

  const rolesMap = new Map();
  for (const ur of userRoles || []) {
    if (!ur.user_id || !ur.role) continue;
    const list = rolesMap.get(ur.user_id) || [];
    list.push(ur.role.name || ur.role.slug);
    rolesMap.set(ur.user_id, list);
  }

  const statsMap = new Map();
  for (const o of orders || []) {
    if (!o.user_id) continue;
    const cur = statsMap.get(o.user_id) || { orders_count: 0, total_spent: 0 };
    cur.orders_count += 1;
    if (o.payment_status === 'paid') cur.total_spent += Number(o.total_amount || 0);
    statsMap.set(o.user_id, cur);
  }

  const enriched = (data || []).map((u) => {
    const st = statsMap.get(u.id) || { orders_count: 0, total_spent: 0 };
    const roles = rolesMap.get(u.id) || [];
    const devices = Array.isArray(u.metadata?.login_devices) ? u.metadata.login_devices : [];
    return {
      ...u,
      roles_list: roles.length ? roles : ['Customer'],
      orders_count: st.orders_count,
      total_spent: Number(st.total_spent.toFixed(2)),
      devices_count: devices.length,
      last_device: devices[0] || null,
    };
  });

  return sendSuccess(res, enriched);
});

export const updateCustomerStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const { data, error } = await supabase
    .from('profiles')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError('Failed to update customer status', 400);

  await logAudit({ req, action: 'customer.status_update', entityType: 'profile', entityId: id, details: { status } });
  return sendSuccess(res, data, 'Customer status updated');
});

export const updateAdminCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { full_name, phone, status, role_slug } = req.body || {};

  const updates = {};
  if (full_name !== undefined) updates.full_name = String(full_name).trim();
  if (phone !== undefined) updates.phone = String(phone).trim();
  if (status && ['active', 'suspended', 'banned'].includes(status)) updates.status = status;

  if (Object.keys(updates).length > 0) {
    const { error } = await supabase.from('profiles').update(updates).eq('id', id);
    if (error) throw new AppError(`Failed to update user: ${error.message}`, 400);
  }

  if (role_slug) {
    const { data: roleRow } = await supabase
      .from('admin_roles')
      .select('id, slug, name')
      .eq('slug', String(role_slug).trim())
      .maybeSingle();

    if (!roleRow) throw new AppError(`Unknown role: ${role_slug}`, 400);

    // Replace existing roles with the selected role cleanly
    await supabase.from('user_roles').delete().eq('user_id', id);
    const { error: rErr } = await supabase
      .from('user_roles')
      .insert({ user_id: id, role_id: roleRow.id, assigned_by: req.user.id });
    if (rErr) throw new AppError(`Failed to update role: ${rErr.message}`, 400);
  }

  await logAudit({
    req,
    action: 'customer.admin_update',
    entityType: 'profile',
    entityId: id,
    details: { ...updates, role_slug },
  });

  const { data: updated } = await supabase.from('profiles').select('*').eq('id', id).single();
  return sendSuccess(res, updated, 'User updated successfully');
});

export const listRolesAndAuditLogs = asyncHandler(async (_req, res) => {
  const [rolesRes, permsRes, logsRes] = await Promise.all([
    supabase.from('admin_roles').select('*, role_permissions(permission_id)'),
    supabase.from('permissions').select('*').order('module'),
    supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
  ]);
  return sendSuccess(res, {
    roles: rolesRes.data || [],
    permissions: permsRes.data || [],
    auditLogs: logsRes.data || [],
  });
});

export const assignUserRole = asyncHandler(async (req, res) => {
  const { user_id, role_id } = req.body;
  if (!user_id || !role_id) throw new AppError('user_id and role_id are required', 400);

  const { error } = await supabase
    .from('user_roles')
    .upsert({ user_id, role_id, assigned_by: req.user.id }, { onConflict: 'user_id,role_id' });
  if (error) throw new AppError('Failed to assign role', 400);

  await logAudit({ req, action: 'role.assign', entityType: 'user_roles', entityId: user_id, details: { role_id } });
  return sendSuccess(res, null, 'Role assigned');
});

export const trackPageVisit = asyncHandler(async (req, res) => {
  const path = String(req.body?.path || '/').slice(0, 120);
  const referrer = String(req.body?.referrer || '').slice(0, 160);
  const today = new Date().toISOString().slice(0, 10);

  const { data: existing } = await supabase
    .from('website_settings')
    .select('value')
    .eq('key', 'site_analytics')
    .maybeSingle();

  const current =
    existing?.value && typeof existing.value === 'object'
      ? { ...existing.value }
      : { total_visits: 0, daily: {}, pages: {}, referrers: {} };

  current.total_visits = Number(current.total_visits || 0) + 1;
  current.daily = { ...(current.daily || {}), [today]: Number(current.daily?.[today] || 0) + 1 };
  current.pages = { ...(current.pages || {}), [path]: Number(current.pages?.[path] || 0) + 1 };

  let refHost = 'Direct';
  if (referrer) {
    try {
      refHost = new URL(referrer).hostname || 'Direct';
    } catch {
      refHost = 'Direct';
    }
  }
  current.referrers = { ...(current.referrers || {}), [refHost]: Number(current.referrers?.[refHost] || 0) + 1 };

  await supabase
    .from('website_settings')
    .upsert({ key: 'site_analytics', value: current, group_name: 'analytics', is_public: false }, { onConflict: 'key' });

  return sendSuccess(res, { recorded: true, total_visits: current.total_visits });
});

export const getAdminReports = asyncHandler(async (_req, res) => {
  const [ordersRes, productsRes, subsRes, paymentsRes, analyticsRes, seoRes] = await Promise.all([
    supabase.from('orders').select('id, total_amount, discount_amount, status, payment_status, payment_method, created_at'),
    supabase.from('products').select('id, title, slug, product_type, sales_count, regular_price, sale_price, rating_avg, seo_title, seo_description').order('sales_count', { ascending: false }),
    supabase.from('subscriptions').select('id, status, plan_name, created_at'),
    supabase.from('payments').select('id, gateway, payer_details, status, amount, created_at'),
    supabase.from('website_settings').select('value').eq('key', 'site_analytics').maybeSingle(),
    supabase.from('seo_metadata').select('*').order('page_key'),
  ]);

  const orders = ordersRes.data || [];
  const payments = paymentsRes.data || [];
  const products = productsRes.data || [];
  const seoRows = seoRes.data || [];

  const byGateway = {};
  for (const p of payments) {
    const key = p.payer_details?.method || p.gateway || 'other';
    if (!byGateway[key]) byGateway[key] = { gateway: key, count: 0, total: 0 };
    byGateway[key].count += 1;
    if (p.status === 'successful') byGateway[key].total += Number(p.amount || 0);
  }

  const rawAnalytics = analyticsRes.data?.value || { total_visits: 0, daily: {}, pages: {}, referrers: {} };
  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyVisits = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    dailyVisits.push({ date: d, visits: Number(rawAnalytics.daily?.[d] || 0) });
  }

  const topPages = Object.entries(rawAnalytics.pages || {})
    .map(([path, visits]) => ({ path, visits: Number(visits) }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 10);

  const topReferrers = Object.entries(rawAnalytics.referrers || {})
    .map(([source, visits]) => ({ source, visits: Number(visits) }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 8);

  const totalVisits = Number(rawAnalytics.total_visits || 0);
  const paidOrdersCount = orders.filter((o) => o.payment_status === 'paid').length;
  const conversionRate = totalVisits > 0 ? Number(((paidOrdersCount / totalVisits) * 100).toFixed(2)) : 0;

  const productsWithSeo = products.filter((p) => p.seo_title && p.seo_description).length;
  const seoScore = Math.min(
    100,
    Math.round(
      (seoRows.length > 0 ? 50 : 25) +
      (products.length > 0 ? (productsWithSeo / products.length) * 50 : 25)
    )
  );

  return sendSuccess(res, {
    revenueSummary: {
      grossPaidRevenue: orders.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total_amount || 0), 0),
      totalDiscounts: orders.reduce((s, o) => s + Number(o.discount_amount || 0), 0),
      orderCount: orders.length,
      paidOrderCount: paidOrdersCount,
    },
    traffic: {
      totalVisits,
      todayVisits: Number(rawAnalytics.daily?.[todayKey] || 0),
      conversionRate,
      dailyVisits,
      topPages,
      topReferrers,
    },
    seoSummary: {
      score: seoScore,
      configuredPages: seoRows.length,
      productsWithSeo,
      totalProducts: products.length,
      seoPages: seoRows,
    },
    paymentBreakdown: Object.values(byGateway),
    productPerformance: products.slice(0, 15),
    subscriptionBreakdown: {
      total: (subsRes.data || []).length,
      active: (subsRes.data || []).filter((s) => s.status === 'active').length,
      pending: (subsRes.data || []).filter((s) => s.status === 'pending_activation').length,
      expired: (subsRes.data || []).filter((s) => s.status === 'expired').length,
    },
  });
});

export const uploadPublicImageHandler = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Image file is required', 400);
  const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `uploads/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(env.supabase.publicBucket)
    .upload(filePath, req.file.buffer, { contentType: req.file.mimetype, upsert: false });

  if (error) throw new AppError(`Image upload failed: ${error.message}`, 500);

  const { data: pub } = supabase.storage.from(env.supabase.publicBucket).getPublicUrl(filePath);
  return sendSuccess(res, { url: pub.publicUrl, path: filePath }, 'Image uploaded', 201);
});
