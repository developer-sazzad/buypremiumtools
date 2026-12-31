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
