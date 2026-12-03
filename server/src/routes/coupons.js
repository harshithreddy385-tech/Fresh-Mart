import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { calculateTotals, evaluateCoupon, getStoreSettings } from '../utils/storeHelpers.js';

const router = express.Router();

router.post('/validate', requireAuth, async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    const numSubtotal = Number(subtotal) || 0;
    const result = await evaluateCoupon(code, numSubtotal);
    if (!result.valid) {
      return res.status(400).json({ error: result.message });
    }
    const settings = await getStoreSettings();
    const totals = calculateTotals({ subtotal: numSubtotal, discount: result.discount, settings });
    res.json({
      valid: true,
      code: result.coupon.code,
      description: result.coupon.description,
      discount: result.discount,
      totals,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
