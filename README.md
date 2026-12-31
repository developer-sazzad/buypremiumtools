# BuyPremiumTools — Digital Products E-commerce Platform

A complete, custom-built digital products marketplace with **two separate applications**:

1. **`frontend/`** — Unified **Next.js App Router (JavaScript)** application running on `http://localhost:3001` containing:
   - Public Storefront (`/` -> `src/app/(store)/`)
   - Customer Dashboard (`/customer/*` -> `src/app/customer/`)
   - Admin Dashboard (`/admin/*` -> `src/app/admin/`)
   - Authentication (`/login`, `/register`, `/forgot-password`)
2. **`backend/`** — Independent **Node.js + Express REST API (JavaScript)** running on `http://localhost:5001` with Firebase Authentication + JWT, Supabase PostgreSQL, Supabase Storage, server-side pricing/coupons, payment verification, and private digital delivery.
3. **`database/`** — Complete Supabase PostgreSQL migrations, RLS policies, Storage buckets, seed data, and [ALL_IN_ONE_SETUP.sql](database/ALL_IN_ONE_SETUP.sql).

---

## Quick Start (2 Terminals Only)

### 1. Database Setup
Run `database/ALL_IN_ONE_SETUP.sql` inside your **Supabase Dashboard → SQL Editor**.

### 2. Backend (`http://localhost:5001`)
```bash
cd backend
npm install
npm run dev
```

### 3. Frontend (`http://localhost:3001`)
```bash
cd frontend
npm install
npm run dev
```

---

## Key Application URLs (`http://localhost:3001`)

- **Public Storefront**: `/`, `/shop`, `/product/[slug]`, `/cart`, `/checkout`, `/about`, `/contact`, `/faq`, `/blog`, `/track-order`
- **Auth**: `/login`, `/register`, `/forgot-password`
- **Customer Dashboard**: `/customer/dashboard`, `/customer/profile`, `/customer/orders`, `/customer/downloads`, `/customer/subscriptions`, `/customer/licenses`, `/customer/wishlist`, `/customer/support`, `/customer/security`
- **Admin Dashboard**: `/admin/dashboard`, `/admin/products`, `/admin/products/create`, `/admin/products/edit/[id]`, `/admin/categories`, `/admin/orders`, `/admin/users`, `/admin/payments`, `/admin/subscriptions`, `/admin/licenses`, `/admin/coupons`, `/admin/downloads`, `/admin/support`, `/admin/blog`, `/admin/analytics`, `/admin/settings`

---

## Promote Your First Admin Account
After registering at `http://localhost:3001/register`, run in Supabase SQL Editor:
```sql
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
JOIN public.admin_roles r ON r.slug = 'super_admin'
WHERE p.email = 'your-email@example.com'
ON CONFLICT DO NOTHING;
```
