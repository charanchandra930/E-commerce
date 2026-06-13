const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  getUserProfile,
  getUsers,
  toggleUserRole,
  toggleWishlist,
  getWishlist,
} = require('../controllers/authController');
const { protect, admin } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, getUserProfile);
router.get('/users', protect, admin, getUsers);
router.put('/users/:id/role', protect, admin, toggleUserRole);

// Wishlist
router.route('/wishlist')
  .post(protect, toggleWishlist)
  .get(protect, getWishlist);

module.exports = router;
