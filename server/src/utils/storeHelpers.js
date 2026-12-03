import config from '../config/index.js';
import { query } from '../db/index.js';

export async function getStoreSettings() {
  const { rows } = await query('SELECT key, value FROM store_settings');
  const settings = { ...config.storeDefaults };
  for (const row of rows) {
    settings[row.key] = row.value;
  }
  return settings;
}

export async function createNotification(userId, { title, message, type = 'info', link = '' }, db = { query }) {
  await db.query(
    `INSERT INTO notifications (user_id, title, message, type, link)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, title, message, type, link]
  );
}

export async function evaluateCoupon(code, subtotal, db = { query }) {
  if (!code || !code.trim()) {
    return { valid: false, discount: 0, coupon: null, message: 'No coupon code provided' };
  }
  const normalized = code.trim().toUpperCase();
  const { rows } = await db.query(
    'SELECT * FROM coupons WHERE UPPER(code) = $1 AND is_active = TRUE',
    [normalized]
  );
  if (!rows.length) {
    return { valid: false, discount: 0, coupon: null, message: 'Invalid or inactive coupon code' };
  }
  const coupon = rows[0];
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { valid: false, discount: 0, coupon: null, message: 'Coupon has expired' };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, discount: 0, coupon: null, message: 'Coupon usage limit reached' };
  }
  if (subtotal < Number(coupon.min_order_amount)) {
    return {
      valid: false,
      discount: 0,
      coupon: null,
      message: `Minimum order of ₹${Number(coupon.min_order_amount).toFixed(0)} required`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percent') {
    discount = (subtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount !== null) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }
  discount = Math.min(Number(discount.toFixed(2)), subtotal);
  return { valid: true, discount, coupon, message: 'Coupon applied' };
}

export function calculateTotals({ subtotal, discount = 0, settings }) {
  const deliveryFee =
    subtotal === 0 || subtotal >= Number(settings.free_delivery_threshold)
      ? 0
      : Number(settings.delivery_fee);
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Number((taxable * Number(settings.tax_rate || 0)).toFixed(2));
  const totalAmount = Number((taxable + deliveryFee + taxAmount).toFixed(2));
  return {
    subtotal: Number(subtotal.toFixed(2)),
    discount_amount: Number(discount.toFixed(2)),
    delivery_fee: Number(deliveryFee.toFixed(2)),
    tax_amount: taxAmount,
    total_amount: totalAmount,
  };
}
