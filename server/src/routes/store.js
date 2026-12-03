import express from 'express';
import { query } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { getStoreSettings } from '../utils/storeHelpers.js';

const router = express.Router();

router.get('/config', async (_req, res, next) => {
  try {
    const settings = await getStoreSettings();
    const bannersRes = await query(
      'SELECT * FROM banners WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
    );
    const categoriesRes = await query(
      `SELECT c.*, COUNT(p.id)::int AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = TRUE
       WHERE c.is_active = TRUE
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    );
    const couponsRes = await query(
      `SELECT code, description, discount_type, discount_value, min_order_amount, max_discount
       FROM coupons
       WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY id ASC`
    );

    res.json({
      settings,
      banners: bannersRes.rows,
      categories: categoriesRes.rows,
      publicCoupons: couponsRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      minPrice,
      maxPrice,
      inStock,
      featured,
      sort = 'featured',
      page = 1,
      limit = 24,
    } = req.query;

    const conditions = ['p.is_active = TRUE'];
    const params = [];

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length} OR p.brand ILIKE $${params.length})`
      );
    }

    if (category && category !== 'all') {
      params.push(category.trim());
      conditions.push(`c.slug = $${params.length}`);
    }

    if (minPrice !== undefined && minPrice !== '') {
      params.push(Number(minPrice));
      conditions.push(`p.price >= $${params.length}`);
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      params.push(Number(maxPrice));
      conditions.push(`p.price <= $${params.length}`);
    }

    if (inStock === 'true') {
      conditions.push('p.stock > 0');
    }

    if (featured === 'true') {
      conditions.push('p.is_featured = TRUE');
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'p.is_featured DESC, p.created_at DESC';
    if (sort === 'price_asc') orderBy = 'p.price ASC';
    else if (sort === 'price_desc') orderBy = 'p.price DESC';
    else if (sort === 'rating') orderBy = 'p.rating_avg DESC, p.rating_count DESC';
    else if (sort === 'newest') orderBy = 'p.created_at DESC';

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(60, Math.max(1, Number(limit) || 24));
    const offset = (pageNum - 1) * limitNum;

    const countRes = await query(
      `SELECT COUNT(*)::int AS total
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereClause}`,
      params
    );

    const listParams = [...params, limitNum, offset];
    const { rows } = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    res.json({
      products: rows,
      total: countRes.rows[0]?.total || 0,
      page: pageNum,
      limit: limitNum,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slugOrId', async (req, res, next) => {
  try {
    const { slugOrId } = req.params;
    const isNumeric = /^\d+$/.test(slugOrId);
    const { rows } = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${isNumeric ? 'p.id = $1' : 'p.slug = $1'} AND p.is_active = TRUE`,
      [isNumeric ? Number(slugOrId) : slugOrId]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const product = rows[0];

    const reviewsRes = await query(
      `SELECT r.*, u.name AS user_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1
       ORDER BY r.created_at DESC`,
      [product.id]
    );

    const relatedRes = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.category_id = $1 AND p.id != $2 AND p.is_active = TRUE
       ORDER BY p.is_featured DESC, p.rating_avg DESC
       LIMIT 4`,
      [product.category_id, product.id]
    );

    res.json({
      product,
      reviews: reviewsRes.rows,
      related: relatedRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/products/:id/reviews', requireAuth, async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    const { rating, title = '', comment = '' } = req.body;
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
    }
    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: 'Review comment is required' });
    }

    const prodCheck = await query('SELECT id FROM products WHERE id = $1 AND is_active = TRUE', [
      productId,
    ]);
    if (!prodCheck.rows.length) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await query(
      `INSERT INTO reviews (product_id, user_id, rating, title, comment)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (product_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating, title = EXCLUDED.title, comment = EXCLUDED.comment, created_at = NOW()`,
      [productId, req.user.id, numRating, String(title).trim(), comment.trim()]
    );

    const statsRes = await query(
      `SELECT COALESCE(AVG(rating), 0)::numeric(3,2) AS avg_rating, COUNT(*)::int AS count
       FROM reviews WHERE product_id = $1`,
      [productId]
    );
    await query('UPDATE products SET rating_avg = $1, rating_count = $2 WHERE id = $3', [
      statsRes.rows[0].avg_rating,
      statsRes.rows[0].count,
      productId,
    ]);

    const reviewsRes = await query(
      `SELECT r.*, u.name AS user_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1
       ORDER BY r.created_at DESC`,
      [productId]
    );

    res.status(201).json({
      reviews: reviewsRes.rows,
      rating_avg: Number(statsRes.rows[0].avg_rating),
      rating_count: statsRes.rows[0].count,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
