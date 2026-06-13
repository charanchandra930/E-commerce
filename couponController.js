const Coupon = require('../models/Coupon');

// @desc    Create a new coupon (admin only)
// @route   POST /api/coupons
// @access  Private/Admin
const createCoupon = async (req, res, next) => {
  const { code, discountType, discountValue, expiryDate } = req.body;

  try {
    const couponExists = await Coupon.findOne({ code: code.toUpperCase() });
    if (couponExists) {
      res.status(400);
      return next(new Error('Coupon code already exists'));
    }

    const coupon = await Coupon.create({
      code: code.toUpperCase(),
      discountType,
      discountValue,
      expiryDate,
    });

    res.status(201).json({ success: true, coupon });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all coupons (admin only)
// @route   GET /api/coupons
// @access  Private/Admin
const getCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    next(error);
  }
};

// @desc    Apply a coupon code
// @route   POST /api/coupons/apply
// @access  Private
const applyCoupon = async (req, res, next) => {
  const { code } = req.body;

  try {
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });

    if (!coupon) {
      res.status(404);
      return next(new Error('Invalid or inactive coupon code'));
    }

    // Check expiry
    if (new Date(coupon.expiryDate) < new Date()) {
      res.status(400);
      return next(new Error('Coupon code has expired'));
    }

    res.json({
      success: true,
      message: 'Coupon applied successfully',
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a coupon (admin only)
// @route   DELETE /api/coupons/:id
// @access  Private/Admin
const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (coupon) {
      await Coupon.findByIdAndDelete(req.params.id);
      res.json({ success: true, message: 'Coupon deleted successfully' });
    } else {
      res.status(404);
      return next(new Error('Coupon not found'));
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCoupon,
  getCoupons,
  applyCoupon,
  deleteCoupon,
};
