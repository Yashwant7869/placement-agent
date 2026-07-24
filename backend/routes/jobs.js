const express = require('express');
const router = express.Router();
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const {
  getJobs,
  getJob,
  getRecommendedJobs,
  getTrendingJobs,
  getUpcomingDeadlines,
  getCompaniesHiring,
  createJob,
  updateJob,
  getJobStats
} = require('../controllers/jobController');

// Public routes (with optional auth for personalized results)
router.get('/', optionalAuth, getJobs);
router.get('/recommended', protect, getRecommendedJobs);
router.get('/trending', getTrendingJobs);
router.get('/deadlines', getUpcomingDeadlines);
router.get('/companies', getCompaniesHiring);
router.get('/stats', protect, authorize('admin'), getJobStats);
router.get('/:id', optionalAuth, getJob);

// Protected routes (admin/recruiter)
router.post('/', protect, authorize('admin', 'recruiter'), createJob);
router.put('/:id', protect, authorize('admin', 'recruiter'), updateJob);

module.exports = router;
