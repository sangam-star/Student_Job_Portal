const express = require('express');
const { authenticate, optionalAuthenticate, authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./jobs.controller');
const {
  applyJobSchema,
  reportTargetSchema,
  skillSearchQuerySchema,
  searchJobsQuerySchema,
} = require('./jobs.validation');

const router = express.Router();

router.get('/landing', controller.getLandingData);
router.get('/categories', controller.listCategories);
router.get('/skills', validate(skillSearchQuerySchema, 'query'), controller.listSkills);
router.get('/', optionalAuthenticate, validate(searchJobsQuerySchema, 'query'), controller.listJobs);
router.get('/:id', optionalAuthenticate, validate(validate.idParamSchema, 'params'), controller.getJob);

router.get('/:id/recommendation', authenticate, authorize('student'), validate(validate.idParamSchema, 'params'), controller.getJobRecommendation);
router.post('/:id/apply', authenticate, authorize('student'), validate(validate.idParamSchema, 'params'), validate(applyJobSchema), controller.applyToJob);
router.post('/:id/save', authenticate, authorize('student'), validate(validate.idParamSchema, 'params'), controller.saveJob);
router.post('/report', authenticate, validate(reportTargetSchema), controller.reportContent);

module.exports = router;
