import express from 'express';
import { query } from '../db/index.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { slugify } from '../middleware/validate.js';
import { createNotification, getStoreSettings } from '../utils/storeHelpers.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/analytics', async (_req, res, next) => {
  try {
    const settings = await getStoreSettings();
    const threshold = Number(settings.low_stock_threshold) || 10;

    const [
      revenueRes,
      ordersCountRes,
      usersCountRes,
      productsCountRes,
      lowStockRes,
      dailySalesRes,
      categorySalesRes,
      recentOrdersRes,
    ] = await Promise.all([
      query(
        `SELECT COALESCE(SUM(total_amount), 0)::numeric(12,2) AS total_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0)::numeric(12,2) AS paid_revenue
         FROM orders WHERE order_status != 'cancelled'`
      ),
      query(
        `SELECT COUNT(*)::int AS total_orders,
                COUNT(*) FILTER (WHERE order_status IN ('placed','confirmed','packed','out_for_delivery'))::int AS active_orders,
                COUNT(*) FILTER (WHERE order_status = 'delivered')::int AS delivered_orders,
                COUNT(*) FILTER (WHERE order_status = 'return_requested')::int AS return_requests
         FROM orders`
      ),
      query(`SELECT COUNT(*)::int AS total_users FROM users WHERE role = 'user'`),
      query(`SELECT COUNT(*)::int AS total_products FROM products WHERE is_active = TRUE`),
      query(
        `SELECT p.id, p.name, p.sku, p.stock, p.price, c.name AS category_name
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.is_active = TRUE AND p.stock <= $1
         ORDER BY p.stock ASC
         LIMIT 20`,
        [threshold]
      ),
      query(
        `SELECT TO_CHAR(created_at::date, 'Mon DD') AS day,
                created_at::date AS sort_date,
                COALESCE(SUM(total_amount), 0)::numeric(12,2) AS revenue,
                COUNT(*)::int AS orders
         FROM orders
         WHERE order_status != 'cancelled' AND created_at >= NOW() - INTERVAL '14 days'
         GROUP BY created_at::date
         ORDER BY sort_date ASC`
      ),
      query(
        `SELECT COALESCE(c.name, 'Other') AS category,
                COALESCE(SUM(oi.total_price), 0)::numeric(12,2) AS revenue,
                COALESCE(SUM(oi.quantity), 0)::int AS units
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id AND o.order_status != 'cancelled'
         LEFT JOIN products p ON p.id = oi.product_id
         LEFT JOIN categories c ON c.id = p.category_id
         GROUP BY c.name
         ORDER BY revenue DESC`
      ),
      query(
        `SELECT o.id, o.order_number, o.total_amount, o.order_status, o.payment_status, o.payment_method, o.created_at, u.name AS customer_name
         FROM orders o
         JOIN users u ON u.id = o.user_id
         ORDER BY o.created_at DESC
         LIMIT 8`
      ),
    ]);

    res.json({
      summary: {
        totalRevenue: Number(revenueRes.rows[0].total_revenue),
        paidRevenue: Number(revenueRes.rows[0].paid_revenue),
        ...ordersCountRes.rows[0],
        totalUsers: usersCountRes.rows[0].total_users,
        totalProducts: productsCountRes.rows[0].total_products,
      },
      lowStockAlerts: lowStockRes.rows,
      dailySales: dailySalesRes.rows.map((r) => ({
        day: r.day,
        revenue: Number(r.revenue),
        orders: r.orders,
      })),
      categorySales: categorySalesRes.rows.map((r) => ({
        category: r.category,
        revenue: Number(r.revenue),
        units: r.units,
      })),
      recentOrders: recentOrdersRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

// Products CRUD
router.get('/products', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC`
    );
    res.json({ products: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const {
      category_id,
      name,
      sku,
      description = '',
      price,
      compare_at_price = null,
      stock = 0,
      unit = '1 unit',
      brand = '',
      images = [],
      specs = {},
      tags = [],
      is_featured = false,
      is_active = true,
    } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ error: 'Product name and price are required' });
    }
    const baseSlug = slugify(name);
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    const finalSku = sku?.trim() || `SKU-${Date.now().toString().slice(-6)}`;

    const { rows } = await query(
      `INSERT INTO products (
        category_id, name, slug, sku, description, price, compare_at_price,
        stock, unit, brand, images, specs, tags, is_featured, is_active
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [
        category_id ? Number(category_id) : null,
        name.trim(),
        uniqueSlug,
        finalSku,
        description,
        Number(price),
        compare_at_price ? Number(compare_at_price) : null,
        Number(stock) || 0,
        unit,
        brand,
        JSON.stringify(Array.isArray(images) ? images : []),
        JSON.stringify(specs || {}),
        JSON.stringify(Array.isArray(tags) ? tags : []),
        Boolean(is_featured),
        Boolean(is_active),
      ]
    );
    res.status(201).json({ product: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const {
      category_id,
      name,
      sku,
      description,
      price,
      compare_at_price,
      stock,
      unit,
      brand,
      images,
      specs,
      tags,
      is_featured,
      is_active,
    } = req.body;

    const { rows } = await query(
      `UPDATE products
       SET category_id = $1, name = $2, sku = $3, description = $4, price = $5,
           compare_at_price = $6, stock = $7, unit = $8, brand = $9,
           images = $10, specs = $11, tags = $12, is_featured = $13, is_active = $14,
           updated_at = NOW()
       WHERE id = $15
       RETURNING *`,
      [
        category_id ? Number(category_id) : null,
        name.trim(),
        sku.trim(),
        description || '',
        Number(price),
        compare_at_price ? Number(compare_at_price) : null,
        Number(stock),
        unit || '1 unit',
        brand || '',
        JSON.stringify(Array.isArray(images) ? images : []),
        JSON.stringify(specs || {}),
        JSON.stringify(Array.isArray(tags) ? tags : []),
        Boolean(is_featured),
        Boolean(is_active),
        id,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM products WHERE id = $1', [Number(req.params.id)]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Categories CRUD
router.get('/categories', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC');
    res.json({ categories: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const { name, description = '', image_url = '', icon = 'Package', sort_order = 0 } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Category name required' });
    const slug = slugify(name);
    const { rows } = await query(
      `INSERT INTO categories (name, slug, description, image_url, icon, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name.trim(), slug, description, image_url, icon, Number(sort_order) || 0]
    );
    res.status(201).json({ category: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name, description = '', image_url = '', icon = 'Package', sort_order = 0, is_active = true } =
      req.body;
    const { rows } = await query(
      `UPDATE categories
       SET name = $1, description = $2, image_url = $3, icon = $4, sort_order = $5, is_active = $6
       WHERE id = $7 RETURNING *`,
      [name.trim(), description, image_url, icon, Number(sort_order) || 0, Boolean(is_active), id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Category not found' });
    res.json({ category: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM categories WHERE id = $1', [Number(req.params.id)]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Orders Management
router.get('/orders', async (_req, res, next) => {
  try {
    const { rows: orders } = await query(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC`
    );
    const { rows: items } = await query('SELECT * FROM order_items ORDER BY id ASC');
    const itemsMap = new Map();
    for (const item of items) {
      if (!itemsMap.has(item.order_id)) itemsMap.set(item.order_id, []);
      itemsMap.get(item.order_id).push(item);
    }
    res.json({
      orders: orders.map((o) => ({ ...o, items: itemsMap.get(o.id) || [] })),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/orders/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { order_status, payment_status, note = '' } = req.body;
    const { rows } = await query('SELECT * FROM orders WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Order not found' });
    const existing = rows[0];

    const tracking = [...(existing.tracking_history || [])];
    if (order_status && order_status !== existing.order_status) {
      tracking.push({
        status: order_status,
        title: `Status updated to ${order_status.replace(/_/g, ' ')}`,
        description: note || `Order marked as ${order_status.replace(/_/g, ' ')} by admin.`,
        timestamp: new Date().toISOString(),
      });
    }

    const upd = await query(
      `UPDATE orders
       SET order_status = COALESCE($1, order_status),
           payment_status = COALESCE($2, payment_status),
           tracking_history = $3,
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [order_status || null, payment_status || null, JSON.stringify(tracking), id]
    );

    await createNotification(existing.user_id, {
      title: `Order ${existing.order_number} Update`,
      message: `Your order status is now ${(order_status || existing.order_status).replace(/_/g, ' ')}.`,
      type: 'order',
      link: '/orders',
    });

    res.json({ order: upd.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Coupons CRUD
router.get('/coupons', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM coupons ORDER BY id DESC');
    res.json({ coupons: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/coupons', async (req, res, next) => {
  try {
    const {
      code,
      description = '',
      discount_type = 'percent',
      discount_value,
      min_order_amount = 0,
      max_discount = null,
      usage_limit = null,
      expires_at = null,
      is_active = true,
    } = req.body;
    const { rows } = await query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, usage_limit, expires_at, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        code.trim().toUpperCase(),
        description,
        discount_type,
        Number(discount_value),
        Number(min_order_amount) || 0,
        max_discount ? Number(max_discount) : null,
        usage_limit ? Number(usage_limit) : null,
        expires_at || null,
        Boolean(is_active),
      ]
    );
    res.status(201).json({ coupon: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/coupons/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM coupons WHERE id = $1', [Number(req.params.id)]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Banners CRUD
router.get('/banners', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM banners ORDER BY sort_order ASC, id ASC');
    res.json({ banners: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/banners', async (req, res, next) => {
  try {
    const {
      title,
      subtitle = '',
      badge = '',
      cta_text = 'Shop Now',
      cta_link = '/shop',
      image_url = '',
      bg_gradient = 'from-emerald-600 to-teal-700',
      sort_order = 0,
      is_active = true,
    } = req.body;
    const { rows } = await query(
      `INSERT INTO banners (title, subtitle, badge, cta_text, cta_link, image_url, bg_gradient, sort_order, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [title, subtitle, badge, cta_text, cta_link, image_url, bg_gradient, Number(sort_order) || 0, Boolean(is_active)]
    );
    res.status(201).json({ banner: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/banners/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM banners WHERE id = $1', [Number(req.params.id)]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Users Management
router.get('/users', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
              COUNT(o.id)::int AS order_count,
              COALESCE(SUM(o.total_amount), 0)::numeric(12,2) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id AND o.order_status != 'cancelled'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

router.put('/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { role, is_active } = req.body;
    const { rows } = await query(
      `UPDATE users
       SET role = COALESCE($1, role),
           is_active = COALESCE($2, is_active),
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, name, email, phone, role, is_active, created_at`,
      [role || null, is_active !== undefined ? Boolean(is_active) : null, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

// Store Settings
router.put('/settings', async (req, res, next) => {
  try {
    const updates = req.body || {};
    for (const [key, value] of Object.entries(updates)) {
      await query(
        `INSERT INTO store_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [key, JSON.stringify(value)]
      );
    }
    const settings = await getStoreSettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

export default router;
