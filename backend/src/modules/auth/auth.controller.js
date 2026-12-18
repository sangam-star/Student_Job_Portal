const crypto = require('crypto');
const env = require('../../config/env');
const authService = require('./auth.service');
const { sendSuccess } = require('../../utils/apiResponse');

function setAuthCookies(res, token) {
  const isProd = env.nodeEnv === 'production';
  const csrfToken = crypto.randomBytes(24).toString('hex');

  res.cookie(env.jwt.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  res.cookie('ssjp_csrf', csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  return csrfToken;
}

function clearAuthCookies(res) {
  res.clearCookie(env.jwt.cookieName, { path: '/' });
  res.clearCookie('ssjp_csrf', { path: '/' });
}

async function register(req, res, next) {
  try {
    const { user, token } = await authService.registerUser(req.body, req.ip);
    const csrfToken = setAuthCookies(res, token);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account created successfully',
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
      message: 'Signed in successfully',
      data: { user, token, csrfToken },
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res) {
  clearAuthCookies(res);
  return sendSuccess(res, { message: 'Signed out successfully' });
}

async function me(req, res, next) {
  try {
    const user = await authService.getUserContext(req.user.id);
    return sendSuccess(res, {
      message: 'Authenticated user retrieved',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const result = await authService.forgotPassword(req.body.email);
    return sendSuccess(res, {
      message: 'If an account exists with that email, password reset instructions have been sent.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body);
    return sendSuccess(res, { message: 'Password reset successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    await authService.changePassword(req.user.id, req.body);
    return sendSuccess(res, { message: 'Password updated successfully.' });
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
