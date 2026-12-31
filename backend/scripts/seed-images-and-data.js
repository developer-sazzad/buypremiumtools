/**
 * Automated Supabase Storage Image Uploader & Database Image Linker
 *
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (secret key) in backend/.env.
 * Usage: node scripts/seed-images-and-data.js
 */
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = process.env.SUPABASE_PUBLIC_BUCKET || 'public-assets';

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env');
  console.error('   Get your Secret / service_role key from Supabase Dashboard -> Project Settings -> API Keys.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Clean SVG product & category cover generator so every image lives permanently in your Supabase Storage
function makeCoverSvg({ title, subtitle, badge, bg1, bg2 }) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" rx="36" fill="url(#g)"/>
  <circle cx="660" cy="140" r="180" fill="#ffffff" fill-opacity="0.08"/>
  <circle cx="140" cy="680" r="220" fill="#ffffff" fill-opacity="0.06"/>
  <rect x="64" y="64" width="260" height="46" rx="23" fill="#ffffff" fill-opacity="0.18"/>
  <text x="194" y="94" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="700" fill="#ffffff" text-anchor="middle">${esc(badge)}</text>
  <text x="64" y="390" font-family="Segoe UI, Arial, sans-serif" font-size="56" font-weight="800" fill="#ffffff">${esc(title)}</text>
  <text x="64" y="455" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="500" fill="#e2e8f0">${esc(subtitle)}</text>
  <rect x="64" y="660" width="672" height="72" rx="18" fill="#ffffff" fill-opacity="0.14"/>
  <text x="400" y="705" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="#ffffff" text-anchor="middle">BuyPremiumTools • Verified Digital Product</text>
</svg>`;
}

const PRODUCT_COVERS = [
  { slug: 'google-gemini-pro-ai-subscription', title: 'Google Gemini Pro', subtitle: 'Gemini Advanced + 2TB Google One', badge: 'AI SUBSCRIPTION', bg1: '#2563eb', bg2: '#4f46e5' },
  { slug: 'claude-pro-ai-subscription', title: 'Claude Pro AI', subtitle: 'Deep Reasoning & Coding Assistant', badge: 'AI SUBSCRIPTION', bg1: '#c2410c', bg2: '#7c2d12' },
  { slug: 'cursor-pro-ai-editor', title: 'Cursor Pro IDE', subtitle: 'AI-Native Multi-File Code Editor', badge: 'DEVELOPER AI', bg1: '#0f172a', bg2: '#1e3a8a' },
  { slug: 'astra-agency-pro-wordpress-theme', title: 'Astra Agency Pro', subtitle: '250+ Fast WordPress Starter Sites', badge: 'WORDPRESS THEME', bg1: '#4338ca', bg2: '#6d28d9' },
  { slug: 'rankboost-seo-pro-wordpress-plugin', title: 'RankBoost SEO Pro', subtitle: 'Schema, Sitemaps & WooCommerce SEO', badge: 'WORDPRESS PLUGIN', bg1: '#059669', bg2: '#0f766e' },
  { slug: 'windows-11-pro-retail-license-key', title: 'Windows 11 Pro', subtitle: 'Genuine 25-Char Retail License Key', badge: 'LICENSE KEY', bg1: '#0284c7', bg2: '#1d4ed8' },
  { slug: 'microsoft-365-one-year-subscription', title: 'Microsoft 365', subtitle: 'Office Suite + 1TB OneDrive (1 Year)', badge: 'PRODUCTIVITY', bg1: '#2563eb', bg2: '#7c3aed' },
  { slug: 'nextsaas-pro-nextjs-template', title: 'NextSaaS Pro', subtitle: 'Next.js + Tailwind Boilerplate Kit', badge: 'WEBSITE TEMPLATE', bg1: '#111827', bg2: '#334155' },
  { slug: 'adobe-creative-cloud-all-apps', title: 'Adobe Creative Cloud', subtitle: '20+ Creative Apps + Firefly AI', badge: 'DESIGN SUITE', bg1: '#dc2626', bg2: '#991b1b' },
  { slug: 'linkedin-premium-career-business', title: 'LinkedIn Premium', subtitle: 'Career & Business Official Voucher', badge: 'CAREER & B2B', bg1: '#0369a1', bg2: '#1e40af' },
];

const CATEGORY_COVERS = [
  { slug: 'ai-tools', title: 'AI Tools', subtitle: 'Gemini, Claude & Cursor', badge: 'CATEGORY', bg1: '#2563eb', bg2: '#7c3aed' },
  { slug: 'wordpress-themes', title: 'WP Themes', subtitle: 'Fast & SEO Ready', badge: 'CATEGORY', bg1: '#4f46e5', bg2: '#2563eb' },
  { slug: 'wordpress-plugins', title: 'WP Plugins', subtitle: 'SEO, Speed & Security', badge: 'CATEGORY', bg1: '#059669', bg2: '#0d9488' },
  { slug: 'software-licenses', title: 'License Keys', subtitle: 'Windows & Utilities', badge: 'CATEGORY', bg1: '#0284c7', bg2: '#1e40af' },
  { slug: 'design-creative', title: 'Design Tools', subtitle: 'Adobe, Figma & More', badge: 'CATEGORY', bg1: '#e11d48', bg2: '#9f1239' },
  { slug: 'website-templates', title: 'Templates', subtitle: 'Next.js & React Kits', badge: 'CATEGORY', bg1: '#1e293b', bg2: '#0f172a' },
  { slug: 'cloud-productivity', title: 'Cloud & Office', subtitle: 'M365 & LinkedIn Pro', badge: 'CATEGORY', bg1: '#0ea5e9', bg2: '#2563eb' },
];

async function uploadAndLink() {
  console.log(`🚀 Ensuring bucket "${BUCKET}" exists...`);
  await supabase.storage.createBucket(BUCKET, { public: true }).catch(() => {});

  for (const item of PRODUCT_COVERS) {
    const svg = makeCoverSvg(item);
    const path = `products/${item.slug}.svg`;
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, Buffer.from(svg, 'utf-8'), { contentType: 'image/svg+xml', upsert: true });

    if (upErr) {
      console.error(`❌ Upload failed for ${item.slug}:`, upErr.message);
      continue;
    }

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
    const { error: dbErr } = await supabase
      .from('products')
      .update({ thumbnail_url: pub.publicUrl })
      .eq('slug', item.slug);

    if (dbErr) {
      console.error(`⚠️ DB update failed for product ${item.slug}:`, dbErr.message);
    } else {
      console.log(`✅ Uploaded & linked product: ${item.slug}`);
    }
  }

  for (const cat of CATEGORY_COVERS) {
    const svg = makeCoverSvg(cat);
    const path = `categories/${cat.slug}.svg`;
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, Buffer.from(svg, 'utf-8'), { contentType: 'image/svg+xml', upsert: true });

    if (upErr) {
      console.error(`❌ Upload failed for category ${cat.slug}:`, upErr.message);
      continue;
    }

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
    const { error: dbErr } = await supabase
      .from('categories')
      .update({ image_url: pub.publicUrl })
      .eq('slug', cat.slug);

    if (dbErr) {
      console.error(`⚠️ DB update failed for category ${cat.slug}:`, dbErr.message);
    } else {
      console.log(`✅ Uploaded & linked category: ${cat.slug}`);
    }
  }

  console.log('\n🎉 All product & category images uploaded to Supabase Storage and linked in PostgreSQL!');
}

uploadAndLink().catch((err) => {
  console.error(err);
  process.exit(1);
});
