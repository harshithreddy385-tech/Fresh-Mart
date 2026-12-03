import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShieldCheck, ShoppingCart, Star, Truck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { FALLBACK_IMAGE, formatCurrency } from '../config/theme';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, wishlistIds, settings, showToast } = useStore();

  const [data, setData] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await apiRequest(`/store/products/${slug}`);
        setData(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to post a review', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await apiRequest(`/store/products/${data.product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify(reviewForm),
      });
      setData((prev) => ({
        ...prev,
        reviews: res.reviews,
        product: {
          ...prev.product,
          rating_avg: res.rating_avg,
          rating_count: res.rating_count,
        },
      }));
      setReviewForm({ rating: 5, title: '', comment: '' });
      showToast('Review submitted!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-3">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Link to="/shop" className="text-brand font-semibold hover:underline">
          Back to Shop
        </Link>
      </div>
    );
  }

  const { product, reviews, related } = data;
  const symbol = settings?.currency_symbol || '₹';
  const imgUrl = Array.isArray(product.images) && product.images[0] ? product.images[0] : FALLBACK_IMAGE;
  const isWishlisted = wishlistIds.includes(product.id);
  const specs = product.specs && typeof product.specs === 'object' ? Object.entries(product.specs) : [];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-9 sm:space-y-12">
      <div className="grid md:grid-cols-2 gap-6 sm:gap-10 items-start">
        <div className="rounded-3xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 aspect-[4/3] shadow-lg">
          <img
            src={imgUrl}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand uppercase">
            <Link to={`/shop?category=${product.category_slug}`}>{product.category_name}</Link>
            {product.brand && <span className="text-slate-400">• {product.brand}</span>}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-sm">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold">
              <Star className="w-4 h-4 fill-amber-400" />
              {Number(product.rating_avg || 0).toFixed(1)} ({product.rating_count} reviews)
            </span>
            <span className="text-slate-500">SKU: {product.sku}</span>
            <span
              className={`font-semibold ${
                product.stock > 0 ? 'text-emerald-600' : 'text-rose-500'
              }`}
            >
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3">
            <span className="text-2xl sm:text-3xl font-extrabold">{formatCurrency(product.price, symbol)}</span>
            {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
              <span className="text-lg line-through text-slate-400">
                {formatCurrency(product.compare_at_price, symbol)}
              </span>
            )}
            <span className="text-sm text-slate-500">/ {product.unit}</span>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {product.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 font-bold text-sm">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product.id, qty)}
              className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-white shadow-lg disabled:opacity-40 transition hover:opacity-95"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <ShoppingCart className="w-5 h-5" />
              Add to Cart
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Toggle Wishlist"
            >
              <Heart
                className={`w-5 h-5 ${
                  isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-500'
                }`}
              />
            </button>
          </div>

          {specs.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">Specifications</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {specs.map(([k, v]) => (
                  <div key={k} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900">
                    <span className="text-slate-400 block">{k}</span>
                    <span className="font-semibold">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 pt-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-brand" /> Free delivery above ₹{settings?.free_delivery_threshold || 499}
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand" /> Easy 7-day returns
            </span>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="grid md:grid-cols-3 gap-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold">Write a Review</h2>
          <form
            onSubmit={handleReviewSubmit}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div>
              <label className="text-xs font-semibold block mb-1">Rating</label>
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Star{r > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              placeholder="Review title (optional)"
              value={reviewForm.title}
              onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
            />
            <textarea
              rows={3}
              required
              placeholder="Share your experience with this product..."
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 rounded-xl font-semibold text-sm text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="md:col-span-2 space-y-4">
          <h2 className="text-xl font-extrabold">Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No reviews yet. Be the first to review!</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm">{rev.user_name}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {rev.rating}/5
                    </span>
                  </div>
                  {rev.title && <p className="font-semibold text-sm">{rev.title}</p>}
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-extrabold">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
