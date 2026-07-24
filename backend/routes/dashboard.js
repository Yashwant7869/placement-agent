const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getPipeline,
  getChallenges,
  getLeaderboard
} = require('../controllers/dashboardController');

router.get('/', getDashboard);
router.get('/pipeline', getPipeline);
router.get('/challenges', getChallenges);
router.get('/leaderboard', getLeaderboard);

module.exports = router;
