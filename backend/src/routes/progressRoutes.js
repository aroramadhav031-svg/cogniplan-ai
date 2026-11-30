const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', progressController.getProgressSummary);
router.get('/goal/:goal_id', progressController.getGoalProgress);

module.exports = router;
