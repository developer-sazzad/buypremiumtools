import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const BUCKET = process.env.SUPABASE_PUBLIC_BUCKET || 'public-assets';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function makeDigiBayCard({
  theme = 'light', // 'light' | 'dark'
  brand,
  badge,
  headline,
  subline,
  pills = [],
  accent = '#2563eb',
  accent2 = '#4f46e5',
  emblemSvg,
}) {
  const isDark = theme === 'dark';
  const bg1 = isDark ? '#090d16' : '#f8fbff';
  const bg2 = isDark ? '#111827' : '#eef5ff';
  const titleColor = isDark ? '#ffffff' : '#0f172a';
  const subColor = isDark ? '#94a3b8' : '#475569';
  const cardBg = isDark ? 'rgba(255,255,255,0.06)' : '#ffffff';
  const cardBorder = isDark ? 'rgba(255,255,255,0.12)' : '#dbeafe';
  const pillBg = isDark ? 'rgba(255,255,255,0.08)' : '#ffffff';
  const pillText = isDark ? '#e2e8f0' : '#1e293b';

  const pillNodes = pills
    .slice(0, 3)
    .map((p, i) => {
      const x = 44 + i * 242;
      return `<g transform="translate(${x}, 555)">
        <rect width="228" height="82" rx="16" fill="${pillBg}" stroke="${cardBorder}" stroke-width="1.5"/>
        <circle cx="28" cy="41" r="11" fill="${accent}" fill-opacity="0.16"/>
        <circle cx="28" cy="41" r="4.5" fill="${accent}"/>
        <text x="48" y="37" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="${pillText}">${esc(p.t)}</text>
        <text x="48" y="59" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="500" fill="${subColor}">${esc(p.s)}</text>
      </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="acc" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${accent2}"/>
    </linearGradient>
    <radialGradient id="gl" cx="80%" cy="22%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="${isDark ? '0.32' : '0.16'}"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#gl)"/>

  <!-- Top Brand Header Row -->
  <text x="48" y="88" font-family="Segoe UI, Arial, sans-serif" font-size="38" font-weight="900" fill="${titleColor}">${esc(brand)}</text>
  <rect x="530" y="50" width="222" height="44" rx="22" fill="url(#acc)"/>
  <text x="641" y="78" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="#ffffff" text-anchor="middle">${esc(badge)}</text>

  <!-- Main Headline & Subline -->
  <text x="48" y="150" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="800" fill="${accent}">${esc(headline)}</text>
  <text x="48" y="185" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="500" fill="${subColor}">${esc(subline)}</text>

  <!-- Center Sleek Device / SaaS UI Mockup Card -->
  <rect x="48" y="220" width="704" height="305" rx="26" fill="${cardBg}" stroke="${cardBorder}" stroke-width="2"/>
  <!-- Window Dots -->
  <circle cx="82" cy="252" r="6" fill="#f87171"/>
  <circle cx="104" cy="252" r="6" fill="#fbbf24"/>
  <circle cx="126" cy="252" r="6" fill="#34d399"/>
  <line x1="48" y1="278" x2="752" y2="278" stroke="${cardBorder}" stroke-width="1.5"/>

  <!-- Left Inside Mockup: Glowing Brand Emblem -->
  <rect x="86" y="308" width="184" height="184" rx="28" fill="url(#acc)" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.3" stroke-width="1.5"/>
  <g transform="translate(118, 340)">${emblemSvg}</g>

  <!-- Right Inside Mockup: Feature Checklist Bars -->
  <rect x="306" y="316" width="398" height="36" rx="10" fill="${accent}" fill-opacity="0.12"/>
  <text x="326" y="340" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" fill="${accent}">✓ 100% Genuine &amp; Verified Subscription</text>

  <rect x="306" y="370" width="350" height="18" rx="9" fill="${subColor}" fill-opacity="0.22"/>
  <rect x="306" y="402" width="290" height="18" rx="9" fill="${subColor}" fill-opacity="0.16"/>
  <rect x="306" y="440" width="180" height="44" rx="12" fill="url(#acc)"/>
  <text x="396" y="468" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="#ffffff" text-anchor="middle">Instant Activation</text>

  <!-- 3 Feature Pills (Exact DigiBayShop Card Style) -->
  ${pillNodes}

  <!-- Bottom Brand Bar -->
  <path d="M0 688 Q400 662 800 688 L800 800 L0 800 Z" fill="url(#acc)"/>
  <text x="400" y="754" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="800" fill="#ffffff" text-anchor="middle">buypremium.ai  •  Trusted Digital Store</text>
</svg>`;
}

const EMBLEMS = {
  gemini: `<path d="M60 4 C64 36 84 56 116 60 C84 64 64 84 60 116 C56 84 36 64 4 60 C36 56 56 36 60 4 Z" fill="#2563eb"/><circle cx="98" cy="22" r="8" fill="#8b5cf6"/>`,
  claude: `<rect x="8" y="8" width="104" height="104" rx="24" fill="#f97316"/><path d="M60 28 L86 92 H71 L66 78 H54 L49 92 H34 L60 28 Z M60 48 L57 65 H63 L60 48 Z" fill="#ffffff"/>`,
  cursor: `<rect x="6" y="14" width="108" height="92" rx="16" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/><path d="M28 46 L48 60 L28 74" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><line x1="58" y1="74" x2="92" y2="74" stroke="#34d399" stroke-width="7" stroke-linecap="round"/>`,
  wp: `<circle cx="60" cy="60" r="48" fill="none" stroke="#4f46e5" stroke-width="7"/><rect x="34" y="38" width="52" height="16" rx="4" fill="#4f46e5"/><rect x="34" y="60" width="24" height="24" rx="4" fill="#0ea5e9"/><rect x="62" y="60" width="24" height="24" rx="4" fill="#8b5cf6"/>`,
  seo: `<path d="M16 94 L42 64 L64 76 L102 28" fill="none" stroke="#10b981" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="102" cy="28" r="8" fill="#10b981"/>`,
  win: `<rect x="12" y="12" width="44" height="44" rx="6" fill="#0284c7"/><rect x="64" y="12" width="44" height="44" rx="6" fill="#0284c7"/><rect x="12" y="64" width="44" height="44" rx="6" fill="#0284c7"/><rect x="64" y="64" width="44" height="44" rx="6" fill="#0284c7"/>`,
  m365: `<rect x="14" y="14" width="42" height="42" rx="10" fill="#2563eb"/><rect x="64" y="14" width="42" height="42" rx="10" fill="#7c3aed"/><rect x="14" y="64" width="42" height="42" rx="10" fill="#10b981"/><rect x="64" y="64" width="42" height="42" rx="10" fill="#f59e0b"/>`,
  next: `<path d="M42 34 L16 60 L42 86 M78 34 L104 60 L78 86 M66 24 L54 96" fill="none" stroke="#38bdf8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
  adobe: `<circle cx="46" cy="48" r="28" fill="#ef4444" fill-opacity="0.88"/><circle cx="74" cy="48" r="28" fill="#f59e0b" fill-opacity="0.88"/><circle cx="60" cy="72" r="28" fill="#3b82f6" fill-opacity="0.88"/>`,
  linkedin: `<rect x="12" y="12" width="96" height="96" rx="20" fill="#0284c7"/><circle cx="40" cy="40" r="9" fill="#ffffff"/><rect x="32" y="56" width="16" height="36" rx="3" fill="#ffffff"/><path d="M58 56 H72 V62 C77 56 88 55 92 67 V92 H76 V71 C76 65 72 65 72 71 V92 H58 Z" fill="#ffffff"/>`,
};

const PRODUCTS = [
  {
    slug: 'google-gemini-pro-ai-subscription',
    theme: 'light',
    brand: 'Google Gemini Pro',
    badge: '৳200 OFFER',
    headline: 'Personal Plan + 2TB Google One',
    subline: 'Gemini Advanced, Docs AI & NotebookLM Plus',
    accent: '#2563eb',
    accent2: '#4f46e5',
    emblemSvg: EMBLEMS.gemini,
    pills: [{ t: 'Personal Plan', s: 'Your Gmail Account' }, { t: '2TB Storage', s: 'Drive & Photos' }, { t: 'Full Warranty', s: '1 Month Support' }],
  },
  {
    slug: 'claude-pro-ai-subscription',
    theme: 'dark',
    brand: 'Claude Pro AI',
    badge: 'PRO ACCESS',
    headline: 'Deep Reasoning & Coding Assistant',
    subline: 'Priority flagship models, Projects & Artifacts',
    accent: '#f97316',
    accent2: '#ea580c',
    emblemSvg: EMBLEMS.claude,
    pills: [{ t: '5x Usage', s: 'Higher Limits' }, { t: 'Projects', s: 'Code & Docs' }, { t: 'Fast Setup', s: 'Full Warranty' }],
  },
  {
    slug: 'cursor-pro-ai-editor',
    theme: 'dark',
    brand: 'Cursor Pro IDE',
    badge: 'DEVELOPER AI',
    headline: 'AI-Powered Code Editor',
    subline: 'Unlimited Tab completions & Multi-file Agent',
    accent: '#0ea5e9',
    accent2: '#2563eb',
    emblemSvg: EMBLEMS.cursor,
    pills: [{ t: 'Fast Requests', s: '500/Month' }, { t: 'Agent Mode', s: 'Multi-File Edit' }, { t: 'VS Code', s: '1-Click Import' }],
  },
  {
    slug: 'astra-agency-pro-wordpress-theme',
    theme: 'light',
    brand: 'Astra Agency Pro',
    badge: 'INSTANT ZIP',
    headline: 'Multipurpose WordPress Theme',
    subline: '250+ Starter Templates & WooCommerce Builder',
    accent: '#4f46e5',
    accent2: '#7c3aed',
    emblemSvg: EMBLEMS.wp,
    pills: [{ t: 'Instant ZIP', s: 'Auto Download' }, { t: '250+ Sites', s: 'Ready Demos' }, { t: '99+ Speed', s: 'Core Web Vitals' }],
  },
  {
    slug: 'rankboost-seo-pro-wordpress-plugin',
    theme: 'light',
    brand: 'RankBoost SEO Pro',
    badge: 'WP PLUGIN',
    headline: 'Schema & Technical SEO Suite',
    subline: 'Automated JSON-LD, XML Sitemaps & Redirects',
    accent: '#059669',
    accent2: '#0d9488',
    emblemSvg: EMBLEMS.seo,
    pills: [{ t: '20+ Schemas', s: 'Rich Snippets' }, { t: 'Instant ZIP', s: 'Clean Package' }, { t: 'WooCommerce', s: 'Product SEO' }],
  },
  {
    slug: 'windows-11-pro-retail-license-key',
    theme: 'light',
    brand: 'Windows 11 Pro',
    badge: 'RETAIL KEY',
    headline: 'Genuine 25-Char Activation Key',
    subline: 'Lifetime 1 PC Activation + Official Updates',
    accent: '#0284c7',
    accent2: '#1d4ed8',
    emblemSvg: EMBLEMS.win,
    pills: [{ t: 'Auto Key', s: 'Instant Vault' }, { t: 'Lifetime', s: '1 PC Retail' }, { t: 'Global', s: 'All Languages' }],
  },
  {
    slug: 'microsoft-365-one-year-subscription',
    theme: 'light',
    brand: 'Microsoft 365',
    badge: '1 YEAR PLAN',
    headline: 'Office Apps + 1TB OneDrive Cloud',
    subline: 'Word, Excel, PowerPoint across 5 Devices',
    accent: '#2563eb',
    accent2: '#7c3aed',
    emblemSvg: EMBLEMS.m365,
    pills: [{ t: '1TB Cloud', s: 'Private Drive' }, { t: '5 Devices', s: 'PC, Mac, Mobile' }, { t: '12 Months', s: 'Full Warranty' }],
  },
  {
    slug: 'nextsaas-pro-nextjs-template',
    theme: 'dark',
    brand: 'NextSaaS Pro',
    badge: 'SOURCE CODE',
    headline: 'Next.js + Tailwind Boilerplate',
    subline: '35+ Production Sections & Dashboard UI Kit',
    accent: '#38bdf8',
    accent2: '#2563eb',
    emblemSvg: EMBLEMS.next,
    pills: [{ t: 'Instant ZIP', s: 'Full Source' }, { t: 'Commercial', s: 'Unlimited Use' }, { t: 'SEO Ready', s: '98+ Lighthouse' }],
  },
  {
    slug: 'adobe-creative-cloud-all-apps',
    theme: 'dark',
    brand: 'Adobe Creative Cloud',
    badge: 'ALL 20+ APPS',
    headline: 'Photoshop, Premiere & Firefly AI',
    subline: '100GB Cloud Storage on Your Own Adobe ID',
    accent: '#dc2626',
    accent2: '#9333ea',
    emblemSvg: EMBLEMS.adobe,
    pills: [{ t: '20+ Apps', s: 'Desktop & iPad' }, { t: 'Firefly AI', s: 'Gen Fill' }, { t: '2 Devices', s: 'Win & macOS' }],
  },
  {
    slug: 'linkedin-premium-career-business',
    theme: 'light',
    brand: 'LinkedIn Premium',
    badge: 'SAVE 80%',
    headline: 'Career & Business Official Voucher',
    subline: 'InMail Credits, Learning & Profile Insights',
    accent: '#0284c7',
    accent2: '#1e40af',
    emblemSvg: EMBLEMS.linkedin,
    pills: [{ t: 'Voucher Link', s: 'Official Redeem' }, { t: 'Learning', s: '21K+ Courses' }, { t: '6M / 12M', s: 'Flexible Plans' }],
  },
];

async function main() {
  for (const item of PRODUCTS) {
    const svg = makeDigiBayCard(item);
    const filePath = `products/${item.slug}.svg`;
    const { error: upErr } = await sb.storage
      .from(BUCKET)
      .upload(filePath, Buffer.from(svg, 'utf-8'), { contentType: 'image/svg+xml', upsert: true });

    if (upErr) {
      console.error('Upload error:', item.slug, upErr.message);
      continue;
    }

    const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(filePath);
    const url = `${pub.publicUrl}?v=4`;
    await sb.from('products').update({ thumbnail_url: url }).eq('slug', item.slug);
    console.log('✅ Uploaded DigiBay-style 1:1 promo card ->', item.slug);
  }
  console.log('🎉 ALL 10 DIGIBAY-STYLE PRODUCT CARDS LIVE IN SUPABASE!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
