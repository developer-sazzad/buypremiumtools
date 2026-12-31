import HomepageClient from '@/components/store/HomepageClient';
import { serverFetch } from '@/lib/api/client';

export async function generateMetadata() {
  const seoRes = await serverFetch('/seo/home', 300);
  const seo = seoRes?.data;
  if (!seo) return {};
  return {
    title: seo.meta_title,
    description: seo.meta_description,
    alternates: { canonical: seo.canonical_url || '/' },
  };
}

export default async function HomePage() {
  const res = await serverFetch('/homepage', 30);
  return <HomepageClient initialData={res?.data || null} />;
}
