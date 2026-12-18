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
} = require('./admin.validation');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', controller.getDashboard);
router.get('/analytics', controller.getDashboard);

router.get('/users', controller.listUsers);
router.put('/users/:id/status', validate(updateUserStatusSchema), controller.updateUserStatus);
router.put('/recruiters/:id/verify', validate(verifyRecruiterSchema), controller.verifyRecruiter);

router.get('/companies', controller.listCompanies);
router.put('/companies/:id/verify', validate(verifyCompanySchema), controller.verifyCompany);

router.get('/jobs', controller.listJobs);
router.put('/jobs/:id/approve', validate(approveJobSchema), controller.moderateJob);
router.delete('/jobs/:id', controller.deleteJob);

router.get('/applications', controller.listApplications);

router.get('/categories', controller.listCategories);
router.post('/categories', validate(categorySchema), controller.createCategory);
router.put('/categories/:id', validate(categorySchema), controller.updateCategory);

router.get('/skills', controller.listSkills);
router.post('/skills', validate(skillSchema), controller.createSkill);
router.put('/skills/:id', validate(skillSchema), controller.updateSkill);

router.get('/reports', controller.listReports);
router.put('/reports/:id', validate(updateReportSchema), controller.updateReport);

router.get('/logs', controller.listAuditLogs);
router.get('/settings', controller.getSettings);
router.put('/settings', validate(updateSettingsSchema), controller.updateSettings);

module.exports = router;
