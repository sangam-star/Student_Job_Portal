const { sendError } = require('../utils/apiResponse');

function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const formatted = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      return sendError(res, {
        statusCode: 400,
        message: formatted[0]?.message || 'Validation failed',
        errors: formatted,
      });
    }

    req[property] = value;
    next();
  };
}

module.exports = validate;
