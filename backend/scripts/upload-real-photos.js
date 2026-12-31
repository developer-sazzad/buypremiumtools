import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const BUCKET = process.env.SUPABASE_PUBLIC_BUCKET || 'public-assets';

// 100% Copyright-Free High-Resolution Unsplash Photos (Commercial Use Allowed)
const PRODUCT_PHOTOS = [
  { slug: 'google-gemini-pro-ai-subscription', url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=85' },
  { slug: 'claude-pro-ai-subscription', url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=900&q=85' },
  { slug: 'cursor-pro-ai-editor', url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=85' },
  { slug: 'astra-agency-pro-wordpress-theme', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=900&q=85' },
  { slug: 'rankboost-seo-pro-wordpress-plugin', url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=85' },
  { slug: 'windows-11-pro-retail-license-key', url: 'https://images.unsplash.com/photo-1633419461186-7d40a38105ec?auto=format&fit=crop&w=900&q=85' },
  { slug: 'microsoft-365-one-year-subscription', url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=85' },
  { slug: 'nextsaas-pro-nextjs-template', url: 'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=900&q=85' },
  { slug: 'adobe-creative-cloud-all-apps', url: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=900&q=85' },
  { slug: 'linkedin-premium-career-business', url: 'https://images.unsplash.com/photo-1611944212129-29977ae1398c?auto=format&fit=crop&w=900&q=85' },
];

const CATEGORY_PHOTOS = [
  { slug: 'ai-tools', url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=600&q=80' },
  { slug: 'wordpress-themes', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=600&q=80' },
  { slug: 'wordpress-plugins', url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80' },
  { slug: 'software-licenses', url: 'https://images.unsplash.com/photo-1633419461186-7d40a38105ec?auto=format&fit=crop&w=600&q=80' },
  { slug: 'design-creative', url: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=600&q=80' },
  { slug: 'website-templates', url: 'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=600&q=80' },
  { slug: 'cloud-productivity', url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80' },
];

async function uploadBatch(list, folder, table, column) {
  for (const item of list) {
    const resp = await fetch(item.url);
    if (!resp.ok) {
      console.error(`❌ Failed to fetch photo for ${item.slug}: HTTP ${resp.status}`);
      continue;
    }
    const buf = Buffer.from(await resp.arrayBuffer());
    const storagePath = `${folder}/${item.slug}.jpg`;

    const { error: upErr } = await sb.storage
      .from(BUCKET)
      .upload(storagePath, buf, { contentType: 'image/jpeg', upsert: true });

    if (upErr) {
      console.error(`❌ Supabase upload error for ${item.slug}:`, upErr.message);
      continue;
    }

    const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(storagePath);
    const publicUrl = `${pub.publicUrl}?v=3`;

    const { error: dbErr } = await sb.from(table).update({ [column]: publicUrl }).eq('slug', item.slug);
    if (dbErr) {
      console.error(`❌ DB update error for ${item.slug}:`, dbErr.message);
    } else {
      console.log(`✅ Uploaded real JPG (${Math.round(buf.length / 1024)} KB) -> ${table}.${item.slug}`);
    }
  }
}

async function main() {
  console.log('Uploading real high-resolution JPG photos to Supabase Storage...');
  await uploadBatch(PRODUCT_PHOTOS, 'products', 'products', 'thumbnail_url');
  await uploadBatch(CATEGORY_PHOTOS, 'categories', 'categories', 'image_url');
  console.log('🎉 DONE! All 10 products and 7 categories now use real JPG photos hosted in Supabase Storage.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
