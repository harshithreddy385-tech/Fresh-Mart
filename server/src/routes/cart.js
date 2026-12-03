import express from 'express';
import { query } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { toPositiveInt } from '../middleware/validate.js';
import { calculateTotals, getStoreSettings } from '../utils/storeHelpers.js';

const router = express.Router();
router.use(requireAuth);

async function fetchCartResponse(userId) {
  const { rows } = await query(
    `SELECT ci.id, ci.product_id, ci.quantity,
            p.name, p.slug, p.price, p.compare_at_price, p.stock, p.unit, p.images, p.is_active
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1
     ORDER BY ci.created_at ASC`,
    [userId]
  );

  const items = rows.map((r) => ({
    ...r,
    price: Number(r.price),
    compare_at_price: r.compare_at_price ? Number(r.compare_at_price) : null,
    line_total: Number((Number(r.price) * r.quantity).toFixed(2)),
  }));

  const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
  const settings = await getStoreSettings();
  const totals = calculateTotals({ subtotal, discount: 0, settings });

  return { items, totals };
}

router.get('/', async (req, res, next) => {
  try {
    const cart = await fetchCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const productId = toPositiveInt(req.body.productId);
    const quantity = toPositiveInt(req.body.quantity || 1);
    if (!productId || !quantity) {
      return res.status(400).json({ error: 'Valid productId and quantity required' });
    }

    const prodRes = await query(
      'SELECT id, name, stock, is_active FROM products WHERE id = $1',
      [productId]
    );
    if (!prodRes.rows.length || !prodRes.rows[0].is_active) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const product = prodRes.rows[0];

    const existing = await query(
      'SELECT quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
      [req.user.id, productId]
    );
    const newQty = (existing.rows[0]?.quantity || 0) + quantity;
    if (newQty > product.stock) {
      return res.status(400).json({
        error: `Only ${product.stock} unit(s) of ${product.name} available in stock`,
      });
    }

    await query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = $3, updated_at = NOW()`,
      [req.user.id, productId, newQty]
    );

    const cart = await fetchCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

router.put('/items/:productId', async (req, res, next) => {
  try {
    const productId = toPositiveInt(req.params.productId);
    const quantity = Number(req.body.quantity);
    if (!productId || !Number.isInteger(quantity)) {
      return res.status(400).json({ error: 'Valid productId and integer quantity required' });
    }

    if (quantity <= 0) {
      await query('DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2', [
        req.user.id,
        productId,
      ]);
      const cart = await fetchCartResponse(req.user.id);
      return res.json(cart);
    }

    const prodRes = await query(
      'SELECT id, name, stock, is_active FROM products WHERE id = $1',
      [productId]
    );
    if (!prodRes.rows.length || !prodRes.rows[0].is_active) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (quantity > prodRes.rows[0].stock) {
      return res.status(400).json({
        error: `Only ${prodRes.rows[0].stock} unit(s) available in stock`,
      });
    }

    await query(
      `UPDATE cart_items SET quantity = $1, updated_at = NOW()
       WHERE user_id = $2 AND product_id = $3`,
      [quantity, req.user.id, productId]
    );

    const cart = await fetchCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:productId', async (req, res, next) => {
  try {
    const productId = toPositiveInt(req.params.productId);
    await query('DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2', [
      req.user.id,
      productId,
    ]);
    const cart = await fetchCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    await query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
    const cart = await fetchCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

export default router;
