const express = require('express');
const router = express.Router();
const {
  getHiringTrends,
  getSalaryAnalytics,
  getSkillsInDemand,
  getCompetitionAnalytics,
  getCompaniesAnalytics
} = require('../controllers/analyticsController');

router.get('/trends', getHiringTrends);
router.get('/salary', getSalaryAnalytics);
router.get('/skills', getSkillsInDemand);
router.get('/competition', getCompetitionAnalytics);
router.get('/companies', getCompaniesAnalytics);

module.exports = router;
