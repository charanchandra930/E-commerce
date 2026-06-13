const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const sendEmail = require('../utils/sendEmail');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_mockkey');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res, next) => {
  const {
    products,
    shippingAddress,
    paymentMethod,
    paymentResult,
    couponApplied,
  } = req.body;

  try {
    if (!products || products.length === 0) {
      res.status(400);
      return next(new Error('No order items'));
    }

    // Verify product stock and calculate prices
    let calculatedSubtotal = 0;
    const itemsToProcess = [];

    for (const item of products) {
      const product = await Product.findById(item.productId);
      if (!product) {
        res.status(404);
        return next(new Error(`Product with ID ${item.productId} not found`));
      }

      if (product.stock < item.quantity) {
        res.status(400);
        return next(new Error(`Insufficient stock for "${product.title}"`));
      }

      calculatedSubtotal += product.price * item.quantity;
      itemsToProcess.push({
        product,
        quantity: item.quantity,
      });
    }

    // Apply Coupon Discount
    let discountAmount = 0;
    if (couponApplied) {
      const coupon = await Coupon.findOne({ code: couponApplied.toUpperCase(), isActive: true });
      if (coupon && new Date(coupon.expiryDate) >= new Date()) {
        if (coupon.discountType === 'percentage') {
          discountAmount = (calculatedSubtotal * coupon.discountValue) / 100;
        } else if (coupon.discountType === 'flat') {
          discountAmount = coupon.discountValue;
        }
      }
    }

    const totalAmount = Math.max(0, Number((calculatedSubtotal - discountAmount).toFixed(2)));

    // Update stocks
    const finalProducts = [];
    for (const item of itemsToProcess) {
      item.product.stock -= item.quantity;
      await item.product.save();
      finalProducts.push({
        productId: item.product._id,
        title: item.product.title,
        quantity: item.quantity,
        price: item.product.price,
      });
    }

    const order = new Order({
      userId: req.user._id,
      products: finalProducts,
      shippingAddress,
      paymentMethod,
      paymentResult,
      isPaid: paymentMethod === 'Stripe' || paymentMethod === 'PayPal',
      paidAt: (paymentMethod === 'Stripe' || paymentMethod === 'PayPal') ? Date.now() : undefined,
      totalAmount,
      couponApplied,
      discountAmount: Number(discountAmount.toFixed(2)),
      orderStatus: 'Pending',
    });

    const createdOrder = await order.save();

    // Clear user cart
    await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } });

    // Send order confirmation email
    const emailText = `Dear ${req.user.name},\n\nThank you for your order! Your order ID is ${createdOrder._id}. Total Amount: $${createdOrder.totalAmount}.\n\nWe will update you once your order has been processed.\n\nWarm regards,\nThe E-Commerce Team`;
    await sendEmail({
      email: req.user.email,
      subject: 'Order Confirmation',
      message: emailText,
      html: `<h2>Order Confirmation</h2><p>Dear ${req.user.name},</p><p>Thank you for your order! Your order ID is <strong>${createdOrder._id}</strong>. Total Amount: <strong>$${createdOrder.totalAmount}</strong>.</p><p>We will update you once your order has been processed.</p>`,
    });

    // Socket.IO notification to admins
    const io = req.app.get('io');
    if (io) {
      io.emit('newOrder', {
        orderId: createdOrder._id,
        userName: req.user.name,
        totalAmount: createdOrder.totalAmount,
        createdAt: createdOrder.createdAt,
      });
    }

    res.status(201).json({ success: true, order: createdOrder });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('userId', 'name email');

    if (order) {
      // Allow only the owner or an admin to access
      if (order.userId._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        res.status(403);
        return next(new Error('Not authorized to view this order'));
      }
      res.json({ success: true, order });
    } else {
      res.status(404);
      return next(new Error('Order not found'));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (admin only)
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (admin only)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
  const { orderStatus } = req.body;

  try {
    const order = await Order.findById(req.params.id);

    if (order) {
      order.orderStatus = orderStatus;
      if (orderStatus === 'Delivered') {
        order.isPaid = true;
        order.paidAt = Date.now();
      }
      const updatedOrder = await order.save();

      // Send update email
      const user = await User.findById(order.userId);
      if (user) {
        await sendEmail({
          email: user.email,
          subject: `Order Status Update: ${orderStatus}`,
          message: `Dear ${user.name},\n\nYour order with ID ${order._id} status has been updated to: ${orderStatus}.\n\nWarm regards,\nThe E-Commerce Team`,
          html: `<h3>Order Status Update</h3><p>Dear ${user.name},</p><p>Your order with ID <strong>${order._id}</strong> status has been updated to: <strong>${orderStatus}</strong>.</p>`,
        });
      }

      // Socket.IO notification to specific user
      const io = req.app.get('io');
      if (io) {
        io.to(order.userId.toString()).emit('orderUpdate', {
          orderId: order._id,
          status: orderStatus,
        });
      }

      res.json({ success: true, order: updatedOrder });
    } else {
      res.status(404);
      return next(new Error('Order not found'));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Create Stripe Payment Intent
// @route   POST /api/orders/payment-intent
// @access  Private
const createPaymentIntent = async (req, res, next) => {
  const { amount } = req.body;

  try {
    let clientSecret = 'mock_secret_key_123456';

    if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== 'sk_test_mockkey') {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // in cents
        currency: 'usd',
        metadata: { integration_check: 'accept_a_payment' },
      });
      clientSecret = paymentIntent.client_secret;
    }

    res.json({
      success: true,
      clientSecret,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard analytics (admin only)
// @route   GET /api/orders/analytics/stats
// @access  Private/Admin
const getOrderStats = async (req, res, next) => {
  try {
    const totalOrders = await Order.countDocuments({});
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalProducts = await Product.countDocuments({});

    // Calculate revenue (excluding Cancelled orders)
    const revenueResult = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]);
    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

    // Sales by Category
    const salesByCategory = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $unwind: '$products' },
      {
        $lookup: {
          from: 'products',
          localField: 'products.productId',
          foreignField: '_id',
          as: 'productDetails',
        },
      },
      { $unwind: '$productDetails' },
      {
        $group: {
          _id: '$productDetails.category',
          revenue: { $sum: { $multiply: ['$products.price', '$products.quantity'] } },
          quantity: { $sum: '$products.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
    ]);

    // Monthly sales report (last 6 months)
    const monthlySales = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 6 },
    ]);

    res.json({
      success: true,
      stats: {
        totalOrders,
        totalUsers,
        totalProducts,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        salesByCategory,
        monthlySales,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getOrders,
  updateOrderStatus,
  createPaymentIntent,
  getOrderStats,
};
