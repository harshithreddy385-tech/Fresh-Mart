import express from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import config from '../config/index.js';
import { query, withTransaction } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import {
  calculateTotals,
  createNotification,
  evaluateCoupon,
  getStoreSettings,
} from '../utils/storeHelpers.js';

const router = express.Router();
router.use(requireAuth);

function generateOrderNumber() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `FM-${Date.now().toString().slice(-6)}-${rand}`;
}

router.post('/checkout', async (req, res, next) => {
  try {
    const {
      addressId,
      shippingAddress: inlineAddress,
      paymentMethod = 'cod',
      couponCode = '',
      notes = '',
    } = req.body;

    if (!['cod', 'razorpay_test'].includes(paymentMethod)) {
      return res.status(400).json({ error: 'Invalid payment method' });
    }

    let shippingAddress = inlineAddress;
    if (addressId) {
      const addrRes = await query('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [
        Number(addressId),
        req.user.id,
      ]);
      if (!addrRes.rows.length) {
        return res.status(404).json({ error: 'Selected address not found' });
      }
      shippingAddress = addrRes.rows[0];
    }

    if (
      !shippingAddress ||
      !shippingAddress.recipient_name ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.postal_code
    ) {
      return res.status(400).json({ error: 'Complete shipping address is required' });
    }

    const settings = await getStoreSettings();

    const result = await withTransaction(async (tx) => {
      const cartRes = await tx.query(
        `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock, p.images, p.is_active
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.user_id = $1`,
        [req.user.id]
      );

      if (!cartRes.rows.length) {
        const err = new Error('Your cart is empty');
        err.status = 400;
        throw err;
      }

      let subtotal = 0;
      for (const item of cartRes.rows) {
        if (!item.is_active) {
          const err = new Error(`${item.name} is no longer available`);
          err.status = 400;
          throw err;
        }
        const stockUpdate = await tx.query(
          `UPDATE products SET stock = stock - $1, updated_at = NOW()
           WHERE id = $2 AND stock >= $1
           RETURNING stock`,
          [item.quantity, item.product_id]
        );
        if (!stockUpdate.rows.length) {
          const err = new Error(`Insufficient stock for ${item.name}`);
          err.status = 400;
          throw err;
        }
        subtotal += Number(item.price) * item.quantity;
      }

      let discount = 0;
      let appliedCoupon = null;
      if (couponCode && couponCode.trim()) {
        const evalRes = await evaluateCoupon(couponCode, subtotal, tx);
        if (!evalRes.valid) {
          const err = new Error(evalRes.message);
          err.status = 400;
          throw err;
        }
        discount = evalRes.discount;
        appliedCoupon = evalRes.coupon.code;
        await tx.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = $1', [
          evalRes.coupon.id,
        ]);
      }

      const totals = calculateTotals({ subtotal, discount, settings });
      const orderNumber = generateOrderNumber();

      let paymentStatus = 'pending';
      const paymentDetails = {
        method: paymentMethod,
        is_test_mode: paymentMethod !== 'cod',
      };

      let razorpayOrder = null;

      if (paymentMethod === 'razorpay_test') {
        paymentStatus = 'awaiting_verification';
        const amountPaise = Math.round(totals.total_amount * 100);
        if (config.razorpay.isLiveKey) {
          const rzp = new Razorpay({
            key_id: config.razorpay.keyId,
            key_secret: config.razorpay.keySecret,
          });
          razorpayOrder = await rzp.orders.create({
            amount: amountPaise,
            currency: 'INR',
            receipt: orderNumber,
          });
        } else {
          razorpayOrder = {
            id: `order_test_${crypto.randomBytes(6).toString('hex')}`,
            amount: amountPaise,
            currency: 'INR',
            receipt: orderNumber,
            simulated: true,
          };
        }
        paymentDetails.razorpay_order_id = razorpayOrder.id;
        paymentDetails.razorpay_key_id = config.razorpay.keyId;
        paymentDetails.simulated = Boolean(razorpayOrder.simulated);
      }

      const initialTracking = [
        {
          status: 'placed',
          title: 'Order Placed',
          description:
            paymentMethod === 'cod'
              ? 'Order placed with Cash on Delivery.'
              : 'Order created. Awaiting secure payment confirmation.',
          timestamp: new Date().toISOString(),
        },
      ];

      const orderRes = await tx.query(
        `INSERT INTO orders (
           order_number, user_id, shipping_address, subtotal, discount_amount,
           delivery_fee, tax_amount, total_amount, coupon_code,
           payment_method, payment_status, payment_details, order_status, tracking_history, notes
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         RETURNING *`,
        [
          orderNumber,
          req.user.id,
          JSON.stringify(shippingAddress),
          totals.subtotal,
          totals.discount_amount,
          totals.delivery_fee,
          totals.tax_amount,
          totals.total_amount,
          appliedCoupon,
          paymentMethod,
          paymentStatus,
          JSON.stringify(paymentDetails),
          'placed',
          JSON.stringify(initialTracking),
          String(notes || '').trim(),
        ]
      );
      const order = orderRes.rows[0];

      for (const item of cartRes.rows) {
        const unitPrice = Number(item.price);
        const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
        const img = Array.isArray(item.images) && item.images.length ? item.images[0] : '';
        await tx.query(
          `INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity, total_price)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [order.id, item.product_id, item.name, img, unitPrice, item.quantity, lineTotal]
        );
      }

      await tx.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);

      await createNotification(
        req.user.id,
        {
          title: `Order ${orderNumber} Placed`,
          message:
            paymentMethod === 'cod'
              ? `Your order of ₹${totals.total_amount.toFixed(2)} is confirmed for Cash on Delivery.`
              : `Complete payment for order ${orderNumber} to confirm it.`,
          type: 'order',
          link: '/orders',
        },
        tx
      );

      return {
        order,
        razorpay: razorpayOrder
          ? {
              orderId: razorpayOrder.id,
              amount: razorpayOrder.amount,
              currency: razorpayOrder.currency,
              keyId: config.razorpay.keyId,
              simulated: Boolean(razorpayOrder.simulated),
            }
          : null,
      };
    });

    res.status(201).json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

// Helper for test-mode Razorpay signature generation (only for simulated test checkout when no live Razorpay key is set)
router.post('/:id/razorpay-test-sign', async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { rows } = await query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [
      orderId,
      req.user.id,
    ]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = rows[0];
    if (order.payment_method !== 'razorpay_test') {
      return res.status(400).json({ error: 'Order is not Razorpay test mode' });
    }
    if (config.razorpay.isLiveKey) {
      return res.status(400).json({ error: 'Use Razorpay Checkout modal with live test keys' });
    }
    const rzpOrderId = order.payment_details?.razorpay_order_id;
    const rzpPaymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
    const signature = crypto
      .createHmac('sha256', config.razorpay.keySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest('hex');

    res.json({
      razorpay_order_id: rzpOrderId,
      razorpay_payment_id: rzpPaymentId,
      razorpay_signature: signature,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/verify-razorpay', async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay verification parameters' });
    }

    const { rows } = await query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [
      orderId,
      req.user.id,
    ]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = rows[0];
    if (order.payment_method !== 'razorpay_test') {
      return res.status(400).json({ error: 'Order is not a Razorpay payment' });
    }
    if (order.payment_details?.razorpay_order_id !== razorpay_order_id) {
      return res.status(400).json({ error: 'Razorpay order ID mismatch' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', config.razorpay.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      await query(`UPDATE orders SET payment_status = 'failed', updated_at = NOW() WHERE id = $1`, [
        orderId,
      ]);
      return res.status(400).json({ error: 'Payment signature verification failed' });
    }

    const updatedDetails = {
      ...order.payment_details,
      razorpay_payment_id,
      verified_at: new Date().toISOString(),
    };
    const tracking = [
      ...(order.tracking_history || []),
      {
        status: 'confirmed',
        title: 'Payment Verified & Order Confirmed',
        description: `Razorpay test payment ${razorpay_payment_id} verified.`,
        timestamp: new Date().toISOString(),
      },
    ];

    const updated = await query(
      `UPDATE orders
       SET payment_status = 'paid', order_status = 'confirmed',
           payment_details = $1, tracking_history = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [JSON.stringify(updatedDetails), JSON.stringify(tracking), orderId]
    );

    await createNotification(req.user.id, {
      title: `Payment Confirmed for ${order.order_number}`,
      message: 'Your Razorpay test payment was verified and your order is confirmed.',
      type: 'payment',
      link: '/orders',
    });

    res.json({ order: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { rows: orders } = await query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );

    if (!orders.length) {
      return res.json({ orders: [] });
    }

    const orderIds = orders.map((o) => o.id);
    const { rows: items } = await query(
      'SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC',
      [orderIds]
    );

    const itemsByOrder = new Map();
    for (const item of items) {
      if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
      itemsByOrder.get(item.order_id).push(item);
    }

    const enriched = orders.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) || [],
    }));

    res.json({ orders: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { reason = 'Cancelled by customer' } = req.body;

    const updatedOrder = await withTransaction(async (tx) => {
      const { rows } = await tx.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [
        orderId,
        req.user.id,
      ]);
      if (!rows.length) {
        const err = new Error('Order not found');
        err.status = 404;
        throw err;
      }
      const order = rows[0];
      if (!['placed', 'confirmed', 'packed'].includes(order.order_status)) {
        const err = new Error('Order cannot be cancelled at this stage');
        err.status = 400;
        throw err;
      }

      const itemsRes = await tx.query('SELECT * FROM order_items WHERE order_id = $1', [orderId]);
      for (const item of itemsRes.rows) {
        if (item.product_id) {
          await tx.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [
            item.quantity,
            item.product_id,
          ]);
        }
      }

      const tracking = [
        ...(order.tracking_history || []),
        {
          status: 'cancelled',
          title: 'Order Cancelled',
          description: reason,
          timestamp: new Date().toISOString(),
        },
      ];

      const newPaymentStatus = order.payment_status === 'paid' ? 'refunded' : order.payment_status;
      const upd = await tx.query(
        `UPDATE orders
         SET order_status = 'cancelled', payment_status = $1, cancel_reason = $2,
             tracking_history = $3, updated_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [newPaymentStatus, reason, JSON.stringify(tracking), orderId]
      );

      await createNotification(
        req.user.id,
        {
          title: `Order ${order.order_number} Cancelled`,
          message:
            newPaymentStatus === 'refunded'
              ? 'Your order has been cancelled and a refund has been initiated.'
              : 'Your order has been cancelled.',
          type: 'order',
          link: '/orders',
        },
        tx
      );

      return upd.rows[0];
    });

    res.json({ order: updatedOrder });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

router.post('/:id/return', async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { reason = 'Product return requested' } = req.body;
    const { rows } = await query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [
      orderId,
      req.user.id,
    ]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = rows[0];
    if (order.order_status !== 'delivered') {
      return res.status(400).json({ error: 'Only delivered orders can be returned' });
    }

    const tracking = [
      ...(order.tracking_history || []),
      {
        status: 'return_requested',
        title: 'Return Requested',
        description: reason,
        timestamp: new Date().toISOString(),
      },
    ];

    const upd = await query(
      `UPDATE orders
       SET order_status = 'return_requested', return_reason = $1, tracking_history = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [reason, JSON.stringify(tracking), orderId]
    );

    res.json({ order: upd.rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
