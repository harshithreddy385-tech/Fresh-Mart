import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Layers,
  PackageCheck,
  Palette,
  Plus,
  Search,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../config/theme';

export default function AdminDashboardPage() {
  const { settings, refreshStoreConfig, showToast } = useStore();
  const { setPrimaryColor } = useTheme();
  const symbol = settings?.currency_symbol || '₹';

  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [coupons, setCoupons] = useState([]);
  const [banners, setBanners] = useState([]);
  const [users, setUsers] = useState([]);
  const [storeForm, setStoreForm] = useState({ ...settings });

  // Forms
  const [prodForm, setProdForm] = useState({
    id: null,
    name: '',
    category_id: '',
    sku: '',
    price: '',
    compare_at_price: '',
    stock: '20',
    unit: '1 unit',
    brand: '',
    image_url: '',
    description: '',
    is_featured: false,
  });
  const [catForm, setCatForm] = useState({ name: '', description: '', image_url: '' });
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discount_type: 'percent',
    discount_value: '10',
    min_order_amount: '299',
  });
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    badge: 'Special Offer',
    cta_text: 'Shop Now',
    cta_link: '/shop',
    image_url: '',
  });

  async function loadAll() {
    try {
      const [an, pr, ca, or, co, ba, us] = await Promise.all([
        apiRequest('/admin/analytics'),
        apiRequest('/admin/products'),
        apiRequest('/admin/categories'),
        apiRequest('/admin/orders'),
        apiRequest('/admin/coupons'),
        apiRequest('/admin/banners'),
        apiRequest('/admin/users'),
      ]);
      setAnalytics(an);
      setProducts(pr.products);
      setCategories(ca.categories);
      setOrders(or.orders);
      setCoupons(co.coupons);
      setBanners(ba.banners);
      setUsers(us.users);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setStoreForm({ ...settings });
  }, [settings]);

  async function handleSaveProduct(e) {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        images: prodForm.image_url ? [prodForm.image_url] : [],
        is_active: true,
      };
      if (prodForm.id) {
        await apiRequest(`/admin/products/${prodForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated');
      } else {
        await apiRequest('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product created');
      }
      setProdForm({
        id: null,
        name: '',
        category_id: '',
        sku: '',
        price: '',
        compare_at_price: '',
        stock: '20',
        unit: '1 unit',
        brand: '',
        image_url: '',
        description: '',
        is_featured: false,
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteProduct(id) {
    await apiRequest(`/admin/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted');
    loadAll();
  }

  function startEditProduct(product) {
    setProdForm({
      id: product.id,
      name: product.name,
      category_id: product.category_id || '',
      sku: product.sku,
      price: product.price,
      compare_at_price: product.compare_at_price || '',
      stock: product.stock,
      unit: product.unit,
      brand: product.brand || '',
      image_url: product.images?.[0] || '',
      description: product.description || '',
      is_featured: product.is_featured,
    });
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    try {
      await apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(catForm) });
      setCatForm({ name: '', description: '', image_url: '' });
      showToast('Category added');
      loadAll();
      refreshStoreConfig();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleUpdateOrder(id, order_status, payment_status) {
    try {
      await apiRequest(`/admin/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ order_status, payment_status }),
      });
      showToast('Order updated');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddCoupon(e) {
    e.preventDefault();
    try {
      await apiRequest('/admin/coupons', { method: 'POST', body: JSON.stringify(couponForm) });
      setCouponForm({
        code: '',
        description: '',
        discount_type: 'percent',
        discount_value: '10',
        min_order_amount: '299',
      });
      showToast('Coupon created');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddBanner(e) {
    e.preventDefault();
    try {
      await apiRequest('/admin/banners', { method: 'POST', body: JSON.stringify(bannerForm) });
      setBannerForm({
        title: '',
        subtitle: '',
        badge: 'Special Offer',
        cta_text: 'Shop Now',
        cta_link: '/shop',
        image_url: '',
      });
      showToast('Banner added');
      loadAll();
      refreshStoreConfig();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    try {
      await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(storeForm),
      });
      if (storeForm.primary_color) {
        setPrimaryColor(storeForm.primary_color);
      }
      await refreshStoreConfig();
      showToast('Store settings saved!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const tabs = [
    { id: 'overview', label: 'Analytics', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Boxes },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'orders', label: 'Orders', icon: PackageCheck },
    { id: 'marketing', label: 'Coupons & Banners', icon: Tag },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'settings', label: 'Store Theme', icon: Palette },
  ];

  const maxDailyRev = Math.max(1, ...(analytics?.dailySales || []).map((d) => d.revenue));
  const visibleProducts = products.filter((product) =>
    product.name.toLowerCase().includes(productSearch.trim().toLowerCase())
  );
  const visibleOrders = orders.filter((order) =>
    order.order_number.toLowerCase().includes(orderSearch.trim().toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">Manage inventory, orders, revenue & store branding</p>
        </div>
      </div>

      <div className="flex flex-nowrap gap-2 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-3 -mx-3 px-3 sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-2 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
              tab === t.id
                ? 'text-white shadow'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
            style={tab === t.id ? { backgroundColor: 'var(--brand-primary)' } : {}}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview & Analytics */}
      {tab === 'overview' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Revenue', val: formatCurrency(analytics.summary.totalRevenue, symbol) },
              { label: 'Paid Revenue', val: formatCurrency(analytics.summary.paidRevenue, symbol) },
              { label: 'Active Orders', val: analytics.summary.active_orders },
              { label: 'Customers', val: analytics.summary.totalUsers },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm"
              >
                <p className="text-xs font-semibold text-slate-500 uppercase">{kpi.label}</p>
                <p className="text-lg sm:text-2xl font-extrabold mt-1 break-words">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Revenue Bar Chart */}
            <div className="lg:col-span-2 p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <h2 className="font-bold text-base sm:text-lg mb-4">Daily Sales Revenue (Last 14 Days)</h2>
              {analytics.dailySales.length === 0 ? (
                <p className="text-sm text-slate-500 py-10 text-center">No sales data yet.</p>
              ) : (
                <div className="flex items-end gap-3 h-52 pt-4 overflow-x-auto">
                  {analytics.dailySales.map((d) => {
                    const pct = Math.max(8, Math.round((d.revenue / maxDailyRev) * 100));
                    return (
                      <div key={d.day} className="flex-1 min-w-[44px] flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] font-bold text-slate-500">
                          {formatCurrency(d.revenue, symbol)}
                        </span>
                        <div
                          className="w-full max-w-[36px] rounded-t-xl transition-all"
                          style={{
                            height: `${pct}%`,
                            backgroundColor: 'var(--brand-primary)',
                          }}
                        />
                        <span className="text-[10px] text-slate-500 whitespace-nowrap">{d.day}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Low Stock Alerts */}
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="font-bold text-lg flex items-center gap-2 text-amber-600">
                <AlertTriangle className="w-5 h-5" /> Low Stock Alerts
              </h2>
              {analytics.lowStockAlerts.length === 0 ? (
                <p className="text-xs text-slate-500">All products are well stocked.</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {analytics.lowStockAlerts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 text-xs"
                    >
                      <span className="font-semibold truncate pr-2">{item.name}</span>
                      <span className="font-bold text-rose-600 shrink-0">{item.stock} left</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Category Revenue */}
          <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="font-bold text-lg mb-4">Revenue by Category</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {analytics.categorySales.map((cs) => (
                <div key={cs.category} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <p className="text-xs font-semibold text-slate-500">{cs.category}</p>
                  <p className="text-lg font-extrabold mt-0.5">{formatCurrency(cs.revenue, symbol)}</p>
                  <p className="text-[11px] text-slate-400">{cs.units} units sold</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Products CRUD */}
      {tab === 'products' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveProduct}
            className="order-2 lg:order-1 p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
          >
            <h2 className="font-bold text-lg">
              {prodForm.id ? 'Edit Product' : 'Add New Product'}
            </h2>
            <input
              required
              placeholder="Product Name"
              value={prodForm.name}
              onChange={(e) => setProdForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <select
              value={prodForm.category_id}
              onChange={(e) => setProdForm((f) => ({ ...f, category_id: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              placeholder="SKU (e.g. GR-2001)"
              value={prodForm.sku}
              onChange={(e) => setProdForm((f) => ({ ...f, sku: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                required
                type="number"
                step="0.01"
                placeholder="Price (₹)"
                value={prodForm.price}
                onChange={(e) => setProdForm((f) => ({ ...f, price: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Compare Price"
                value={prodForm.compare_at_price}
                onChange={(e) => setProdForm((f) => ({ ...f, compare_at_price: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                required
                type="number"
                placeholder="Stock"
                value={prodForm.stock}
                onChange={(e) => setProdForm((f) => ({ ...f, stock: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                placeholder="Unit (e.g. 500 g)"
                value={prodForm.unit}
                onChange={(e) => setProdForm((f) => ({ ...f, unit: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <input
              placeholder="Image URL"
              value={prodForm.image_url}
              onChange={(e) => setProdForm((f) => ({ ...f, image_url: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={prodForm.description}
              onChange={(e) => setProdForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={prodForm.is_featured}
                onChange={(e) => setProdForm((f) => ({ ...f, is_featured: e.target.checked }))}
              />
              Featured on Homepage
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {prodForm.id ? 'Update Product' : 'Create Product'}
              </button>
              {prodForm.id && (
                <button
                  type="button"
                  onClick={() =>
                    setProdForm({
                      id: null,
                      name: '',
                      category_id: '',
                      sku: '',
                      price: '',
                      compare_at_price: '',
                      stock: '20',
                      unit: '1 unit',
                      brand: '',
                      image_url: '',
                      description: '',
                      is_featured: false,
                    })
                  }
                  className="px-3 py-2 rounded-xl text-xs bg-slate-200 dark:bg-slate-800"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="order-1 lg:order-2 lg:col-span-2 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products by name..."
                  aria-label="Search products by name"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:border-brand"
                />
              </div>
              <p className="text-xs text-slate-500">{visibleProducts.length} products</p>
            </div>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 uppercase text-slate-500">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-500">
                        No products match that name.
                      </td>
                    </tr>
                  ) : visibleProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3 font-semibold">{p.name}</td>
                      <td className="p-3 text-slate-500">{p.category_name || '-'}</td>
                      <td className="p-3 font-bold">{formatCurrency(p.price, symbol)}</td>
                      <td className="p-3">{p.stock}</td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEditProduct(p)}
                          className="text-brand font-semibold hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-rose-500 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 sm:hidden">
              {visibleProducts.length === 0 ? (
                <p className="p-5 text-center text-sm text-slate-500">No products match that name.</p>
              ) : visibleProducts.map((p) => (
                <div key={p.id} className="p-3.5 space-y-2.5">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm break-words">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.category_name || 'Uncategorized'}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">{formatCurrency(p.price, symbol)}</span>
                    <span className="text-slate-500">Stock: {p.stock}</span>
                  </div>
                  <div className="flex gap-4 text-sm">
                    <button type="button" onClick={() => startEditProduct(p)} className="text-brand font-semibold">
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDeleteProduct(p.id)} className="text-rose-500 font-semibold">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Categories CRUD */}
      {tab === 'categories' && (
        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={handleAddCategory}
            className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
          >
            <h2 className="font-bold text-lg flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-brand" /> Add Category
            </h2>
            <input
              required
              placeholder="Category Name"
              value={catForm.name}
              onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <input
              placeholder="Description"
              value={catForm.description}
              onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <input
              placeholder="Image URL"
              value={catForm.image_url}
              onChange={(e) => setCatForm((f) => ({ ...f, image_url: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Add Category
            </button>
          </form>

          <div className="space-y-2.5">
            {categories.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-sm">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.description}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/categories/${c.id}`, { method: 'DELETE' });
                    loadAll();
                  }}
                  className="text-rose-500 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orders Management */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search by order number..."
              aria-label="Search orders by order number"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:border-brand"
            />
          </div>
          {visibleOrders.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
              {orderSearch.trim() ? 'No orders match that order number.' : 'There are no orders yet.'}
            </div>
          ) : visibleOrders.map((o) => (
            <div
              key={o.id}
              className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 sm:gap-4"
            >
              <div className="min-w-0">
                <p className="font-mono font-bold text-sm break-all">
                  {o.order_number} — {formatCurrency(o.total_amount, symbol)}
                </p>
                <p className="text-xs text-slate-500 break-words mt-1">
                  {o.customer_name} ({o.customer_email}) • {o.payment_method.toUpperCase()}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto">
                <select
                  value={o.order_status}
                  onChange={(e) => handleUpdateOrder(o.id, e.target.value, o.payment_status)}
                  className="w-full sm:w-auto px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  {[
                    'placed',
                    'confirmed',
                    'packed',
                    'out_for_delivery',
                    'delivered',
                    'cancelled',
                    'return_requested',
                    'returned',
                  ].map((st) => (
                    <option key={st} value={st}>
                      Order: {st.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
                <select
                  value={o.payment_status}
                  onChange={(e) => handleUpdateOrder(o.id, o.order_status, e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  {['pending', 'awaiting_verification', 'paid', 'failed', 'refunded'].map((ps) => (
                    <option key={ps} value={ps}>
                      Pay: {ps.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Coupons & Banners */}
      {tab === 'marketing' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <form
              onSubmit={handleAddCoupon}
              className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <h2 className="font-bold">Create Coupon</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Code (e.g. SAVE20)"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
                <select
                  value={couponForm.discount_type}
                  onChange={(e) => setCouponForm((f) => ({ ...f, discount_type: e.target.value }))}
                  className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Fixed (₹)</option>
                </select>
                <input
                  required
                  type="number"
                  placeholder="Value"
                  value={couponForm.discount_value}
                  onChange={(e) => setCouponForm((f) => ({ ...f, discount_value: e.target.value }))}
                  className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="number"
                  placeholder="Min Order (₹)"
                  value={couponForm.min_order_amount}
                  onChange={(e) => setCouponForm((f) => ({ ...f, min_order_amount: e.target.value }))}
                  className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <input
                placeholder="Description"
                value={couponForm.description}
                onChange={(e) => setCouponForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Create Coupon
              </button>
            </form>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-brand">{c.code}</span>
                    <p className="text-slate-500">{c.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/admin/coupons/${c.id}`, { method: 'DELETE' });
                      loadAll();
                    }}
                    className="text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <form
              onSubmit={handleAddBanner}
              className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <h2 className="font-bold">Add Homepage Banner</h2>
              <input
                required
                placeholder="Banner Title"
                value={bannerForm.title}
                onChange={(e) => setBannerForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                placeholder="Subtitle"
                value={bannerForm.subtitle}
                onChange={(e) => setBannerForm((f) => ({ ...f, subtitle: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                placeholder="Image URL"
                value={bannerForm.image_url}
                onChange={(e) => setBannerForm((f) => ({ ...f, image_url: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Add Banner
              </button>
            </form>

            <div className="space-y-2">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs"
                >
                  <div>
                    <p className="font-bold">{b.title}</p>
                    <p className="text-slate-500">{b.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/admin/banners/${b.id}`, { method: 'DELETE' });
                      loadAll();
                      refreshStoreConfig();
                    }}
                    className="text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 uppercase text-slate-500">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Spent</th>
                <th className="p-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3">
                    <p className="font-bold">{u.name}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="p-3 uppercase font-semibold">{u.role}</td>
                  <td className="p-3">{u.order_count}</td>
                  <td className="p-3 font-bold">{formatCurrency(u.total_spent, symbol)}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/admin/users/${u.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ is_active: !u.is_active }),
                        });
                        loadAll();
                      }}
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        u.is_active
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : 'bg-rose-500/15 text-rose-600'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Store Customization */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h2 className="font-bold text-lg">Store Branding & Delivery Configuration</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Store Name</label>
              <input
                value={storeForm.store_name || ''}
                onChange={(e) => setStoreForm((s) => ({ ...s, store_name: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Logo URL (optional)</label>
              <input
                value={storeForm.logo_url || ''}
                onChange={(e) => setStoreForm((s) => ({ ...s, logo_url: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Delivery Fee (₹)</label>
              <input
                type="number"
                value={storeForm.delivery_fee ?? 40}
                onChange={(e) => setStoreForm((s) => ({ ...s, delivery_fee: Number(e.target.value) }))}
                className="w-full mt-1 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Free Delivery Above (₹)</label>
              <input
                type="number"
                value={storeForm.free_delivery_threshold ?? 499}
                onChange={(e) =>
                  setStoreForm((s) => ({ ...s, free_delivery_threshold: Number(e.target.value) }))
                }
                className="w-full mt-1 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 block">Primary Brand Color</label>
              <input
                type="color"
                value={storeForm.primary_color || '#10b981'}
                onChange={(e) => setStoreForm((s) => ({ ...s, primary_color: e.target.value }))}
                className="mt-1 h-10 w-24 rounded cursor-pointer"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Announcement Banner Text</label>
            <input
              value={storeForm.announcement_text || ''}
              onChange={(e) => setStoreForm((s) => ({ ...s, announcement_text: e.target.value }))}
              className="w-full mt-1 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Hero Title</label>
            <input
              value={storeForm.hero_title || ''}
              onChange={(e) => setStoreForm((s) => ({ ...s, hero_title: e.target.value }))}
              className="w-full mt-1 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Save Store Customization
          </button>
        </form>
      )}
    </div>
  );
}
