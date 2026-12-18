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

module.exports = {
  applyJobSchema,
  reportTargetSchema,
};
