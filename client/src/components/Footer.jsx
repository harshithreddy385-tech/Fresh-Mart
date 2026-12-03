import { Link } from 'react-router-dom';
import { ShoppingBag, ShieldCheck, Truck, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { settings, categories } = useStore();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="font-bold text-lg">{settings?.store_name || 'FreshMart'}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {settings?.tagline || 'Everything you need, delivered in minutes.'}
            </p>
            <div className="flex items-center gap-4 pt-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-brand" /> Fast Delivery
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-brand" /> Verified Quality
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Categories</h4>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link to={`/shop?category=${c.slug}`} className="hover:text-brand">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Customer Care</h4>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/orders" className="hover:text-brand">
                  Track Orders
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-brand">
                  Manage Addresses
                </Link>
              </li>
              <li>
                <Link to="/profile?tab=wishlist" className="hover:text-brand">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-brand">
                  Checkout & Coupons
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Store Hours & Support</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 mb-2">
              <Clock className="w-3.5 h-3.5 text-brand" /> Daily: 7:00 AM – 11:00 PM
            </p>
            <p className="text-xs text-slate-500">
              Test Mode Enabled: UPI QR & Razorpay run in sandbox/test verification mode.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {settings?.store_name || 'FreshMart General Store'}. All rights reserved.</span>
          <span>Built with React, Tailwind CSS, Express & PostgreSQL</span>
        </div>
      </div>
    </footer>
  );
}
