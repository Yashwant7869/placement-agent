const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const {
  getInterviewPrep,
  addExperience,
  getMockInterview,
  getCompanyResources,
  getCareerAdvice,
  getSalaryNegotiation
} = require('../controllers/interviewController');

router.get('/:jobId', optionalAuth, getInterviewPrep);
router.post('/:jobId/experience', protect, addExperience);
router.post('/mock', protect, getMockInterview);
router.get('/company/:company', optionalAuth, getCompanyResources);

// New AI Features with Gemini
router.post('/career-advice', protect, getCareerAdvice);
router.post('/salary-negotiation', protect, getSalaryNegotiation);

module.exports = router;
