const express = require('express');
const { authenticate, authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./jobs.controller');
const { recommendationQuerySchema } = require('./jobs.validation');

const router = express.Router();

router.use(authenticate, authorize('student'));
router.get('/', validate(recommendationQuerySchema, 'query'), controller.listRecommendations);
router.post('/recalculate', controller.recalculateRecommendations);

module.exports = router;
