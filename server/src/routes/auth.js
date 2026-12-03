import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { query } from '../db/index.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { isValidEmail, isNonEmptyString } from '../middleware/validate.js';
import { createNotification } from '../utils/storeHelpers.js';

const router = express.Router();

router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password, phone = '' } = req.body;
    if (!isNonEmptyString(name, 2)) {
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email is required' });
    }
    if (!isNonEmptyString(password, 6)) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, 'user')
       RETURNING id, name, email, phone, avatar_url, role, created_at`,
      [name.trim(), normalizedEmail, passwordHash, String(phone).trim()]
    );
    const user = rows[0];
    await createNotification(user.id, {
      title: 'Welcome to FreshMart!',
      message: 'Use coupon WELCOME10 at checkout for 10% off your first order.',
      type: 'promo',
      link: '/shop',
    });

    const token = signToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!isValidEmail(email) || !isNonEmptyString(password)) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    if (!rows.length) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const userRow = rows[0];
    if (!userRow.is_active) {
      return res.status(403).json({ error: 'Account has been disabled' });
    }
    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      phone: userRow.phone,
      avatar_url: userRow.avatar_url,
      role: userRow.role,
      created_at: userRow.created_at,
    };
    const token = signToken(user);
    res.json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const { name, phone, avatar_url } = req.body;
    if (!isNonEmptyString(name, 2)) {
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    }
    const { rows } = await query(
      `UPDATE users
       SET name = $1, phone = $2, avatar_url = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING id, name, email, phone, avatar_url, role, created_at`,
      [name.trim(), String(phone || '').trim(), String(avatar_url || '').trim(), req.user.id]
    );
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!isNonEmptyString(currentPassword) || !isNonEmptyString(newPassword, 6)) {
      return res.status(400).json({ error: 'Current password and new password (6+ chars) required' });
    }
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const newHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      req.user.id,
    ]);
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email is required' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await query('SELECT id, name FROM users WHERE email = $1', [normalizedEmail]);
    if (!rows.length) {
      return res.json({
        message: 'If an account exists for that email, a reset token has been generated.',
      });
    }
    const token = crypto.randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await query(
      `INSERT INTO password_resets (user_id, token, expires_at) VALUES ($1, $2, $3)`,
      [rows[0].id, token, expiresAt]
    );
    // In local/demo mode, return the reset token so the user can test the complete flow
    res.json({
      message: 'Password reset token generated (valid for 30 minutes).',
      demoResetToken: token,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { email, token, newPassword } = req.body;
    if (!isValidEmail(email) || !isNonEmptyString(token) || !isNonEmptyString(newPassword, 6)) {
      return res.status(400).json({ error: 'Email, reset token, and new password (6+ chars) required' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await query(
      `SELECT pr.id AS reset_id, pr.user_id, pr.expires_at, pr.used
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE u.email = $1 AND pr.token = $2
       ORDER BY pr.created_at DESC LIMIT 1`,
      [normalizedEmail, token.trim().toUpperCase()]
    );
    if (!rows.length) {
      return res.status(400).json({ error: 'Invalid reset token or email' });
    }
    const reset = rows[0];
    if (reset.used || new Date(reset.expires_at) < new Date()) {
      return res.status(400).json({ error: 'Reset token has expired or already been used' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      reset.user_id,
    ]);
    await query('UPDATE password_resets SET used = TRUE WHERE id = $1', [reset.reset_id]);
    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

export default router;
