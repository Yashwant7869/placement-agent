/**
 * Scraper Routes
 * API endpoints for managing job scrapers
 */

const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getScrapers,
  runAllScrapers,
  runScraper,
  enrichContactEmails,
  getScraperStats,
  searchJobs,
  getJobsBySource,
  getRecentJobs,
  addManualJob,
  bulkImport,
  cleanupExpired,
  getHiringTrends
} = require('../controllers/scraperController');

// Public routes
router.get('/search', searchJobs);
router.get('/recent', getRecentJobs);
router.get('/source/:source', getJobsBySource);

// Protected routes (require auth)
router.get('/', protect, getScrapers);
router.get('/stats', protect, getScraperStats);
router.get('/trends', protect, getHiringTrends);

// Any logged-in user can pull fresh real jobs/contact emails on demand (runs in background)
router.post('/run', protect, runAllScrapers);
router.post('/enrich-emails', protect, enrichContactEmails);

// Admin only routes
router.post('/run/:name', protect, authorize('admin'), runScraper);
router.post('/manual', protect, authorize('admin'), addManualJob);
router.post('/import', protect, authorize('admin'), bulkImport);
router.post('/cleanup', protect, authorize('admin'), cleanupExpired);

module.exports = router;
