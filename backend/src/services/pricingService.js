import supabase from '../config/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export function resolveEffectivePrice(regularPrice, salePrice) {
  const reg = Number(regularPrice || 0);
  const sale = salePrice !== null && salePrice !== undefined && Number(salePrice) > 0 ? Number(salePrice) : null;
  if (sale !== null && sale < reg) return sale;
  return reg;
}

/**
 * Computes authoritative server-side line items and subtotal from Supabase.
 * NEVER trusts client-supplied prices or product details.
 */
export async function calculateOrderItems(rawItems = []) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('Cart is empty. Add at least one product to continue.', 400);
  }

  const productIds = [...new Set(rawItems.map((i) => i.product_id).filter(Boolean))];
  const variationIds = [...new Set(rawItems.map((i) => i.variation_id).filter(Boolean))];

  const { data: products, error: prodErr } = await supabase
    .from('products')
    .select(`
      id, title, slug, product_type, regular_price, sale_price, currency,
      stock_status, status, thumbnail_url, delivery_method,
      subscription_duration_days, download_limit, download_expiry_days,
      product_categories(category_id)
    `)
    .in('id', productIds);

  if (prodErr) throw new AppError('Failed to verify products from database', 500);

  const productMap = new Map((products || []).map((p) => [p.id, p]));

  let variationMap = new Map();
  if (variationIds.length > 0) {
    const { data: variations, error: varErr } = await supabase
      .from('product_variations')
      .select('id, product_id, name, regular_price, sale_price, duration_days, stock_status')
      .in('id', variationIds);

    if (varErr) throw new AppError('Failed to verify product variations', 500);
    variationMap = new Map((variations || []).map((v) => [v.id, v]));
  }

  const lineItems = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const product = productMap.get(raw.product_id);
    if (!product || product.status !== 'published') {
      throw new AppError(`Product is no longer available: ${raw.product_id}`, 400);
    }
    if (product.stock_status === 'out_of_stock') {
      throw new AppError(`"${product.title}" is currently out of stock.`, 400);
    }

    const quantity = Math.max(1, Math.min(50, parseInt(raw.quantity, 10) || 1));
    let unitPrice = resolveEffectivePrice(product.regular_price, product.sale_price);
    let variationName = '';
    let variationId = null;
    let durationDays = product.subscription_duration_days || null;

    if (raw.variation_id) {
      const variation = variationMap.get(raw.variation_id);
      if (!variation || variation.product_id !== product.id) {
        throw new AppError(`Invalid variation selected for "${product.title}".`, 400);
      }
      if (variation.stock_status === 'out_of_stock') {
        throw new AppError(`Selected option "${variation.name}" for "${product.title}" is out of stock.`, 400);
      }
      unitPrice = resolveEffectivePrice(variation.regular_price, variation.sale_price);
      variationName = variation.name;
      variationId = variation.id;
      if (variation.duration_days) durationDays = variation.duration_days;
    }

    const lineTotal = Number((unitPrice * quantity).toFixed(2));
    subtotal = Number((subtotal + lineTotal).toFixed(2));

    lineItems.push({
      product_id: product.id,
      variation_id: variationId,
      product_title: product.title,
      product_slug: product.slug,
      thumbnail_url: product.thumbnail_url,
      variation_name: variationName,
      product_type: product.product_type,
      delivery_method: product.delivery_method,
      duration_days: durationDays,
      category_ids: (product.product_categories || []).map((pc) => pc.category_id),
      unit_price: unitPrice,
      quantity,
      line_total: lineTotal,
    });
  }

  return { lineItems, subtotal };
}

/**
 * Authoritative server-side coupon validation and discount computation.
 */
export async function validateAndCalculateCoupon({ code, lineItems, subtotal, userId = null }) {
  if (!code || !String(code).trim()) {
    return { coupon: null, discountAmount: 0 };
  }

  const normalizedCode = String(code).trim().toUpperCase();
  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('code', normalizedCode)
    .maybeSingle();

  if (error || !coupon) {
    throw new AppError('Invalid coupon code.', 400);
  }
  if (!coupon.is_active) {
    throw new AppError('This coupon is currently inactive.', 400);
  }

  const now = new Date();
  if (coupon.starts_at && new Date(coupon.starts_at) > now) {
    throw new AppError('This coupon is not active yet.', 400);
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    throw new AppError('This coupon has expired.', 400);
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    throw new AppError('This coupon has reached its maximum usage limit.', 400);
  }
  if (subtotal < Number(coupon.min_order_amount || 0)) {
    throw new AppError(
      `Minimum order amount of ${coupon.min_order_amount} is required to use this coupon.`,
      400
    );
  }

  if (userId && coupon.usage_per_user) {
    const { count } = await supabase
      .from('coupon_usages')
      .select('id', { count: 'exact', head: true })
      .eq('coupon_id', coupon.id)
      .eq('user_id', userId);

    if ((count || 0) >= coupon.usage_per_user) {
      throw new AppError('You have already used this coupon the maximum number of times.', 400);
    }
  }

  // Filter eligible subtotal if product or category restrictions are set
  let eligibleSubtotal = subtotal;
  const hasProdFilter = Array.isArray(coupon.applicable_product_ids) && coupon.applicable_product_ids.length > 0;
  const hasCatFilter = Array.isArray(coupon.applicable_category_ids) && coupon.applicable_category_ids.length > 0;

  if (hasProdFilter || hasCatFilter) {
    eligibleSubtotal = lineItems.reduce((acc, item) => {
      const prodMatch = hasProdFilter && coupon.applicable_product_ids.includes(item.product_id);
      const catMatch =
        hasCatFilter &&
        (item.category_ids || []).some((cid) => coupon.applicable_category_ids.includes(cid));
      return prodMatch || catMatch ? acc + item.line_total : acc;
    }, 0);

    if (eligibleSubtotal <= 0) {
      throw new AppError('This coupon does not apply to the products in your cart.', 400);
    }
  }

  let discountAmount = 0;
  if (coupon.discount_type === 'percentage') {
    discountAmount = (eligibleSubtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount_amount !== null && discountAmount > Number(coupon.max_discount_amount)) {
      discountAmount = Number(coupon.max_discount_amount);
    }
  } else {
    discountAmount = Math.min(eligibleSubtotal, Number(coupon.discount_value));
  }

  discountAmount = Number(Math.max(0, discountAmount).toFixed(2));
  return { coupon, discountAmount };
}

export async function calculateOrderTotals({ rawItems, couponCode = null, userId = null }) {
  const { lineItems, subtotal } = await calculateOrderItems(rawItems);
  const { coupon, discountAmount } = await validateAndCalculateCoupon({
    code: couponCode,
    lineItems,
    subtotal,
    userId,
  });

  // Read tax setting from database
  const { data: taxSetting } = await supabase
    .from('website_settings')
    .select('value')
    .eq('key', 'tax')
    .maybeSingle();

  let taxAmount = 0;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  if (taxSetting?.value?.enabled && Number(taxSetting.value.rate_percent) > 0) {
    taxAmount = Number(((taxableAmount * Number(taxSetting.value.rate_percent)) / 100).toFixed(2));
  }

  const totalAmount = Number(Math.max(0, taxableAmount + taxAmount).toFixed(2));

  return {
    lineItems,
    subtotal,
    discountAmount,
    taxAmount,
    totalAmount,
    coupon,
  };
}
