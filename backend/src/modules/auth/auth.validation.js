const Joi = require('joi');

const COMMON_PASSWORDS = new Set([
  'password', 'password123', 'password@123', 'admin123', 'admin@123', 'qwerty123',
  'letmein123', 'welcome123', 'iloveyou', '12345678', '123456789', 'abc12345'
]);

function passwordComplexity(value, helpers) {
  const v = String(value || '');
  if (!/[a-z]/.test(v) || !/[A-Z]/.test(v) || !/\d/.test(v)) {
    return helpers.message('Password must contain at least one uppercase letter, one lowercase letter, and one number.');
  }
  if (COMMON_PASSWORDS.has(v.toLowerCase())) {
    return helpers.message('Choose a stronger password.');
  }
  const { email, full_name } = helpers.state.ancestors[0] || {};
  const lowered = v.toLowerCase();
  if (email) {
    const local = String(email).toLowerCase().split('@')[0];
    if (local && local.length >= 3 && lowered.includes(local)) {
      return helpers.message('Password must not contain your email.');
    }
  }
  if (full_name) {
    const parts = String(full_name).toLowerCase().split(/[^a-z0-9]+/).filter((p) => p.length >= 3);
    if (parts.some((p) => lowered.includes(p))) {
      return helpers.message('Password must not contain your name.');
    }
  }
  return value;
}

const passwordSchema = Joi.string().min(8).max(72).custom(passwordComplexity).required();
const optionalPasswordSchema = Joi.string().min(8).max(72).custom(passwordComplexity).required();

const registerSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(120).required(),
  email: Joi.string().trim().lowercase().email().max(160).required(),
  password: passwordSchema,
  role: Joi.string().valid('student', 'recruiter').required().messages({
    'any.only': 'Role must be either student or recruiter.',
  }),
  company_name: Joi.when('role', {
    is: 'recruiter',
    then: Joi.string().trim().min(2).max(180).allow('', null),
    otherwise: Joi.forbidden(),
  }),
  designation: Joi.when('role', {
    is: 'recruiter',
    then: Joi.string().trim().min(2).max(120).allow('', null),
    otherwise: Joi.forbidden(),
  }),
}).options({ stripUnknown: true });

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().max(128).required(),
}).options({ stripUnknown: true });

const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
}).options({ stripUnknown: true });

const resetPasswordSchema = Joi.object({
  token: Joi.string().trim().min(20).max(200).required(),
  password: Joi.string().min(8).max(72).custom((value, helpers) => {
    const v = String(value || '');
    if (!/[a-z]/.test(v) || !/[A-Z]/.test(v) || !/\d/.test(v)) {
      return helpers.message('Password must contain at least one uppercase letter, one lowercase letter, and one number.');
    }
    if (COMMON_PASSWORDS.has(v.toLowerCase())) return helpers.message('Choose a stronger password.');
    return value;
  }).required(),
}).options({ stripUnknown: true });

const changePasswordSchema = Joi.object({
  current_password: Joi.string().max(128).required(),
  new_password: Joi.string().min(8).max(72).custom((value, helpers) => {
    const v = String(value || '');
    if (!/[a-z]/.test(v) || !/[A-Z]/.test(v) || !/\d/.test(v)) {
      return helpers.message('New password must contain at least one uppercase letter, one lowercase letter, and one number.');
    }
    if (COMMON_PASSWORDS.has(v.toLowerCase())) return helpers.message('Choose a stronger password.');
    return value;
  }).required(),
}).options({ stripUnknown: true });

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
};
