const Joi = require('joi');
const { sendError } = require('../utils/apiResponse');

function validate(schema, property = 'body') {
  return (req, res, next) => {
    const options = {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    };
    const { error, value } = schema.validate(req[property], options);

    if (error) {
      const formatted = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      return sendError(res, {
        statusCode: 422,
        message: formatted[0]?.message || 'Validation failed.',
        errors: formatted,
        code: 'VALIDATION_ERROR',
      });
    }

    req[property] = value;
    next();
  };
}

validate.idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = validate;
