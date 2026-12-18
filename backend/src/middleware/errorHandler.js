const multer = require('multer');
const env = require('../config/env');
const { sendError } = require('../utils/apiResponse');

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, {
        statusCode: 400,
        message: 'Uploaded file exceeds the maximum allowed size.',
      });
    }
    return sendError(res, {
      statusCode: 400,
      message: err.message || 'File upload failed.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : (statusCode < 500 ? err.message : 'An internal server error occurred.');

  if (env.nodeEnv !== 'test' && statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return sendError(res, {
    statusCode,
    message,
    errors: err.errors || null,
    code: err.code || null,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
