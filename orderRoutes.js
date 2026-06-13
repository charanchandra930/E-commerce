const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getOrders,
  updateOrderStatus,
  createPaymentIntent,
  getOrderStats,
} = require('../controllers/orderController');
const { protect, admin } = require('../middleware/auth');

router.use(protect); // Secure all order endpoints

// Admin analytics dashboard stats
router.get('/analytics/stats', admin, getOrderStats);

router.route('/')
  .post(createOrder)
  .get(admin, getOrders);

router.post('/payment-intent', createPaymentIntent);
router.get('/my-orders', getMyOrders);

router.route('/:id')
  .get(getOrderById);

router.put('/:id/status', admin, updateOrderStatus);

module.exports = router;
