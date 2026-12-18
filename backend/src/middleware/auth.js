const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');
const { sendError } = require('../utils/apiResponse');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const ACTIVITY_TOUCH_MS = 60 * 1000;
const REFRESH_WINDOW_SECONDS = 10 * 60;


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

function clearAuthCookies(res) {
  const isProd = env.nodeEnv === 'production';
  res.clearCookie(env.jwt.cookieName, { path: '/', sameSite: 'lax', secure: isProd, httpOnly: true });
  res.clearCookie('ssjp_csrf', { path: '/', sameSite: 'lax', secure: isProd });
}

function authCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: env.session.idleMinutes * 60 * 1000,
    path: '/',
  };
}

function csrfCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd,
    maxAge: env.session.idleMinutes * 60 * 1000,
    path: '/',
  };
}

function shouldRefresh(token) {
  const decoded = jwt.decode(token);
  if (!decoded?.exp) return false;
  return decoded.exp - Math.floor(Date.now() / 1000) <= REFRESH_WINDOW_SECONDS;
}

function refreshCookieSession(res, user, csrfToken) {
  const token = jwt.sign(
    { id: user.id, role: user.role, token_version: user.token_version },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
  res.cookie(env.jwt.cookieName, token, authCookieOptions());
  res.cookie('ssjp_csrf', csrfToken, csrfCookieOptions());
}


function authFail(res, statusCode, message, code) {
  clearAuthCookies(res);
  return sendError(res, { statusCode, message, code });
}

async function loadUser(userId) {
  const rows = await db.query(
    `SELECT id, full_name, email, role, status, profile_picture, token_version, last_activity_at
     FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

function isIdleExpired(user) {
  if (!user.last_activity_at) return false;
  const idleMs = env.session.idleMinutes * 60 * 1000;
  return (Date.now() - new Date(user.last_activity_at).getTime()) > idleMs;
}

async function touchActivity(user) {
  const last = user.last_activity_at ? new Date(user.last_activity_at).getTime() : 0;
  if (Date.now() - last < ACTIVITY_TOUCH_MS) return;
  await db.query('UPDATE users SET last_activity_at = NOW() WHERE id = ?', [user.id]);
}

async function authenticate(req, res, next) {
  try {
    const { token, source } = extractToken(req);
    if (!token) {
      return authFail(res, 401, 'Authentication required.', 'AUTH_REQUIRED');
    }

    if (source === 'cookie' && !SAFE_METHODS.has(req.method)) {
      const csrfCookie = req.cookies?.ssjp_csrf;
      const csrfHeader = req.headers['x-csrf-token'];
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
        return authFail(res, 403, 'Invalid or missing CSRF token.', 'CSRF_INVALID');
      }
    }

    const decoded = jwt.verify(token, env.jwt.secret);
    const user = await loadUser(decoded.id);

    if (!user) {
      return authFail(res, 401, 'Your session is no longer valid. Please sign in again.', 'SESSION_INVALID');
    }
    if (user.status === 'suspended') {
      return authFail(res, 403, 'Your account has been suspended. Please contact support.', 'ACCOUNT_SUSPENDED');
    }
    if (user.status !== 'active') {
      return authFail(res, 403, 'Your account is not active. Please contact support.', 'ACCOUNT_INACTIVE');
    }

    const tokenVersion = Number(decoded.token_version || 0);
    if (tokenVersion !== Number(user.token_version || 0)) {
      return authFail(res, 401, 'Your session has ended. Please sign in again.', 'SESSION_INVALIDATED');
    }

    if (isIdleExpired(user)) {
      return authFail(res, 401, 'Your session expired due to inactivity. Please sign in again.', 'SESSION_IDLE_TIMEOUT');
    }

    await touchActivity(user);

    if (source === 'cookie' && shouldRefresh(token)) {
      refreshCookieSession(res, user, req.cookies.ssjp_csrf || crypto.randomBytes(24).toString('hex'));
    }

    req.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      status: user.status,
      profile_picture: user.profile_picture,
      token_version: Number(user.token_version || 0),
    };
    req.authSource = source;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return authFail(res, 401, 'Session expired or invalid. Please sign in again.', 'SESSION_EXPIRED');
    }
    next(err);
  }
}

async function optionalAuthenticate(req, res, next) {
  try {
    const { token, source } = extractToken(req);
    if (!token) return next();

    if (source === 'cookie' && !SAFE_METHODS.has(req.method)) {
      const csrfCookie = req.cookies?.ssjp_csrf;
      const csrfHeader = req.headers['x-csrf-token'];
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) return next();
    }

    const decoded = jwt.verify(token, env.jwt.secret);
    const user = await loadUser(decoded.id);
    if (!user || user.status !== 'active') return next();
    if (Number(decoded.token_version || 0) !== Number(user.token_version || 0)) return next();
    if (isIdleExpired(user)) return next();

    await touchActivity(user);
    if (source === 'cookie' && shouldRefresh(token)) {
      refreshCookieSession(res, user, req.cookies.ssjp_csrf || crypto.randomBytes(24).toString('hex'));
    }
    req.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      status: user.status,
      profile_picture: user.profile_picture,
      token_version: Number(user.token_version || 0),
    };
  } catch (_) {
  }
  next();
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, { statusCode: 401, message: 'Authentication required.', code: 'AUTH_REQUIRED' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(res, { statusCode: 403, message: 'You do not have permission to perform this action.', code: 'FORBIDDEN' });
    }
    next();
  };
}

module.exports = {
  authenticate,
  optionalAuthenticate,
  authorize,
  clearAuthCookies,
};
