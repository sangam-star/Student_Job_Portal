const express = require('express');
const { authenticate, authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const { uploadResume, uploadProfilePicture } = require('../../middleware/upload');
const controller = require('./student.controller');
const {
  updateProfileSchema,
  educationSchema,
  studentSkillSchema,
  projectSchema,
  certificationSchema,
  experienceSchema,
} = require('./student.validation');

const router = express.Router();

router.use(authenticate, authorize('student'));

router.get('/dashboard', controller.getDashboard);
router.get('/profile', controller.getProfile);
router.put('/profile', validate(updateProfileSchema), controller.updateProfile);
router.post('/profile/picture', uploadProfilePicture.single('picture'), controller.uploadProfilePicture);
router.post('/profile/complete', controller.completeWizard);

router.get('/education', controller.listEducation);
router.post('/education', validate(educationSchema), controller.addEducation);
router.put('/education/:id', validate(educationSchema), controller.updateEducation);
router.delete('/education/:id', controller.deleteEducation);

router.get('/skills', controller.listSkills);
router.post('/skills', validate(studentSkillSchema), controller.addSkill);
router.delete('/skills/:id', controller.removeSkill);

router.get('/projects', controller.listProjects);
router.post('/projects', validate(projectSchema), controller.addProject);
router.put('/projects/:id', validate(projectSchema), controller.updateProject);
router.delete('/projects/:id', controller.deleteProject);

router.get('/certifications', controller.listCertifications);
router.post('/certifications', validate(certificationSchema), controller.addCertification);
router.delete('/certifications/:id', controller.deleteCertification);

router.get('/experience', controller.listExperiences);
router.post('/experience', validate(experienceSchema), controller.addExperience);
router.delete('/experience/:id', controller.deleteExperience);
router.post('/experience/skip', controller.skipExperienceStep);

router.get('/resumes', controller.listResumes);
router.post('/resume', uploadResume.single('resume'), controller.uploadResume);
router.put('/resume/:id/primary', controller.setPrimaryResume);
router.delete('/resume/:id', controller.deleteResume);

router.get('/applications', controller.listApplications);
router.get('/applications/:id', controller.getApplicationDetail);
router.put('/applications/:id/withdraw', controller.withdrawApplication);

router.get('/saved-jobs', controller.listSavedJobs);

module.exports = router;
