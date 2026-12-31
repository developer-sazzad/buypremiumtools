import supabase from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { generateOrderNumber, getPagination, sendSuccess } from '../utils/response.js';
import { calculateOrderTotals } from '../services/pricingService.js';
import { initiatePaymentSession, markPaymentFailed, markPaymentVerified, verifyWebhookSignature } from '../services/paymentService.js';
import { logAudit } from '../utils/audit.js';

// ==================== CHECKOUT ====================

export const previewCheckout = asyncHandler(async (req, res) => {
  const { items = [], coupon_code = null } = req.body;
  const totals = await calculateOrderTotals({
    rawItems: items,
    couponCode: coupon_code,
    userId: req.user?.id || null,
  });
  return sendSuccess(res, totals, 'Order totals calculated');
});

export const createCheckoutOrder = asyncHandler(async (req, res) => {
  const {
    customer_name,
    customer_email,
    customer_phone,
    billing_address,
    payment_method,
    coupon_code,
    customer_note,
    payer_details,
    items,
  } = req.body;

  let rawItems = items;
  let userCartId = null;

  // If items not passed explicitly, load from persisted cart
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    const sessionId = req.headers['x-cart-session'] || null;
    let cartQuery = supabase.from('carts').select('id');
    cartQuery = req.user?.id ? cartQuery.eq('user_id', req.user.id) : cartQuery.eq('session_id', sessionId);
    const { data: cart } = await cartQuery.maybeSingle();

    if (cart) {
      userCartId = cart.id;
      const { data: cartItems } = await supabase
        .from('cart_items')
        .select('product_id, variation_id, quantity')
        .eq('cart_id', cart.id);
      rawItems = cartItems || [];
    }
  }

  // Authoritative server-side price & coupon calculation
  const totals = await calculateOrderTotals({
    rawItems,
    couponCode: coupon_code,
    userId: req.user?.id || null,
  });

  const orderNumber = generateOrderNumber();

  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: req.user?.id || null,
      customer_name,
      customer_email,
      customer_phone,
      billing_address: billing_address || {},
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      tax_amount: totals.taxAmount,
      total_amount: totals.totalAmount,
      currency: 'BDT',
      coupon_id: totals.coupon?.id || null,
      coupon_code: totals.coupon?.code || null,
      status: 'pending',
      payment_status: 'pending',
      payment_method,
      fulfillment_status: 'unfulfilled',
      customer_note: customer_note || '',
    })
    .select('*')
    .single();

  if (orderErr) throw new AppError('Failed to create order', 500);

  // Insert order_items
  const orderItemsPayload = totals.lineItems.map((li) => ({
    order_id: order.id,
    product_id: li.product_id,
    variation_id: li.variation_id,
    product_title: li.product_title,
    variation_name: li.variation_name,
    product_type: li.product_type,
    delivery_method: li.delivery_method,
    unit_price: li.unit_price,
    quantity: li.quantity,
    line_total: li.line_total,
  }));

  await supabase.from('order_items').insert(orderItemsPayload);

  // Record coupon usage if applied
  if (totals.coupon) {
    await supabase.from('coupon_usages').insert({
      coupon_id: totals.coupon.id,
      user_id: req.user?.id || null,
      order_id: order.id,
      discount_applied: totals.discountAmount,
    });
    await supabase
      .from('coupons')
      .update({ used_count: (totals.coupon.used_count || 0) + 1 })
      .eq('id', totals.coupon.id);
  }

  // Clear persisted cart after order creation
  if (userCartId) {
    await supabase.from('cart_items').delete().eq('cart_id', userCartId);
    await supabase.from('carts').update({ coupon_code: null }).eq('id', userCartId);
  }

  // Initiate payment session (never marks as paid here)
  const paymentSession = await initiatePaymentSession({
    order,
    gateway: payment_method,
    payerDetails: payer_details || {},
  });

  return sendSuccess(
    res,
    {
      order,
      items: orderItemsPayload,
      payment: paymentSession.payment,
      flow: paymentSession.flow,
      isSandbox: paymentSession.isSandbox,
      redirectUrl: paymentSession.redirectUrl,
      message: paymentSession.message || paymentSession.instructions || '',
    },
    'Order created successfully',
    201
  );
});

// ==================== ORDERS ====================

export const listCustomerOrders = asyncHandler(async (req, res) => {
  const { page, limit, from, to } = getPagination(req.query);
  const { search, status } = req.query;

  let query = supabase
    .from('orders')
    .select('*, order_items(*)', { count: 'exact' })
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status) query = query.eq('status', status);
  if (search) query = query.ilike('order_number', `%${search}%`);

  const { data, count, error } = await query;
  if (error) throw new AppError('Failed to fetch orders', 500);

  return sendSuccess(res, data || [], 'Orders loaded', 200, {
    page,
    limit,
    total: count || 0,
    totalPages: Math.ceil((count || 0) / limit),
  });
});

export const getOrderDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let query = supabase
    .from('orders')
    .select('*, order_items(*), payments(*), delivery_records(*)')
    .eq('id', id);

  // Enforce strict customer data isolation
  if (!req.user.isAdmin) {
    query = query.eq('user_id', req.user.id);
  }

  const { data: order, error } = await query.maybeSingle();
  if (error || !order) throw new AppError('Order not found', 404);

  return sendSuccess(res, order);
});

export const trackOrderPublic = asyncHandler(async (req, res) => {
  const { order_number, email } = req.query;
  if (!order_number || !email) {
    throw new AppError('Both order_number and email are required to track an order.', 400);
  }

  const { data: order } = await supabase
    .from('orders')
    .select('order_number, status, payment_status, fulfillment_status, total_amount, currency, created_at, updated_at, order_items(product_title, variation_name, quantity, line_total)')
    .eq('order_number', String(order_number).trim().toUpperCase())
    .ilike('customer_email', String(email).trim())
    .maybeSingle();

  if (!order) throw new AppError('No matching order found with that order number and email.', 404);
  return sendSuccess(res, order);
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const { page, limit, from, to } = getPagination(req.query);
  const { search, status, payment_status } = req.query;

  let query = supabase
    .from('orders')
    .select('*, order_items(*), payments(id, transaction_id, gateway, status, amount, is_sandbox)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status) query = query.eq('status', status);
  if (payment_status) query = query.eq('payment_status', payment_status);
  if (search) {
    query = query.or(
      `order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_email.ilike.%${search}%`
    );
  }

  const { data, count, error } = await query;
  if (error) throw new AppError('Failed to fetch orders', 500);

  return sendSuccess(res, data || [], 'Admin orders fetched', 200, {
    page,
    limit,
    total: count || 0,
    totalPages: Math.ceil((count || 0) / limit),
  });
});

export const updateAdminOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, fulfillment_status, note } = req.body;

  const { data: existing, error: findErr } = await supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .single();
  if (findErr || !existing) throw new AppError('Order not found', 404);

  const updates = {};
  if (status) updates.status = status;
  if (fulfillment_status) updates.fulfillment_status = fulfillment_status;
  if (status === 'completed') updates.completed_at = new Date().toISOString();

  if (note) {
    const notes = Array.isArray(existing.admin_notes) ? existing.admin_notes : [];
    notes.push({
      text: note,
      author: req.user.email,
      created_at: new Date().toISOString(),
    });
    updates.admin_notes = notes;
  }

  const { data, error } = await supabase
    .from('orders')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to update order', 400);

  await logAudit({ req, action: 'order.update', entityType: 'order', entityId: id, details: updates });
  return sendSuccess(res, data, 'Order updated');
});

// ==================== PAYMENTS ====================

export const listAdminPayments = asyncHandler(async (req, res) => {
  const { page, limit, from, to } = getPagination(req.query);
  const { status, gateway, search } = req.query;

  let query = supabase
    .from('payments')
    .select(
      '*, order:orders(order_number, customer_name, customer_email, subtotal, discount_amount, coupon_code, total_amount)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);
  if (gateway) query = query.eq('gateway', gateway);

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    const { data: allRows, error } = await query.limit(300);
    if (error) throw new AppError('Failed to load payments', 500);
    const filtered = (allRows || []).filter((p) => {
      const hay = [
        p.transaction_id,
        p.gateway_reference,
        p.payer_details?.trx_id,
        p.payer_details?.sender_number,
        p.order?.order_number,
        p.order?.customer_email,
        p.order?.customer_name,
        p.order?.coupon_code,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
    return sendSuccess(res, filtered.slice(from, to + 1), 'Payments loaded', 200, {
      page,
      limit,
      total: filtered.length,
      totalPages: Math.ceil(filtered.length / limit),
    });
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new AppError('Failed to load payments', 500);

  return sendSuccess(res, data || [], 'Payments loaded', 200, {
    page,
    limit,
    total: count || 0,
    totalPages: Math.ceil((count || 0) / limit),
  });
});

export const adminVerifyPayment = asyncHandler(async (req, res) => {
  const { transaction_id, gateway_reference = '', verified_amount } = req.body;
  if (!transaction_id) throw new AppError('transaction_id is required', 400);

  const result = await markPaymentVerified({
    transactionId: transaction_id,
    gatewayReference: gateway_reference,
    verifiedAmount: verified_amount,
    gatewayResponse: { verified_manually_by: req.user.email, verified_at: new Date().toISOString() },
    verifiedBy: req.user.id,
  });

  await logAudit({
    req,
    action: 'payment.manual_verify',
    entityType: 'payment',
    entityId: result.payment.id,
    details: { transaction_id, verified_amount },
  });

  return sendSuccess(res, result, 'Payment verified and digital fulfillment triggered');
});

export const createRefund = asyncHandler(async (req, res) => {
  const { order_id, payment_id, amount, reason } = req.body;
  if (!order_id || !amount) throw new AppError('order_id and amount are required', 400);

  const { data: refund, error } = await supabase
    .from('refunds')
    .insert({
      order_id,
      payment_id: payment_id || null,
      amount: Number(amount),
      reason: reason || 'Admin processed refund',
      status: 'processed',
      processed_by: req.user.id,
      processed_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) throw new AppError('Failed to record refund', 400);

  await supabase.from('orders').update({ status: 'refunded', payment_status: 'refunded' }).eq('id', order_id);
  if (payment_id) {
    await supabase.from('payments').update({ status: 'refunded' }).eq('id', payment_id);
  }
  // Revoke download access on refunded order
  await supabase.from('downloads').update({ is_revoked: true, revoked_reason: 'Order refunded' }).eq('order_id', order_id);

  await logAudit({ req, action: 'payment.refund', entityType: 'refund', entityId: refund.id, details: { order_id, amount, reason } });
  return sendSuccess(res, refund, 'Refund processed and digital access revoked', 201);
});

// SSLCommerz Server-to-Server Validation Callback
export const sslcommerzSuccessCallback = asyncHandler(async (req, res) => {
  const { tran_id, val_id, amount } = req.body || req.query;
  if (!tran_id || !val_id) {
    return res.redirect(`${env.frontendUrl}/checkout/failure?reason=missing_validation_data`);
  }

  // Server-side validation API call to SSLCommerz (never trust redirect params alone)
  if (!env.payments.sslcommerz.storeId || !env.payments.sslcommerz.storePassword) {
    return res.redirect(`${env.frontendUrl}/checkout/failure?reason=gateway_not_configured`);
  }

  const validatorBase = env.payments.sslcommerz.sandbox
    ? 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php'
    : 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php';

  const url = `${validatorBase}?val_id=${encodeURIComponent(val_id)}&store_id=${encodeURIComponent(env.payments.sslcommerz.storeId)}&store_passwd=${encodeURIComponent(env.payments.sslcommerz.storePassword)}&format=json`;
  const resp = await fetch(url);
  const validation = await resp.json();

  if (validation?.status === 'VALID' || validation?.status === 'VALIDATED') {
    await markPaymentVerified({
      transactionId: tran_id,
      gatewayReference: val_id,
      verifiedAmount: Number(validation.amount || amount),
      gatewayResponse: validation,
    });
    return res.redirect(`${env.frontendUrl}/checkout/success?txn=${encodeURIComponent(tran_id)}&verified=true`);
  }

  await markPaymentFailed({ transactionId: tran_id, status: 'failed', reason: 'SSLCommerz validation failed', gatewayResponse: validation });
  return res.redirect(`${env.frontendUrl}/checkout/failure?txn=${encodeURIComponent(tran_id)}`);
});

export const sslcommerzFailCancelCallback = asyncHandler(async (req, res) => {
  const { tran_id } = req.body || req.query;
  const isCancel = req.path.includes('cancel');
  if (tran_id) {
    await markPaymentFailed({
      transactionId: tran_id,
      status: isCancel ? 'cancelled' : 'failed',
      reason: isCancel ? 'Customer cancelled payment' : 'Payment failed at gateway',
      gatewayResponse: req.body || {},
    });
  }
  return res.redirect(`${env.frontendUrl}/checkout/failure?txn=${encodeURIComponent(tran_id || '')}&status=${isCancel ? 'cancelled' : 'failed'}`);
});

export const verifiedWebhookHandler = asyncHandler(async (req, res) => {
  const sig = req.headers['x-webhook-signature'];
  const rawBody = JSON.stringify(req.body || {});
  if (!verifyWebhookSignature(rawBody, sig)) {
    throw new AppError('Invalid webhook signature', 401);
  }

  const { transaction_id, status, amount, gateway_reference } = req.body;
  if (status === 'successful') {
    await markPaymentVerified({
      transactionId: transaction_id,
      gatewayReference: gateway_reference || '',
      verifiedAmount: amount,
      gatewayResponse: req.body,
    });
  } else {
    await markPaymentFailed({
      transactionId: transaction_id,
      status: status === 'cancelled' ? 'cancelled' : 'failed',
      reason: req.body.reason || 'Webhook failure event',
      gatewayResponse: req.body,
    });
  }
  return sendSuccess(res, { received: true });
});
