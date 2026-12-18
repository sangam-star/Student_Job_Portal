const adminService = require('./admin.service');
const { sendSuccess } = require('../../utils/apiResponse');

async function getDashboard(req, res, next) {
  try {
    const data = await adminService.getAdminDashboard();
    return sendSuccess(res, { message: 'Admin dashboard loaded', data });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const data = await adminService.listUsers(req.query);
    return sendSuccess(res, { message: 'Users retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const data = await adminService.updateUserStatus(req.user.id, Number(req.params.id), req.body.status, req.ip, req.body.reason);
    return sendSuccess(res, { message: 'User status updated', data });
  } catch (err) {
    next(err);
  }
}

async function verifyRecruiter(req, res, next) {
  try {
    await adminService.verifyRecruiter(req.user.id, Number(req.params.id), req.body, req.ip);
    return sendSuccess(res, { message: 'Recruiter verification updated' });
  } catch (err) {
    next(err);
  }
}

async function listCompanies(req, res, next) {
  try {
    const data = await adminService.listCompanies(req.query);
    return sendSuccess(res, { message: 'Companies retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function verifyCompany(req, res, next) {
  try {
    const data = await adminService.verifyCompany(req.user.id, Number(req.params.id), req.body, req.ip);
    return sendSuccess(res, { message: 'Company verification updated', data });
  } catch (err) {
    next(err);
  }
}

async function listJobs(req, res, next) {
  try {
    const data = await adminService.listAdminJobs(req.query);
    return sendSuccess(res, { message: 'Jobs retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function moderateJob(req, res, next) {
  try {
    const data = await adminService.moderateJob(req.user.id, Number(req.params.id), req.body, req.ip);
    return sendSuccess(res, { message: 'Job status updated', data });
  } catch (err) {
    next(err);
  }
}

async function deleteJob(req, res, next) {
  try {
    await adminService.deleteJob(req.user.id, Number(req.params.id), req.ip);
    return sendSuccess(res, { message: 'Job listing removed' });
  } catch (err) {
    next(err);
  }
}

async function listApplications(req, res, next) {
  try {
    const data = await adminService.listApplications(req.query);
    return sendSuccess(res, { message: 'Applications retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function listCategories(req, res, next) {
  try {
    const data = await adminService.listAllCategories();
    return sendSuccess(res, { message: 'Categories retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const data = await adminService.createCategory(req.user.id, req.body, req.ip);
    return sendSuccess(res, { statusCode: 201, message: 'Category created', data });
  } catch (err) {
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const data = await adminService.updateCategory(req.user.id, Number(req.params.id), req.body);
    return sendSuccess(res, { message: 'Category updated', data });
  } catch (err) {
    next(err);
  }
}

async function listSkills(req, res, next) {
  try {
    const data = await adminService.listAllSkills();
    return sendSuccess(res, { message: 'Skills retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function createSkill(req, res, next) {
  try {
    const data = await adminService.createSkill(req.user.id, req.body, req.ip);
    return sendSuccess(res, { statusCode: 201, message: 'Skill created', data });
  } catch (err) {
    next(err);
  }
}

async function updateSkill(req, res, next) {
  try {
    const data = await adminService.updateSkill(Number(req.params.id), req.body);
    return sendSuccess(res, { message: 'Skill updated', data });
  } catch (err) {
    next(err);
  }
}

async function listReports(req, res, next) {
  try {
    const data = await adminService.listReports(req.query.status);
    return sendSuccess(res, { message: 'Reports retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function updateReport(req, res, next) {
  try {
    const data = await adminService.updateReport(req.user.id, Number(req.params.id), req.body, req.ip);
    return sendSuccess(res, { message: 'Report updated', data });
  } catch (err) {
    next(err);
  }
}

async function listAuditLogs(req, res, next) {
  try {
    const data = await adminService.listAuditLogs(req.query.limit);
    return sendSuccess(res, { message: 'Activity logs retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const data = await adminService.getSettings();
    return sendSuccess(res, { message: 'Settings retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const data = await adminService.updateSettings(req.user.id, req.body.settings, req.ip);
    return sendSuccess(res, { message: 'Settings saved', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  listUsers,
  updateUserStatus,
  verifyRecruiter,
  listCompanies,
  verifyCompany,
  listJobs,
  moderateJob,
  deleteJob,
  listApplications,
  listCategories,
  createCategory,
  updateCategory,
  listSkills,
  createSkill,
  updateSkill,
  listReports,
  updateReport,
  listAuditLogs,
  getSettings,
  updateSettings,
};
