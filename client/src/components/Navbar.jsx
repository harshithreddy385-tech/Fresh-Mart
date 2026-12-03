import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Heart,
  LogOut,
  Menu,
  Moon,
  Palette,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { THEME_PRESETS } from '../config/theme';

export default function Navbar() {
  const { user, logout } = useAuth();
  const {
    settings,
    categories,
    cartCount,
    setCartOpen,
    notifications,
    unreadCount,
    markAllNotificationsRead,
  } = useStore();
  const { darkMode, toggleDarkMode, primaryColor, setPrimaryColor } = useTheme();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  function handleSearch(e) {
    e.preventDefault();
    navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 glass-panel">
      {settings?.announcement_text && (
        <div
          className="text-white text-xs font-medium text-center py-1.5 px-4"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          {settings.announcement_text}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 sm:p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
            {settings?.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.store_name}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-cover shadow-sm"
              />
            ) : (
              <div
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-105"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <ShoppingBag className="w-5 h-5" />
              </div>
            )}
            <div className="leading-tight">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white block truncate max-w-[112px] sm:max-w-none">
                {settings?.store_name || 'FreshMart'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Express General Store
              </span>
            </div>
          </Link>
        </div>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search groceries, gadgets, cleaning..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-900 border border-transparent focus:border-brand focus:bg-white dark:focus:bg-slate-950 outline-none transition"
          />
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            to="/shop"
            className="hidden lg:inline-flex px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Shop All
          </Link>

          {/* Theme Color Picker */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setColorPickerOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="Theme Color"
            >
              <Palette className="w-5 h-5" style={{ color: primaryColor }} />
            </button>
            {colorPickerOpen && (
              <div className="absolute right-0 mt-2 w-56 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Theme Accent Color
                </p>
                <div className="grid grid-cols-6 gap-2 mb-3">
                  {THEME_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setPrimaryColor(preset.primary)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                        primaryColor.toLowerCase() === preset.primary.toLowerCase()
                          ? 'border-slate-900 dark:border-white scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: preset.primary }}
                      title={preset.name}
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>Custom Hex:</span>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-8 h-6 rounded cursor-pointer border-0 bg-transparent"
                  />
                </label>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="hidden sm:inline-flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            title="Toggle Dark/Light Mode"
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
          </button>

          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setColorPickerOpen(false);
                }}
                className="hidden sm:inline-flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-brand hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {notifications.slice(0, 8).map((n) => (
                        <Link
                          key={n.id}
                          to={n.link || '/orders'}
                          onClick={() => setNotifOpen(false)}
                          className={`block p-2.5 rounded-xl text-xs transition ${
                            n.is_read
                              ? 'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400'
                              : 'bg-brand-soft text-slate-900 dark:text-white font-medium'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-0.5 opacity-80">{n.message}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {user && (
            <Link
              to="/profile?tab=wishlist"
              className="hidden sm:inline-flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="Wishlist"
            >
              <Heart className="w-5 h-5" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
          className="relative p-1.5 sm:p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
            title="Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold text-white flex items-center justify-center"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {cartCount}
              </span>
            )}
          </button>

          {user ? (
              <div className="flex items-center gap-0.5 sm:gap-1.5 sm:pl-1">
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </Link>
              )}
              <Link
                to="/orders"
                className="hidden sm:inline-flex px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Orders
              </Link>
              <Link
                to="/profile"
                className="p-1.5 sm:p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                title={user.name}
              >
                <User className="w-5 h-5" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="p-1.5 sm:p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Category strip on desktop */}
      <div className="hidden lg:block border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-5 overflow-x-auto py-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          {categories.slice(0, 10).map((c) => (
            <Link
              key={c.id}
              to={`/shop?category=${c.slug}`}
              className="whitespace-nowrap hover:text-brand transition-colors"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-900 outline-none"
            />
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Link
              to="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 font-medium"
            >
              All Products
            </Link>
            <Link
              to="/orders"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 font-medium"
            >
              My Orders
            </Link>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg bg-amber-500/15 text-amber-600 font-semibold col-span-2"
              >
                Admin Dashboard
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:hidden">
            <select
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              aria-label="Theme color"
              className="min-w-0 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 font-medium"
            >
              {!THEME_PRESETS.some(
                (preset) => preset.primary.toLowerCase() === primaryColor.toLowerCase()
              ) && <option value={primaryColor}>Current color</option>}
              {THEME_PRESETS.map((preset) => (
                <option key={preset.name} value={preset.primary}>
                  {preset.name} theme
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 font-medium text-left"
            >
              {darkMode ? 'Light mode' : 'Dark mode'}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(true);
                  setColorPickerOpen(false);
                  setMobileMenuOpen(false);
                }}
                className="col-span-2 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 font-medium text-left"
              >
                Notifications{unreadCount > 0 ? ` (${unreadCount} unread)` : ''}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {categories.map((c) => (
              <Link
                key={c.id}
                to={`/shop?category=${c.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="px-2.5 py-1 rounded-full text-xs bg-slate-100 dark:bg-slate-800"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
