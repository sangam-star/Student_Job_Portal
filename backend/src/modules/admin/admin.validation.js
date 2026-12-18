const Joi = require('joi');

const updateUserStatusSchema = Joi.object({
  status: Joi.string().valid('active', 'suspended', 'pending').required(),
});

const verifyRecruiterSchema = Joi.object({
  is_verified: Joi.boolean().required(),
  verification_notes: Joi.string().trim().max(255).optional().allow('', null),
});

const verifyCompanySchema = Joi.object({
  verification_status: Joi.string().valid('pending', 'verified', 'rejected').required(),
});

const approveJobSchema = Joi.object({
  status: Joi.string().valid('published', 'rejected', 'closed').required(),
  admin_remarks: Joi.string().trim().max(255).optional().allow('', null),
});

const categorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  description: Joi.string().trim().max(255).optional().allow('', null),
  icon: Joi.string().trim().max(60).optional().default('Briefcase'),
  is_active: Joi.boolean().optional().default(true),
});

const skillSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  category: Joi.string()
    .valid('programming', 'web', 'database', 'cloud_devops', 'data_ai', 'design', 'soft_skill', 'other')
    .default('other'),
  is_active: Joi.boolean().optional().default(true),
});

const updateReportSchema = Joi.object({
  status: Joi.string().valid('pending', 'reviewed', 'resolved', 'dismissed').required(),
  resolution_notes: Joi.string().trim().max(1000).optional().allow('', null),
});

const updateSettingsSchema = Joi.object({
  settings: Joi.object().pattern(Joi.string(), Joi.string().max(255)).required(),
});

module.exports = {
  updateUserStatusSchema,
  verifyRecruiterSchema,
  verifyCompanySchema,
  approveJobSchema,
  categorySchema,
  skillSchema,
  updateReportSchema,
  updateSettingsSchema,
};
