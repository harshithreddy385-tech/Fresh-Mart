import { Link } from 'react-router-dom';
import { Heart, Plus, Star } from 'lucide-react';
import { FALLBACK_IMAGE, formatCurrency } from '../config/theme';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, wishlistIds, settings } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const symbol = settings?.currency_symbol || '₹';
  const imgUrl = Array.isArray(product.images) && product.images[0] ? product.images[0] : FALLBACK_IMAGE;

  const discountPct =
    product.compare_at_price && Number(product.compare_at_price) > Number(product.price)
      ? Math.round(
          ((Number(product.compare_at_price) - Number(product.price)) /
            Number(product.compare_at_price)) *
            100
        )
      : 0;

  return (
    <div className="card-3d group relative flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={imgUrl}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {discountPct > 0 && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500 text-white shadow">
            {discountPct}% OFF
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur flex items-center justify-center shadow hover:scale-110 transition"
          aria-label="Toggle wishlist"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-600 dark:text-slate-300'
            }`}
          />
        </button>

        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-white text-slate-900 text-xs font-bold">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
          <span className="uppercase tracking-wider font-semibold">
            {product.category_name || 'General'}
          </span>
          <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            {Number(product.rating_avg || 0).toFixed(1)}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-2 hover:text-brand transition-colors"
        >
          {product.name}
        </Link>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{product.unit}</p>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div>
            <span className="text-base font-extrabold text-slate-900 dark:text-white">
              {formatCurrency(product.price, symbol)}
            </span>
            {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
              <span className="ml-1.5 text-xs line-through text-slate-400">
                {formatCurrency(product.compare_at_price, symbol)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product.id, 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition hover:opacity-90 active:scale-95"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
