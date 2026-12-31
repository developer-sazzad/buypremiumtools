# BuyPremiumTools Database (Supabase PostgreSQL)

This directory contains the complete relational PostgreSQL schema, Row Level Security (RLS) policies, Storage bucket setup, and realistic seed data for **BuyPremiumTools**.

## Setup Instructions

1. Create a new project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Run the migration files in order:
   1. `migrations/001_initial_schema.sql` — Creates all 38+ relational tables, constraints, indexes, and `updated_at` triggers.
   2. `migrations/002_rls_and_storage.sql` — Enables Row Level Security on all tables, sets safe public read policies for catalog/CMS tables, locks down all sensitive tables to backend `service_role` access only, and creates the `public-assets` (public) and `digital-products` (private) Storage buckets.
4. Run the seed file:
   - `seeds/001_seed_data.sql` — Populates roles, permissions, categories, 10 realistic products (Gemini Pro, Claude Pro, Cursor Pro, WordPress themes/plugins, Windows 11 Pro keys, Microsoft 365, Next.js template, Adobe CC, LinkedIn Premium), variations, demo license keys, coupons, banners, homepage sections, testimonials, FAQs, blog posts, settings, and SEO metadata.

## Promoting Your First Super Admin

After registering your account through the frontend or dashboard (which creates your `profiles` row in Supabase):

```sql
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
JOIN public.admin_roles r ON r.slug = 'super_admin'
WHERE p.email = 'your-admin-email@example.com'
ON CONFLICT DO NOTHING;
```

## Security Notes

- The `digital-products` Storage bucket is **private**. Files are never publicly accessible; the Express backend generates short-lived signed URLs only after verifying Firebase auth, paid order ownership, download limits, and expiration dates.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in `frontend/` or `dashboard/`.
