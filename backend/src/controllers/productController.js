import supabase from '../config/supabase.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { getPagination, sendSuccess, slugify } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

// ==================== CATEGORIES ====================

export const listCategories = asyncHandler(async (req, res) => {
  const includeHidden = req.query.all === 'true' && req.user?.isAdmin;
  let query = supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (!includeHidden) {
    query = query.eq('is_visible', true);
  }

  const [{ data, error }, { data: pubLinks }] = await Promise.all([
    query,
    supabase
      .from('product_categories')
      .select('category_id, product_id, product:products!inner(id, status)')
      .eq('product.status', 'published'),
  ]);
  if (error) throw new AppError('Failed to fetch categories', 500);

  const countMap = new Map();
  const uniquePubProducts = new Set();
  for (const row of pubLinks || []) {
    if (!row.category_id || !row.product_id) continue;
    uniquePubProducts.add(row.product_id);
    countMap.set(row.category_id, (countMap.get(row.category_id) || 0) + 1);
  }

  const formatted = (data || []).map((c) => ({
    ...c,
    product_count: countMap.get(c.id) || 0,
  }));

  return sendSuccess(res, formatted, 'Categories fetched', 200, {
    totalPublishedProducts: uniquePubProducts.size,
  });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) throw new AppError('Category not found', 404);
  return sendSuccess(res, data);
});

export const createCategory = asyncHandler(async (req, res) => {
  const payload = { ...req.body, slug: req.body.slug || slugify(req.body.name) };
  const { data, error } = await supabase.from('categories').insert(payload).select('*').single();
  if (error) throw new AppError(error.message || 'Failed to create category', 400);

  await logAudit({ req, action: 'category.create', entityType: 'category', entityId: data.id, details: { name: data.name } });
  return sendSuccess(res, data, 'Category created', 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('categories')
    .update(req.body)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError(error.message || 'Failed to update category', 400);

  await logAudit({ req, action: 'category.update', entityType: 'category', entityId: id });
  return sendSuccess(res, data, 'Category updated');
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new AppError('Failed to delete category', 400);

  await logAudit({ req, action: 'category.delete', entityType: 'category', entityId: id });
  return sendSuccess(res, null, 'Category deleted');
});

// ==================== PRODUCTS ====================

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, from, to } = getPagination(req.query);
  const {
    search,
    category,
    type,
    stock,
    minPrice,
    maxPrice,
    featured,
    trending,
    bestseller,
    discounted,
    sort = 'newest',
    status,
  } = req.query;

  const isAdminQuery = req.user?.isAdmin && req.query.admin === 'true';

  // If filtering by category slug, resolve product IDs first
  let categoryProductIds = null;
  if (category) {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', category)
      .maybeSingle();

    if (!cat) {
      return sendSuccess(res, [], 'Success', 200, { page, limit, total: 0, totalPages: 0 });
    }
    const { data: links } = await supabase
      .from('product_categories')
      .select('product_id')
      .eq('category_id', cat.id);
    categoryProductIds = (links || []).map((l) => l.product_id);
    if (categoryProductIds.length === 0) {
      return sendSuccess(res, [], 'Success', 200, { page, limit, total: 0, totalPages: 0 });
    }
  }

  let query = supabase
    .from('products')
    .select(
      `
      *,
      product_categories(category:categories(id, name, slug)),
      product_variations(id, name, regular_price, sale_price, duration_days, stock_status, is_default)
    `,
      { count: 'exact' }
    );

  if (!isAdminQuery) {
    query = query.eq('status', 'published');
  } else if (status) {
    query = query.eq('status', status);
  }

  if (categoryProductIds) query = query.in('id', categoryProductIds);
  if (search) query = query.or(`title.ilike.%${search}%,short_description.ilike.%${search}%`);
  if (type) query = query.eq('product_type', type);
  if (stock) query = query.eq('stock_status', stock);
  if (featured === 'true') query = query.eq('is_featured', true);
  if (trending === 'true') query = query.eq('is_trending', true);
  if (bestseller === 'true') query = query.eq('is_bestseller', true);
  if (discounted === 'true') query = query.not('sale_price', 'is', null);
  if (minPrice) query = query.gte('regular_price', Number(minPrice));
  if (maxPrice) query = query.lte('regular_price', Number(maxPrice));

  switch (sort) {
    case 'price_asc':
      query = query.order('sale_price', { ascending: true, nullsFirst: false }).order('regular_price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('regular_price', { ascending: false });
      break;
    case 'popular':
    case 'bestseller':
      query = query.order('sales_count', { ascending: false });
      break;
    case 'rating':
      query = query.order('rating_avg', { ascending: false });
      break;
    default:
      query = query.order('created_at', { ascending: false });
  }

  query = query.range(from, to);

  const { data, count, error } = await query;
  if (error) throw new AppError('Failed to fetch products', 500);

  const products = (data || []).map((p) => {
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

  return sendSuccess(res, products, 'Products fetched', 200, {
    page,
    limit,
    total: count || 0,
    totalPages: Math.ceil((count || 0) / limit),
  });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);

  let query = supabase.from('products').select(`
    *,
    product_categories(category:categories(id, name, slug)),
    product_images(id, image_url, alt_text, sort_order, is_primary),
    product_variations(id, name, sku, regular_price, sale_price, duration_days, stock_status, is_default, sort_order),
    product_reviews(id, author_name, rating, title, comment, is_verified_purchase, created_at)
  `);

  query = isUuid ? query.eq('id', slug) : query.eq('slug', slug);

  const { data: product, error } = await query.maybeSingle();
  if (error || !product) throw new AppError('Product not found', 404);
  if (product.status !== 'published' && !req.user?.isAdmin) {
    throw new AppError('Product not found', 404);
  }

  const categories = (product.product_categories || []).map((pc) => pc.category).filter(Boolean);

  // Fetch related products in same category
  let related = [];
  if (categories.length > 0) {
    const { data: relLinks } = await supabase
      .from('product_categories')
      .select('product_id')
      .eq('category_id', categories[0].id)
      .neq('product_id', product.id)
      .limit(8);

    const relIds = (relLinks || []).map((r) => r.product_id);
    if (relIds.length > 0) {
      const { data: relProds } = await supabase
        .from('products')
        .select('id, title, slug, regular_price, sale_price, thumbnail_url, stock_status, rating_avg, product_type, product_variations(regular_price, sale_price)')
        .in('id', relIds)
        .eq('status', 'published')
        .limit(4);
      related = relProds || [];
    }
  }

  return sendSuccess(res, {
    ...product,
    categories,
    related_products: related,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { category_ids, variations, ...productData } = req.body;
  productData.slug = productData.slug || slugify(productData.title);
  productData.created_by = req.user.id;

  const { data: product, error } = await supabase
    .from('products')
    .insert(productData)
    .select('*')
    .single();

  if (error) throw new AppError(error.message || 'Failed to create product', 400);

  if (Array.isArray(category_ids) && category_ids.length > 0) {
    await supabase
      .from('product_categories')
      .insert(category_ids.map((cid) => ({ product_id: product.id, category_id: cid })));
  }

  if (Array.isArray(variations) && variations.length > 0) {
    await supabase.from('product_variations').insert(
      variations.map((v, idx) => ({
        product_id: product.id,
        name: v.name,
        sku: v.sku || null,
        regular_price: v.regular_price,
        sale_price: v.sale_price ?? null,
        duration_days: v.duration_days ?? null,
        stock_status: v.stock_status || 'in_stock',
        is_default: Boolean(v.is_default),
        sort_order: idx + 1,
      }))
    );
  }

  await logAudit({ req, action: 'product.create', entityType: 'product', entityId: product.id, details: { title: product.title } });
  return sendSuccess(res, product, 'Product created successfully', 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { category_ids, variations, ...productData } = req.body;

  const { data: product, error } = await supabase
    .from('products')
    .update(productData)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError(error.message || 'Failed to update product', 400);

  if (Array.isArray(category_ids)) {
    await supabase.from('product_categories').delete().eq('product_id', id);
    if (category_ids.length > 0) {
      await supabase
        .from('product_categories')
        .insert(category_ids.map((cid) => ({ product_id: id, category_id: cid })));
    }
  }

  if (Array.isArray(variations)) {
    await supabase.from('product_variations').delete().eq('product_id', id);
    if (variations.length > 0) {
      await supabase.from('product_variations').insert(
        variations.map((v, idx) => ({
          product_id: id,
          name: v.name,
          sku: v.sku || null,
          regular_price: v.regular_price,
          sale_price: v.sale_price ?? null,
          duration_days: v.duration_days ?? null,
          stock_status: v.stock_status || 'in_stock',
          is_default: Boolean(v.is_default),
          sort_order: idx + 1,
        }))
      );
    }
  }

  await logAudit({ req, action: 'product.update', entityType: 'product', entityId: id });
  return sendSuccess(res, product, 'Product updated successfully');
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw new AppError('Failed to delete product', 400);

  await logAudit({ req, action: 'product.delete', entityType: 'product', entityId: id });
  return sendSuccess(res, null, 'Product deleted successfully');
});

export const createProductReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const payload = {
    product_id: id,
    user_id: req.user?.id || null,
    author_name: req.body.author_name,
    author_email: req.body.author_email || req.user?.email || '',
    rating: req.body.rating,
    title: req.body.title || '',
    comment: req.body.comment,
    is_verified_purchase: false,
    is_approved: true,
  };

  if (req.user?.id) {
    const { data: bought } = await supabase
      .from('orders')
      .select('id, order_items!inner(product_id)')
      .eq('user_id', req.user.id)
      .eq('payment_status', 'paid')
      .eq('order_items.product_id', id)
      .limit(1);
    if (bought && bought.length > 0) payload.is_verified_purchase = true;
  }

  const { data: review, error } = await supabase
    .from('product_reviews')
    .insert(payload)
    .select('*')
    .single();

  if (error) throw new AppError('Failed to submit review', 400);

  // Recalculate product rating_avg & review_count
  const { data: allReviews } = await supabase
    .from('product_reviews')
    .select('rating')
    .eq('product_id', id)
    .eq('is_approved', true);

  if (allReviews && allReviews.length > 0) {
    const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
    await supabase
      .from('products')
      .update({ rating_avg: Number(avg.toFixed(2)), review_count: allReviews.length })
      .eq('id', id);
  }

  return sendSuccess(res, review, 'Review submitted successfully', 201);
});
