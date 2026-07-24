const express = require('express');
const router = express.Router();
const {
  getEmails,
  generateDraft,
  generateVariations,
  improveEmail,
  updateEmail,
  sendEmail,
  deleteEmail,
  setFollowUp,
  getEmailStats
} = require('../controllers/emailController');

router.get('/', getEmails);
router.get('/stats', getEmailStats);
router.post('/draft', generateDraft);
router.post('/variations', generateVariations);
router.post('/improve/:id', improveEmail);
router.put('/:id', updateEmail);
router.post('/:id/send', sendEmail);
router.delete('/:id', deleteEmail);
router.post('/:id/follow-up', setFollowUp);

module.exports = router;
