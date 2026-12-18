const Joi = require('joi');

const applyJobSchema = Joi.object({
  resume_id: Joi.number().integer().positive().optional().allow(null),
  cover_letter: Joi.string().trim().max(3000).optional().allow('', null),
});

const reportTargetSchema = Joi.object({
  target_type: Joi.string().valid('job', 'user', 'company').default('job'),
  target_id: Joi.number().integer().positive().required(),
  reason: Joi.string().trim().min(3).max(150).required(),
  description: Joi.string().trim().max(1500).optional().allow('', null),
});

const skillSearchQuerySchema = Joi.object({
  q: Joi.string().trim().max(100).optional().allow(''),
});

const searchJobsQuerySchema = Joi.object({
  q: Joi.string().trim().max(150).optional().allow(''),
  category_id: Joi.number().integer().positive().optional(),
  job_type: Joi.string().valid('internship', 'full_time', 'part_time', 'contract').optional(),
  work_mode: Joi.string().valid('onsite', 'remote', 'hybrid').optional(),
  location: Joi.string().trim().max(140).optional().allow(''),
  required_education: Joi.string().valid('any', 'high_school', 'diploma', 'bachelor', 'master', 'phd').optional(),
  salary_min: Joi.number().integer().min(0).optional(),
  sort: Joi.string().valid('newest', 'salary_desc', 'deadline_asc', 'popular').default('newest'),
  page: Joi.number().integer().min(1).max(10000).default(1),
  limit: Joi.number().integer().min(1).max(50).default(12),
});

const recommendationQuerySchema = Joi.object({
  includeApplied: Joi.boolean().default(false),
});

module.exports = {
  applyJobSchema,
  reportTargetSchema,
  skillSearchQuerySchema,
  searchJobsQuerySchema,
  recommendationQuerySchema,
};
