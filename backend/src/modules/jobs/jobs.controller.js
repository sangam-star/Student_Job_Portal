const jobsService = require('./jobs.service');
const { sendSuccess } = require('../../utils/apiResponse');

async function getLandingData(req, res, next) {
  try {
    const data = await jobsService.getPublicLandingData();
    return sendSuccess(res, { message: 'Landing data loaded', data });
  } catch (err) {
    next(err);
  }
}

async function listCategories(req, res, next) {
  try {
    const data = await jobsService.listCategories();
    return sendSuccess(res, { message: 'Categories retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function listSkills(req, res, next) {
  try {
    const data = await jobsService.listSkillsCatalog(req.query.q);
    return sendSuccess(res, { message: 'Skills retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function listJobs(req, res, next) {
  try {
    const data = await jobsService.searchJobs(req.query, req.user);
    return sendSuccess(res, { message: 'Jobs retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function getJob(req, res, next) {
  try {
    const data = await jobsService.getJobDetail(Number(req.params.id), req.user);
    return sendSuccess(res, { message: 'Job details retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function getJobRecommendation(req, res, next) {
  try {
    const data = await jobsService.getJobRecommendationBreakdown(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Job recommendation breakdown retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function applyToJob(req, res, next) {
  try {
    const data = await jobsService.applyToJob(req.user.id, Number(req.params.id), req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Application submitted successfully', data });
  } catch (err) {
    next(err);
  }
}

async function saveJob(req, res, next) {
  try {
    const data = await jobsService.toggleSaveJob(req.user.id, Number(req.params.id));
    return sendSuccess(res, {
      message: data.saved ? 'Job saved to your bookmarks' : 'Job removed from saved list',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function reportContent(req, res, next) {
  try {
    const data = await jobsService.createReport(req.user.id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Report submitted for administrative review', data });
  } catch (err) {
    next(err);
  }
}

async function listRecommendations(req, res, next) {
  try {
    const includeApplied = req.query.includeApplied === true || req.query.includeApplied === 'true';
    const data = await jobsService.getRecommendations(req.user.id, includeApplied);
    return sendSuccess(res, { message: 'Personalized job recommendations retrieved', data });
  } catch (err) {
    next(err);
  }
}

async function recalculateRecommendations(req, res, next) {
  try {
    const data = await jobsService.forceRecalculateRecommendations(req.user.id);
    return sendSuccess(res, { message: 'Job recommendations recalculated successfully', data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getLandingData,
  listCategories,
  listSkills,
  listJobs,
  getJob,
  getJobRecommendation,
  applyToJob,
  saveJob,
  reportContent,
  listRecommendations,
  recalculateRecommendations,
};
