import { notFound } from 'next/navigation';
import ProductDetailClient from '@/components/store/ProductDetailClient';
import { serverFetch } from '@/lib/api/client';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await serverFetch(`/products/${slug}`, 60);
  const p = res?.data;
  if (!p) return { title: 'Product Not Found' };
  return {
    title: p.seo_title || p.title,
    description: p.seo_description || p.short_description,
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const res = await serverFetch(`/products/${slug}`, 60);
  const product = res?.data;
  if (!product) notFound();

  const effectivePrice = product.sale_price && Number(product.sale_price) < Number(product.regular_price)
    ? product.sale_price
    : product.regular_price;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: product.thumbnail_url ? [product.thumbnail_url] : [],
    description: product.short_description || product.description,
    offers: {
      '@type': 'Offer',
      priceCurrency: product.currency || 'BDT',
      price: String(effectivePrice),
      availability: product.stock_status === 'out_of_stock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductDetailClient product={product} />
    </>
  );
}
