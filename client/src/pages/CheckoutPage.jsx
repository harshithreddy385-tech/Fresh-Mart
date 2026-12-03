import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  MapPin,
  Plus,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { loadRazorpayCheckout } from '../services/razorpay';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../config/theme';

export default function CheckoutPage() {
  const { cart, settings, refreshUserState, showToast } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const symbol = settings?.currency_symbol || '₹';

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipient_name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postal_code: '',
  });

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);

  // Keep unpaid online orders here until the gateway confirms payment.
  const [pendingPayment, setPendingPayment] = useState(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    apiRequest('/addresses')
      .then((res) => {
        setAddresses(res.addresses);
        const def = res.addresses.find((a) => a.is_default) || res.addresses[0];
        if (def) setSelectedAddressId(def.id);
        else setShowNewAddr(true);
      })
      .catch(() => {});
  }, []);

  async function handleSaveAddress(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...newAddr, is_default: true }),
      });
      setAddresses((prev) => [res.address, ...prev]);
      setSelectedAddressId(res.address.id);
      setShowNewAddr(false);
      showToast('Address saved');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleApplyCoupon() {
    if (!couponCode.trim()) return;
    try {
      const res = await apiRequest('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode, subtotal: cart.totals.subtotal }),
      });
      setAppliedCoupon(res);
      showToast(`Coupon ${res.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    }
  }

  async function handlePlaceOrder() {
    if (!selectedAddressId) {
      showToast('Please select or add a delivery address', 'error');
      return;
    }
    setPlacing(true);
    try {
      const res = await apiRequest('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          addressId: selectedAddressId,
          paymentMethod,
          couponCode: appliedCoupon?.code || '',
          notes,
        }),
      });
      await refreshUserState();

      if (paymentMethod === 'cod') {
        showToast('Order placed successfully!');
        navigate('/orders');
      } else {
        setPendingPayment(res);
        if (!res.razorpay?.simulated) await openRazorpayCheckout(res);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  }

  async function completeRazorpayPayment(paymentResponse, order) {
    await apiRequest(`/orders/${order.id}/verify-razorpay`, {
      method: 'POST',
      body: JSON.stringify(paymentResponse),
    });
    await refreshUserState();
    showToast('Payment successful! Your order is confirmed.');
    navigate('/orders');
  }

  async function openRazorpayCheckout(payment = pendingPayment) {
    if (!payment?.razorpay) return;
    setVerifying(true);
    try {
      await loadRazorpayCheckout();
      const checkout = new window.Razorpay({
        key: payment.razorpay.keyId,
        amount: payment.razorpay.amount,
        currency: payment.razorpay.currency,
        name: settings?.store_name || 'FreshMart General Store',
        description: `Order ${payment.order.order_number}`,
        order_id: payment.razorpay.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: settings?.primary_color || '#10b981' },
        modal: { ondismiss: () => setVerifying(false) },
        handler: async (response) => {
          try {
            await completeRazorpayPayment(response, payment.order);
          } catch (err) {
            showToast(err.message, 'error');
          } finally {
            setVerifying(false);
          }
        },
      });
      checkout.on('payment.failed', (response) => {
        setVerifying(false);
        showToast(response.error?.description || 'Payment was not completed.', 'error');
      });
      checkout.open();
      setVerifying(false);
    } catch (err) {
      setVerifying(false);
      showToast(err.message, 'error');
    }
  }

  async function handleVerifyRazorpayTest() {
    setVerifying(true);
    try {
      const orderId = pendingPayment.order.id;
      if (pendingPayment.razorpay?.simulated) {
        const signed = await apiRequest(`/orders/${orderId}/razorpay-test-sign`, {
          method: 'POST',
        });
        await completeRazorpayPayment(signed, pendingPayment.order);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setVerifying(false);
    }
  }

  const displayTotals = appliedCoupon?.totals || cart.totals;

  if (cart.items.length === 0 && !pendingPayment) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Your cart is empty</h1>
        <p className="text-sm text-slate-500">Add some essentials before checking out.</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-xl font-bold text-white"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          Go to Store
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-5 sm:mb-6">Secure Checkout</h1>

      {pendingPayment ? (
        <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 bg-amber-500/10 px-4 py-2.5 rounded-2xl text-xs font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            ONLINE PAYMENT REQUIRED — Order #{pendingPayment.order.order_number}
          </div>

          {pendingPayment.order.payment_method === 'upi_test' ? (
            <div className="space-y-4 text-center">
              <h2 className="text-xl font-extrabold">Sample UPI QR (Test Only)</h2>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                This older sample payment cannot be confirmed automatically. Please place a new order using secure online payment.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-center">
              <CreditCard className="w-12 h-12 mx-auto text-brand" />
              <h2 className="text-xl font-extrabold">Secure Online Payment</h2>
              <p className="text-xs text-slate-500">
                Pay with UPI or card. Your order will be confirmed automatically after payment succeeds.
              </p>
              <div className="text-2xl font-extrabold">
                {formatCurrency(pendingPayment.order.total_amount, symbol)}
              </div>
              {pendingPayment.razorpay?.simulated ? (
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleVerifyRazorpayTest}
                  className="w-full py-3 rounded-xl font-bold text-white shadow-md"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {verifying ? 'Confirming payment...' : 'Simulate successful payment'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => openRazorpayCheckout()}
                  className="w-full py-3 rounded-xl font-bold text-white shadow-md disabled:opacity-60"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {verifying ? 'Opening secure checkout...' : 'Continue to payment'}
                </button>
              )}
            </div>
          )}

        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Address Section */}
            <section className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand" /> Delivery Address
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewAddr((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Plus className="w-4 h-4" /> Add New
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`text-left p-4 rounded-2xl border transition ${
                      selectedAddressId === addr.id
                        ? 'border-brand bg-brand-soft'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs uppercase">{addr.label}</span>
                      {selectedAddressId === addr.id && (
                        <CheckCircle2 className="w-4 h-4 text-brand" />
                      )}
                    </div>
                    <p className="font-semibold text-sm">{addr.recipient_name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {addr.street}, {addr.city}, {addr.state} - {addr.postal_code}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{addr.phone}</p>
                  </button>
                ))}
              </div>

              {showNewAddr && (
                <form
                  onSubmit={handleSaveAddress}
                  className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800"
                >
                  <input
                    required
                    placeholder="Label (Home / Work)"
                    value={newAddr.label}
                    onChange={(e) => setNewAddr((a) => ({ ...a, label: e.target.value }))}
                    className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    required
                    placeholder="Recipient Name"
                    value={newAddr.recipient_name}
                    onChange={(e) => setNewAddr((a) => ({ ...a, recipient_name: e.target.value }))}
                    className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    required
                    placeholder="Phone"
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr((a) => ({ ...a, phone: e.target.value }))}
                    className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    required
                    placeholder="Postal Code"
                    value={newAddr.postal_code}
                    onChange={(e) => setNewAddr((a) => ({ ...a, postal_code: e.target.value }))}
                    className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    required
                    placeholder="Street Address & Apt"
                    value={newAddr.street}
                    onChange={(e) => setNewAddr((a) => ({ ...a, street: e.target.value }))}
                    className="sm:col-span-2 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    required
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr((a) => ({ ...a, city: e.target.value }))}
                    className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    required
                    placeholder="State"
                    value={newAddr.state}
                    onChange={(e) => setNewAddr((a) => ({ ...a, state: e.target.value }))}
                    className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2.5 rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    Save Delivery Address
                  </button>
                </form>
              )}
            </section>

            {/* Payment Method */}
            <section className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-brand" /> Payment Method
              </h2>

              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'cod',
                    title: 'Cash on Delivery',
                    desc: 'Pay when your order arrives',
                    icon: Truck,
                  },
                  {
                    id: 'razorpay_test',
                    title: 'Online Payment',
                    desc: 'Pay securely by UPI or card',
                    icon: CreditCard,
                  },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`text-left p-4 rounded-2xl border transition ${
                      paymentMethod === m.id
                        ? 'border-brand bg-brand-soft'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <m.icon className="w-5 h-5 text-brand mb-2" />
                    <p className="font-bold text-sm">{m.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{m.desc}</p>
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                placeholder="Delivery instructions (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </section>
          </div>

          {/* Order Summary */}
          <aside className="space-y-4">
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 sticky top-24">
              <h2 className="font-bold text-lg">Order Summary</h2>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <div key={item.product_id} className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      {item.quantity} × {item.name}
                    </span>
                    <span className="font-semibold">{formatCurrency(item.line_total, symbol)}</span>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Coupon (e.g. WELCOME10)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="w-full pl-8 pr-2 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                >
                  Apply
                </button>
              </div>

              <div className="space-y-1.5 text-sm pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>{formatCurrency(displayTotals.subtotal, symbol)}</span>
                </div>
                {displayTotals.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span>-{formatCurrency(displayTotals.discount_amount, symbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Delivery Fee</span>
                  <span>
                    {displayTotals.delivery_fee === 0
                      ? 'FREE'
                      : formatCurrency(displayTotals.delivery_fee, symbol)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Estimated Tax</span>
                  <span>{formatCurrency(displayTotals.tax_amount, symbol)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-lg pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span>Total</span>
                  <span>{formatCurrency(displayTotals.total_amount, symbol)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={placing}
                onClick={handlePlaceOrder}
                className="w-full py-3.5 rounded-xl font-bold text-white shadow-lg hover:opacity-95 transition"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {placing ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
