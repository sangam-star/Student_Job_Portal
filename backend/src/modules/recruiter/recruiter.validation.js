const Joi = require('joi');

const companyProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(180).required(),
  industry: Joi.string().trim().min(2).max(120).required(),
  website: Joi.string().uri().max(255).optional().allow('', null),
  size_range: Joi.string().trim().max(60).optional().allow('', null),
  founded_year: Joi.number().integer().min(1900).max(2030).optional().allow(null, ''),
  headquarters: Joi.string().trim().max(160).optional().allow('', null),
  description: Joi.string().trim().max(3000).optional().allow('', null),
  designation: Joi.string().trim().max(120).optional().allow('', null),
  phone: Joi.string().trim().max(30).optional().allow('', null),
  bio: Joi.string().trim().max(1500).optional().allow('', null),
});

const jobSchema = Joi.object({
  title: Joi.string().trim().min(3).max(180).required(),
  category_id: Joi.number().integer().positive().required(),
  description: Joi.string().trim().min(20).max(6000).required(),
  responsibilities: Joi.string().trim().max(4000).optional().allow('', null),
  required_education: Joi.string().valid('any', 'high_school', 'diploma', 'bachelor', 'master', 'phd').default('bachelor'),
  required_experience_years: Joi.number().min(0).max(20).default(0),
  job_type: Joi.string().valid('internship', 'full_time', 'part_time', 'contract').required(),
  work_mode: Joi.string().valid('onsite', 'remote', 'hybrid').required(),
  location: Joi.string().trim().min(2).max(140).required(),
  salary_min: Joi.number().integer().min(0).optional().allow(null, ''),
  salary_max: Joi.number().integer().min(0).optional().allow(null, ''),
  salary_currency: Joi.string().trim().max(10).default('NPR'),
  vacancies: Joi.number().integer().min(1).max(500).default(1),
  application_deadline: Joi.date().iso().required(),
  status: Joi.string().valid('draft', 'pending_approval', 'closed').optional(),
  required_skills: Joi.array().items(Joi.alternatives().try(Joi.number().integer().positive(), Joi.string().trim())).default([]),
  preferred_skills: Joi.array().items(Joi.alternatives().try(Joi.number().integer().positive(), Joi.string().trim())).default([]),
});

const updateApplicationStatusSchema = Joi.object({
  status: Joi.string()
    .valid('under_review', 'shortlisted', 'interview_scheduled', 'selected', 'rejected')
    .required(),
  remarks: Joi.string().trim().max(500).optional().allow('', null),
  recruiter_notes: Joi.string().trim().max(2000).optional().allow('', null),
});

const scheduleInterviewSchema = Joi.object({
  interview_type: Joi.string().valid('online', 'in_person', 'phone').required(),
  scheduled_at: Joi.date().iso().greater('now').required(),
  duration_minutes: Joi.number().integer().min(10).max(240).default(30),
  meeting_link_or_location: Joi.string().trim().min(3).max(255).required(),
  instructions: Joi.string().trim().max(2000).optional().allow('', null),
});

module.exports = {
  companyProfileSchema,
  jobSchema,
  updateApplicationStatusSchema,
  scheduleInterviewSchema,
};
