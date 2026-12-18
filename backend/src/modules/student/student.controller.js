const studentService = require('./student.service');
const { sendSuccess } = require('../../utils/apiResponse');

async function getDashboard(req, res, next) {
  try {
    const data = await studentService.getStudentDashboard(req.user.id);
    return sendSuccess(res, { message: 'Student dashboard loaded', data });
  } catch (err) {
    next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const data = await studentService.getFullProfile(req.user.id);
    return sendSuccess(res, { message: 'Profile retrieved successfully', data });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = await studentService.updateProfile(req.user.id, req.body);
    return sendSuccess(res, { message: 'Profile updated successfully', data });
  } catch (err) {
    next(err);
  }
}

async function uploadProfilePicture(req, res, next) {
  try {
    const data = await studentService.updateProfilePicture(req.user.id, req.file);
    return sendSuccess(res, { message: 'Profile picture updated', data });
  } catch (err) {
    next(err);
  }
}

async function completeWizard(req, res, next) {
  try {
    const completion = await studentService.completeWizard(req.user.id);
    return sendSuccess(res, { message: 'Profile completed successfully', data: { completion } });
  } catch (err) {
    next(err);
  }
}

async function listEducation(req, res, next) {
  try {
    const data = await studentService.listEducation(req.user.id);
    return sendSuccess(res, { message: 'Education records retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function addEducation(req, res, next) {
  try {
    const data = await studentService.addEducation(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Education record added', data });
  } catch (err) {
    next(err);
  }
}

async function updateEducation(req, res, next) {
  try {
    const data = await studentService.updateEducation(req.user.id, Number(req.params.id), req.body);
    return sendSuccess(res, { message: 'Education record updated', data });
  } catch (err) {
    next(err);
  }
}

async function deleteEducation(req, res, next) {
  try {
    const data = await studentService.deleteEducation(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Education record removed', data });
  } catch (err) {
    next(err);
  }
}

async function listSkills(req, res, next) {
  try {
    const data = await studentService.listSkills(req.user.id);
    return sendSuccess(res, { message: 'Skills retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function addSkill(req, res, next) {
  try {
    const data = await studentService.addSkill(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Skill added to profile', data });
  } catch (err) {
    next(err);
  }
}

async function removeSkill(req, res, next) {
  try {
    const data = await studentService.removeSkill(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Skill removed', data });
  } catch (err) {
    next(err);
  }
}

async function listProjects(req, res, next) {
  try {
    const data = await studentService.listProjects(req.user.id);
    return sendSuccess(res, { message: 'Projects retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function addProject(req, res, next) {
  try {
    const data = await studentService.addProject(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Project added', data });
  } catch (err) {
    next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const data = await studentService.updateProject(req.user.id, Number(req.params.id), req.body);
    return sendSuccess(res, { message: 'Project updated', data });
  } catch (err) {
    next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    const data = await studentService.deleteProject(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Project deleted', data });
  } catch (err) {
    next(err);
  }
}

async function listCertifications(req, res, next) {
  try {
    const data = await studentService.listCertifications(req.user.id);
    return sendSuccess(res, { message: 'Certifications retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function addCertification(req, res, next) {
  try {
    const data = await studentService.addCertification(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Certification added', data });
  } catch (err) {
    next(err);
  }
}

async function deleteCertification(req, res, next) {
  try {
    const data = await studentService.deleteCertification(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Certification removed', data });
  } catch (err) {
    next(err);
  }
}

async function listExperiences(req, res, next) {
  try {
    const data = await studentService.listExperiences(req.user.id);
    return sendSuccess(res, { message: 'Experiences retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function addExperience(req, res, next) {
  try {
    const data = await studentService.addExperience(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Experience added', data });
  } catch (err) {
    next(err);
  }
}

async function deleteExperience(req, res, next) {
  try {
    const data = await studentService.deleteExperience(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Experience deleted', data });
  } catch (err) {
    next(err);
  }
}

async function skipExperienceStep(req, res, next) {
  try {
    const completion = await studentService.skipExperienceStep(req.user.id);
    return sendSuccess(res, { message: 'Proceeding to resume upload step', data: { completion } });
  } catch (err) {
    next(err);
  }
}

async function listResumes(req, res, next) {
  try {
    const data = await studentService.listResumes(req.user.id);
    return sendSuccess(res, { message: 'Resumes retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function uploadResume(req, res, next) {
  try {
    const data = await studentService.uploadResume(req.user.id, req.file);
    return sendSuccess(res, { statusCode: 201, message: 'Resume uploaded successfully', data });
  } catch (err) {
    next(err);
  }
}

async function setPrimaryResume(req, res, next) {
  try {
    await studentService.setPrimaryResume(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Primary resume updated' });
  } catch (err) {
    next(err);
  }
}

async function deleteResume(req, res, next) {
  try {
    const data = await studentService.deleteResume(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Resume deleted', data });
  } catch (err) {
    next(err);
  }
}

async function listApplications(req, res, next) {
  try {
    const data = await studentService.listApplications(req.user.id);
    return sendSuccess(res, { message: 'Applications retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function getApplicationDetail(req, res, next) {
  try {
    const data = await studentService.getApplicationDetail(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Application details retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function withdrawApplication(req, res, next) {
  try {
    await studentService.withdrawApplication(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Application withdrawn successfully' });
  } catch (err) {
    next(err);
  }
}

async function listSavedJobs(req, res, next) {
  try {
    const data = await studentService.listSavedJobs(req.user.id);
    return sendSuccess(res, { message: 'Saved jobs retrieved', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getProfile,
  updateProfile,
  uploadProfilePicture,
  completeWizard,
  listEducation,
  addEducation,
  updateEducation,
  deleteEducation,
  listSkills,
  addSkill,
  removeSkill,
  listProjects,
  addProject,
  updateProject,
  deleteProject,
  listCertifications,
  addCertification,
  deleteCertification,
  listExperiences,
  addExperience,
  deleteExperience,
  skipExperienceStep,
  listResumes,
  uploadResume,
  setPrimaryResume,
  deleteResume,
  listApplications,
  getApplicationDetail,
  withdrawApplication,
  listSavedJobs,
};
