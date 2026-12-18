const express = require('express');
const { authenticate, authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./admin.controller');
const {
  updateUserStatusSchema,
  verifyRecruiterSchema,
  verifyCompanySchema,
  approveJobSchema,
  categorySchema,
  skillSchema,
  updateReportSchema,
  updateSettingsSchema,
  listUsersQuerySchema,
  listCompaniesQuerySchema,
  listJobsQuerySchema,
  listApplicationsQuerySchema,
  listReportsQuerySchema,
  listLogsQuerySchema,
} = require('./admin.validation');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', controller.getDashboard);
router.get('/analytics', controller.getDashboard);

router.get('/users', validate(listUsersQuerySchema, 'query'), controller.listUsers);
router.put('/users/:id/status', validate(validate.idParamSchema, 'params'), validate(updateUserStatusSchema), controller.updateUserStatus);
router.put('/recruiters/:id/verify', validate(validate.idParamSchema, 'params'), validate(verifyRecruiterSchema), controller.verifyRecruiter);

router.get('/companies', validate(listCompaniesQuerySchema, 'query'), controller.listCompanies);
router.put('/companies/:id/verify', validate(validate.idParamSchema, 'params'), validate(verifyCompanySchema), controller.verifyCompany);

router.get('/jobs', validate(listJobsQuerySchema, 'query'), controller.listJobs);
router.put('/jobs/:id/approve', validate(validate.idParamSchema, 'params'), validate(approveJobSchema), controller.moderateJob);
router.delete('/jobs/:id', validate(validate.idParamSchema, 'params'), controller.deleteJob);

router.get('/applications', validate(listApplicationsQuerySchema, 'query'), controller.listApplications);

router.get('/categories', controller.listCategories);
router.post('/categories', validate(categorySchema), controller.createCategory);
router.put('/categories/:id', validate(validate.idParamSchema, 'params'), validate(categorySchema), controller.updateCategory);

router.get('/skills', controller.listSkills);
router.post('/skills', validate(skillSchema), controller.createSkill);
router.put('/skills/:id', validate(validate.idParamSchema, 'params'), validate(skillSchema), controller.updateSkill);

router.get('/reports', validate(listReportsQuerySchema, 'query'), controller.listReports);
router.put('/reports/:id', validate(validate.idParamSchema, 'params'), validate(updateReportSchema), controller.updateReport);

router.get('/logs', validate(listLogsQuerySchema, 'query'), controller.listAuditLogs);
router.get('/settings', controller.getSettings);
router.put('/settings', validate(updateSettingsSchema), controller.updateSettings);

module.exports = router;
