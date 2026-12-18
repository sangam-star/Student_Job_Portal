const express = require('express');
const authRoutes = require('../modules/auth/auth.routes');
const studentRoutes = require('../modules/student/student.routes');
const recruiterRoutes = require('../modules/recruiter/recruiter.routes');
const adminRoutes = require('../modules/admin/admin.routes');
const jobsRoutes = require('../modules/jobs/jobs.routes');
const recommendationRoutes = require('../modules/jobs/recommendation.routes');
const notificationRoutes = require('../modules/notifications/notification.routes');
const resumeRoutes = require('./resume.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'OK' });
});

router.use('/auth', authRoutes);
router.use('/student', studentRoutes);
router.use('/recruiter', recruiterRoutes);
router.use('/admin', adminRoutes);
router.use('/jobs', jobsRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/notifications', notificationRoutes);
router.use('/resumes', resumeRoutes);

module.exports = router;
