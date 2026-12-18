const Joi = require('joi');

const updateProfileSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(120).optional(),
  phone: Joi.string().trim().min(7).max(30).optional().allow('', null),
  date_of_birth: Joi.date().iso().optional().allow('', null),
  gender: Joi.string().trim().max(30).optional().allow('', null),
  address: Joi.string().trim().max(255).optional().allow('', null),
  city: Joi.string().trim().min(2).max(100).optional().allow('', null),
  state: Joi.string().trim().max(100).optional().allow('', null),
  country: Joi.string().trim().max(100).optional().allow('', null),
  headline: Joi.string().trim().min(3).max(200).optional().allow('', null),
  bio: Joi.string().trim().min(10).max(2500).optional().allow('', null),
  portfolio_url: Joi.string().uri().max(255).optional().allow('', null),
  github_url: Joi.string().uri().max(255).optional().allow('', null),
  linkedin_url: Joi.string().uri().max(255).optional().allow('', null),
  preferred_job_type: Joi.string().valid('internship', 'full_time', 'part_time', 'contract', 'any').optional(),
  preferred_work_mode: Joi.string().valid('onsite', 'remote', 'hybrid', 'any').optional(),
  preferred_location: Joi.string().trim().max(120).optional().allow('', null),
  preferred_categories: Joi.string().trim().max(255).optional().allow('', null),
  availability_date: Joi.date().iso().optional().allow('', null),
});

const educationSchema = Joi.object({
  degree_level: Joi.string().valid('high_school', 'diploma', 'bachelor', 'master', 'phd').required(),
  degree_title: Joi.string().trim().min(2).max(150).required(),
  field_of_study: Joi.string().trim().min(2).max(150).required(),
  institution: Joi.string().trim().min(2).max(180).required(),
  start_year: Joi.number().integer().min(1980).max(2035).required(),
  end_year: Joi.number().integer().min(1980).max(2035).optional().allow(null, ''),
  is_current: Joi.boolean().optional().default(false),
  gpa: Joi.number().min(0).max(100).optional().allow(null, ''),
  max_gpa: Joi.number().min(1).max(100).optional().allow(null, '').default(4.0),
  description: Joi.string().trim().max(1000).optional().allow('', null),
});

const studentSkillSchema = Joi.object({
  skill_id: Joi.number().integer().positive().optional(),
  skill_name: Joi.string().trim().min(1).max(100).optional(),
  proficiency: Joi.string().valid('beginner', 'intermediate', 'advanced', 'expert').default('intermediate'),
  years_of_experience: Joi.number().min(0).max(20).default(0.5),
}).or('skill_id', 'skill_name');

const projectSchema = Joi.object({
  title: Joi.string().trim().min(2).max(180).required(),
  role: Joi.string().trim().max(120).optional().allow('', null),
  description: Joi.string().trim().min(10).max(2000).required(),
  technologies_used: Joi.string().trim().min(2).max(255).required(),
  project_url: Joi.string().uri().max(255).optional().allow('', null),
  repo_url: Joi.string().uri().max(255).optional().allow('', null),
  start_date: Joi.date().iso().optional().allow('', null),
  end_date: Joi.date().iso().optional().allow('', null),
  is_ongoing: Joi.boolean().optional().default(false),
});

const certificationSchema = Joi.object({
  name: Joi.string().trim().min(2).max(180).required(),
  issuing_organization: Joi.string().trim().min(2).max(160).required(),
  issue_date: Joi.date().iso().optional().allow('', null),
  expiry_date: Joi.date().iso().optional().allow('', null),
  credential_id: Joi.string().trim().max(120).optional().allow('', null),
  credential_url: Joi.string().uri().max(255).optional().allow('', null),
});

const experienceSchema = Joi.object({
  job_title: Joi.string().trim().min(2).max(150).required(),
  company_name: Joi.string().trim().min(2).max(160).required(),
  employment_type: Joi.string().valid('internship', 'part_time', 'full_time', 'freelance', 'volunteer').default('internship'),
  location: Joi.string().trim().max(120).optional().allow('', null),
  start_date: Joi.date().iso().required(),
  end_date: Joi.date().iso().optional().allow('', null),
  is_current: Joi.boolean().optional().default(false),
  description: Joi.string().trim().max(2000).optional().allow('', null),
});

module.exports = {
  updateProfileSchema,
  educationSchema,
  studentSkillSchema,
  projectSchema,
  certificationSchema,
  experienceSchema,
};
