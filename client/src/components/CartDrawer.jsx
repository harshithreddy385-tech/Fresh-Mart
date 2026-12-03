import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FALLBACK_IMAGE, formatCurrency } from '../config/theme';

export default function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartQty, removeFromCart, settings } = useStore();
  const navigate = useNavigate();
  const symbol = settings?.currency_symbol || '₹';

  if (!cartOpen) return null;

  const threshold = Number(settings?.free_delivery_threshold || 499);
  const remaining = Math.max(0, threshold - (cart.totals?.subtotal || 0));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white dark:bg-slate-950 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-fade-in-up">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-brand" />
            <h2 className="font-bold text-lg">Your Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.items.length > 0 && (
          <div className="px-4 py-2.5 bg-brand-soft text-xs font-medium text-slate-800 dark:text-slate-100">
            {remaining > 0
              ? `Add ${formatCurrency(remaining, symbol)} more for FREE delivery!`
              : 'You unlocked FREE Express Delivery!'}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.items.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <ShoppingBag className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="text-sm text-slate-500">Your cart is empty.</p>
              <Link
                to="/shop"
                onClick={() => setCartOpen(false)}
                className="inline-block px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Browse Products
              </Link>
            </div>
          ) : (
            cart.items.map((item, index) => {
              const img =
                Array.isArray(item.images) && item.images[0] ? item.images[0] : FALLBACK_IMAGE;
              return (
                <div
                  key={item.product_id}
                  className="flex gap-3 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50"
                >
                  <img
                    src={img}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                    style={{ '--cart-drop-delay': `${Math.min(index * 90, 650)}ms` }}
                    data-cart-drop="true"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="text-sm font-semibold line-clamp-1 hover:text-brand"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">{item.unit}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product_id, item.quantity - 1)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product_id, item.quantity + 1)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">
                          {formatCurrency(item.line_total, symbol)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product_id)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-900/70">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.totals?.subtotal, symbol)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Delivery</span>
                <span>
                  {cart.totals?.delivery_fee === 0
                    ? 'FREE'
                    : formatCurrency(cart.totals?.delivery_fee, symbol)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-base pt-1 border-t border-slate-200 dark:border-slate-800">
                <span>Estimated Total</span>
                <span>{formatCurrency(cart.totals?.total_amount, symbol)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full py-3 rounded-xl font-semibold text-white shadow-md hover:opacity-95 transition"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
