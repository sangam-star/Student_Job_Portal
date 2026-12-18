const crypto = require('crypto');
const authService = require('./auth.service');
const { sendSuccess } = require('../../utils/apiResponse');

function setAuthCookies(res, token) {
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(require('../../config/env').jwt.cookieName, token, authService.cookieOptions());
  res.cookie('ssjp_csrf', csrfToken, authService.csrfCookieOptions());
  return csrfToken;
}

function clearAuthCookies(res) {
  const env = require('../../config/env');
  const isProd = env.nodeEnv === 'production';
  res.clearCookie(env.jwt.cookieName, { path: '/', sameSite: 'lax', secure: isProd, httpOnly: true });
  res.clearCookie('ssjp_csrf', { path: '/', sameSite: 'lax', secure: isProd });
}

async function register(req, res, next) {
  try {
    const { user, token } = await authService.registerUser(req.body, req.ip);
    const csrfToken = setAuthCookies(res, token);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account created successfully.',
      data: { user, token, csrfToken },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { user, token } = await authService.loginUser(req.body, req.ip);
    const csrfToken = setAuthCookies(res, token);
    return sendSuccess(res, {
      message: 'Signed in successfully.',
      data: { user, token, csrfToken },
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    if (req.user?.id) {
      await authService.logoutUser(req.user.id, req.ip);
    }
    clearAuthCookies(res);
    return sendSuccess(res, { message: 'Signed out successfully.' });
  } catch (err) {
    clearAuthCookies(res);
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getUserContext(req.user.id);
    return sendSuccess(res, { message: 'Authenticated user retrieved.', data: { user } });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    await authService.forgotPassword(req.body.email, req.ip);
    return sendSuccess(res, {
      message: 'If an account exists with that email, password reset instructions have been sent.',
      data: { sent: true },
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body, req.ip);
    clearAuthCookies(res);
    return sendSuccess(res, { message: 'Password reset successfully. Please sign in.' });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { user, token } = await authService.changePassword(req.user.id, req.body, req.ip);
    const csrfToken = setAuthCookies(res, token);
    return sendSuccess(res, { message: 'Password updated successfully.', data: { user, token, csrfToken } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
  changePassword,
};
