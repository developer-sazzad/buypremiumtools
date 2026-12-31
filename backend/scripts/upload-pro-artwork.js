import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const BUCKET = process.env.SUPABASE_PUBLIC_BUCKET || 'public-assets';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildStudioArtwork({ title, subtitle, tag, priceBadge, c1, c2, accent, iconSvg }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="75%" cy="25%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="glass" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.05"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <rect width="800" height="600" fill="url(#glow)"/>
  <g opacity="0.06" stroke="#ffffff" stroke-width="1">
    <path d="M0 100 H800 M0 200 H800 M0 300 H800 M0 400 H800 M0 500 H800"/>
    <path d="M100 0 V600 M200 0 V600 M300 0 V600 M400 0 V600 M500 0 V600 M600 0 V600 M700 0 V600"/>
  </g>
  <!-- Top Tag Pill -->
  <rect x="48" y="44" width="230" height="36" rx="18" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-opacity="0.22"/>
  <text x="163" y="67" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="800" letter-spacing="1.2" fill="#ffffff" text-anchor="middle">${esc(tag)}</text>
  ${priceBadge ? `<rect x="612" y="42" width="140" height="40" rx="20" fill="#f97316"/>
  <text x="682" y="68" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="#ffffff" text-anchor="middle">${esc(priceBadge)}</text>` : ''}
  <!-- Center Floating Glass Visual Card -->
  <rect x="460" y="135" width="292" height="292" rx="34" fill="url(#glass)" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.5"/>
  <g transform="translate(526, 201)">${iconSvg}</g>
  <!-- Left Typography -->
  <text x="48" y="245" font-family="Segoe UI, Arial, sans-serif" font-size="44" font-weight="800" fill="#ffffff">${esc(title)}</text>
  <text x="48" y="295" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="500" fill="#e2e8f0">${esc(subtitle)}</text>
  <!-- Bottom Trust Bar -->
  <rect x="48" y="486" width="704" height="64" rx="18" fill="#000000" fill-opacity="0.24" stroke="#ffffff" stroke-opacity="0.14"/>
  <circle cx="80" cy="518" r="7" fill="#34d399"/>
  <text x="100" y="524" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="700" fill="#f8fafc">BuyPremium.AI  •  Verified Digital Delivery  •  Full Warranty</text>
</svg>`;
}

const ICONS = {
  gemini: `<path d="M80 4 C84 48 112 76 156 80 C112 84 84 112 80 156 C76 112 48 84 4 80 C48 76 76 48 80 4 Z" fill="#38bdf8"/><circle cx="132" cy="28" r="10" fill="#a78bfa"/>`,
  claude: `<rect x="16" y="16" width="128" height="128" rx="30" fill="#fb923c" fill-opacity="0.25" stroke="#fdba74" stroke-width="4"/><path d="M80 38 L114 118 H94 L87 100 H73 L66 118 H46 L80 38 Z M80 62 L76 84 H84 L80 62 Z" fill="#ffffff"/>`,
  cursor: `<rect x="10" y="20" width="140" height="120" rx="18" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/><path d="M36 62 L62 80 L36 98" fill="none" stroke="#38bdf8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><line x1="76" y1="98" x2="122" y2="98" stroke="#34d399" stroke-width="8" stroke-linecap="round"/>`,
  wp: `<circle cx="80" cy="80" r="64" fill="none" stroke="#c4b5fd" stroke-width="6"/><rect x="44" y="48" width="72" height="22" rx="6" fill="#ffffff"/><rect x="44" y="80" width="32" height="32" rx="6" fill="#38bdf8"/><rect x="84" y="80" width="32" height="32" rx="6" fill="#a78bfa"/>`,
  seo: `<path d="M24 124 L56 86 L86 102 L134 40" fill="none" stroke="#34d399" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="134" cy="40" r="10" fill="#ffffff"/>`,
  key: `<circle cx="56" cy="80" r="32" fill="none" stroke="#7dd3fc" stroke-width="10"/><line x1="88" y1="80" x2="146" y2="80" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/><line x1="122" y1="80" x2="122" y2="104" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/><line x1="142" y1="80" x2="142" y2="98" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/>`,
  office: `<rect x="18" y="18" width="56" height="56" rx="12" fill="#38bdf8"/><rect x="86" y="18" width="56" height="56" rx="12" fill="#818cf8"/><rect x="18" y="86" width="56" height="56" rx="12" fill="#34d399"/><rect x="86" y="86" width="56" height="56" rx="12" fill="#fbbf24"/>`,
  code: `<path d="M56 46 L22 80 L56 114 M104 46 L138 80 L104 114 M88 34 L72 126" fill="none" stroke="#38bdf8" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  creative: `<circle cx="62" cy="64" r="36" fill="#fb7185" fill-opacity="0.85"/><circle cx="98" cy="64" r="36" fill="#fbbf24" fill-opacity="0.85"/><circle cx="80" cy="96" r="36" fill="#60a5fa" fill-opacity="0.85"/>`,
  linkedin: `<rect x="18" y="18" width="124" height="124" rx="24" fill="#0284c7"/><circle cx="54" cy="54" r="11" fill="#ffffff"/><rect x="44" y="74" width="20" height="48" rx="4" fill="#ffffff"/><path d="M78 74 H96 V82 C102 74 118 72 122 88 V122 H102 V94 C102 86 96 86 96 94 V122 H78 Z" fill="#ffffff"/>`,
};

const ARTWORKS = [
  { slug: 'google-gemini-pro-ai-subscription', title: 'Gemini AI Pro', subtitle: 'Personal Plan + 2TB Cloud', tag: 'BESTSELLER AI', priceBadge: '৳200 ONLY', c1: '#0b1938', c2: '#1d4ed8', accent: '#38bdf8', iconSvg: ICONS.gemini },
  { slug: 'claude-pro-ai-subscription', title: 'Claude Pro AI', subtitle: 'Coding & Deep Reasoning', tag: 'AI SUBSCRIPTION', c1: '#27120a', c2: '#9a3412', accent: '#fb923c', iconSvg: ICONS.claude },
  { slug: 'cursor-pro-ai-editor', title: 'Cursor Pro IDE', subtitle: 'AI Multi-File Code Editor', tag: 'DEVELOPER AI', c1: '#090d1a', c2: '#1e3a8a', accent: '#38bdf8', iconSvg: ICONS.cursor },
  { slug: 'astra-agency-pro-wordpress-theme', title: 'Astra Agency Pro', subtitle: '250+ WordPress Starter Sites', tag: 'WP THEME', c1: '#1e1b4b', c2: '#5b21b6', accent: '#a78bfa', iconSvg: ICONS.wp },
  { slug: 'rankboost-seo-pro-wordpress-plugin', title: 'RankBoost SEO', subtitle: 'Schema & Sitemap Plugin', tag: 'WP PLUGIN', c1: '#052e2b', c2: '#047857', accent: '#34d399', iconSvg: ICONS.seo },
  { slug: 'windows-11-pro-retail-license-key', title: 'Windows 11 Pro', subtitle: 'Genuine Retail License Key', tag: 'LICENSE KEY', c1: '#082f49', c2: '#0369a1', accent: '#38bdf8', iconSvg: ICONS.key },
  { slug: 'microsoft-365-one-year-subscription', title: 'Microsoft 365', subtitle: 'Office Suite + 1TB OneDrive', tag: 'PRODUCTIVITY', c1: '#172554', c2: '#4338ca', accent: '#60a5fa', iconSvg: ICONS.office },
  { slug: 'nextsaas-pro-nextjs-template', title: 'NextSaaS Pro', subtitle: 'Next.js + Tailwind Kit', tag: 'TEMPLATE', c1: '#0f172a', c2: '#334155', accent: '#38bdf8', iconSvg: ICONS.code },
  { slug: 'adobe-creative-cloud-all-apps', title: 'Adobe CC Apps', subtitle: '20+ Creative Apps + Firefly', tag: 'DESIGN SUITE', c1: '#3b0a18', c2: '#b91c1c', accent: '#fb7185', iconSvg: ICONS.creative },
  { slug: 'linkedin-premium-career-business', title: 'LinkedIn Pro', subtitle: 'Career & Business Plan', tag: 'CAREER & B2B', c1: '#0c4a6e', c2: '#1d4ed8', accent: '#38bdf8', iconSvg: ICONS.linkedin },
];

const clean = (s) => (typeof s === 'string' ? s.replace(/â€”/g, '—').replace(/â€“/g, '–').replace(/â€™/g, "'") : s);

async function main() {
  for (const item of ARTWORKS) {
    const svg = buildStudioArtwork(item);
    const filePath = `products/${item.slug}.svg`;
    const { error: upErr } = await sb.storage
      .from(BUCKET)
      .upload(filePath, Buffer.from(svg, 'utf-8'), { contentType: 'image/svg+xml', upsert: true });

    if (upErr) {
      console.error('Upload error:', item.slug, upErr.message);
      continue;
    }

    const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(filePath);
    const cacheBustedUrl = `${pub.publicUrl}?v=2`;
    await sb.from('products').update({ thumbnail_url: cacheBustedUrl }).eq('slug', item.slug);
    console.log('Uploaded & linked:', item.slug);
  }

  // Update Gemini Pro activation instructions to reflect Gmail login activation clearly
  await sb
    .from('products')
    .update({
      activation_instructions:
        'For the Gemini AI Pro Personal Plan (৳200), personal Gmail login access is required for activation. Place your order and coordinate directly with our support team via the Pre-Purchase Chatbot or WhatsApp for fast activation within 15 mins - 3 working hours.',
      highlights: [
        { tone: 'blue', title: 'Personal Gmail Activation', text: 'Activated on your personal Google account (Gmail login access required for setup).' },
        { tone: 'green', title: 'Special Discount: ৳200 BDT', text: 'Save 91% on the 1-Month Personal Plan with 2TB Google One storage.' },
        { tone: 'amber', title: 'Full Period Warranty', text: 'Protected with our replacement & dedicated support guarantee.' },
      ],
    })
    .eq('slug', 'google-gemini-pro-ai-subscription');

  // Clean any UTF-8 mojibake in products & seo_metadata
  const { data: prods } = await sb.from('products').select('id, title, short_description, description, delivery_time_text');
  for (const p of prods || []) {
    await sb
      .from('products')
      .update({
        title: clean(p.title),
        short_description: clean(p.short_description),
        description: clean(p.description),
        delivery_time_text: clean(p.delivery_time_text),
      })
      .eq('id', p.id);
  }

  const { data: seos } = await sb.from('seo_metadata').select('id, meta_title, meta_description, og_title, og_description');
  for (const s of seos || []) {
    await sb
      .from('seo_metadata')
      .update({
        meta_title: clean(s.meta_title),
        meta_description: clean(s.meta_description),
        og_title: clean(s.og_title),
        og_description: clean(s.og_description),
      })
      .eq('id', s.id);
  }

  console.log('ALL_ARTWORK_AND_UTF8_UPDATED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
