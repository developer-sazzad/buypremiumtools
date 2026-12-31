import supabase from '../config/supabase.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';
import { calculateOrderTotals } from '../services/pricingService.js';

async function getOrCreateCart(req) {
  const userId = req.user?.id || null;
  const sessionId = req.headers['x-cart-session'] || req.query.session_id || null;

  if (!userId && !sessionId) {
    throw new AppError('Missing user authentication or x-cart-session header.', 400);
  }

  let query = supabase.from('carts').select('*');
  query = userId ? query.eq('user_id', userId) : query.eq('session_id', sessionId);

  let { data: cart } = await query.maybeSingle();
  if (!cart) {
    const { data: created, error } = await supabase
      .from('carts')
      .insert(userId ? { user_id: userId } : { session_id: sessionId })
      .select('*')
      .single();
    if (error) throw new AppError('Failed to initialize cart', 500);
    cart = created;
  }
  return cart;
}

async function buildCartResponse(cart, userId = null) {
  const { data: rawItems } = await supabase
    .from('cart_items')
    .select('id, product_id, variation_id, quantity')
    .eq('cart_id', cart.id)
    .order('created_at', { ascending: true });

  if (!rawItems || rawItems.length === 0) {
    return {
      cart_id: cart.id,
      items: [],
      subtotal: 0,
      discount_amount: 0,
      tax_amount: 0,
      total_amount: 0,
      coupon_code: null,
      item_count: 0,
    };
  }

  try {
    const totals = await calculateOrderTotals({
      rawItems,
      couponCode: cart.coupon_code,
      userId,
    });

    const items = totals.lineItems.map((li, idx) => ({
      id: rawItems[idx]?.id,
      ...li,
    }));

    return {
      cart_id: cart.id,
      items,
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      tax_amount: totals.taxAmount,
      total_amount: totals.totalAmount,
      coupon_code: totals.coupon?.code || null,
      item_count: items.reduce((s, i) => s + i.quantity, 0),
    };
  } catch {
    // If a previously applied coupon expired, recalculate without coupon
    const totals = await calculateOrderTotals({ rawItems, couponCode: null, userId });
    return {
      cart_id: cart.id,
      items: totals.lineItems.map((li, idx) => ({ id: rawItems[idx]?.id, ...li })),
      subtotal: totals.subtotal,
      discount_amount: 0,
      tax_amount: totals.taxAmount,
      total_amount: totals.totalAmount,
      coupon_code: null,
      item_count: totals.lineItems.reduce((s, i) => s + i.quantity, 0),
    };
  }
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  const response = await buildCartResponse(cart, req.user?.id || null);
  return sendSuccess(res, response);
});

export const addToCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  const { product_id, variation_id = null, quantity = 1 } = req.body;

  // Check if item already exists in cart
  let existingQuery = supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('cart_id', cart.id)
    .eq('product_id', product_id);

  existingQuery = variation_id
    ? existingQuery.eq('variation_id', variation_id)
    : existingQuery.is('variation_id', null);

  const { data: existing } = await existingQuery.maybeSingle();

  if (existing) {
    await supabase
      .from('cart_items')
      .update({ quantity: Math.min(50, existing.quantity + quantity) })
      .eq('id', existing.id);
  } else {
    const { error } = await supabase.from('cart_items').insert({
      cart_id: cart.id,
      product_id,
      variation_id,
      quantity,
    });
    if (error) throw new AppError('Failed to add item to cart', 400);
  }

  const response = await buildCartResponse(cart, req.user?.id || null);
  return sendSuccess(res, response, 'Item added to cart');
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  const { itemId } = req.params;
  const quantity = parseInt(req.body.quantity, 10);

  if (!quantity || quantity <= 0) {
    await supabase.from('cart_items').delete().eq('id', itemId).eq('cart_id', cart.id);
  } else {
    await supabase
      .from('cart_items')
      .update({ quantity: Math.min(50, quantity) })
      .eq('id', itemId)
      .eq('cart_id', cart.id);
  }

  const response = await buildCartResponse(cart, req.user?.id || null);
  return sendSuccess(res, response, 'Cart updated');
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  await supabase.from('cart_items').delete().eq('id', req.params.itemId).eq('cart_id', cart.id);
  const response = await buildCartResponse(cart, req.user?.id || null);
  return sendSuccess(res, response, 'Item removed from cart');
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req);
  await supabase.from('cart_items').delete().eq('cart_id', cart.id);
  await supabase.from('carts').update({ coupon_code: null }).eq('id', cart.id);
  return sendSuccess(res, { items: [], subtotal: 0, total_amount: 0, item_count: 0 }, 'Cart cleared');
});

// ==================== WISHLIST ====================

export const getWishlist = asyncHandler(async (req, res) => {
  let { data: wl } = await supabase
    .from('wishlists')
    .select('id')
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (!wl) {
    return sendSuccess(res, []);
  }

  const { data: items, error } = await supabase
    .from('wishlist_items')
    .select(`
      id, created_at,
      product:products(id, title, slug, regular_price, sale_price, thumbnail_url, stock_status, product_type, rating_avg)
    `)
    .eq('wishlist_id', wl.id)
    .order('created_at', { ascending: false });

  if (error) throw new AppError('Failed to fetch wishlist', 500);
  return sendSuccess(res, items || []);
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { product_id } = req.body;
  if (!product_id) throw new AppError('product_id is required', 400);

  let { data: wl } = await supabase
    .from('wishlists')
    .select('id')
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (!wl) {
    const { data: created } = await supabase
      .from('wishlists')
      .insert({ user_id: req.user.id })
      .select('id')
      .single();
    wl = created;
  }

  const { data: existing } = await supabase
    .from('wishlist_items')
    .select('id')
    .eq('wishlist_id', wl.id)
    .eq('product_id', product_id)
    .maybeSingle();

  if (existing) {
    await supabase.from('wishlist_items').delete().eq('id', existing.id);
    return sendSuccess(res, { saved: false }, 'Removed from wishlist');
  }

  await supabase.from('wishlist_items').insert({ wishlist_id: wl.id, product_id });
  return sendSuccess(res, { saved: true }, 'Added to wishlist', 201);
});
