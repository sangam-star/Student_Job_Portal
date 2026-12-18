const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../middleware/validate');
const { authenticate, optionalAuthenticate } = require('../../middleware/auth');
const controller = require('./auth.controller');
const { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema } = require('./auth.validation');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.', code: 'RATE_LIMITED' },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many sign-in attempts. Please try again later.', code: 'RATE_LIMITED' },
});

router.post('/register', authLimiter, validate(registerSchema), controller.register);
router.post('/login', loginLimiter, validate(loginSchema), controller.login);
router.post('/logout', optionalAuthenticate, controller.logout);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), controller.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), controller.resetPassword);
router.get('/me', authenticate, controller.me);
router.put('/change-password', authenticate, validate(changePasswordSchema), controller.changePassword);

module.exports = router;
