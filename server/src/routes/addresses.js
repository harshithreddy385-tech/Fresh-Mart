import express from 'express';
import { query } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { isNonEmptyString } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, id DESC',
      [req.user.id]
    );
    res.json({ addresses: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      label = 'Home',
      recipient_name,
      phone,
      street,
      city,
      state,
      postal_code,
      country = 'India',
      is_default = false,
    } = req.body;

    if (
      !isNonEmptyString(recipient_name, 2) ||
      !isNonEmptyString(phone, 6) ||
      !isNonEmptyString(street, 4) ||
      !isNonEmptyString(city, 2) ||
      !isNonEmptyString(state, 2) ||
      !isNonEmptyString(postal_code, 4)
    ) {
      return res.status(400).json({ error: 'All address fields are required' });
    }

    const existing = await query('SELECT COUNT(*)::int AS count FROM addresses WHERE user_id = $1', [
      req.user.id,
    ]);
    const makeDefault = Boolean(is_default) || existing.rows[0].count === 0;

    if (makeDefault) {
      await query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [req.user.id]);
    }

    const { rows } = await query(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, street, city, state, postal_code, country, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        req.user.id,
        label.trim(),
        recipient_name.trim(),
        phone.trim(),
        street.trim(),
        city.trim(),
        state.trim(),
        postal_code.trim(),
        country.trim(),
        makeDefault,
      ]
    );
    res.status(201).json({ address: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const {
      label = 'Home',
      recipient_name,
      phone,
      street,
      city,
      state,
      postal_code,
      country = 'India',
      is_default = false,
    } = req.body;

    if (is_default) {
      await query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [req.user.id]);
    }

    const { rows } = await query(
      `UPDATE addresses
       SET label = $1, recipient_name = $2, phone = $3, street = $4, city = $5,
           state = $6, postal_code = $7, country = $8, is_default = $9
       WHERE id = $10 AND user_id = $11
       RETURNING *`,
      [
        label.trim(),
        recipient_name.trim(),
        phone.trim(),
        street.trim(),
        city.trim(),
        state.trim(),
        postal_code.trim(),
        country.trim(),
        Boolean(is_default),
        id,
        req.user.id,
      ]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Address not found' });
    }
    res.json({ address: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
