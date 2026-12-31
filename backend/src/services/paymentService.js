import crypto from 'crypto';
import supabase from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { fulfillPaidOrder } from './fulfillmentService.js';

export function generateTransactionId(gateway) {
  const prefix = gateway.slice(0, 3).toUpperCase();
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${ts}-${rnd}`;
}

export function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!env.payments.webhookSecret) return false;
  const expected = crypto
    .createHmac('sha256', env.payments.webhookSecret)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signatureHeader || '')));
  } catch {
    return false;
  }
}

/**
 * Initiates a payment session for an order.
 * Supports SSLCommerz, bKash, Nagad, and Bank Transfer.
 * Clearly marks sandbox mode when live merchant credentials are not configured.
 */
export async function initiatePaymentSession({ order, gateway, payerDetails = {} }) {
  const normalized = String(gateway || 'bkash').trim().toLowerCase();
  if (!normalized || normalized.length < 2) {
    throw new AppError('Payment method is required', 400);
  }

  const nativeDbGateways = ['sslcommerz', 'bkash', 'nagad', 'bank_transfer', 'manual'];
  const dbGateway = nativeDbGateways.includes(normalized) ? normalized : 'manual';
  const transactionId = generateTransactionId(normalized);
  const submittedTrxId = String(payerDetails?.trx_id || '').trim();
  const isSandbox = env.payments.mode !== 'live';

  const { data: payment, error } = await supabase
    .from('payments')
    .insert({
      order_id: order.id,
      user_id: order.user_id,
      gateway: dbGateway,
      transaction_id: transactionId,
      gateway_reference: submittedTrxId,
      amount: order.total_amount,
      currency: order.currency || 'BDT',
      status: 'pending',
      is_sandbox: isSandbox,
      payer_details: { method: gateway, ...payerDetails },
      gateway_response: { initiated_at: new Date().toISOString(), mode: env.payments.mode, submitted_trx_id: submittedTrxId },
    })
    .select('*')
    .single();

  if (error) {
    throw new AppError('Failed to create payment record', 500);
  }

  await supabase.from('payment_events').insert({
    payment_id: payment.id,
    event_type: 'initiated',
    payload: { gateway, amount: order.total_amount, is_sandbox: isSandbox },
  });

  // 1. Manual / Mobile Banking (bKash / Nagad / Rocket / Upay / Custom Admin-Configured Methods)
  if (normalized !== 'sslcommerz') {
    return {
      payment,
      flow: 'manual_mobile_payment',
      isSandbox: false,
      redirectUrl: `${env.frontendUrl}/checkout/success?order=${order.order_number}&txn=${encodeURIComponent(submittedTrxId || transactionId)}&method=${encodeURIComponent(normalized)}&flow=manual_mobile_payment`,
      instructions:
        `Your ${normalized.toUpperCase()} payment (TrxID: ${submittedTrxId || transactionId}) has been received. Once our admin confirms, you will be notified via Email and WhatsApp.`,
    };
  }

  // 2. SSLCommerz Integration
  if (gateway === 'sslcommerz' && env.payments.sslcommerz.storeId && env.payments.sslcommerz.storePassword) {
    const endpoint = env.payments.sslcommerz.sandbox
      ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
      : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

    const formData = new URLSearchParams({
      store_id: env.payments.sslcommerz.storeId,
      store_passwd: env.payments.sslcommerz.storePassword,
      total_amount: String(order.total_amount),
      currency: order.currency || 'BDT',
      tran_id: transactionId,
      success_url: `${env.apiBaseUrl}/api/payments/callback/sslcommerz/success`,
      fail_url: `${env.apiBaseUrl}/api/payments/callback/sslcommerz/fail`,
      cancel_url: `${env.apiBaseUrl}/api/payments/callback/sslcommerz/cancel`,
      ipn_url: `${env.apiBaseUrl}/api/payments/webhook/sslcommerz`,
      cus_name: order.customer_name,
      cus_email: order.customer_email,
      cus_phone: order.customer_phone || '01700000000',
      cus_add1: order.billing_address?.address || 'Dhaka',
      cus_city: order.billing_address?.city || 'Dhaka',
      cus_country: order.billing_address?.country || 'Bangladesh',
      shipping_method: 'NO',
      product_name: `Order ${order.order_number}`,
      product_category: 'Digital Products',
      product_profile: 'non-physical-goods',
    });

    const resp = await fetch(endpoint, { method: 'POST', body: formData });
    const data = await resp.json();

    if (data?.status === 'SUCCESS' && data?.GatewayPageURL) {
      await supabase
        .from('payments')
        .update({ gateway_reference: data.sessionkey || '', gateway_response: data })
        .eq('id', payment.id);

      return {
        payment,
        flow: 'redirect',
        isSandbox: env.payments.sslcommerz.sandbox,
        redirectUrl: data.GatewayPageURL,
      };
    }

    throw new AppError(data?.failedreason || 'SSLCommerz session initialization failed.', 502);
  }

  // 3. Sandbox / Unconfigured Gateway Mode
  // IMPORTANT: Never fabricate a real successful payment!
  // Return a clearly labeled sandbox pending session so the user/tester sees credentials are needed.
  return {
    payment,
    flow: 'sandbox_pending',
    isSandbox: true,
    gatewayConfigured: false,
    redirectUrl: `${env.frontendUrl}/checkout/success?order=${order.order_number}&txn=${transactionId}&sandbox=true`,
    message:
      `${gateway.toUpperCase()} merchant credentials are not configured yet. Order is created in PENDING state (Sandbox Mode). Configure gateway keys in backend/.env or verify manually in Admin -> Payments.`,
  };
}

/**
 * Server-side payment verification & idempotent order update.
 * Validates amount, prevents duplicate processing, updates order, and triggers digital fulfillment.
 */
export async function markPaymentVerified({
  transactionId,
  gatewayReference = '',
  verifiedAmount,
  gatewayResponse = {},
  verifiedBy = null,
}) {
  const { data: payment, error } = await supabase
    .from('payments')
    .select('*, order:orders(*)')
    .eq('transaction_id', transactionId)
    .single();

  if (error || !payment) {
    throw new AppError('Payment transaction not found.', 404);
  }

  // Idempotency guard: prevent duplicate processing
  if (payment.status === 'successful') {
    return { alreadyProcessed: true, payment };
  }

  // Validate payment amount matches order total
  const expectedAmount = Number(payment.amount);
  const receivedAmount = Number(verifiedAmount);
  if (Number.isNaN(receivedAmount) || Math.abs(expectedAmount - receivedAmount) > 0.01) {
    await supabase.from('payment_events').insert({
      payment_id: payment.id,
      event_type: 'amount_mismatch',
      payload: { expectedAmount, receivedAmount, gatewayResponse },
    });
    throw new AppError('Payment amount verification failed (amount mismatch).', 400);
  }

  const now = new Date().toISOString();

  await supabase
    .from('payments')
    .update({
      status: 'successful',
      gateway_reference: gatewayReference || payment.gateway_reference,
      gateway_response: gatewayResponse,
      verified_at: now,
      verified_by: verifiedBy,
    })
    .eq('id', payment.id);

  await supabase.from('payment_events').insert({
    payment_id: payment.id,
    event_type: 'verified_success',
    payload: { gatewayReference, verifiedAmount, verifiedBy },
  });

  await supabase
    .from('orders')
    .update({
      payment_status: 'paid',
      paid_at: now,
    })
    .eq('id', payment.order_id);

  // Trigger automated digital fulfillment (downloads, license keys, subscriptions)
  const fulfillment = await fulfillPaidOrder(payment.order_id);

  return { alreadyProcessed: false, payment, fulfillment };
}

export async function markPaymentFailed({ transactionId, status = 'failed', reason = '', gatewayResponse = {} }) {
  const { data: payment } = await supabase
    .from('payments')
    .select('*')
    .eq('transaction_id', transactionId)
    .maybeSingle();

  if (!payment || payment.status === 'successful') return null;

  await supabase
    .from('payments')
    .update({ status, gateway_response: { ...gatewayResponse, reason } })
    .eq('id', payment.id);

  await supabase.from('payment_events').insert({
    payment_id: payment.id,
    event_type: status,
    payload: { reason, gatewayResponse },
  });

  await supabase
    .from('orders')
    .update({
      payment_status: status === 'cancelled' ? 'cancelled' : 'failed',
      status: status === 'cancelled' ? 'cancelled' : 'failed',
    })
    .eq('id', payment.order_id);

  return payment;
}
