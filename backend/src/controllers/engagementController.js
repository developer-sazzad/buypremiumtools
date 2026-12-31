import supabase from '../config/supabase.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { generateTicketNumber, sendSuccess, slugify } from '../utils/response.js';
import { validateAndCalculateCoupon, calculateOrderItems } from '../services/pricingService.js';
import { logAudit } from '../utils/audit.js';

// ==================== COUPONS ====================

export const validateCouponPublic = asyncHandler(async (req, res) => {
  const { code, items = [] } = req.body;
  const { lineItems, subtotal } = await calculateOrderItems(items);
  const { coupon, discountAmount } = await validateAndCalculateCoupon({
    code,
    lineItems,
    subtotal,
    userId: req.user?.id || null,
  });

  return sendSuccess(res, {
    code: coupon.code,
    discount_type: coupon.discount_type,
    discount_value: coupon.discount_value,
    discount_amount: discountAmount,
    new_total: Number(Math.max(0, subtotal - discountAmount).toFixed(2)),
  });
});

export const listAdminCoupons = asyncHandler(async (_req, res) => {
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new AppError('Failed to fetch coupons', 500);
  return sendSuccess(res, data || []);
});

export const createCoupon = asyncHandler(async (req, res) => {
  const payload = { ...req.body, code: req.body.code.trim().toUpperCase() };
  const { data, error } = await supabase.from('coupons').insert(payload).select('*').single();
  if (error) throw new AppError(error.message || 'Failed to create coupon', 400);

  await logAudit({ req, action: 'coupon.create', entityType: 'coupon', entityId: data.id, details: { code: data.code } });
  return sendSuccess(res, data, 'Coupon created', 201);
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const payload = { ...req.body };
  if (payload.code) payload.code = payload.code.trim().toUpperCase();

  const { data, error } = await supabase.from('coupons').update(payload).eq('id', id).select('*').single();
  if (error) throw new AppError(error.message || 'Failed to update coupon', 400);

  await logAudit({ req, action: 'coupon.update', entityType: 'coupon', entityId: id });
  return sendSuccess(res, data, 'Coupon updated');
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('coupons').delete().eq('id', id);
  if (error) throw new AppError('Failed to delete coupon', 400);

  await logAudit({ req, action: 'coupon.delete', entityType: 'coupon', entityId: id });
  return sendSuccess(res, null, 'Coupon deleted');
});

// ==================== SUPPORT TICKETS ====================

export const listSupportTickets = asyncHandler(async (req, res) => {
  const isAdminView = req.user.isAdmin && req.query.admin === 'true';

  let query = supabase
    .from('support_tickets')
    .select('*, user:profiles!support_tickets_user_id_fkey(full_name, email), order:orders(order_number)')
    .order('updated_at', { ascending: false });

  if (!isAdminView) {
    query = query.eq('user_id', req.user.id);
  } else if (req.query.status) {
    query = query.eq('status', req.query.status);
  }

  const { data, error } = await query;
  if (error) throw new AppError('Failed to fetch support tickets', 500);
  return sendSuccess(res, data || []);
});

export const getSupportTicketDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let query = supabase
    .from('support_tickets')
    .select(`
      *,
      user:profiles!support_tickets_user_id_fkey(full_name, email),
      support_messages(*, sender:profiles(full_name, email))
    `)
    .eq('id', id);

  if (!req.user.isAdmin) {
    query = query.eq('user_id', req.user.id);
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) throw new AppError('Support ticket not found', 404);
  return sendSuccess(res, data);
});

export const createSupportTicket = asyncHandler(async (req, res) => {
  const { subject, category, priority, order_id, message } = req.body;
  const ticketNumber = generateTicketNumber();

  const { data: ticket, error } = await supabase
    .from('support_tickets')
    .insert({
      ticket_number: ticketNumber,
      user_id: req.user.id,
      order_id: order_id || null,
      subject,
      category: category || 'general',
      priority: priority || 'medium',
      status: 'open',
    })
    .select('*')
    .single();

  if (error) throw new AppError('Failed to create support ticket', 500);

  await supabase.from('support_messages').insert({
    ticket_id: ticket.id,
    sender_id: req.user.id,
    is_admin_reply: false,
    message,
  });

  return sendSuccess(res, ticket, 'Support ticket created', 201);
});

export const replySupportTicket = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { message, status } = req.body;
  if (!message || !message.trim()) throw new AppError('Reply message is required', 400);

  const { data: ticket } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!ticket) throw new AppError('Ticket not found', 404);
  if (!req.user.isAdmin && ticket.user_id !== req.user.id) {
    throw new AppError('Unauthorized to reply to this ticket', 403);
  }

  const isAdminReply = Boolean(req.user.isAdmin && ticket.user_id !== req.user.id);

  const { data: msg, error } = await supabase
    .from('support_messages')
    .insert({
      ticket_id: id,
      sender_id: req.user.id,
      is_admin_reply: isAdminReply,
      message: message.trim(),
    })
    .select('*')
    .single();

  if (error) throw new AppError('Failed to send reply', 500);

  const nextStatus = status || (isAdminReply ? 'awaiting_reply' : 'open');
  await supabase.from('support_tickets').update({ status: nextStatus }).eq('id', id);

  if (isAdminReply) {
    await supabase.from('notifications').insert({
      user_id: ticket.user_id,
      type: 'support',
      title: `Support Reply on ${ticket.ticket_number}`,
      message: `An agent replied to "${ticket.subject}".`,
      link: '/customer/support',
    });
  }

  return sendSuccess(res, msg, 'Reply posted', 201);
});

export const updateSupportTicketStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, priority, assigned_to } = req.body;
  const updates = {};
  if (status) updates.status = status;
  if (priority) updates.priority = priority;
  if (assigned_to !== undefined) updates.assigned_to = assigned_to || null;

  const { data, error } = await supabase
    .from('support_tickets')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to update ticket', 400);
  return sendSuccess(res, data, 'Ticket updated');
});

// ==================== BLOG ====================

export const listBlogPosts = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.isAdmin && req.query.admin === 'true';
  let query = supabase.from('blog_posts').select('*').order('published_at', { ascending: false });
  if (!isAdmin) query = query.eq('status', 'published');
  if (req.query.category) query = query.eq('category', req.query.category);

  const { data, error } = await query;
  if (error) throw new AppError('Failed to fetch blog posts', 500);
  return sendSuccess(res, data || []);
});

export const getBlogPostBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) throw new AppError('Blog post not found', 404);
  if (data.status !== 'published' && !req.user?.isAdmin) {
    throw new AppError('Blog post not found', 404);
  }
  return sendSuccess(res, data);
});

export const createBlogPost = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    slug: req.body.slug || slugify(req.body.title),
    author_id: req.user.id,
  };
  const { data, error } = await supabase.from('blog_posts').insert(payload).select('*').single();
  if (error) throw new AppError(error.message || 'Failed to create blog post', 400);

  await logAudit({ req, action: 'blog.create', entityType: 'blog_post', entityId: data.id });
  return sendSuccess(res, data, 'Blog post created', 201);
});

export const updateBlogPost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase.from('blog_posts').update(req.body).eq('id', id).select('*').single();
  if (error) throw new AppError(error.message || 'Failed to update blog post', 400);

  await logAudit({ req, action: 'blog.update', entityType: 'blog_post', entityId: id });
  return sendSuccess(res, data, 'Blog post updated');
});

export const deleteBlogPost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('blog_posts').delete().eq('id', id);
  if (error) throw new AppError('Failed to delete blog post', 400);

  await logAudit({ req, action: 'blog.delete', entityType: 'blog_post', entityId: id });
  return sendSuccess(res, null, 'Blog post deleted');
});
