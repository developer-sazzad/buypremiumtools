import { serverFetch } from '@/lib/api/client';

export default async function sitemap() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  const staticRoutes = ['', '/shop', '/about', '/contact', '/faq', '/blog', '/track-order', '/privacy-policy', '/terms', '/refund-policy', '/delivery-policy'].map((p) => ({
    url: `${siteUrl}${p}`,
    lastModified: new Date(),
  }));

  const res = await serverFetch('/seo/sitemap', 300);
  const data = res?.data;
  if (!data) return staticRoutes;

  const productRoutes = (data.products || []).map((p) => ({
    url: `${siteUrl}/product/${p.slug}`,
    lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
  }));
  const blogRoutes = (data.posts || []).map((b) => ({
    url: `${siteUrl}/blog/${b.slug}`,
    lastModified: b.updated_at ? new Date(b.updated_at) : new Date(),
  }));

  return [...staticRoutes, ...productRoutes, ...blogRoutes];
}
