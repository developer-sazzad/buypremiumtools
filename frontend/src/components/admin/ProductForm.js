'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Upload, CheckCircle2 } from 'lucide-react';
import { API_URL, apiFetch, getStoredToken } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';

const INITIAL = {
  title: '', short_description: '', description: '', product_type: 'subscription',
  regular_price: 1000, sale_price: '', stock_status: 'in_stock', status: 'published',
  is_featured: false, is_trending: false, is_bestseller: false, thumbnail_url: '',
  delivery_method: 'subscription_manual', delivery_time_text: '15 Mins – 3 Working Hours',
  warranty_text: 'Full Period Warranty', activation_instructions: '',
  subscription_duration_days: 30, download_limit: 5, download_expiry_days: 365,
  category_ids: [], featuresText: '',
};

export default function ProductForm({ productId = null }) {
  const router = useRouter();
  const { notify } = useApp();
  const [form, setForm] = useState(INITIAL);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImageUpload = (file) => {
    if (!file) return;
    setUploadingImage(true);
    setUploadProgress(5);

    const fd = new FormData();
    fd.append('image', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/admin/uploads/image`, true);
    const token = getStoredToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const pct = Math.min(95, Math.round((ev.loaded / ev.total) * 100));
        setUploadProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && res?.data?.url) {
          setUploadProgress(100);
          setForm((prev) => ({ ...prev, thumbnail_url: res.data.url }));
          notify('Image uploaded! Click Update/Create Product to save.');
        } else {
          notify(res?.message || 'Image upload failed', 'error');
          setUploadProgress(0);
        }
      } catch {
        notify('Invalid upload response', 'error');
        setUploadProgress(0);
      } finally {
        setUploadingImage(false);
      }
    };

    xhr.onerror = () => {
      notify('Network error during image upload', 'error');
      setUploadingImage(false);
      setUploadProgress(0);
    };

    xhr.send(fd);
  };

  useEffect(() => {
    apiFetch('/categories?all=true').then((r) => setCategories(r.data || [])).catch(() => {});
    if (productId) {
      apiFetch(`/products/${productId}`).then((r) => {
        const p = r.data;
        if (p) {
          setForm({
            ...INITIAL,
            ...p,
            sale_price: p.sale_price ?? '',
            category_ids: (p.categories || []).map((c) => c.id),
            featuresText: Array.isArray(p.features) ? p.features.join('\n') : '',
          });
        }
      }).catch(() => {});
    }
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        short_description: form.short_description,
        description: form.description,
        product_type: form.product_type,
        regular_price: Number(form.regular_price),
        sale_price: form.sale_price !== '' ? Number(form.sale_price) : null,
        stock_status: form.stock_status,
        status: form.status,
        is_featured: Boolean(form.is_featured),
        is_trending: Boolean(form.is_trending),
        is_bestseller: Boolean(form.is_bestseller),
        thumbnail_url: form.thumbnail_url,
        delivery_method: form.delivery_method,
        delivery_time_text: form.delivery_time_text,
        warranty_text: form.warranty_text,
        activation_instructions: form.activation_instructions,
        subscription_duration_days: form.subscription_duration_days ? Number(form.subscription_duration_days) : null,
        download_limit: Number(form.download_limit || 5),
        download_expiry_days: Number(form.download_expiry_days || 365),
        category_ids: form.category_ids,
        features: form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
      };

      if (productId) {
        await apiFetch(`/products/${productId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Product updated!');
      } else {
        await apiFetch('/products', { method: 'POST', body: JSON.stringify(payload) });
        notify('Product created!');
      }
      router.push('/admin/products');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/admin/products" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Products
      </Link>
      <div className="card p-6 sm:p-8 space-y-5">
        <h1 className="text-xl font-extrabold text-slate-900">{productId ? 'Edit Product' : 'Create New Product'}</h1>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">Product Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="font-bold block mb-1">Product Type</label>
              <select value={form.product_type} onChange={(e) => setForm({ ...form, product_type: e.target.value })} className="input-field">
                <option value="downloadable">Downloadable (ZIP/PDF)</option>
                <option value="subscription">Subscription (Gemini Pro / AI)</option>
                <option value="license_key">License Key</option>
                <option value="manual_digital">Manual Digital Service</option>
                <option value="variable">Variable Product</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Delivery Method</label>
              <select value={form.delivery_method} onChange={(e) => setForm({ ...form, delivery_method: e.target.value })} className="input-field">
                <option value="instant_download">Instant Private Download</option>
                <option value="license_auto">Auto License Key</option>
                <option value="subscription_manual">Subscription Manual Fulfillment</option>
                <option value="manual_fulfillment">Manual Digital Fulfillment</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Regular Price (৳) *</label>
              <input type="number" required value={form.regular_price} onChange={(e) => setForm({ ...form, regular_price: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="font-bold block mb-1">Sale Price (৳)</label>
              <input type="number" value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} className="input-field" placeholder="Optional" />
            </div>
            <div>
              <label className="font-bold block mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-field">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Stock Status</label>
              <select value={form.stock_status} onChange={(e) => setForm({ ...form, stock_status: e.target.value })} className="input-field">
                <option value="in_stock">In Stock</option>
                <option value="out_of_stock">Out of Stock</option>
                <option value="limited">Limited</option>
              </select>
            </div>
            <div className="sm:col-span-2 space-y-3">
              <label className="font-bold block">Product Image (Upload or URL)</label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50">
                {form.thumbnail_url ? (
                  <img
                    src={form.thumbnail_url}
                    alt="Product preview"
                    className="h-24 w-24 rounded-xl object-cover border border-zinc-200 shrink-0 bg-white"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-xl bg-zinc-200/70 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0">
                    <Upload className="h-6 w-6" />
                  </div>
                )}

                <div className="flex-1 w-full space-y-2.5">
                  <label className="btn-secondary cursor-pointer inline-flex">
                    <Upload className="h-4 w-4" />
                    <span>{uploadingImage ? `Uploading ${uploadProgress}%...` : 'Upload New Image'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) => handleImageUpload(e.target.files?.[0])}
                    />
                  </label>

                  {(uploadingImage || uploadProgress === 100) && (
                    <div className="space-y-1">
                      <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-[13px] font-medium text-emerald-600 flex items-center gap-1">
                        {uploadProgress === 100 ? (
                          <><CheckCircle2 className="h-4 w-4" /> Upload complete (100%) — save product to apply!</>
                        ) : (
                          `Uploading to Supabase Storage... ${uploadProgress}%`
                        )}
                      </p>
                    </div>
                  )}

                  <input
                    value={form.thumbnail_url}
                    onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })}
                    className="input-field"
                    placeholder="Or paste image URL (https://...)"
                  />
                </div>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">Categories</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const checked = form.category_ids.includes(c.id);
                  return (
                    <label key={c.id} className={`cursor-pointer rounded-lg border px-2.5 py-1 ${checked ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-200'}`}>
                      <input type="checkbox" className="hidden" checked={checked} onChange={() => setForm((prev) => ({ ...prev, category_ids: checked ? prev.category_ids.filter((id) => id !== c.id) : [...prev.category_ids, c.id] }))} />
                      {c.name}
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">Short Description</label>
              <input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">Full Description</label>
              <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">Key Features (one per line)</label>
              <textarea rows={3} value={form.featuresText} onChange={(e) => setForm({ ...form, featuresText: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2 flex gap-4 pt-1">
              <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured</label>
              <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.is_trending} onChange={(e) => setForm({ ...form, is_trending: e.target.checked })} /> Trending</label>
              <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.is_bestseller} onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })} /> Bestseller</label>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Link href="/admin/products" className="btn-secondary">Cancel</Link>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : productId ? 'Update Product' : 'Create Product'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
