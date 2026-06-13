const User = require('../models/User');
const Cart = require('../models/Cart');
const generateToken = require('../utils/generateToken');
const sendEmail = require('../utils/sendEmail');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  const { name, email, password } = req.body;

  try {
    const userExists = await User.findOne({ email });

    if (userExists) {
      res.status(400);
      return next(new Error('User already exists'));
    }

    const user = await User.create({
      name,
      email,
      password,
    });

    if (user) {
      // Create cart for user
      await Cart.create({ userId: user._id, items: [] });

      // Send registration email
      await sendEmail({
        email: user.email,
        subject: 'Welcome to E-Commerce!',
        message: `Hello ${user.name},\n\nThank you for registering on our platform! We are excited to have you onboard.\n\nBest regards,\nThe E-Commerce Team`,
        html: `<h3>Welcome ${user.name}!</h3><p>Thank you for registering on our platform! We are excited to have you onboard.</p>`,
      });

      res.status(201).json({
        success: true,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400);
      return next(new Error('Invalid user data'));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // Validate request
    if (!email || !password) {
      res.status(400);
      return next(new Error('Please provide email and password'));
    }

    const user = await User.findOne({ email }).select('+password');

    if (user && (await user.matchPassword(password))) {
      res.json({
        success: true,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401);
      return next(new Error('Invalid email or password'));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      res.json({
        success: true,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        wishlist: user.wishlist,
      });
    } else {
      res.status(404);
      return next(new Error('User not found'));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (admin only)
// @route   GET /api/auth/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({});
    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle user role (admin only)
// @route   PUT /api/auth/users/:id/role
// @access  Private/Admin
const toggleUserRole = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      if (user._id.toString() === req.user._id.toString()) {
        res.status(400);
        return next(new Error('You cannot change your own role'));
      }

      user.role = user.role === 'admin' ? 'user' : 'admin';
      const updatedUser = await user.save();
      res.json({ success: true, user: updatedUser });
    } else {
      res.status(404);
      return next(new Error('User not found'));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle wishlist item
// @route   POST /api/auth/wishlist
// @access  Private
const toggleWishlist = async (req, res, next) => {
  const { productId } = req.body;

  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      res.status(404);
      return next(new Error('User not found'));
    }

    const index = user.wishlist.indexOf(productId);
    let message = '';

    if (index > -1) {
      user.wishlist.splice(index, 1);
      message = 'Product removed from wishlist';
    } else {
      user.wishlist.push(productId);
      message = 'Product added to wishlist';
    }

    await user.save();
    res.json({ success: true, message, wishlist: user.wishlist });
  } catch (error) {
    next(error);
  }
};

// @desc    Get wishlist items
// @route   GET /api/auth/wishlist
// @access  Private
const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('wishlist');
    if (!user) {
      res.status(404);
      return next(new Error('User not found'));
    }
    res.json({ success: true, wishlist: user.wishlist });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  getUsers,
  toggleUserRole,
  toggleWishlist,
  getWishlist,
};
