const express = require('express');
const { authenticate, authorize } = require('../../middleware/auth');
const controller = require('./jobs.controller');

const router = express.Router();

router.use(authenticate, authorize('student'));
router.get('/', controller.listRecommendations);
router.post('/recalculate', controller.recalculateRecommendations);

module.exports = router;
