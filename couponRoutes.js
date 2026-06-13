const express = require('express');
const router = express.Router();
const {
  createCoupon,
  getCoupons,
  applyCoupon,
  deleteCoupon,
} = require('../controllers/couponController');
const { protect, admin } = require('../middleware/auth');

router.post('/apply', protect, applyCoupon);

// Admin routes
router.route('/')
  .post(protect, admin, createCoupon)
  .get(protect, admin, getCoupons);

router.delete('/:id', protect, admin, deleteCoupon);

module.exports = router;
