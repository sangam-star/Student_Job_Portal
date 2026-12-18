const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');
const { sendError } = require('../utils/apiResponse');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractToken(req) {
  if (req.cookies && req.cookies[env.jwt.cookieName]) {
    return { token: req.cookies[env.jwt.cookieName], source: 'cookie' };
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return { token: authHeader.slice(7).trim(), source: 'bearer' };
  }
  return { token: null, source: null };
}

async function authenticate(req, res, next) {
  try {
    const { token, source } = extractToken(req);
    if (!token) {
      return sendError(res, { statusCode: 401, message: 'Authentication required' });
    }

    if (source === 'cookie' && !SAFE_METHODS.has(req.method)) {
      const csrfCookie = req.cookies?.ssjp_csrf;
      const csrfHeader = req.headers['x-csrf-token'];
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
        return sendError(res, { statusCode: 403, message: 'Invalid or missing CSRF token' });
      }
    }

    const decoded = jwt.verify(token, env.jwt.secret);
    const rows = await db.query(
      'SELECT id, full_name, email, role, status, profile_picture FROM users WHERE id = ? LIMIT 1',
      [decoded.userId]
    );

    if (!rows.length) {
      return sendError(res, { statusCode: 401, message: 'User account not found' });
    }

    const user = rows[0];
    if (user.status === 'suspended') {
      return sendError(res, { statusCode: 403, message: 'Your account has been suspended. Please contact support.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return sendError(res, { statusCode: 401, message: 'Session expired or invalid token. Please sign in again.' });
    }
    next(err);
  }
}

async function optionalAuthenticate(req, res, next) {
  try {
    const { token } = extractToken(req);
    if (!token) {
      return next();
    }
    const decoded = jwt.verify(token, env.jwt.secret);
    const rows = await db.query(
      'SELECT id, full_name, email, role, status, profile_picture FROM users WHERE id = ? LIMIT 1',
      [decoded.userId]
    );
    if (rows.length && rows[0].status !== 'suspended') {
      req.user = rows[0];
    }
  } catch (_) {
    // Ignore invalid optional tokens on public routes
  }
  next();
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, { statusCode: 401, message: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(res, { statusCode: 403, message: 'You do not have permission to perform this action' });
    }
    next();
  };
}

module.exports = {
  authenticate,
  optionalAuthenticate,
  authorize,
};
