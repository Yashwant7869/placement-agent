const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  upload,
  uploadResume,
  getResumes,
  setActiveResume,
  deleteResume,
  analyzeResume,
  improveResume,
  autoSelectResume,
  generateCoverLetter,
  optimizeLinkedIn,
  reviewPortfolio
} = require('../controllers/resumeController');

router.use(protect); // All resume routes require auth

// Resume CRUD
router.post('/upload', upload.single('resume'), uploadResume);
router.get('/', getResumes);
router.put('/:resumeId/activate', setActiveResume);
router.delete('/:resumeId', deleteResume);

// AI Features
router.post('/analyze/:resumeId', analyzeResume);
router.post('/improve', improveResume);
router.post('/auto-select/:jobId', autoSelectResume);

// New AI Features with Gemini
router.post('/cover-letter/:jobId', generateCoverLetter);
router.get('/linkedin-optimize', optimizeLinkedIn);
router.post('/portfolio-review', reviewPortfolio);

module.exports = router;
