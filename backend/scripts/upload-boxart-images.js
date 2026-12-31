import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const BUCKET = process.env.SUPABASE_PUBLIC_BUCKET || 'public-assets';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Generates a clean 3D Retail Software Box / Subscription Card on a pure soft-white
 * studio backdrop (URCDKey / Retail Box-Art aesthetic, 100% original & copyright-free).
 */
function makeRetailBoxArt({
  brandTop,
  productName,
  edition,
  specLine,
  bottomBadge,
  boxColor1,
  boxColor2,
  spineColor,
  accentColor,
  iconSvg,
}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <radialGradient id="studioBg" cx="50%" cy="42%" r="60%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#f1f5f9"/>
    </radialGradient>
    <linearGradient id="frontFace" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${boxColor1}"/>
      <stop offset="100%" stop-color="${boxColor2}"/>
    </linearGradient>
    <linearGradient id="gloss" x1="0%" y1="0%" x2="100%" y2="60%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <filter id="floorShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="20"/>
    </filter>
  </defs>

  <!-- Clean Soft White Studio Background -->
  <rect width="800" height="800" fill="url(#studioBg)"/>

  <!-- Realistic Ground Shadow -->
  <ellipse cx="412" cy="706" rx="235" ry="26" fill="#0f172a" fill-opacity="0.18" filter="url(#floorShadow)"/>

  <!-- 3D Box Left Spine (Perspective) -->
  <polygon points="154,126 224,96 224,690 154,658" fill="${spineColor}"/>
  <polygon points="154,126 224,96 224,690 154,658" fill="#000000" fill-opacity="0.18"/>
  <text x="192" y="420" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" letter-spacing="3" fill="#ffffff" fill-opacity="0.72" transform="rotate(-90 192 420)" text-anchor="middle">${esc(brandTop.toUpperCase())}</text>

  <!-- 3D Box Front Face -->
  <rect x="224" y="96" width="424" height="594" rx="14" fill="url(#frontFace)"/>
  <!-- Subtle Glossy Diagonal Sheen -->
  <polygon points="224,96 648,96 648,360 224,520" fill="url(#gloss)"/>
  <!-- Crisp Box Edge Highlight -->
  <rect x="224.75" y="96.75" width="422.5" height="592.5" rx="13.5" fill="none" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>

  <!-- Top Brand Label on Box -->
  <text x="262" y="152" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" letter-spacing="2" fill="#ffffff" fill-opacity="0.82">${esc(brandTop.toUpperCase())}</text>
  <rect x="262" y="168" width="48" height="4" rx="2" fill="${accentColor}"/>

  <!-- Center Product Emblem -->
  <rect x="356" y="218" width="160" height="160" rx="34" fill="#ffffff" fill-opacity="0.14" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.5"/>
  <g transform="translate(386, 248)">${iconSvg}</g>

  <!-- Main Product Title & Edition on Box -->
  <text x="436" y="446" font-family="Segoe UI, Arial, sans-serif" font-size="38" font-weight="900" fill="#ffffff" text-anchor="middle">${esc(productName)}</text>
  <text x="436" y="486" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" fill="${accentColor}" text-anchor="middle">${esc(edition)}</text>
  <text x="436" y="524" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="500" fill="#ffffff" fill-opacity="0.82" text-anchor="middle">${esc(specLine)}</text>

  <!-- Bottom Retail Seal Bar on Box -->
  <rect x="262" y="584" width="348" height="62" rx="14" fill="#000000" fill-opacity="0.26" stroke="#ffffff" stroke-opacity="0.18"/>
  <text x="436" y="622" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" letter-spacing="0.8" fill="#ffffff" text-anchor="middle">${esc(bottomBadge)}</text>
</svg>`;
}

const ICONS = {
  gemini: `<path d="M50 2 C53 29 71 47 98 50 C71 53 53 71 50 98 C47 71 29 53 2 50 C29 47 47 29 50 2 Z" fill="#ffffff"/><circle cx="82" cy="18" r="7" fill="#38bdf8"/>`,
  claude: `<path d="M50 14 L78 86 H62 L56 70 H44 L38 86 H22 L50 14 Z M50 38 L46 56 H54 L50 38 Z" fill="#ffffff"/>`,
  cursor: `<path d="M24 30 L52 50 L24 70" fill="none" stroke="#38bdf8" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><line x1="56" y1="70" x2="84" y2="70" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/>`,
  wp: `<circle cx="50" cy="50" r="38" fill="none" stroke="#ffffff" stroke-width="6"/><rect x="30" y="32" width="40" height="12" rx="3" fill="#ffffff"/><rect x="30" y="50" width="18" height="18" rx="3" fill="#38bdf8"/><rect x="52" y="50" width="18" height="18" rx="3" fill="#c4b5fd"/>`,
  seo: `<path d="M14 78 L38 52 L56 64 L86 24" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="86" cy="24" r="7" fill="#6ee7b7"/>`,
  win: `<rect x="12" y="12" width="35" height="35" rx="4" fill="#ffffff"/><rect x="53" y="12" width="35" height="35" rx="4" fill="#ffffff"/><rect x="12" y="53" width="35" height="35" rx="4" fill="#ffffff"/><rect x="53" y="53" width="35" height="35" rx="4" fill="#ffffff"/>`,
  m365: `<rect x="12" y="12" width="34" height="34" rx="8" fill="#ffffff"/><rect x="54" y="12" width="34" height="34" rx="8" fill="#93c5fd"/><rect x="12" y="54" width="34" height="34" rx="8" fill="#6ee7b7"/><rect x="54" y="54" width="34" height="34" rx="8" fill="#fde68a"/>`,
  next: `<path d="M36 28 L14 50 L36 72 M64 28 L86 50 L64 72 M56 20 L44 80" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
  adobe: `<circle cx="38" cy="40" r="24" fill="#ffffff" fill-opacity="0.92"/><circle cx="62" cy="40" r="24" fill="#fde047" fill-opacity="0.88"/><circle cx="50" cy="62" r="24" fill="#93c5fd" fill-opacity="0.88"/>`,
  linkedin: `<circle cx="34" cy="30" r="8" fill="#ffffff"/><rect x="27" y="45" width="14" height="32" rx="3" fill="#ffffff"/><path d="M50 45 H62 V51 C66 45 76 44 80 55 V77 H66 V59 C66 53 62 53 62 59 V77 H50 Z" fill="#ffffff"/>`,
};

const BOXES = [
  { slug: 'google-gemini-pro-ai-subscription', brandTop: 'Google AI Pro', productName: 'Gemini AI Pro', edition: '18 Months • 5TB Storage', specLine: 'Personal Plan • Gemini Advanced', bottomBadge: '৳200 PERSONAL OFFER', boxColor1: '#1d4ed8', boxColor2: '#1e3a8a', spineColor: '#172554', accentColor: '#93c5fd', iconSvg: ICONS.gemini },
  { slug: 'claude-pro-ai-subscription', brandTop: 'Anthropic AI', productName: 'Claude Pro', edition: 'Coding & Reasoning', specLine: 'Priority Models • Projects & Artifacts', bottomBadge: 'VERIFIED SUBSCRIPTION', boxColor1: '#c2410c', boxColor2: '#7c2d12', spineColor: '#431407', accentColor: '#fed7aa', iconSvg: ICONS.claude },
  { slug: 'cursor-pro-ai-editor', brandTop: 'AI Code Editor', productName: 'Cursor Pro', edition: 'Developer Edition', specLine: 'Fast AI Requests • Multi-File Agent', bottomBadge: 'PRO DEVELOPER PLAN', boxColor1: '#18181b', boxColor2: '#09090b', spineColor: '#000000', accentColor: '#38bdf8', iconSvg: ICONS.cursor },
  { slug: 'astra-agency-pro-wordpress-theme', brandTop: 'WordPress Theme', productName: 'Astra Pro', edition: 'Agency Bundle', specLine: '250+ Starter Templates • Clean ZIP', bottomBadge: 'INSTANT DOWNLOAD', boxColor1: '#4f46e5', boxColor2: '#312e81', spineColor: '#1e1b4b', accentColor: '#c7d2fe', iconSvg: ICONS.wp },
  { slug: 'rankboost-seo-pro-wordpress-plugin', brandTop: 'WordPress Plugin', productName: 'RankBoost SEO', edition: 'Pro Schema Suite', specLine: 'JSON-LD • XML Sitemaps • WooCommerce', bottomBadge: 'INSTANT DOWNLOAD', boxColor1: '#059669', boxColor2: '#065f46', spineColor: '#064e3b', accentColor: '#a7f3d0', iconSvg: ICONS.seo },
  { slug: 'windows-11-pro-retail-license-key', brandTop: 'Microsoft Windows', productName: 'Windows 11 Pro', edition: 'Retail Activation Key', specLine: '1 PC Lifetime • 32/64-bit Global', bottomBadge: 'GENUINE RETAIL KEY', boxColor1: '#0284c7', boxColor2: '#0369a1', spineColor: '#0c4a6e', accentColor: '#bae6fd', iconSvg: ICONS.win },
  { slug: 'microsoft-365-one-year-subscription', brandTop: 'Microsoft Office', productName: 'Microsoft 365', edition: '1 Year • 1TB OneDrive', specLine: 'Word, Excel, PowerPoint • 5 Devices', bottomBadge: '12 MONTHS WARRANTY', boxColor1: '#2563eb', boxColor2: '#4338ca', spineColor: '#1e1b4b', accentColor: '#bfdbfe', iconSvg: ICONS.m365 },
  { slug: 'nextsaas-pro-nextjs-template', brandTop: 'Next.js Template', productName: 'NextSaaS Pro', edition: 'Commercial Kit', specLine: '35+ Sections • Tailwind CSS Source', bottomBadge: 'INSTANT SOURCE ZIP', boxColor1: '#27272a', boxColor2: '#18181b', spineColor: '#09090b', accentColor: '#7dd3fc', iconSvg: ICONS.next },
  { slug: 'adobe-creative-cloud-all-apps', brandTop: 'Adobe Cloud', productName: 'Creative Cloud', edition: 'All 20+ Apps + AI', specLine: 'Photoshop, Premiere • 100GB Cloud', bottomBadge: 'OFFICIAL ID INVITE', boxColor1: '#dc2626', boxColor2: '#991b1b', spineColor: '#450a0a', accentColor: '#fecaca', iconSvg: ICONS.adobe },
  { slug: 'linkedin-premium-career-business', brandTop: 'LinkedIn Pro', productName: 'LinkedIn Premium', edition: 'Career & Business', specLine: 'InMail Credits • LinkedIn Learning', bottomBadge: 'OFFICIAL VOUCHER', boxColor1: '#0369a1', boxColor2: '#1e40af', spineColor: '#172554', accentColor: '#bae6fd', iconSvg: ICONS.linkedin },
];

async function main() {
  for (const item of BOXES) {
    const svg = makeRetailBoxArt(item);
    const filePath = `products/${item.slug}.svg`;
    const { error: upErr } = await sb.storage
      .from(BUCKET)
      .upload(filePath, Buffer.from(svg, 'utf-8'), { contentType: 'image/svg+xml', upsert: true });

    if (upErr) {
      console.error('Upload error:', item.slug, upErr.message);
      continue;
    }

    const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(filePath);
    const url = `${pub.publicUrl}?v=5`;
    await sb.from('products').update({ thumbnail_url: url }).eq('slug', item.slug);
    console.log('✅ Uploaded 3D Retail Box-Art ->', item.slug);
  }

  // Update Google Gemini AI Pro to 18 Months + 5TB Storage (৳200 Personal Plan)
  const { data: gem } = await sb
    .from('products')
    .update({
      title: 'Google Gemini AI Pro — 18 Months Personal Plan (5TB Storage)',
      short_description: '18 Months Google Gemini AI Pro Personal Plan with 5TB Google One cloud storage, Gemini Advanced models, and Workspace AI.',
      description:
        'Get 18 Months of Google Gemini AI Pro Personal Plan with 5TB Google One cloud storage across Drive, Gmail, and Photos, plus Gemini Advanced flagship reasoning models, Deep Research, NotebookLM Plus, and Gemini inside Google Docs & Gmail. Personal Gmail login access is required for setup and activation.',
      regular_price: 2200,
      sale_price: 200,
      subscription_duration_days: 540,
      features: [
        '18 Months Full Gemini AI Pro Personal Plan',
        '5TB Private Google One Cloud Storage (Drive, Gmail, Photos)',
        'Access to Flagship Gemini Advanced AI Models',
        'Gemini integrated in Docs, Gmail, Slides & Sheets',
        'NotebookLM Plus with extended research limits',
        'Full period warranty & fast support',
      ],
      specifications: [
        { label: 'Duration', value: '18 Months (540 Days)' },
        { label: 'Cloud Storage', value: '5TB Google One Storage' },
        { label: 'Plan Type', value: 'Personal Plan (Your Gmail Account)' },
        { label: 'Activation', value: 'Gmail Login Access Required' },
        { label: 'Delivery Time', value: '15 Mins – 3 Working Hours' },
      ],
      highlights: [
        { tone: 'blue', title: '18 Months + 5TB Cloud Storage', text: 'Full 18-month Gemini AI Pro Personal Plan with 5TB Google One storage included.' },
        { tone: 'green', title: 'Special Discount: ৳200 BDT', text: 'Limited-time Bangladesh offer — save over 90% on the personal plan.' },
        { tone: 'amber', title: 'Personal Gmail Activation', text: 'Gmail login access is required for activation. Coordinate securely with support.' },
      ],
    })
    .eq('slug', 'google-gemini-pro-ai-subscription')
    .select('id')
    .maybeSingle();

  if (gem?.id) {
    await sb
      .from('product_variations')
      .update({
        name: '18 Months Personal Plan (5TB Storage)',
        regular_price: 2200,
        sale_price: 200,
        duration_days: 540,
      })
      .eq('product_id', gem.id)
      .eq('sku', 'GEM-1M');
    console.log('✅ Updated Gemini AI Pro to 18 Months + 5TB Storage (৳200)');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
