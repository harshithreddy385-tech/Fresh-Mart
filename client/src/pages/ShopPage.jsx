import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [inStock, setInStock] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCategory(searchParams.get('category') || 'all');
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (category && category !== 'all') params.set('category', category);
        if (sort) params.set('sort', sort);
        if (inStock) params.set('inStock', 'true');
        if (maxPrice) params.set('maxPrice', maxPrice);
        params.set('limit', '40');

        const data = await apiRequest(`/store/products?${params.toString()}`);
        setProducts(data.products);
        setTotal(data.total);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, [search, category, sort, inStock, maxPrice]);

  function updateCategory(slug) {
    setCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Store Catalog</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Showing {products.length} of {total} products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by keyword..."
              className="w-full sm:w-auto pl-9 pr-3 py-2.5 sm:py-2 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:border-brand"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full sm:w-auto px-3 py-2.5 sm:py-2 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Category Pills & Filters */}
      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0 space-y-5">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 font-bold text-sm">
              <SlidersHorizontal className="w-4 h-4 text-brand" />
              Filters
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Category</p>
              <div className="flex flex-wrap lg:flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => updateCategory('all')}
                  className={`text-left px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                    category === 'all'
                      ? 'text-white font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  style={category === 'all' ? { backgroundColor: 'var(--brand-primary)' } : {}}
                >
                  All Categories
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => updateCategory(c.slug)}
                    className={`text-left px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                      category === c.slug
                        ? 'text-white font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    style={category === c.slug ? { backgroundColor: 'var(--brand-primary)' } : {}}
                  >
                    {c.name} ({c.product_count})
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-semibold text-slate-500 uppercase">
                Max Price (₹)
              </label>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="e.g. 1500"
                className="w-full px-3 py-1.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              In-stock items only
            </label>
          </div>
        </aside>

        <div className="flex-1">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500 font-medium">No products match your filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setMaxPrice('');
                  setInStock(false);
                  updateCategory('all');
                }}
                className="mt-3 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
