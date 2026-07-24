const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const {
  getPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  votePost,
  addComment,
  deleteComment,
  getTrendingTags
} = require('../controllers/communityController');

// Public routes (with optional auth for personalized data)
router.get('/', optionalAuth, getPosts);
router.get('/tags/trending', getTrendingTags);
router.get('/:id', optionalAuth, getPost);

// Protected routes
router.post('/', protect, createPost);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);
router.post('/:id/vote', protect, votePost);
router.post('/:id/comment', protect, addComment);
router.delete('/:id/comment/:commentId', protect, deleteComment);

module.exports = router;
