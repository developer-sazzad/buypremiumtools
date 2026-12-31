'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2, ShieldCheck, Zap, Star, ShoppingCart, MessageCircle, Heart, Clock, KeyRound, FileArchive, Sparkles,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { apiFetch } from '@/lib/api/client';
import ProductCard from '@/components/store/ProductCard';

const TONE_CLASSES = {
  blue: 'bg-blue-50 border-blue-100 text-blue-900',
  green: 'bg-emerald-50 border-emerald-100 text-emerald-900',
  amber: 'bg-amber-50 border-amber-100 text-amber-900',
  rose: 'bg-rose-50 border-rose-100 text-rose-900',
};

export default function ProductDetailClient({ product }) {
  const router = useRouter();
  const { addToCart, notify, user } = useApp();

  const variations = product.product_variations || [];
  const defaultVar = variations.find((v) => v.is_default) || variations[0] || null;
  const [selectedVar, setSelectedVar] = useState(defaultVar);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [reviews, setReviews] = useState(product.product_reviews || []);
  const [reviewForm, setReviewForm] = useState({ author_name: user?.full_name || '', rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const images = [product.thumbnail_url, ...(product.product_images || []).map((i) => i.image_url)].filter(Boolean);
  const [activeImage, setActiveImage] = useState(images[0] || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80');

  const regularPrice = selectedVar ? Number(selectedVar.regular_price) : Number(product.regular_price);
  const salePrice = selectedVar
    ? selectedVar.sale_price !== null ? Number(selectedVar.sale_price) : null
    : product.sale_price !== null ? Number(product.sale_price) : null;
  const effectivePrice = salePrice && salePrice < regularPrice ? salePrice : regularPrice;
  const inStock = (selectedVar ? selectedVar.stock_status : product.stock_status) !== 'out_of_stock';

  const handleBuyNow = async () => {
    await addToCart(product.id, selectedVar?.id || null, quantity, false);
    router.push('/checkout');
  };

  const handleWishlist = async () => {
    if (!user) { notify('Please sign in to save items to your wishlist.', 'error'); return; }
    try {
      const res = await apiFetch('/wishlist/toggle', { method: 'POST', body: JSON.stringify({ product_id: product.id }) });
      notify(res.data?.saved ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await apiFetch(`/products/${product.id}/reviews`, { method: 'POST', body: JSON.stringify(reviewForm) });
      setReviews((prev) => [res.data, ...prev]);
      setReviewForm({ author_name: user?.full_name || '', rating: 5, comment: '' });
      notify('Review submitted!');
    } catch (err) {
      notify(err.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-[1420px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
      <nav className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
        <Link href="/" className="hover:text-blue-600">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-blue-600">Shop</Link>
        <span>/</span>
        <span className="text-slate-900 font-semibold truncate">{product.title}</span>
      </nav>

      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-card grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-3">
          <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/80">
            <img src={activeImage} alt={product.title} className="h-full w-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto">
              {images.map((img, i) => (
                <button key={i} onClick={() => setActiveImage(img)} className={`h-16 w-16 rounded-xl overflow-hidden border-2 shrink-0 ${activeImage === img ? 'border-blue-600' : 'border-slate-200'}`}>
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold px-3 py-0.5">
                {product.product_type === 'downloadable' && <FileArchive className="h-3.5 w-3.5" />}
                {product.product_type === 'license_key' && <KeyRound className="h-3.5 w-3.5" />}
                {product.product_type === 'subscription' && <Sparkles className="h-3.5 w-3.5" />}
                {product.product_type.replace('_', ' ').toUpperCase()}
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                {inStock ? '✓ In Stock' : 'Out of Stock'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">{product.title}</h1>
            <div className="flex items-center gap-3 mt-2.5 text-xs text-slate-500">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= Math.round(Number(product.rating_avg || 5)) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />)}
              </div>
              <span className="font-semibold text-slate-700">{product.rating_avg || '5.0'}</span>
              <span>({reviews.length} reviews)</span>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{product.short_description}</p>

          {Array.isArray(product.highlights) && product.highlights.length > 0 && (
            <div className="space-y-2">
              {product.highlights.map((h, idx) => (
                <div key={idx} className={`rounded-xl border px-4 py-2.5 text-xs ${TONE_CLASSES[h.tone] || TONE_CLASSES.blue}`}>
                  <p className="font-bold">{h.title}</p>
                  <p className="opacity-85 mt-0.5">{h.text}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-baseline gap-3 pt-1">
            <span className="text-3xl font-extrabold text-blue-600">{formatPrice(effectivePrice)}</span>
            {salePrice && salePrice < regularPrice && (
              <span className="text-base text-slate-400 line-through font-semibold">{formatPrice(regularPrice)}</span>
            )}
          </div>

          {variations.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Select Plan / Variation:</label>
              <div className="flex flex-wrap gap-2">
                {variations.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVar(v)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold border transition ${selectedVar?.id === v.id ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'}`}
                  >
                    {v.name} — {formatPrice(v.sale_price ?? v.regular_price)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
              <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="px-3.5 py-2.5 text-sm font-bold text-slate-600">-</button>
              <span className="px-3 text-sm font-bold">{quantity}</span>
              <button onClick={() => setQuantity((q) => Math.min(20, q + 1))} className="px-3.5 py-2.5 text-sm font-bold text-slate-600">+</button>
            </div>
            <button disabled={!inStock} onClick={() => addToCart(product.id, selectedVar?.id || null, quantity)} className="btn-primary flex-1 py-3">
              <ShoppingCart className="h-4 w-4" /> Add to Cart
            </button>
            <button disabled={!inStock} onClick={handleBuyNow} className="btn-emerald flex-1 py-3">
              <Zap className="h-4 w-4" /> Buy Now
            </button>
            <button onClick={handleWishlist} className="btn-secondary p-3" title="Save to Wishlist"><Heart className="h-4 w-4" /></button>
          </div>

          <a href={`https://wa.me/8801700000000?text=${encodeURIComponent(`Hi, I want to inquire about ${product.title}`)}`} target="_blank" rel="noreferrer" className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 py-2.5 text-xs font-bold transition">
            <MessageCircle className="h-4 w-4" /> Ask or Order via WhatsApp
          </a>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <div><p className="font-bold text-slate-800">Delivery Time</p><p className="text-slate-500">{product.delivery_time_text || 'Instant – 3 Working Hours'}</p></div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div><p className="font-bold text-slate-800">Warranty</p><p className="text-slate-500">{product.warranty_text || '100% Replacement Guarantee'}</p></div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card overflow-hidden">
        <div className="flex border-b border-slate-100 overflow-x-auto px-4">
          {[
            { id: 'description', label: 'Description & Features' },
            { id: 'specs', label: 'Specifications' },
            { id: 'instructions', label: 'Delivery & Activation' },
            { id: 'reviews', label: `Reviews (${reviews.length})` },
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-5 py-4 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
              {tab.label}
            </button>
          ))}
        </div>
        <div className="p-6 sm:p-8">
          {activeTab === 'description' && (
            <div className="space-y-6">
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{product.description}</p>
              {Array.isArray(product.features) && product.features.length > 0 && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {product.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> <span>{f}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {activeTab === 'specs' && (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {(product.specifications || []).map((s, i) => (
                  <tr key={i}><td className="py-3 font-semibold text-slate-700 w-1/3">{s.label}</td><td className="py-3 text-slate-600">{s.value}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {activeTab === 'instructions' && (
            <p className="text-sm text-slate-700 leading-relaxed">{product.activation_instructions || 'Delivered securely inside your Customer Dashboard right after payment verification.'}</p>
          )}
          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                    <div className="flex justify-between"><span className="text-sm font-bold">{r.author_name}</span><span className="text-amber-500 text-xs">{'★'.repeat(r.rating)}</span></div>
                    <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReviewSubmit} className="lg:col-span-5 rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
                <h3 className="text-sm font-bold text-slate-900">Write a Review</h3>
                <input required value={reviewForm.author_name} onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })} placeholder="Your Name" className="input-field py-2 text-xs" />
                <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })} className="input-field py-2 text-xs">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
                <textarea required rows={3} value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="Your review..." className="input-field py-2 text-xs" />
                <button type="submit" disabled={submittingReview} className="btn-primary w-full py-2 text-xs">{submittingReview ? 'Submitting...' : 'Submit Review'}</button>
              </form>
            </div>
          )}
        </div>
      </div>

      {product.related_products && product.related_products.length > 0 && (
        <section>
          <h2 className="text-xl font-extrabold text-slate-900 mb-5">Related Digital Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {product.related_products.map((rp) => <ProductCard key={rp.id} product={rp} />)}
          </div>
        </section>
      )}
    </div>
  );
}
