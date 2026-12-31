-- ============================================================================
-- BuyPremiumTools - Digital Products E-commerce Platform
-- Migration 001: Complete Core Relational Schema
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Helper function for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. USERS, PROFILES & RBAC (AUTHORIZATION)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  billing_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_firebase_uid ON public.profiles(firebase_uid);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

CREATE TABLE IF NOT EXISTS public.admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  module TEXT NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);

-- ============================================================================
-- 2. CATEGORIES & PRODUCTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  icon TEXT DEFAULT 'Package',
  image_url TEXT DEFAULT '',
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_sort ON public.categories(sort_order);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT DEFAULT '',
  description TEXT DEFAULT '',
  product_type TEXT NOT NULL DEFAULT 'downloadable'
    CHECK (product_type IN ('downloadable', 'subscription', 'license_key', 'manual_digital', 'variable')),
  regular_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (regular_price >= 0),
  sale_price NUMERIC(12, 2) CHECK (sale_price IS NULL OR sale_price >= 0),
  currency TEXT NOT NULL DEFAULT 'BDT',
  sku TEXT UNIQUE,
  stock_status TEXT NOT NULL DEFAULT 'in_stock' CHECK (stock_status IN ('in_stock', 'out_of_stock', 'limited')),
  stock_quantity INTEGER,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_trending BOOLEAN NOT NULL DEFAULT FALSE,
  is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  thumbnail_url TEXT DEFAULT '',
  delivery_method TEXT NOT NULL DEFAULT 'instant_download'
    CHECK (delivery_method IN ('instant_download', 'license_auto', 'manual_fulfillment', 'subscription_manual', 'api_fulfillment')),
  delivery_time_text TEXT DEFAULT 'Instant â€“ 3 Working Hours',
  warranty_text TEXT DEFAULT '100% Replacement Guarantee',
  activation_instructions TEXT DEFAULT '',
  subscription_duration_days INTEGER,
  download_limit INTEGER DEFAULT 5,
  download_expiry_days INTEGER DEFAULT 365,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  specifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 5.00,
  review_count INTEGER NOT NULL DEFAULT 0,
  sales_count INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_type ON public.products(product_type);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_title_trgm ON public.products USING gin (title gin_trgm_ops);

CREATE TABLE IF NOT EXISTS public.product_categories (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_product_categories_cat ON public.product_categories(category_id);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id);

CREATE TABLE IF NOT EXISTS public.product_variations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sku TEXT,
  regular_price NUMERIC(12, 2) NOT NULL CHECK (regular_price >= 0),
  sale_price NUMERIC(12, 2) CHECK (sale_price IS NULL OR sale_price >= 0),
  duration_days INTEGER,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  stock_status TEXT NOT NULL DEFAULT 'in_stock' CHECK (stock_status IN ('in_stock', 'out_of_stock')),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_variations_product ON public.product_variations(product_id);

CREATE TABLE IF NOT EXISTS public.product_attributes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  value TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.product_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variation_id UUID REFERENCES public.product_variations(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  storage_bucket TEXT NOT NULL DEFAULT 'digital-products',
  storage_path TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  mime_type TEXT DEFAULT 'application/zip',
  version TEXT DEFAULT '1.0.0',
  changelog TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_assets_product ON public.product_assets(product_id);

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_email TEXT DEFAULT '',
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT DEFAULT '',
  comment TEXT NOT NULL,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product ON public.product_reviews(product_id);

-- ============================================================================
-- 3. SHOPPING CART & WISHLIST
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id TEXT UNIQUE,
  coupon_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variation_id UUID REFERENCES public.product_variations(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_unique
  ON public.cart_items(cart_id, product_id, COALESCE(variation_id, '00000000-0000-0000-0000-000000000000'::uuid));

CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id UUID NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (wishlist_id, product_id)
);

-- ============================================================================
-- 4. COUPONS, ORDERS, PAYMENTS & REFUNDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  max_discount_amount NUMERIC(12, 2),
  usage_limit INTEGER,
  usage_per_user INTEGER DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  applicable_product_ids UUID[] DEFAULT '{}',
  applicable_category_ids UUID[] DEFAULT '{}',
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT DEFAULT '',
  billing_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  currency TEXT NOT NULL DEFAULT 'BDT',
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'cancelled', 'refunded', 'failed')),
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  payment_method TEXT NOT NULL DEFAULT 'sslcommerz',
  fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled'
    CHECK (fulfillment_status IN ('unfulfilled', 'partially_fulfilled', 'fulfilled', 'revoked')),
  customer_note TEXT DEFAULT '',
  admin_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  paid_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(created_at DESC);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variation_id UUID REFERENCES public.product_variations(id) ON DELETE SET NULL,
  product_title TEXT NOT NULL,
  variation_name TEXT DEFAULT '',
  product_type TEXT NOT NULL,
  delivery_method TEXT NOT NULL DEFAULT 'instant_download',
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0),
  fulfillment_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

CREATE TABLE IF NOT EXISTS public.coupon_usages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  discount_applied NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (coupon_id, order_id)
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  gateway TEXT NOT NULL CHECK (gateway IN ('sslcommerz', 'bkash', 'nagad', 'bank_transfer', 'manual')),
  transaction_id TEXT NOT NULL UNIQUE,
  gateway_reference TEXT DEFAULT '',
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'BDT',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'successful', 'failed', 'cancelled', 'refunded')),
  is_sandbox BOOLEAN NOT NULL DEFAULT TRUE,
  payer_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  gateway_response JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_txn ON public.payments(transaction_id);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'processed', 'rejected')),
  processed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. DIGITAL DELIVERY, DOWNLOADS & LICENSES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.product_assets(id) ON DELETE CASCADE,
  download_count INTEGER NOT NULL DEFAULT 0,
  download_limit INTEGER DEFAULT 5,
  expires_at TIMESTAMPTZ,
  is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoked_reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, asset_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_downloads_user ON public.downloads(user_id);

CREATE TABLE IF NOT EXISTS public.download_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  download_id UUID NOT NULL REFERENCES public.downloads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ip_address TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.delivery_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  delivery_type TEXT NOT NULL CHECK (delivery_type IN ('download', 'license', 'subscription', 'manual')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'revoked', 'failed')),
  delivery_notes TEXT DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  delivered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_records_order ON public.delivery_records(order_id);

CREATE TABLE IF NOT EXISTS public.license_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variation_id UUID REFERENCES public.product_variations(id) ON DELETE SET NULL,
  license_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'assigned', 'revoked', 'expired')),
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  activation_limit INTEGER NOT NULL DEFAULT 1,
  activation_count INTEGER NOT NULL DEFAULT 0,
  assigned_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_license_keys_product_status ON public.license_keys(product_id, status);
CREATE INDEX IF NOT EXISTS idx_license_keys_user ON public.license_keys(assigned_user_id);

CREATE TABLE IF NOT EXISTS public.license_activations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_key_id UUID NOT NULL REFERENCES public.license_keys(id) ON DELETE CASCADE,
  domain_or_device TEXT NOT NULL,
  ip_address TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMPTZ
);

-- ============================================================================
-- 6. SUBSCRIPTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  plan_name TEXT NOT NULL DEFAULT 'Standard Plan',
  status TEXT NOT NULL DEFAULT 'pending_activation'
    CHECK (status IN ('pending_activation', 'active', 'expired', 'suspended', 'cancelled')),
  fulfillment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (fulfillment_status IN ('pending', 'fulfilled', 'failed')),
  activation_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  auto_renew BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

CREATE TABLE IF NOT EXISTS public.subscription_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  description TEXT DEFAULT '',
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. SUPPORT TICKETS & NOTIFICATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'awaiting_reply', 'resolved', 'closed')),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON public.support_tickets(user_id);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_admin_reply BOOLEAN NOT NULL DEFAULT FALSE,
  message TEXT NOT NULL,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read);

-- ============================================================================
-- 8. CONTENT, CMS, SEO, NEWSLETTER & AUDIT LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  badge_text TEXT DEFAULT '',
  cta_text TEXT DEFAULT 'Shop Now',
  cta_link TEXT DEFAULT '/shop',
  image_url TEXT DEFAULT '',
  bg_gradient TEXT DEFAULT 'from-blue-600 to-indigo-700',
  placement TEXT NOT NULL DEFAULT 'hero_main'
    CHECK (placement IN ('hero_main', 'hero_top_right', 'hero_bottom_left', 'hero_bottom_right', 'promo_wide', 'promo_vertical')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  section_type TEXT NOT NULL DEFAULT 'product_grid',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name TEXT NOT NULL,
  author_role TEXT DEFAULT 'Verified Customer',
  avatar_url TEXT DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  content TEXT NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT DEFAULT '',
  content TEXT NOT NULL,
  cover_image TEXT DEFAULT '',
  category TEXT DEFAULT 'Guides',
  tags TEXT[] DEFAULT '{}',
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT DEFAULT 'BuyPremiumTools Editorial',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  published_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.website_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  group_name TEXT NOT NULL DEFAULT 'general',
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.seo_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT NOT NULL UNIQUE,
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT DEFAULT '',
  canonical_url TEXT DEFAULT '',
  og_title TEXT DEFAULT '',
  og_description TEXT DEFAULT '',
  og_image TEXT DEFAULT '',
  robots TEXT DEFAULT 'index, follow',
  structured_data JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- ============================================================================
-- TRIGGERS FOR updated_at
-- ============================================================================
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'admin_roles', 'categories', 'products', 'product_variations',
    'product_assets', 'product_reviews', 'carts', 'cart_items', 'coupons',
    'orders', 'payments', 'downloads', 'delivery_records', 'license_keys',
    'subscription_plans', 'subscriptions', 'support_tickets', 'banners',
    'homepage_sections', 'faqs', 'blog_posts', 'website_settings', 'seo_metadata'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
  END LOOP;
END $$;


-- ============================================================================
-- BuyPremiumTools - Migration 002: Row Level Security (RLS) & Storage Buckets
-- ============================================================================
-- Architecture Note:
-- Authentication is handled by Firebase Auth; all protected API calls go
-- through the Express backend using Supabase's service_role key (which
-- bypasses RLS after verifying Firebase ID tokens & RBAC permissions).
-- Enabling RLS on all tables ensures that even if the anon key is ever
-- exposed, direct client access is strictly locked down to safe public reads.

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'admin_roles', 'permissions', 'role_permissions', 'user_roles',
    'categories', 'products', 'product_categories', 'product_images',
    'product_variations', 'product_attributes', 'product_assets', 'product_reviews',
    'carts', 'cart_items', 'wishlists', 'wishlist_items',
    'coupons', 'coupon_usages', 'orders', 'order_items',
    'payments', 'payment_events', 'refunds',
    'downloads', 'download_logs', 'delivery_records',
    'license_keys', 'license_activations',
    'subscription_plans', 'subscriptions', 'subscription_events',
    'support_tickets', 'support_messages', 'notifications',
    'banners', 'homepage_sections', 'testimonials', 'faqs', 'blog_posts',
    'newsletter_subscribers', 'contact_messages',
    'website_settings', 'seo_metadata', 'audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

-- Safe Public Read Policies (Catalog & Public CMS only; zero PII or private assets)
DROP POLICY IF EXISTS "Public read published products" ON public.products;
CREATE POLICY "Public read published products"
  ON public.products FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Public read visible categories" ON public.categories;
CREATE POLICY "Public read visible categories"
  ON public.categories FOR SELECT
  USING (is_visible = TRUE);

DROP POLICY IF EXISTS "Public read product categories" ON public.product_categories;
CREATE POLICY "Public read product categories"
  ON public.product_categories FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Public read product images" ON public.product_images;
CREATE POLICY "Public read product images"
  ON public.product_images FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Public read product variations" ON public.product_variations;
CREATE POLICY "Public read product variations"
  ON public.product_variations FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Public read approved reviews" ON public.product_reviews;
CREATE POLICY "Public read approved reviews"
  ON public.product_reviews FOR SELECT
  USING (is_approved = TRUE);

DROP POLICY IF EXISTS "Public read active banners" ON public.banners;
CREATE POLICY "Public read active banners"
  ON public.banners FOR SELECT
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read visible homepage sections" ON public.homepage_sections;
CREATE POLICY "Public read visible homepage sections"
  ON public.homepage_sections FOR SELECT
  USING (is_visible = TRUE);

DROP POLICY IF EXISTS "Public read featured testimonials" ON public.testimonials;
CREATE POLICY "Public read featured testimonials"
  ON public.testimonials FOR SELECT
  USING (is_featured = TRUE);

DROP POLICY IF EXISTS "Public read visible faqs" ON public.faqs;
CREATE POLICY "Public read visible faqs"
  ON public.faqs FOR SELECT
  USING (is_visible = TRUE);

DROP POLICY IF EXISTS "Public read published blog posts" ON public.blog_posts;
CREATE POLICY "Public read published blog posts"
  ON public.blog_posts FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Public read public website settings" ON public.website_settings;
CREATE POLICY "Public read public website settings"
  ON public.website_settings FOR SELECT
  USING (is_public = TRUE);

DROP POLICY IF EXISTS "Public read seo metadata" ON public.seo_metadata;
CREATE POLICY "Public read seo metadata"
  ON public.seo_metadata FOR SELECT
  USING (TRUE);

-- NOTE: All sensitive tables (profiles, orders, payments, downloads, product_assets,
-- license_keys, subscriptions, support_tickets, audit_logs, etc.) intentionally have
-- NO anon/public policies. They are exclusively accessed via the Express Backend
-- using the server-side Supabase service_role key after Firebase token verification.

-- ============================================================================
-- SUPABASE STORAGE BUCKETS
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'public-assets',
    'public-assets',
    TRUE,
    10485760, -- 10 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif']
  ),
  (
    'digital-products',
    'digital-products',
    FALSE, -- STRICTLY PRIVATE: served only via backend-generated signed URLs
    524288000, -- 500 MB
    ARRAY['application/zip', 'application/x-zip-compressed', 'application/pdf', 'application/octet-stream', 'text/plain']
  )
ON CONFLICT (id) DO NOTHING;

-- Allow public read on public-assets bucket only
DROP POLICY IF EXISTS "Public read public-assets" ON storage.objects;
CREATE POLICY "Public read public-assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'public-assets');


-- ============================================================================
-- BuyPremiumTools - Seed Data (001_seed_data.sql)
-- Realistic Digital Products, Categories, Variations, Plans, Coupons, CMS, SEO
-- ============================================================================

-- 1. Roles & Permissions
INSERT INTO public.admin_roles (name, slug, description, is_system) VALUES
  ('Super Admin', 'super_admin', 'Full unrestricted access to all platform settings, roles, orders, and products', TRUE),
  ('Store Manager', 'store_manager', 'Manage products, categories, orders, deliveries, coupons, and homepage content', TRUE),
  ('Support Agent', 'support_agent', 'View orders and manage customer support tickets and manual fulfillment', TRUE),
  ('Customer', 'customer', 'Standard marketplace customer', TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.permissions (code, name, module) VALUES
  ('admin.overview', 'View Admin Overview & Analytics', 'analytics'),
  ('products.manage', 'Create, Edit & Delete Products', 'products'),
  ('categories.manage', 'Manage Categories', 'categories'),
  ('orders.manage', 'View & Update Orders', 'orders'),
  ('payments.manage', 'Verify Payments & Process Refunds', 'payments'),
  ('deliveries.manage', 'Upload Digital Files & Fulfill Orders', 'deliveries'),
  ('subscriptions.manage', 'Manage Customer Subscriptions', 'subscriptions'),
  ('licenses.manage', 'Manage & Assign License Keys', 'licenses'),
  ('customers.manage', 'Manage Customers', 'customers'),
  ('coupons.manage', 'Manage Coupons', 'coupons'),
  ('support.manage', 'Manage Support Tickets', 'support'),
  ('content.manage', 'Manage Homepage, Blog, Testimonials & FAQs', 'content'),
  ('seo.manage', 'Manage SEO Metadata', 'seo'),
  ('reports.view', 'View Sales & Revenue Reports', 'reports'),
  ('settings.manage', 'Manage Website & Gateway Settings', 'settings'),
  ('roles.manage', 'Manage Admin Roles & Audit Logs', 'roles')
ON CONFLICT (code) DO NOTHING;

-- Assign all permissions to super_admin
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.admin_roles r
CROSS JOIN public.permissions p
WHERE r.slug = 'super_admin'
ON CONFLICT DO NOTHING;

-- Assign store_manager permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.admin_roles r
JOIN public.permissions p ON p.code IN (
  'admin.overview', 'products.manage', 'categories.manage', 'orders.manage',
  'deliveries.manage', 'subscriptions.manage', 'licenses.manage', 'coupons.manage',
  'content.manage', 'seo.manage', 'reports.view'
)
WHERE r.slug = 'store_manager'
ON CONFLICT DO NOTHING;

-- Assign support_agent permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.admin_roles r
JOIN public.permissions p ON p.code IN (
  'admin.overview', 'orders.manage', 'deliveries.manage', 'subscriptions.manage',
  'customers.manage', 'support.manage'
)
WHERE r.slug = 'support_agent'
ON CONFLICT DO NOTHING;

-- 2. Categories
INSERT INTO public.categories (name, slug, description, icon, image_url, is_visible, is_featured, sort_order, seo_title, seo_description) VALUES
  ('AI Tools & Subscriptions', 'ai-tools', 'Gemini Pro, ChatGPT Plus, Claude Pro, Cursor Pro and top AI productivity subscriptions.', 'Sparkles', 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&q=80', TRUE, TRUE, 1, 'AI Tools & Subscriptions | BuyPremiumTools', 'Buy genuine Gemini Pro, Claude Pro, and AI productivity subscriptions with fast activation.'),
  ('WordPress Themes', 'wordpress-themes', 'Fast, SEO-ready premium WordPress themes for agencies, blogs, and WooCommerce stores.', 'Layout', 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=400&q=80', TRUE, TRUE, 2, 'Premium WordPress Themes | BuyPremiumTools', 'Download original licensed WordPress themes with regular updates and documentation.'),
  ('WordPress Plugins', 'wordpress-plugins', 'Essential WordPress plugins for page building, SEO, caching, security, and e-commerce.', 'Plug', 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=400&q=80', TRUE, TRUE, 3, 'Premium WordPress Plugins | BuyPremiumTools', 'Supercharge your WordPress websites with authorized premium plugins.'),
  ('Software Licenses', 'software-licenses', 'Authentic activation keys for Windows, Microsoft 365, antivirus, and developer utilities.', 'KeyRound', 'https://images.unsplash.com/photo-1633419461186-7d40a38105ec?w=400&q=80', TRUE, TRUE, 4, 'Original Software License Keys | BuyPremiumTools', 'Instant delivery of verified software license keys with replacement warranty.'),
  ('Design & Creative', 'design-creative', 'Adobe Creative Cloud, Figma Pro, Canva Pro, CapCut Pro, and UI kits for creators.', 'Palette', 'https://images.unsplash.com/photo-1626785774573-4b799315345d?w=400&q=80', TRUE, TRUE, 5, 'Design & Creative Tools | BuyPremiumTools', 'Affordable creative software subscriptions and design assets.'),
  ('Website Templates', 'website-templates', 'Production-ready Next.js, React, Tailwind CSS, and HTML5 SaaS & agency templates.', 'Code2', 'https://images.unsplash.com/photo-1547658719-da2b51169166?w=400&q=80', TRUE, TRUE, 6, 'Website Templates & UI Kits | BuyPremiumTools', 'Ship faster with clean, responsive website templates and starter kits.'),
  ('Cloud & Productivity', 'cloud-productivity', 'Google One, Microsoft 365, Notion Plus, and LinkedIn Premium business plans.', 'Cloud', 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&q=80', TRUE, TRUE, 7, 'Cloud & Productivity Tools | BuyPremiumTools', 'Boost team productivity with cloud storage and workspace subscriptions.')
ON CONFLICT (slug) DO NOTHING;

-- 3. Products (Diverse Types: Subscription, Downloadable, License Key, Variable, Manual Digital)
INSERT INTO public.products (
  title, slug, short_description, description, product_type,
  regular_price, sale_price, sku, stock_status, status,
  is_featured, is_trending, is_bestseller, thumbnail_url,
  delivery_method, delivery_time_text, warranty_text,
  activation_instructions, subscription_duration_days,
  features, specifications, highlights, faqs, rating_avg, review_count, sales_count,
  seo_title, seo_description
) VALUES
(
  'Google Gemini Pro AI Subscription (2TB Storage + Gemini Advanced)',
  'google-gemini-pro-ai-subscription',
  'Unlock Gemini Advanced models, 2TB Google One cloud storage, NotebookLM Plus, and Workspace AI integration.',
  'Supercharge your research, coding, writing, and workflow with Google Gemini Pro. Includes access to Google''s flagship Gemini reasoning models, deep research capabilities, 2TB Google One storage across Drive, Gmail, and Photos, plus seamless Gemini integration inside Google Docs, Sheets, and Gmail. Fulfilled securely via authorized manual activation on your own Google account â€” never share your password.',
  'subscription',
  3500.00, 1450.00, 'BPT-AI-GEMINI-01', 'in_stock', 'published',
  TRUE, TRUE, TRUE,
  'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
  'subscription_manual', '15 Mins â€“ 3 Working Hours', 'Full Subscription Period Warranty',
  'After checkout, our fulfillment team will send an official family/workspace invitation link to your email address. No password required.',
  30,
  '["Access to Gemini Advanced flagship models", "2TB Google One Cloud Storage included", "Gemini in Docs, Gmail, Slides & Sheets", "NotebookLM Plus with 5x higher limits", "Activated via official invite â€” no password needed", "Full duration support & replacement guarantee"]'::jsonb,
  '[{"label": "Product Type", "value": "AI Subscription"}, {"label": "Delivery Method", "value": "Official Invite / Manual Fulfillment"}, {"label": "Account Requirement", "value": "Personal Google Email (No Password Needed)"}, {"label": "Storage Included", "value": "2TB Google One"}, {"label": "Warranty", "value": "Full Duration Coverage"}]'::jsonb,
  '[{"tone": "blue", "title": "Official Personal Activation", "text": "Activated on your own Google email via authorized invitation. Zero password sharing."}, {"tone": "green", "title": "Fast Fulfillment", "text": "Delivered within 15 minutes to 3 working hours (10 AM â€“ 10 PM)."}, {"tone": "amber", "title": "Full Period Warranty", "text": "Protected with our 100% replacement & support guarantee."}]'::jsonb,
  '[{"q": "Do I need to share my Google password?", "a": "Never. We only need your Google email address to send the activation invite."}, {"q": "Does this include 2TB Google Drive storage?", "a": "Yes, 2TB Google One storage is included and completely private to your account."}, {"q": "Can I renew after expiration?", "a": "Yes, you can renew directly from your Customer Dashboard before expiry."}]'::jsonb,
  4.95, 128, 460,
  'Buy Google Gemini Pro AI Subscription | BuyPremiumTools',
  'Get Google Gemini Pro with 2TB storage and Gemini Advanced. Fast activation, no password sharing, full warranty.'
),
(
  'Claude Pro AI Subscription â€“ Coding & Deep Reasoning',
  'claude-pro-ai-subscription',
  'Extended usage limits, Projects, Artifacts, and priority access to Claude flagship coding models.',
  'Built for developers, analysts, and writers who need industry-leading coding accuracy and nuanced long-context reasoning. Includes priority access during peak hours, Claude Projects with large knowledge bases, and interactive Artifacts.',
  'subscription',
  3200.00, 2600.00, 'BPT-AI-CLAUDE-02', 'in_stock', 'published',
  TRUE, TRUE, TRUE,
  'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&q=80',
  'subscription_manual', '30 Mins â€“ 3 Working Hours', '30-Day Full Warranty',
  'Fulfilled via authorized team seat or legitimate billing activation. Details delivered directly in your Customer Dashboard.',
  30,
  '["Priority access to flagship Claude models", "5x higher message capacity vs free tier", "Projects & interactive Artifacts workspace", "Extended thinking for complex codebases"]'::jsonb,
  '[{"label": "Product Type", "value": "AI Subscription"}, {"label": "Duration", "value": "1 Month / 3 Months"}, {"label": "Platform", "value": "Web, Desktop & Mobile App"}]'::jsonb,
  '[{"tone": "blue", "title": "Developer Favorite", "text": "Top choice for React, Node.js, Python, and architecture work."}, {"tone": "green", "title": "Dashboard Delivery", "text": "Track status and activation details inside your Customer Portal."}]'::jsonb,
  '[{"q": "How fast is delivery?", "a": "Typically within 30 minutes to 3 working hours during business hours."}]'::jsonb,
  4.90, 84, 310,
  'Claude Pro AI Subscription | BuyPremiumTools',
  'Order Claude Pro AI subscription with full warranty and dedicated support.'
),
(
  'Cursor Pro AI Code Editor Subscription',
  'cursor-pro-ai-editor',
  'Unlimited tab completions, fast premium model requests, and multi-file AI agent editing.',
  'Accelerate software engineering with Cursor Pro. Built on VS Code with native AI agent workflows, codebase-wide indexing, and instant multi-file edits.',
  'subscription',
  2800.00, 2150.00, 'BPT-AI-CURSOR-03', 'in_stock', 'published',
  TRUE, TRUE, FALSE,
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&q=80',
  'subscription_manual', '1 â€“ 3 Working Hours', 'Full Period Support',
  'Activation instructions are posted to your Customer Dashboard Subscriptions tab once payment is verified.',
  30,
  '["Unlimited Tab Autocomplete", "500 Fast Premium AI requests/month", "Multi-file Agent & Composer", "Seamless VS Code extension import"]'::jsonb,
  '[{"label": "Platform", "value": "Windows, macOS, Linux"}, {"label": "Delivery", "value": "Manual Fulfillment"}]'::jsonb,
  '[{"tone": "blue", "title": "10x Coding Speed", "text": "Ideal for full-stack engineers and indie makers."}]'::jsonb,
  '[]'::jsonb,
  4.88, 62, 195,
  'Cursor Pro Subscription | BuyPremiumTools',
  'Buy Cursor Pro AI Code Editor subscription with fast delivery and support.'
),
(
  'Astra Agency Pro â€“ Multipurpose WordPress Theme Bundle',
  'astra-agency-pro-wordpress-theme',
  'Ultra-fast, lightweight WordPress theme with 250+ starter templates and full WooCommerce builder.',
  'Build lightning-fast WordPress sites that score 99+ on Core Web Vitals. Includes the complete authorized theme package, starter templates, header/footer builder, custom layouts, and clean documentation ZIP.',
  'downloadable',
  4500.00, 1290.00, 'BPT-WP-THEME-01', 'in_stock', 'published',
  TRUE, FALSE, TRUE,
  'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80',
  'instant_download', 'Instant Download after Payment', '1 Year Free Updates',
  'Go to Customer Dashboard -> My Downloads immediately after verified payment to download the ZIP package.',
  NULL,
  '["100% Clean, Verified Original ZIP File", "Sub-50KB frontend footprint for top SEO scores", "Full WooCommerce & Elementor compatibility", "250+ Ready-to-Import Starter Sites", "Instant signed download URL from Customer Portal"]'::jsonb,
  '[{"label": "File Format", "value": "ZIP Package (Theme + Docs)"}, {"label": "Version", "value": "4.8.2"}, {"label": "WordPress Compatibility", "value": "WP 6.4 â€“ 6.7+"}, {"label": "Download Limit", "value": "10 Downloads / 1 Year"}]'::jsonb,
  '[{"tone": "green", "title": "Instant Automated Download", "text": "Download link unlocks immediately upon verified payment."}]'::jsonb,
  '[{"q": "How do I install it?", "a": "Upload the downloaded ZIP file via WordPress Admin -> Appearance -> Themes -> Add New."}]'::jsonb,
  4.92, 54, 240,
  'Astra Agency Pro WordPress Theme | BuyPremiumTools',
  'Instant download of Astra Agency Pro WordPress theme bundle.'
),
(
  'RankBoost SEO Pro â€“ WordPress SEO & Schema Plugin',
  'rankboost-seo-pro-wordpress-plugin',
  'Automated JSON-LD schema generator, XML sitemaps, keyword rank tracker, and WooCommerce SEO.',
  'Rank higher on Google with zero bloat. Includes rich snippets for products, FAQs, articles, and local businesses, plus redirection manager and 404 monitor.',
  'downloadable',
  2900.00, 890.00, 'BPT-WP-PLUG-01', 'in_stock', 'published',
  TRUE, TRUE, FALSE,
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80',
  'instant_download', 'Instant Download after Payment', '1 Year Updates Included',
  'Download the plugin ZIP directly from your Customer Dashboard and upload via Plugins -> Add New.',
  NULL,
  '["20+ Built-in Schema Markup Types", "Automated XML & News Sitemaps", "WooCommerce Product SEO Optimizer", "Built-in Redirect Manager & 404 Monitor"]'::jsonb,
  '[{"label": "Version", "value": "3.4.1"}, {"label": "PHP Version", "value": "8.0+"}, {"label": "Delivery", "value": "Instant Private ZIP Download"}]'::jsonb,
  '[{"tone": "green", "title": "Instant Download", "text": "Available in My Downloads immediately after payment."}]'::jsonb,
  '[]'::jsonb,
  4.85, 39, 175,
  'RankBoost SEO Pro WordPress Plugin | BuyPremiumTools',
  'Download RankBoost SEO Pro WordPress plugin for schema markup and technical SEO.'
),
(
  'Windows 11 Pro Retail Activation License Key',
  'windows-11-pro-retail-license-key',
  'Genuine 25-character retail product key for Windows 11 Pro. Lifetime activation & official Microsoft updates.',
  'Activate Windows 11 Pro permanently on 1 PC with a genuine retail license key. Supports clean installs and upgrades from Windows 11 Home. Delivered directly to your License Keys vault in the Customer Dashboard.',
  'license_key',
  2200.00, 650.00, 'BPT-LIC-WIN11-01', 'in_stock', 'published',
  TRUE, TRUE, TRUE,
  'https://images.unsplash.com/photo-1633419461186-7d40a38105ec?w=800&q=80',
  'license_auto', 'Instant Auto-Key Delivery', 'Lifetime Activation Warranty',
  'Open Settings -> System -> Activation -> Change product key and paste the 25-character key from your Customer Dashboard -> My License Keys.',
  NULL,
  '["Genuine 25-Character Retail Key", "Instant Automated Delivery to Dashboard", "Supports 32-bit & 64-bit Global Languages", "Official Microsoft Security & Feature Updates", "1 PC Lifetime Activation"]'::jsonb,
  '[{"label": "Edition", "value": "Windows 11 Professional (Retail)"}, {"label": "Devices", "value": "1 PC"}, {"label": "Delivery", "value": "Instant License Key Assignment"}]'::jsonb,
  '[{"tone": "blue", "title": "Instant Key Vault", "text": "Your license key is automatically assigned and visible in My License Keys right after payment."}]'::jsonb,
  '[{"q": "Is this key reusable after formatting the same PC?", "a": "Yes, retail keys bind to your Microsoft account / hardware for reinstallation on the same PC."}]'::jsonb,
  4.98, 215, 890,
  'Windows 11 Pro Retail License Key | BuyPremiumTools',
  'Buy genuine Windows 11 Pro Retail activation key with instant delivery.'
),
(
  'Microsoft 365 Personal & Family 1-Year Subscription',
  'microsoft-365-one-year-subscription',
  'Word, Excel, PowerPoint, Outlook, Copilot readiness, and 1TB OneDrive cloud storage across 5 devices.',
  'Stay productive across Windows, macOS, iOS, and Android with the official Microsoft 365 suite plus 1TB private OneDrive cloud storage and advanced Defender security.',
  'variable',
  5500.00, 1650.00, 'BPT-SUB-M365-01', 'in_stock', 'published',
  TRUE, FALSE, TRUE,
  'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=800&q=80',
  'subscription_manual', '15 Mins â€“ 2 Working Hours', '12 Months Full Warranty',
  'Activated directly on your personal Microsoft email via official invitation.',
  365,
  '["Official Desktop & Web Office Apps (Word, Excel, PowerPoint)", "1TB Private OneDrive Cloud Storage", "Works on up to 5 Devices Simultaneously", "12 Months Full Replacement Warranty"]'::jsonb,
  '[{"label": "Devices", "value": "Up to 5 (PC, Mac, Tablet, Phone)"}, {"label": "Storage", "value": "1TB OneDrive"}, {"label": "Duration", "value": "12 Months"}]'::jsonb,
  '[{"tone": "blue", "title": "Best Value Productivity", "text": "Save over 70% compared to standard retail pricing."}]'::jsonb,
  '[]'::jsonb,
  4.94, 143, 520,
  'Microsoft 365 1-Year Subscription | BuyPremiumTools',
  'Genuine Microsoft 365 subscription with 1TB OneDrive storage and 12-month warranty.'
),
(
  'NextSaaS Pro â€“ Next.js + Tailwind SaaS Boilerplate Template',
  'nextsaas-pro-nextjs-template',
  'Complete SaaS landing page, pricing, auth UI, blog, and dashboard kit built with Next.js & JavaScript.',
  'Save 80+ hours of frontend engineering. Clean, modular Next.js App Router template with 35+ production sections, dark/light tokens, SEO metadata, and Lighthouse 98+ performance.',
  'downloadable',
  3900.00, 1490.00, 'BPT-TPL-NEXT-01', 'in_stock', 'published',
  FALSE, TRUE, FALSE,
  'https://images.unsplash.com/photo-1547658719-da2b51169166?w=800&q=80',
  'instant_download', 'Instant Download', 'Lifetime Commercial License',
  'Download the complete source code ZIP from My Downloads and run npm install && npm run dev.',
  NULL,
  '["35+ Responsive Pre-Built Sections", "Next.js App Router + Tailwind CSS", "Clean JavaScript â€” Zero Bloat", "Commercial License for Unlimited Client Projects"]'::jsonb,
  '[{"label": "Framework", "value": "Next.js 15 + React"}, {"label": "Styling", "value": "Tailwind CSS"}, {"label": "License", "value": "Commercial Unlimited"}]'::jsonb,
  '[{"tone": "green", "title": "Developer Ready", "text": "Includes full source code, Figma tokens, and setup README."}]'::jsonb,
  '[]'::jsonb,
  4.91, 27, 112,
  'NextSaaS Pro Next.js Template | BuyPremiumTools',
  'Download NextSaaS Pro Next.js & Tailwind CSS website template.'
),
(
  'Adobe Creative Cloud All Apps Subscription',
  'adobe-creative-cloud-all-apps',
  'Photoshop, Illustrator, Premiere Pro, After Effects, Lightroom, and 100GB Adobe Cloud storage.',
  'Full access to 20+ Adobe Creative Cloud desktop and mobile apps with Generative Fill AI credits and 100GB cloud storage on your own Adobe ID.',
  'variable',
  8500.00, 3200.00, 'BPT-DES-ADOBE-01', 'in_stock', 'published',
  TRUE, TRUE, TRUE,
  'https://images.unsplash.com/photo-1626785774573-4b799315345d?w=800&q=80',
  'subscription_manual', '30 Mins â€“ 3 Working Hours', 'Full Duration Warranty',
  'Activated on your own Adobe email address via authorized team license invitation.',
  90,
  '["20+ Official Creative Cloud Apps", "Photoshop Generative Fill & Firefly Credits", "100GB Cloud Storage", "Works on 2 Devices (Windows & macOS)"]'::jsonb,
  '[{"label": "Apps Included", "value": "Photoshop, Premiere, After Effects, Illustrator & more"}, {"label": "Devices", "value": "2 Devices"}]'::jsonb,
  '[{"tone": "blue", "title": "Official Adobe ID Invite", "text": "Use your own Adobe account with full cloud sync."}]'::jsonb,
  '[]'::jsonb,
  4.93, 98, 340,
  'Adobe Creative Cloud All Apps | BuyPremiumTools',
  'Buy genuine Adobe Creative Cloud All Apps subscription with fast activation.'
),
(
  'LinkedIn Premium Career & Business Subscription',
  'linkedin-premium-career-business',
  'InMail credits, Who Viewed Your Profile, LinkedIn Learning courses, and AI job match insights.',
  'Accelerate your career or B2B lead generation with official LinkedIn Premium activation voucher links. No password required.',
  'variable',
  6000.00, 1950.00, 'BPT-PRO-LINKEDIN-01', 'in_stock', 'published',
  TRUE, FALSE, FALSE,
  'https://images.unsplash.com/photo-1611944212129-29977ae1398c?w=800&q=80',
  'manual_fulfillment', '15 Mins â€“ 2 Working Hours', 'Full Duration Warranty',
  'We deliver an official LinkedIn activation voucher link directly to your Customer Dashboard.',
  180,
  '["Official Redemption Link (No Password Needed)", "Unlimited LinkedIn Learning Access", "Direct InMail Messages to Recruiters & Founders", "AI-Powered Profile & Job Insights"]'::jsonb,
  '[{"label": "Plans", "value": "Career 6M / Business 6M / Business 12M"}, {"label": "Activation", "value": "Official Redemption Link"}]'::jsonb,
  '[{"tone": "amber", "title": "Up to 80% Savings", "text": "Official activation link redeemed directly on your own LinkedIn account."}]'::jsonb,
  '[]'::jsonb,
  4.89, 71, 265,
  'LinkedIn Premium Subscription | BuyPremiumTools',
  'Save big on LinkedIn Premium Career and Business subscriptions.'
)
ON CONFLICT (slug) DO NOTHING;

-- Link products to categories
INSERT INTO public.product_categories (product_id, category_id)
SELECT p.id, c.id FROM public.products p JOIN public.categories c ON
  (p.slug IN ('google-gemini-pro-ai-subscription', 'claude-pro-ai-subscription', 'cursor-pro-ai-editor') AND c.slug = 'ai-tools') OR
  (p.slug = 'astra-agency-pro-wordpress-theme' AND c.slug = 'wordpress-themes') OR
  (p.slug = 'rankboost-seo-pro-wordpress-plugin' AND c.slug = 'wordpress-plugins') OR
  (p.slug = 'windows-11-pro-retail-license-key' AND c.slug = 'software-licenses') OR
  (p.slug = 'adobe-creative-cloud-all-apps' AND c.slug = 'design-creative') OR
  (p.slug = 'nextsaas-pro-nextjs-template' AND c.slug = 'website-templates') OR
  (p.slug IN ('microsoft-365-one-year-subscription', 'linkedin-premium-career-business', 'google-gemini-pro-ai-subscription') AND c.slug = 'cloud-productivity')
ON CONFLICT DO NOTHING;

-- Product Variations
INSERT INTO public.product_variations (product_id, name, sku, regular_price, sale_price, duration_days, is_default, sort_order)
SELECT id, '1 Month Personal Plan', 'GEM-1M', 2200, 1450, 30, TRUE, 1 FROM public.products WHERE slug = 'google-gemini-pro-ai-subscription'
UNION ALL
SELECT id, '6 Months Personal Plan (Save 25%)', 'GEM-6M', 11500, 6900, 180, FALSE, 2 FROM public.products WHERE slug = 'google-gemini-pro-ai-subscription'
UNION ALL
SELECT id, '12 Months Annual Plan (Best Value)', 'GEM-12M', 21000, 11900, 365, FALSE, 3 FROM public.products WHERE slug = 'google-gemini-pro-ai-subscription'
UNION ALL
SELECT id, '1 Month Pro Access', 'CLD-1M', 3200, 2600, 30, TRUE, 1 FROM public.products WHERE slug = 'claude-pro-ai-subscription'
UNION ALL
SELECT id, '3 Months Pro Access', 'CLD-3M', 9000, 7400, 90, FALSE, 2 FROM public.products WHERE slug = 'claude-pro-ai-subscription'
UNION ALL
SELECT id, 'Personal 1-Year (1TB OneDrive)', 'M365-PER', 3500, 1650, 365, TRUE, 1 FROM public.products WHERE slug = 'microsoft-365-one-year-subscription'
UNION ALL
SELECT id, 'Family 1-Year (Up to 6 Users)', 'M365-FAM', 7500, 4200, 365, FALSE, 2 FROM public.products WHERE slug = 'microsoft-365-one-year-subscription'
UNION ALL
SELECT id, '3 Months All Apps', 'ADB-3M', 4800, 3200, 90, TRUE, 1 FROM public.products WHERE slug = 'adobe-creative-cloud-all-apps'
UNION ALL
SELECT id, '12 Months All Apps', 'ADB-12M', 16500, 10900, 365, FALSE, 2 FROM public.products WHERE slug = 'adobe-creative-cloud-all-apps'
UNION ALL
SELECT id, 'Career 6 Months', 'LI-CAR-6M', 4500, 1950, 180, TRUE, 1 FROM public.products WHERE slug = 'linkedin-premium-career-business'
UNION ALL
SELECT id, 'Business 6 Months', 'LI-BIZ-6M', 7200, 3400, 180, FALSE, 2 FROM public.products WHERE slug = 'linkedin-premium-career-business'
UNION ALL
SELECT id, 'Business 12 Months', 'LI-BIZ-12M', 13500, 5900, 365, FALSE, 3 FROM public.products WHERE slug = 'linkedin-premium-career-business';

-- Sample License Keys Pool for Windows 11 Pro (Demo keys clearly marked as TEST)
INSERT INTO public.license_keys (product_id, license_key, status, notes)
SELECT id, k, 'available', 'Demo test key â€” replace with real inventory in Admin Dashboard'
FROM public.products,
LATERAL unnest(ARRAY[
  'TEST-WIN11-PRO01-DEMO1-KEY01',
  'TEST-WIN11-PRO02-DEMO2-KEY02',
  'TEST-WIN11-PRO03-DEMO3-KEY03',
  'TEST-WIN11-PRO04-DEMO4-KEY04',
  'TEST-WIN11-PRO05-DEMO5-KEY05'
]) AS k
WHERE slug = 'windows-11-pro-retail-license-key'
ON CONFLICT (license_key) DO NOTHING;

-- Sample Coupons
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active, expires_at) VALUES
  ('WELCOME10', '10% off your first digital order', 'percentage', 10, 500, 1500, 500, TRUE, NOW() + INTERVAL '365 days'),
  ('SAVE200', 'Flat 200 BDT discount on orders above 1500 BDT', 'fixed', 200, 1500, NULL, 200, TRUE, NOW() + INTERVAL '180 days'),
  ('AI20', '20% off AI Tools & Subscriptions', 'percentage', 20, 1000, 2500, 100, TRUE, NOW() + INTERVAL '90 days')
ON CONFLICT (code) DO NOTHING;

-- Homepage Banners (Bento Hero + Wide Promos)
INSERT INTO public.banners (title, subtitle, badge_text, cta_text, cta_link, image_url, bg_gradient, placement, sort_order, is_active) VALUES
  ('Authentic Digital Products & AI Subscriptions', 'Gemini Pro, Claude Pro, WordPress Themes, Plugins & Genuine License Keys with Fast Delivery and Full Warranty.', 'Trusted Digital Marketplace', 'Explore Shop', '/shop', 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=900&q=80', 'from-blue-600 via-blue-700 to-indigo-800', 'hero_main', 1, TRUE),
  ('Gemini Pro AI + 2TB Cloud', 'Activate on your own Google account â€” no password required.', 'Top Pick', 'Get Gemini Pro', '/products/google-gemini-pro-ai-subscription', '', 'from-sky-500 to-blue-600', 'hero_top_right', 2, TRUE),
  ('WordPress Themes & Plugins', 'Clean, fast, instant ZIP downloads.', 'Instant Download', 'Browse WP', '/category/wordpress-themes', '', 'from-rose-500 to-red-600', 'hero_bottom_left', 3, TRUE),
  ('Windows & Office Keys', 'Genuine retail keys in seconds.', 'Auto Delivery', 'View Licenses', '/category/software-licenses', '', 'from-violet-600 to-indigo-600', 'hero_bottom_right', 4, TRUE),
  ('Save Up to 80% on LinkedIn Premium & Microsoft 365', 'Official redemption links and personal account invitations backed by our 100% replacement guarantee.', 'Limited Offer', 'View Offers', '/shop?sort=discount', '', 'from-blue-50 via-indigo-50 to-sky-100', 'promo_wide', 5, TRUE)
ON CONFLICT DO NOTHING;

-- Homepage Dynamic Sections
INSERT INTO public.homepage_sections (section_key, title, subtitle, section_type, config, sort_order, is_visible) VALUES
  ('popular_categories', 'Popular Categories', 'Browse verified digital tools across every category', 'categories', '{"limit": 7}'::jsonb, 1, TRUE),
  ('trending_products', 'Hot & Trending Products', 'Most popular digital subscriptions and software right now', 'product_grid', '{"filter": "trending", "limit": 8}'::jsonb, 2, TRUE),
  ('ai_subscriptions', 'AI Tools & Subscriptions', 'Gemini Pro, Claude Pro, Cursor Pro and cutting-edge AI tools', 'category_grid', '{"category_slug": "ai-tools", "limit": 4}'::jsonb, 3, TRUE),
  ('wordpress_products', 'WordPress Themes, Plugins & Templates', 'Instant downloadable packages for agencies and developers', 'multi_category_grid', '{"category_slugs": ["wordpress-themes", "wordpress-plugins", "website-templates"], "limit": 4}'::jsonb, 4, TRUE),
  ('bestsellers', 'Best-Selling Digital Products', 'Trusted by thousands of students, creators, and teams', 'product_grid', '{"filter": "bestseller", "limit": 4}'::jsonb, 5, TRUE),
  ('new_arrivals', 'New Arrivals & Special Offers', 'Fresh releases and limited-time discounted bundles', 'product_grid', '{"filter": "discounted", "limit": 4}'::jsonb, 6, TRUE)
ON CONFLICT (section_key) DO NOTHING;

-- Testimonials
INSERT INTO public.testimonials (author_name, author_role, rating, content, is_featured, sort_order) VALUES
  ('Tanvir Ahmed', 'Full-Stack Developer', 5, 'Got my Google Gemini Pro and Cursor Pro activated within 25 minutes on my own email. Zero hassle and super responsive support!', TRUE, 1),
  ('Nusrat Jahan', 'UI/UX Designer', 5, 'Adobe Creative Cloud works flawlessly on both my MacBook and Windows PC. The Customer Dashboard makes tracking subscriptions effortless.', TRUE, 2),
  ('Mahmudul Hasan', 'WordPress Agency Founder', 5, 'Instant ZIP downloads for WordPress themes and plugins right after payment. Clean files, fast servers, and great pricing.', TRUE, 3),
  ('Rafiqul Islam', 'Digital Marketer', 5, 'Purchased a Windows 11 Pro key and Microsoft 365. Key appeared instantly in My License Keys and activated on the first try.', TRUE, 4);

-- FAQs
INSERT INTO public.faqs (question, answer, category, sort_order, is_visible) VALUES
  ('How quickly will I receive my digital product?', 'Downloadable products (WordPress themes, plugins, templates) and automated license keys are delivered instantly after payment verification. Manually fulfilled subscriptions like Gemini Pro or Adobe Creative Cloud are delivered within 15 minutes to 3 working hours (10 AM â€“ 10 PM).', 'Delivery', 1, TRUE),
  ('Do I need to share my account password for AI subscriptions?', 'Never. We fulfill personal subscriptions via official invitations or legitimate redemption links. We never ask for your personal account passwords.', 'Security', 2, TRUE),
  ('What payment methods do you accept?', 'We support SSLCommerz (Visa, Mastercard, Amex), bKash, Nagad, and Direct Bank Transfer. All transactions are verified server-side before fulfillment.', 'Payments', 3, TRUE),
  ('Where do I access my downloaded files and license keys?', 'Log in to your Customer Dashboard at any time to access My Downloads, My License Keys, My Subscriptions, and complete order invoices.', 'Account', 4, TRUE),
  ('What is your refund and replacement policy?', 'Every subscription and license key carries a warranty for its stated duration. If a key fails or a subscription experiences an issue, we replace it immediately or issue a refund per our Refund Policy.', 'Warranty', 5, TRUE);

-- Blog Posts
INSERT INTO public.blog_posts (title, slug, excerpt, content, cover_image, category, tags, author_name, status, seo_title, seo_description) VALUES
  (
    'How to Choose the Right AI Subscription in 2026: Gemini Pro vs Claude Pro vs Cursor',
    'choose-right-ai-subscription-2026',
    'A practical breakdown of which AI subscription delivers the highest ROI for developers, researchers, and content creators.',
    E'Choosing the right AI subscription depends on your daily workflow.\n\n### 1. Google Gemini Pro\nBest for all-around productivity, Google Workspace users, deep research, and anyone who also wants 2TB of Google One cloud storage bundled in.\n\n### 2. Claude Pro\nUnmatched for long-context technical writing, architectural reasoning, and complex debugging with interactive Artifacts.\n\n### 3. Cursor Pro\nBuilt specifically for software engineers who live inside an IDE and want multi-file autonomous refactoring.\n\nAll three subscriptions are available on BuyPremiumTools with fast, verified fulfillment and full-duration warranty.',
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
    'AI Guides',
    ARRAY['Gemini Pro', 'Claude Pro', 'AI Tools'],
    'BuyPremiumTools Editorial',
    'published',
    'Gemini Pro vs Claude Pro vs Cursor Pro | BuyPremiumTools Blog',
    'Compare Gemini Pro, Claude Pro, and Cursor Pro to pick the best AI subscription for your workflow.'
  ),
  (
    '5 Essential WordPress Plugins for Blazing-Fast E-commerce Sites',
    'essential-wordpress-plugins-ecommerce',
    'Optimize Core Web Vitals, schema markup, and conversion rates without bloating your WordPress installation.',
    E'Speed directly impacts e-commerce conversion rates. Here are the five categories of plugins every serious WordPress store needs:\n\n1. **Lightweight Theme Foundation** â€” Avoid heavy multipurpose page builders when possible.\n2. **Structured Data & SEO** â€” Clean JSON-LD product schema helps search engines display rich price and rating snippets.\n3. **Full-Page & Object Caching** â€” Reduce TTFB below 200ms.\n4. **Image Optimization** â€” Serve WebP/AVIF automatically.\n5. **Security & Automated Backups** â€” Protect customer trust.\n\nBrowse our verified WordPress Themes & Plugins collection for instant, clean ZIP downloads.',
    'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80',
    'WordPress',
    ARRAY['WordPress', 'SEO', 'Performance'],
    'BuyPremiumTools Editorial',
    'published',
    '5 Essential WordPress Plugins for Fast Sites | BuyPremiumTools',
    'Learn which WordPress plugins improve speed, SEO, and reliability.'
  )
ON CONFLICT (slug) DO NOTHING;

-- Website Settings
INSERT INTO public.website_settings (key, value, group_name, is_public) VALUES
  ('site_info', '{"name": "BuyPremiumTools", "tagline": "Your Trusted Digital Products & AI Marketplace", "announcement": "Fast Digital Delivery Within 15 Mins â€“ 3 Working Hours (10 AM â€“ 10 PM) | 100% Genuine Warranty", "support_email": "support@buypremiumtools.com", "whatsapp": "+8801700000000", "address": "Dhaka, Bangladesh", "trade_license": "TRADE-BD-2026-00184"}'::jsonb, 'general', TRUE),
  ('currency', '{"code": "BDT", "symbol": "à§³", "position": "after", "decimals": 0}'::jsonb, 'general', TRUE),
  ('tax', '{"enabled": false, "rate_percent": 0, "label": "VAT"}'::jsonb, 'general', TRUE),
  ('payment_methods', '{"sslcommerz": {"enabled": true, "label": "SSLCommerz (Cards / Mobile Banking)", "sandbox": true}, "bkash": {"enabled": true, "label": "bKash Checkout", "sandbox": true}, "nagad": {"enabled": true, "label": "Nagad Payment", "sandbox": true}, "bank_transfer": {"enabled": true, "label": "Direct Bank Transfer (Manual Verification)", "instructions": "Transfer to BuyPremiumTools Ltd., A/C 1234-5678-9012, City Bank Dhaka, and enter your Transaction Reference below."}}'::jsonb, 'payments', TRUE),
  ('storage', '{"public_bucket": "public-assets", "private_bucket": "digital-products", "signed_url_ttl_seconds": 300}'::jsonb, 'storage', FALSE),
  ('email', '{"from_name": "BuyPremiumTools", "from_email": "noreply@buypremiumtools.com", "provider": "smtp"}'::jsonb, 'email', FALSE)
ON CONFLICT (key) DO NOTHING;

-- SEO Metadata
INSERT INTO public.seo_metadata (page_key, meta_title, meta_description, canonical_url, og_title, og_description, robots) VALUES
  ('home', 'BuyPremiumTools â€” Premium Digital Products, AI Subscriptions & Software Licenses', 'Shop authentic Gemini Pro, Claude Pro, WordPress themes, plugins, templates, and genuine software license keys with instant & fast delivery.', '/', 'BuyPremiumTools â€” Trusted Digital Products Marketplace', 'Genuine AI subscriptions, WordPress assets, and software licenses backed by full warranty.', 'index, follow'),
  ('shop', 'Shop All Digital Products | BuyPremiumTools', 'Browse all AI subscriptions, WordPress themes, plugins, website templates, and software license keys.', '/shop', 'Shop Digital Products | BuyPremiumTools', 'Filter and discover verified digital tools and subscriptions.', 'index, follow'),
  ('blog', 'Guides & Digital Tools Blog | BuyPremiumTools', 'Tutorials, comparisons, and insights on AI tools, WordPress, and software productivity.', '/blog', 'BuyPremiumTools Blog', 'Expert guides on AI subscriptions and web tools.', 'index, follow'),
  ('about', 'About Us | BuyPremiumTools', 'Learn about BuyPremiumTools, our mission to make authentic digital tools accessible, and our warranty promise.', '/about', 'About BuyPremiumTools', 'Trusted digital marketplace with verified fulfillment.', 'index, follow'),
  ('contact', 'Contact Support | BuyPremiumTools', 'Reach our support team via email, WhatsApp, or support tickets.', '/contact', 'Contact BuyPremiumTools', 'Fast customer support for all digital orders.', 'index, follow')
ON CONFLICT (page_key) DO NOTHING;



-- Link uploaded Supabase Storage public-assets URLs
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/google-gemini-pro-ai-subscription.svg' WHERE slug = 'google-gemini-pro-ai-subscription';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/claude-pro-ai-subscription.svg' WHERE slug = 'claude-pro-ai-subscription';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/cursor-pro-ai-editor.svg' WHERE slug = 'cursor-pro-ai-editor';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/astra-agency-pro-wordpress-theme.svg' WHERE slug = 'astra-agency-pro-wordpress-theme';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/rankboost-seo-pro-wordpress-plugin.svg' WHERE slug = 'rankboost-seo-pro-wordpress-plugin';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/windows-11-pro-retail-license-key.svg' WHERE slug = 'windows-11-pro-retail-license-key';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/microsoft-365-one-year-subscription.svg' WHERE slug = 'microsoft-365-one-year-subscription';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/nextsaas-pro-nextjs-template.svg' WHERE slug = 'nextsaas-pro-nextjs-template';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/adobe-creative-cloud-all-apps.svg' WHERE slug = 'adobe-creative-cloud-all-apps';
UPDATE public.products SET thumbnail_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/products/linkedin-premium-career-business.svg' WHERE slug = 'linkedin-premium-career-business';
UPDATE public.categories SET image_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/categories/ai-tools.svg' WHERE slug = 'ai-tools';
UPDATE public.categories SET image_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/categories/wordpress-themes.svg' WHERE slug = 'wordpress-themes';
UPDATE public.categories SET image_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/categories/wordpress-plugins.svg' WHERE slug = 'wordpress-plugins';
UPDATE public.categories SET image_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/categories/software-licenses.svg' WHERE slug = 'software-licenses';
UPDATE public.categories SET image_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/categories/design-creative.svg' WHERE slug = 'design-creative';
UPDATE public.categories SET image_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/categories/website-templates.svg' WHERE slug = 'website-templates';
UPDATE public.categories SET image_url = 'https://mvakgktkbnohulmdpgdf.supabase.co/storage/v1/object/public/public-assets/categories/cloud-productivity.svg' WHERE slug = 'cloud-productivity';

