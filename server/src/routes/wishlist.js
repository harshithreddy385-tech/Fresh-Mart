import express from 'express';
import { query } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { toPositiveInt } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT w.id AS wishlist_id, p.*, c.name AS category_name, c.slug AS category_slug
       FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = $1 AND p.is_active = TRUE
       ORDER BY w.created_at DESC`,
      [req.user.id]
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/toggle', async (req, res, next) => {
  try {
    const productId = toPositiveInt(req.body.productId);
    if (!productId) {
      return res.status(400).json({ error: 'Valid productId required' });
    }
    const existing = await query(
      'SELECT id FROM wishlist_items WHERE user_id = $1 AND product_id = $2',
      [req.user.id, productId]
    );
    let wishlisted = false;
    if (existing.rows.length) {
      await query('DELETE FROM wishlist_items WHERE id = $1', [existing.rows[0].id]);
    } else {
      await query('INSERT INTO wishlist_items (user_id, product_id) VALUES ($1, $2)', [
        req.user.id,
        productId,
      ]);
      wishlisted = true;
    }
    const { rows } = await query('SELECT product_id FROM wishlist_items WHERE user_id = $1', [
      req.user.id,
    ]);
    res.json({ wishlisted, productIds: rows.map((r) => r.product_id) });
  } catch (err) {
    next(err);
  }
});

export default router;
