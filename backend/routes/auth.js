const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  register,
  login,
  getMe,
  updateProfile,
  updatePassword,
  toggleSaveJob,
  addApplication,
  updateApplication
} = require('../controllers/authController');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, updatePassword);
router.post('/save-job/:jobId', protect, toggleSaveJob);
router.post('/apply/:jobId', protect, addApplication);
router.put('/application/:jobId', protect, updateApplication);

module.exports = router;
