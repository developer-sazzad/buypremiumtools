import { z } from 'zod';

export const profileUpdateSchema = z.object({
  full_name: z.string().min(1).max(120).optional(),
  phone: z.string().max(30).optional(),
  avatar_url: z.string().url().or(z.literal('')).optional(),
  billing_address: z.record(z.any()).optional(),
});

export const categorySchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(140).optional(),
  description: z.string().max(1000).optional().default(''),
  icon: z.string().max(60).optional().default('Package'),
  image_url: z.string().optional().default(''),
  parent_id: z.string().uuid().nullable().optional(),
  is_visible: z.boolean().optional().default(true),
  is_featured: z.boolean().optional().default(false),
  sort_order: z.coerce.number().int().optional().default(0),
  seo_title: z.string().max(160).optional().default(''),
  seo_description: z.string().max(320).optional().default(''),
});

export const productSchema = z.object({
  title: z.string().min(2).max(200),
  slug: z.string().min(2).max(220).optional(),
  short_description: z.string().max(500).optional().default(''),
  description: z.string().optional().default(''),
  product_type: z
    .enum(['downloadable', 'subscription', 'license_key', 'manual_digital', 'variable'])
    .default('downloadable'),
  regular_price: z.coerce.number().min(0),
  sale_price: z.coerce.number().min(0).nullable().optional(),
  currency: z.string().max(10).optional().default('BDT'),
  sku: z.string().max(80).nullable().optional(),
  stock_status: z.enum(['in_stock', 'out_of_stock', 'limited']).optional().default('in_stock'),
  stock_quantity: z.coerce.number().int().nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional().default('published'),
  is_featured: z.boolean().optional().default(false),
  is_trending: z.boolean().optional().default(false),
  is_bestseller: z.boolean().optional().default(false),
  thumbnail_url: z.string().optional().default(''),
  delivery_method: z
    .enum(['instant_download', 'license_auto', 'manual_fulfillment', 'subscription_manual', 'api_fulfillment'])
    .optional()
    .default('instant_download'),
  delivery_time_text: z.string().max(120).optional().default('Instant – 3 Working Hours'),
  warranty_text: z.string().max(160).optional().default('100% Replacement Guarantee'),
  activation_instructions: z.string().optional().default(''),
  subscription_duration_days: z.coerce.number().int().positive().nullable().optional(),
  download_limit: z.coerce.number().int().positive().nullable().optional().default(5),
  download_expiry_days: z.coerce.number().int().positive().nullable().optional().default(365),
  features: z.array(z.string()).optional().default([]),
  specifications: z.array(z.object({ label: z.string(), value: z.string() })).optional().default([]),
  highlights: z.array(z.object({ tone: z.string(), title: z.string(), text: z.string() })).optional().default([]),
  faqs: z.array(z.object({ q: z.string(), a: z.string() })).optional().default([]),
  category_ids: z.array(z.string().uuid()).optional(),
  variations: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        name: z.string().min(1),
        sku: z.string().optional().nullable(),
        regular_price: z.coerce.number().min(0),
        sale_price: z.coerce.number().min(0).nullable().optional(),
        duration_days: z.coerce.number().int().positive().nullable().optional(),
        stock_status: z.enum(['in_stock', 'out_of_stock']).optional().default('in_stock'),
        is_default: z.boolean().optional().default(false),
      })
    )
    .optional(),
  seo_title: z.string().max(160).optional().default(''),
  seo_description: z.string().max(320).optional().default(''),
});

export const cartAddSchema = z.object({
  product_id: z.string().uuid(),
  variation_id: z.string().uuid().nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
});

export const checkoutSchema = z.object({
  customer_name: z.string().min(2).max(120),
  customer_email: z.string().email(),
  customer_phone: z.string().min(6).max(30),
  billing_address: z.record(z.any()).optional().default({}),
  payment_method: z.string().min(2).max(50).default('bkash'),
  coupon_code: z.string().max(50).nullable().optional(),
  customer_note: z.string().max(1000).optional().default(''),
  payer_details: z.record(z.any()).optional().default({}),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        variation_id: z.string().uuid().nullable().optional(),
        quantity: z.coerce.number().int().min(1).max(50).default(1),
      })
    )
    .optional(),
});

export const reviewSchema = z.object({
  author_name: z.string().min(2).max(100),
  author_email: z.string().email().optional().or(z.literal('')),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(150).optional().default(''),
  comment: z.string().min(5).max(2000),
});

export const couponSchema = z.object({
  code: z.string().min(2).max(50),
  description: z.string().max(300).optional().default(''),
  discount_type: z.enum(['percentage', 'fixed']),
  discount_value: z.coerce.number().positive(),
  min_order_amount: z.coerce.number().min(0).optional().default(0),
  max_discount_amount: z.coerce.number().positive().nullable().optional(),
  usage_limit: z.coerce.number().int().positive().nullable().optional(),
  usage_per_user: z.coerce.number().int().positive().optional().default(1),
  applicable_product_ids: z.array(z.string().uuid()).optional().default([]),
  applicable_category_ids: z.array(z.string().uuid()).optional().default([]),
  starts_at: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const ticketSchema = z.object({
  subject: z.string().min(3).max(200),
  category: z.string().max(60).optional().default('general'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  order_id: z.string().uuid().nullable().optional(),
  message: z.string().min(5).max(4000),
});

export const blogPostSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z.string().min(2).max(220).optional(),
  excerpt: z.string().max(500).optional().default(''),
  content: z.string().min(10),
  cover_image: z.string().optional().default(''),
  category: z.string().max(80).optional().default('Guides'),
  tags: z.array(z.string()).optional().default([]),
  author_name: z.string().max(100).optional().default('BuyPremiumTools Editorial'),
  status: z.enum(['draft', 'published']).optional().default('published'),
  seo_title: z.string().max(160).optional().default(''),
  seo_description: z.string().max(320).optional().default(''),
});
