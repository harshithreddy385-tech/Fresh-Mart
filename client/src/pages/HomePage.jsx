import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Sparkles, Tag, Truck, Zap } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { FALLBACK_IMAGE } from '../config/theme';

export default function HomePage() {
  const { settings, banners, categories, publicCoupons } = useStore();
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [featRes, latestRes] = await Promise.all([
          apiRequest('/store/products?featured=true&limit=8'),
          apiRequest('/store/products?sort=newest&limit=8'),
        ]);
        setFeatured(featRes.products);
        setLatest(latestRes.products);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((i) => (i + 1) % banners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const activeBanner = banners[bannerIndex];

  return (
    <div className="space-y-14 pb-10">
      {/* Hero Banner Carousel */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div
          className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${
            activeBanner?.bg_gradient || 'from-emerald-600 via-teal-600 to-cyan-700'
          } text-white shadow-2xl min-h-[280px] sm:min-h-[340px] md:min-h-[400px] flex items-center`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_55%)]" />
          <div className="relative z-10 grid md:grid-cols-2 gap-5 sm:gap-8 items-center p-5 sm:p-8 md:p-12 w-full">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur">
                <Sparkles className="w-3.5 h-3.5" />
                {activeBanner?.badge || 'Express General Store'}
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                {activeBanner?.title || settings?.hero_title}
              </h1>
              <p className="text-sm sm:text-base text-white/90 max-w-lg">
                {activeBanner?.subtitle || settings?.hero_subtitle}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={activeBanner?.cta_link || '/shop'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white text-slate-900 font-bold text-sm shadow-lg hover:scale-[1.02] transition"
                >
                  {activeBanner?.cta_text || 'Shop Now'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur font-semibold text-sm transition"
                >
                  Browse All Categories
                </Link>
              </div>
            </div>

            <div className="hidden md:flex justify-end">
              <div className="relative w-80 h-64 rounded-3xl overflow-hidden shadow-2xl border-4 border-white/20 animate-float">
                <img
                  src={activeBanner?.image_url || FALLBACK_IMAGE}
                  alt={activeBanner?.title || 'Hero'}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {banners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setBannerIndex((i) => (i - 1 + banners.length) % banners.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/25 hover:bg-black/40 text-white z-20"
                aria-label="Previous banner"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setBannerIndex((i) => (i + 1) % banners.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/25 hover:bg-black/40 text-white z-20"
                aria-label="Next banner"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBannerIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === bannerIndex ? 'w-7 bg-white' : 'w-2 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Value Props */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: Zap, title: '30-Min Express', desc: 'Rapid doorstep delivery' },
            { icon: Truck, title: `Free Above ₹${settings?.free_delivery_threshold || 499}`, desc: 'Transparent flat delivery fee' },
            { icon: ShieldCheck, title: 'Verified Quality', desc: '100% genuine essentials & tech' },
            { icon: Tag, title: 'Daily Coupons', desc: 'Save more on every basket' },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-soft flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5 text-brand" />
              </div>
              <div>
                <h3 className="font-bold text-sm">{item.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">Shop by Category</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Everything from fresh produce to smart electronics
            </p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-brand hover:underline flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group relative rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-3 hover:shadow-lg transition card-3d"
            >
              <div className="aspect-[16/10] rounded-xl overflow-hidden mb-3 bg-slate-100 dark:bg-slate-800">
                <img
                  src={cat.image_url || FALLBACK_IMAGE}
                  alt={cat.name}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMAGE;
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{cat.name}</h3>
              <p className="text-xs text-slate-500">{cat.product_count} items</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Active Coupons Strip */}
      {publicCoupons.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-slate-900 dark:bg-slate-900 text-white p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Active Promo Codes
              </span>
              <h3 className="text-xl font-extrabold mt-1">Extra Savings at Checkout</h3>
            </div>
            <div className="flex flex-wrap gap-3">
              {publicCoupons.map((c) => (
                <div
                  key={c.code}
                  className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur"
                >
                  <span className="font-mono font-bold text-sm text-amber-300">{c.code}</span>
                  <p className="text-[11px] text-slate-300 mt-0.5">{c.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Featured Picks</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Customer favorites across all departments
            </p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-brand hover:underline">
            Explore Catalog →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[...Array(4)].map((_, idx) => (
              <div key={idx} className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Fresh Arrivals</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Recently stocked in our store</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {latest.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
