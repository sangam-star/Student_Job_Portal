const express = require('express');
const { authenticate, optionalAuthenticate, authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./jobs.controller');
const { applyJobSchema, reportTargetSchema } = require('./jobs.validation');

const router = express.Router();

router.get('/landing', controller.getLandingData);
router.get('/categories', controller.listCategories);
router.get('/skills', controller.listSkills);
router.get('/', optionalAuthenticate, controller.listJobs);
router.get('/:id', optionalAuthenticate, controller.getJob);

router.get('/:id/recommendation', authenticate, authorize('student'), controller.getJobRecommendation);
router.post('/:id/apply', authenticate, authorize('student'), validate(applyJobSchema), controller.applyToJob);
router.post('/:id/save', authenticate, authorize('student'), controller.saveJob);
router.post('/report', authenticate, validate(reportTargetSchema), controller.reportContent);

module.exports = router;
