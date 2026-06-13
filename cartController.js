const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Helper to get or create cart
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }
  return cart;
};

// @desc    Get user cart
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    // Populate product details in the cart
    const populatedCart = await cart.populate({
      path: 'items.productId',
      select: 'title price image stock category brand',
    });

    res.json({ success: true, cart: populatedCart });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to cart
// @route   POST /api/cart/add
// @access  Private
const addToCart = async (req, res, next) => {
  const { productId, quantity = 1 } = req.body;

  try {
    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found'));
    }

    if (product.stock < quantity) {
      res.status(400);
      return next(new Error(`Only ${product.stock} units available in stock`));
    }

    const cart = await getOrCreateCart(req.user._id);

    // Check if product already exists in cart
    const itemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (itemIndex > -1) {
      // Product exists, increment quantity
      const newQuantity = cart.items[itemIndex].quantity + Number(quantity);
      if (product.stock < newQuantity) {
        res.status(400);
        return next(new Error(`Cannot add more. Only ${product.stock} units available in stock`));
      }
      cart.items[itemIndex].quantity = newQuantity;
    } else {
      // Product does not exist, add new item
      cart.items.push({ productId, quantity: Number(quantity) });
    }

    await cart.save();
    const populatedCart = await cart.populate({
      path: 'items.productId',
      select: 'title price image stock category brand',
    });

    res.json({ success: true, cart: populatedCart });
  } catch (error) {
    next(error);
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/update
// @access  Private
const updateCartItem = async (req, res, next) => {
  const { productId, quantity } = req.body;

  try {
    if (quantity < 1) {
      res.status(400);
      return next(new Error('Quantity must be at least 1'));
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found'));
    }

    if (product.stock < quantity) {
      res.status(400);
      return next(new Error(`Only ${product.stock} units available in stock`));
    }

    const cart = await getOrCreateCart(req.user._id);

    const itemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = Number(quantity);
      await cart.save();
      const populatedCart = await cart.populate({
        path: 'items.productId',
        select: 'title price image stock category brand',
      });
      res.json({ success: true, cart: populatedCart });
    } else {
      res.status(404);
      return next(new Error('Product not found in cart'));
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove
// @access  Private
const removeFromCart = async (req, res, next) => {
  const { productId } = req.body;

  try {
    const cart = await getOrCreateCart(req.user._id);

    cart.items = cart.items.filter(
      (item) => item.productId.toString() !== productId
    );

    await cart.save();
    const populatedCart = await cart.populate({
      path: 'items.productId',
      select: 'title price image stock category brand',
    });

    res.json({ success: true, cart: populatedCart });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
};
