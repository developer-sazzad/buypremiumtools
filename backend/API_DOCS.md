# BuyPremiumTools REST API Documentation

Base URL: `http://localhost:5001/api`
Health Check: `GET /health`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "meta": { "page": 1, "limit": 12, "total": 25, "totalPages": 3 }
}
```

Protected routes require header:
`Authorization: Bearer <FIREBASE_ID_TOKEN>`

Guest carts use header:
`x-cart-session: <SESSION_ID>`

---

## Endpoint Groups

### Auth & Customer Profile
- `POST /api/auth/sync` — Verify Firebase token & sync/create Supabase profile (Auth)
- `GET /api/auth/me` — Return authenticated user profile, roles & permissions (Auth)
- `GET /api/users/overview` — Customer dashboard stats, recent orders & notifications (Auth)
- `PATCH /api/users/profile` — Update full name, phone, avatar, billing address (Auth)
- `GET /api/users/notifications` — List customer notifications (Auth)
- `PATCH /api/users/notifications/:id/read` — Mark notification (or `all`) as read (Auth)

### Catalog (Products & Categories)
- `GET /api/categories` — List visible categories (`?all=true` for admins)
- `GET /api/categories/:slug` — Category detail
- `POST /api/categories` | `PUT /api/categories/:id` | `DELETE /api/categories/:id` — Admin CRUD (`categories.manage`)
- `GET /api/products` — Search, filter (`category`, `type`, `stock`, `minPrice`, `maxPrice`, `featured`, `trending`, `bestseller`, `discounted`), sort, paginate
- `GET /api/products/:slug` — Product detail with images, variations, reviews & related products
- `POST /api/products` | `PUT /api/products/:id` | `DELETE /api/products/:id` — Admin CRUD (`products.manage`)
- `POST /api/products/:id/reviews` — Submit product review (auto-verifies purchase if logged in)

### Cart & Wishlist
- `GET /api/cart` — Get cart with server-side computed totals
- `POST /api/cart/items` — Add item `{ product_id, variation_id, quantity }`
- `PATCH /api/cart/items/:itemId` — Update quantity
- `DELETE /api/cart/items/:itemId` — Remove item
- `DELETE /api/cart` — Clear cart
- `GET /api/wishlist` — Get customer wishlist (Auth)
- `POST /api/wishlist/toggle` — Add/remove product in wishlist (Auth)

### Checkout, Orders & Payments
- `POST /api/checkout/preview` — Authoritative server-side subtotal/coupon/tax preview
- `POST /api/checkout` — Create order with server-side pricing & initiate payment session
- `GET /api/orders/track?order_number=...&email=...` — Public order tracking
- `GET /api/orders` — Customer order history (Auth)
- `GET /api/orders/:id` — Order details (enforces customer ownership) (Auth)
- `GET /api/admin/orders` | `PATCH /api/admin/orders/:id` — Admin order management (`orders.manage`)
- `GET /api/payments` — List payment transactions (`payments.manage`)
- `POST /api/payments/verify` — Server-side / admin payment verification & automated digital fulfillment (`payments.manage`)
- `POST /api/payments/refund` — Process refund & revoke digital downloads (`payments.manage`)
- `POST /api/payments/callback/sslcommerz/success|fail|cancel` — SSLCommerz server-to-server validation callbacks
- `POST /api/payments/webhook/:gateway` — HMAC-signed payment webhook endpoint

### Digital Delivery, Subscriptions & Licenses
- `GET /api/downloads` — Customer eligible downloads (Auth)
- `GET /api/downloads/:id/url` — Generate 5-minute signed URL from private storage after verifying paid order, limits & expiry (Auth)
- `GET /api/admin/deliveries` — List private assets, delivery queue & download grants (`deliveries.manage`)
- `POST /api/admin/assets/upload` — Multipart upload to private `digital-products` bucket (`deliveries.manage`)
- `PATCH /api/admin/deliveries/:id` — Complete manual fulfillment & notify customer (`deliveries.manage`)
- `PATCH /api/admin/downloads/:id/revoke` — Revoke/restore download access (`deliveries.manage`)
- `GET /api/subscriptions` — Customer subscriptions (Auth)
- `GET /api/admin/subscriptions` | `PATCH /api/admin/subscriptions/:id` — Admin subscription activation, extension & suspension (`subscriptions.manage`)
- `GET /api/licenses` — Customer assigned license keys (Auth)
- `GET /api/admin/licenses` | `POST /api/admin/licenses` | `PATCH /api/admin/licenses/:id` — Bulk upload/generate/revoke license keys (`licenses.manage`)

### Coupons, Support, Blog, Homepage CMS, SEO, Reports & Settings
- `POST /api/coupons/validate` — Public server-side coupon validation
- `GET|POST|PUT|DELETE /api/coupons` — Admin coupon CRUD (`coupons.manage`)
- `GET|POST /api/support`, `GET /api/support/:id`, `POST /api/support/:id/reply`, `PATCH /api/support/:id` — Support ticket system
- `GET /api/blog`, `GET /api/blog/:slug`, `POST|PUT|DELETE /api/blog` — Blog management
- `GET /api/homepage`, `POST /api/newsletter`, `POST /api/contact` — Public CMS & engagement
- `GET /api/admin/homepage`, `POST|DELETE /api/admin/homepage/banners|faqs|testimonials`, `PATCH /api/admin/homepage/sections/:id` — Admin CMS
- `GET /api/seo`, `GET /api/seo/sitemap`, `GET /api/seo/:pageKey`, `PUT /api/seo` — SEO metadata
- `GET /api/settings/public`, `GET|PUT /api/settings` — Website & payment settings
- `GET /api/admin/overview`, `GET /api/admin/customers`, `PATCH /api/admin/customers/:id/status`, `GET /api/admin/roles`, `POST /api/admin/roles/assign`, `GET /api/reports` — Admin analytics, RBAC, audit logs & reports
