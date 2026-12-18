function sendSuccess(res, { statusCode = 200, message = 'Operation completed successfully', data = null, meta = null } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, message = 'An unexpected error occurred', errors = null, code = null } = {}) {
  const payload = {
    success: false,
    message,
  };
  if (code) payload.code = code;
  if (errors) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}

class AppError extends Error {
  constructor(message, statusCode = 400, errors = null, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.code = code;
    this.isOperational = true;
  }
}

module.exports = {
  sendSuccess,
  sendError,
  AppError,
};
