const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { authMiddleware } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');

router.use(authMiddleware);

// AI Status & local model health
router.get('/status', aiController.getAIStatus);

// Synopsis endpoints:
// POST /api/ai/plan
// POST /api/ai/proposals/:id/approve
// POST /api/ai/proposals/:id/reject
// POST /api/ai/replan
// POST /api/ai/replan/apply
router.post('/plan', aiLimiter, aiController.generatePlan);
router.post('/proposals/:id/approve', aiController.approveProposal);
router.post('/proposals/:id/reject', aiController.rejectProposal);
router.post('/replan', aiLimiter, aiController.generateReplan);
router.post('/replan/apply', aiController.applyReplan);

module.exports = router;
