const recruiterService = require('./recruiter.service');
const { sendSuccess } = require('../../utils/apiResponse');

async function getDashboard(req, res, next) {
  try {
    const data = await recruiterService.getRecruiterDashboardAndAnalytics(req.user.id);
    return sendSuccess(res, { message: 'Recruiter dashboard loaded', data });
  } catch (err) {
    next(err);
  }
}

async function getCompany(req, res, next) {
  try {
    const data = await recruiterService.getRecruiterProfile(req.user.id);
    return sendSuccess(res, { message: 'Company profile retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function updateCompany(req, res, next) {
  try {
    const data = await recruiterService.upsertCompanyProfile(req.user.id, req.body);
    return sendSuccess(res, { message: 'Company profile saved', data });
  } catch (err) {
    next(err);
  }
}

async function createJob(req, res, next) {
  try {
    const data = await recruiterService.createJob(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Job posting created successfully', data });
  } catch (err) {
    next(err);
  }
}

async function listJobs(req, res, next) {
  try {
    const data = await recruiterService.listRecruiterJobs(req.user.id);
    return sendSuccess(res, { message: 'Recruiter jobs retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function getJob(req, res, next) {
  try {
    const data = await recruiterService.getRecruiterJobById(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Job retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function updateJob(req, res, next) {
  try {
    const data = await recruiterService.updateJob(req.user.id, Number(req.params.id), req.body);
    return sendSuccess(res, { message: 'Job updated successfully', data });
  } catch (err) {
    next(err);
  }
}

async function getApplicants(req, res, next) {
  try {
    const data = await recruiterService.getJobApplicants(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Applicants retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function getRankings(req, res, next) {
  try {
    const data = await recruiterService.getRankedApplicants(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Applicant rankings retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function recalculateRankings(req, res, next) {
  try {
    const data = await recruiterService.recalculateJobRankings(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Applicant rankings recalculated', data });
  } catch (err) {
    next(err);
  }
}

async function getApplicantDetail(req, res, next) {
  try {
    const data = await recruiterService.getApplicantDetail(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Applicant profile loaded', data });
  } catch (err) {
    next(err);
  }
}

async function updateApplicationStatus(req, res, next) {
  try {
    const data = await recruiterService.updateApplicationStatus(req.user.id, Number(req.params.id), req.body);
    return sendSuccess(res, { message: 'Application status updated', data });
  } catch (err) {
    next(err);
  }
}

async function scheduleInterview(req, res, next) {
  try {
    const data = await recruiterService.scheduleInterview(req.user.id, Number(req.params.id), req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Interview scheduled successfully', data });
  } catch (err) {
    next(err);
  }
}

async function listInterviews(req, res, next) {
  try {
    const data = await recruiterService.listInterviews(req.user.id);
    return sendSuccess(res, { message: 'Interviews retrieved', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getCompany,
  updateCompany,
  createJob,
  listJobs,
  getJob,
  updateJob,
  getApplicants,
  getRankings,
  recalculateRankings,
  getApplicantDetail,
  updateApplicationStatus,
  scheduleInterview,
  listInterviews,
};
