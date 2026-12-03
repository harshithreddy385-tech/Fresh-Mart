import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Package, RotateCcw, Truck, XCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { loadRazorpayCheckout } from '../services/razorpay';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { FALLBACK_IMAGE, formatCurrency } from '../config/theme';

const STEPS = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];

export default function OrdersPage() {
  const { settings, showToast } = useStore();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyingOrderId, setVerifyingOrderId] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const symbol = settings?.currency_symbol || '₹';

  async function loadOrders() {
    try {
      const res = await apiRequest('/orders');
      setOrders(res.orders);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function completeRazorpayPayment(orderId, response) {
    await apiRequest(`/orders/${orderId}/verify-razorpay`, {
      method: 'POST',
      body: JSON.stringify(response),
    });
    showToast('Payment successful! Your order is confirmed.');
    await loadOrders();
  }

  async function handleVerifyRazorpay(orderId) {
    setVerifyingOrderId(orderId);
    setIsVerifying(true);
    try {
      const order = orders.find((item) => item.id === orderId);
      if (order?.payment_details?.simulated) {
        const signed = await apiRequest(`/orders/${orderId}/razorpay-test-sign`, {
          method: 'POST',
        });
        await completeRazorpayPayment(orderId, signed);
        return;
      }

      await loadRazorpayCheckout();
      const checkout = new window.Razorpay({
        key: order.payment_details.razorpay_key_id,
        amount: Math.round(Number(order.total_amount) * 100),
        currency: 'INR',
        name: settings?.store_name || 'FreshMart General Store',
        description: `Order ${order.order_number}`,
        order_id: order.payment_details.razorpay_order_id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: settings?.primary_color || '#10b981' },
        modal: {
          ondismiss: () => {
            setVerifyingOrderId(null);
            setIsVerifying(false);
          },
        },
        handler: async (response) => {
          try {
            await completeRazorpayPayment(orderId, response);
          } catch (err) {
            showToast(err.message, 'error');
          } finally {
            setVerifyingOrderId(null);
            setIsVerifying(false);
          }
        },
      });
      checkout.on('payment.failed', (response) => {
        showToast(response.error?.description || 'Payment was not completed.', 'error');
        setVerifyingOrderId(null);
        setIsVerifying(false);
      });
      checkout.open();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setVerifyingOrderId(null);
      setIsVerifying(false);
    }
  }

  async function handleCancel(orderId) {
    try {
      await apiRequest(`/orders/${orderId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by customer' }),
      });
      showToast('Order cancelled & stock restored');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleReturn(orderId) {
    try {
      await apiRequest(`/orders/${orderId}/return`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Customer requested return' }),
      });
      showToast('Return request submitted');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-12 space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-44 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">My Orders & Tracking</h1>
        <Link to="/shop" className="text-sm font-semibold text-brand hover:underline">
          Continue Shopping →
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <Package className="w-12 h-12 mx-auto text-slate-300" />
          <p className="text-slate-500">You haven&apos;t placed any orders yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const currentStepIdx = STEPS.indexOf(order.order_status);
            const isCancelled = order.order_status === 'cancelled';

            return (
              <div
                key={order.id}
                className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-4 sm:space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                  <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-base">{order.order_number}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-brand-soft text-brand">
                        {order.order_status.replace(/_/g, ' ')}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                          order.payment_status === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : 'bg-amber-500/15 text-amber-600'
                        }`}
                      >
                        Payment: {order.payment_status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Placed on {new Date(order.created_at).toLocaleString()} • Method:{' '}
                      {order.payment_method.toUpperCase()}
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-lg font-extrabold">
                      {formatCurrency(order.total_amount, symbol)}
                    </span>
                    <div className="flex flex-wrap gap-2 mt-1 justify-start sm:justify-end">
                      {['placed', 'confirmed', 'packed'].includes(order.order_status) && (
                        <button
                          type="button"
                          onClick={() => handleCancel(order.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      )}
                      {order.order_status === 'delivered' && (
                        <button
                          type="button"
                          onClick={() => handleReturn(order.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Request Return
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live Tracking Stepper */}
                {!isCancelled && currentStepIdx >= 0 && (
                  <div
                    className="relative py-2"
                    role="progressbar"
                    aria-label="Delivery progress"
                    aria-valuemin={0}
                    aria-valuemax={STEPS.length - 1}
                    aria-valuenow={currentStepIdx}
                  >
                    <div className="absolute left-[10%] right-[10%] top-[21px] h-1 rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full transition-[width] duration-500 ease-out"
                        style={{
                          width: `${(currentStepIdx / (STEPS.length - 1)) * 100}%`,
                          backgroundColor: 'var(--brand-primary)',
                        }}
                      />
                    </div>
                    <div className="relative grid grid-cols-5 gap-1">
                      {STEPS.map((step, idx) => {
                        const done = idx <= currentStepIdx;
                        return (
                          <div key={step} className="min-w-0 text-center space-y-1.5">
                            <div
                              className={`relative z-10 mx-auto w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                done
                                  ? 'text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                              }`}
                              style={done ? { backgroundColor: 'var(--brand-primary)' } : {}}
                            >
                              {done ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-3.5 h-3.5" />}
                            </div>
                            <p className="text-[9px] sm:text-[11px] leading-tight font-medium capitalize text-slate-600 dark:text-slate-400 break-words">
                              {step.replace(/_/g, ' ')}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Items */}
                <div className="grid sm:grid-cols-2 gap-3">
                  {(order.items || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50"
                    >
                      <img
                        src={item.product_image || FALLBACK_IMAGE}
                        alt={item.product_name}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }}
                        className="w-12 h-12 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{item.product_name}</p>
                        <p className="text-xs text-slate-500">
                          {item.quantity} × {formatCurrency(item.unit_price, symbol)}
                        </p>
                      </div>
                      <span className="font-bold text-sm">
                        {formatCurrency(item.total_price, symbol)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Delivery Address */}
                {order.shipping_address && (
                  <div className="text-xs text-slate-500 flex items-start gap-1.5 pt-1">
                    <Truck className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" />
                    Delivering to: {order.shipping_address.recipient_name},{' '}
                    {order.shipping_address.street}, {order.shipping_address.city}{' '}
                    {order.shipping_address.postal_code}
                  </div>
                )}

                {/* Payment Verification (test mode orders awaiting verification) */}
                {order.payment_status === 'awaiting_verification' && (
                  <div className="p-4 rounded-2xl border border-dashed border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/20 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-400 uppercase">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Test Payment Verification Required
                    </div>
                    {order.payment_method === 'upi_test' && (
                      <p className="text-xs text-amber-800 dark:text-amber-300">
                        This older sample QR payment cannot be confirmed automatically. Please place a new order using secure online payment.
                      </p>
                    )}
                    {order.payment_method === 'razorpay_test' && (
                      <button
                        onClick={() => handleVerifyRazorpay(order.id)}
                        disabled={isVerifying}
                        className="w-full py-2 rounded-xl text-xs font-bold text-white"
                        style={{ backgroundColor: 'var(--brand-primary)' }}
                      >
                        {isVerifying ? 'Verifying...' : 'Verify Razorpay Test Payment'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
