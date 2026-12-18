const express = require('express');
const { authenticate, authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./recruiter.controller');
const {
  companyProfileSchema,
  jobSchema,
  updateApplicationStatusSchema,
  scheduleInterviewSchema,
} = require('./recruiter.validation');

const router = express.Router();

router.use(authenticate, authorize('recruiter'));

router.get('/dashboard', controller.getDashboard);
router.get('/analytics', controller.getDashboard);
router.get('/company', controller.getCompany);
router.put('/company', validate(companyProfileSchema), controller.updateCompany);

router.post('/jobs', validate(jobSchema), controller.createJob);
router.get('/jobs', controller.listJobs);
router.get('/jobs/:id', controller.getJob);
router.put('/jobs/:id', validate(jobSchema), controller.updateJob);

router.get('/jobs/:id/applicants', controller.getApplicants);
router.get('/jobs/:id/rankings', controller.getRankings);
router.post('/jobs/:id/rankings/recalculate', controller.recalculateRankings);

router.get('/applications/:id', controller.getApplicantDetail);
router.put('/applications/:id/status', validate(updateApplicationStatusSchema), controller.updateApplicationStatus);
router.post('/applications/:id/interviews', validate(scheduleInterviewSchema), controller.scheduleInterview);

router.get('/interviews', controller.listInterviews);

module.exports = router;
