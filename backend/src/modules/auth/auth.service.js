const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../../config/db');
const env = require('../../config/env');
const { sendEmail } = require('../../config/mailer');
const { AppError } = require('../../utils/apiResponse');
const { uniqueSlug } = require('../../utils/slugify');
const { logAudit } = require('../../utils/auditLogger');
const notificationService = require('../notifications/notification.service');

const BCRYPT_ROUNDS = 12;
const LOCK_MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function signJwt(user) {
  return jwt.sign(
    { id: user.id, role: user.role, token_version: Number(user.token_version || 0) },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function cookieOptions() {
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

async function getUserContext(userId) {
  const users = await db.query(
    `SELECT id, full_name, email, role, status, profile_picture, last_login_at, created_at, token_version
     FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );
  if (!users.length) return null;
  const user = users[0];

  if (user.role === 'student') {
    const profiles = await db.query(
      `SELECT id AS student_id, profile_completion_percentage, current_wizard_step, is_profile_completed
       FROM student_profiles WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    user.studentProfile = profiles[0] || null;
  } else if (user.role === 'recruiter') {
    const recruiters = await db.query(
      `SELECT r.id AS recruiter_id, r.company_id, r.designation, r.is_verified,
              c.name AS company_name, c.verification_status AS company_verification_status, c.is_verified AS company_verified
       FROM recruiter_profiles r
       LEFT JOIN companies c ON c.id = r.company_id
       WHERE r.user_id = ? LIMIT 1`,
      [user.id]
    );
    user.recruiterProfile = recruiters[0] || null;
  }
  return user;
}

async function registerUser({ full_name, email, password, role, company_name, designation }, ipAddress) {
  const normalizedEmail = normalizeEmail(email);
  const existing = await db.query('SELECT id FROM users WHERE email = ? LIMIT 1', [normalizedEmail]);
  if (existing.length) {
    throw new AppError('An account with this email already exists.', 409, null, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  let userId;
  try {
    userId = await db.withTransaction(async (conn) => {
      const [userRes] = await conn.execute(
        `INSERT INTO users (full_name, email, password_hash, role, status, token_version, last_activity_at)
         VALUES (?, ?, ?, ?, 'active', 0, NOW())`,
        [full_name.trim(), normalizedEmail, passwordHash, role]
      );
      const createdUserId = userRes.insertId;

      if (role === 'student') {
        await conn.execute(
          `INSERT INTO student_profiles (user_id, profile_completion_percentage, current_wizard_step, is_profile_completed)
           VALUES (?, 0, 1, 0)`,
          [createdUserId]
        );
        await notificationService.createNotification(
          {
            userId: createdUserId,
            type: 'welcome',
            title: 'Welcome to Smart Student Job Portal',
            message: 'Complete your 7-step profile to unlock personalized TF-IDF job recommendations.',
            link: '/student/onboarding',
          },
          conn
        );
      } else if (role === 'recruiter') {
        let companyId = null;
        if (company_name && company_name.trim()) {
          const [compRes] = await conn.execute(
            `INSERT INTO companies (name, slug, industry, verification_status, is_verified, created_by_user_id)
             VALUES (?, ?, 'Technology', 'pending', 0, ?)`,
            [company_name.trim(), uniqueSlug(company_name.trim()), createdUserId]
          );
          companyId = compRes.insertId;
        }

        await conn.execute(
          `INSERT INTO recruiter_profiles (user_id, company_id, designation, is_verified)
           VALUES (?, ?, ?, 0)`,
          [createdUserId, companyId, designation || 'Talent Acquisition Specialist']
        );

        const [admins] = await conn.execute(`SELECT id FROM users WHERE role = 'admin' AND status = 'active'`);
        for (const admin of admins) {
          await notificationService.createNotification(
            {
              userId: admin.id,
              type: 'recruiter_registered',
              title: 'New Recruiter Registration',
              message: `${full_name.trim()} registered as a recruiter${company_name ? ` for ${company_name.trim()}` : ''}. Verification pending.`,
              link: '/admin/recruiters',
            },
            conn
          );
        }
      }

      return createdUserId;
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      throw new AppError('An account with this email already exists.', 409, null, 'EMAIL_EXISTS');
    }
    throw err;
  }

  await logAudit({ userId, action: 'USER_REGISTERED', entityType: 'user', entityId: userId, details: { role }, ipAddress });
  const user = await getUserContext(userId);
  const token = signJwt(user);
  return { user, token };
}

async function loginUser({ email, password }, ipAddress) {
  const normalizedEmail = normalizeEmail(email);
  const rows = await db.query(
    `SELECT id, full_name, email, password_hash, role, status, token_version, failed_login_attempts, lock_until
     FROM users WHERE email = ? LIMIT 1`,
    [normalizedEmail]
  );

  const genericInvalid = () => new AppError('Invalid email or password.', 401, null, 'INVALID_CREDENTIALS');

  if (!rows.length) {
    await logAudit({ userId: null, action: 'LOGIN_FAILED', entityType: 'user', details: { email: normalizedEmail, reason: 'not_found' }, ipAddress });
    throw genericInvalid();
  }

  const record = rows[0];
  if (record.lock_until && new Date(record.lock_until).getTime() > Date.now()) {
    await logAudit({ userId: record.id, action: 'LOGIN_LOCKED', entityType: 'user', entityId: record.id, ipAddress });
    throw new AppError('Too many failed sign-in attempts. Please try again later.', 429, null, 'ACCOUNT_LOCKED');
  }

  const valid = await bcrypt.compare(password, record.password_hash);
  if (!valid) {
    const attempts = Number(record.failed_login_attempts || 0) + 1;
    const lockUntil = attempts >= LOCK_MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null;
    await db.query(
      'UPDATE users SET failed_login_attempts = ?, lock_until = ? WHERE id = ?',
      [lockUntil ? 0 : attempts, lockUntil ? lockUntil : null, record.id]
    );
    await logAudit({ userId: record.id, action: 'LOGIN_FAILED', entityType: 'user', entityId: record.id, details: { attempts, locked: Boolean(lockUntil) }, ipAddress });
    if (lockUntil) {
      throw new AppError('Too many failed sign-in attempts. Please try again in 15 minutes.', 429, null, 'ACCOUNT_LOCKED');
    }
    throw genericInvalid();
  }

  if (record.status === 'suspended') {
    await logAudit({ userId: record.id, action: 'LOGIN_BLOCKED_SUSPENDED', entityType: 'user', entityId: record.id, ipAddress });
    throw new AppError('Your account has been suspended. Please contact an administrator.', 403, null, 'ACCOUNT_SUSPENDED');
  }
  if (record.status !== 'active') {
    throw new AppError('Your account is not active. Please contact support.', 403, null, 'ACCOUNT_INACTIVE');
  }

  await db.query(
    'UPDATE users SET last_login_at = NOW(), last_activity_at = NOW(), failed_login_attempts = 0, lock_until = NULL WHERE id = ?',
    [record.id]
  );
  await logAudit({ userId: record.id, action: 'USER_LOGIN', entityType: 'user', entityId: record.id, ipAddress });

  const user = await getUserContext(record.id);
  const token = signJwt(user);
  return { user, token };
}

async function forgotPassword(email, ipAddress) {
  const normalizedEmail = normalizeEmail(email);
  const rows = await db.query('SELECT id, full_name, email, role, status FROM users WHERE email = ? LIMIT 1', [normalizedEmail]);

  // Generic response always. Do not issue reset for admin/public flow.
  if (!rows.length || rows[0].role === 'admin' || rows[0].status !== 'active') {
    await logAudit({ userId: rows[0]?.id || null, action: 'PASSWORD_RESET_REQUESTED', entityType: 'user', entityId: rows[0]?.id || null, details: { issued: false }, ipAddress });
    return { sent: true };
  }

  const user = rows[0];
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  await db.query(
    `UPDATE users
     SET reset_token_hash = ?, reset_token_expires = DATE_ADD(NOW(), INTERVAL 30 MINUTE)
     WHERE id = ?`,
    [tokenHash, user.id]
  );

  const resetUrl = `${env.frontendUrl}/reset-password?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Password Reset - Smart Student Job Portal',
    text: `Hello ${user.full_name},\n\nReset your password using this link: ${resetUrl}\nThis link expires in 30 minutes.\nIf you did not request this, ignore this email.`,
    html: `<p>Hello ${user.full_name},</p><p>Reset your password using this link: <a href="${resetUrl}">${resetUrl}</a></p><p>This link expires in 30 minutes. If you did not request this, ignore this email.</p>`,
  });

  await logAudit({ userId: user.id, action: 'PASSWORD_RESET_REQUESTED', entityType: 'user', entityId: user.id, details: { issued: true }, ipAddress });
  return { sent: true };
}

async function resetPassword({ token, password }, ipAddress) {
  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
  const rows = await db.query(
    `SELECT id, role, status FROM users
     WHERE reset_token_hash = ? AND reset_token_expires > NOW()
     LIMIT 1`,
    [tokenHash]
  );

  if (!rows.length) {
    throw new AppError('Invalid or expired password reset token.', 400, null, 'RESET_TOKEN_INVALID');
  }
  if (rows[0].role === 'admin') {
    throw new AppError('Invalid or expired password reset token.', 400, null, 'RESET_TOKEN_INVALID');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await db.query(
    `UPDATE users
     SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL,
         token_version = token_version + 1, failed_login_attempts = 0, lock_until = NULL, last_activity_at = NULL
     WHERE id = ?`,
    [passwordHash, rows[0].id]
  );

  await logAudit({ userId: rows[0].id, action: 'PASSWORD_RESET_COMPLETED', entityType: 'user', entityId: rows[0].id, ipAddress });
  return true;
}

async function changePassword(userId, { current_password, new_password }, ipAddress) {
  const rows = await db.query('SELECT id, password_hash, token_version FROM users WHERE id = ? LIMIT 1', [userId]);
  if (!rows.length) {
    throw new AppError('User not found.', 404, null, 'USER_NOT_FOUND');
  }
  const match = await bcrypt.compare(current_password, rows[0].password_hash);
  if (!match) {
    throw new AppError('Current password is incorrect.', 400, null, 'CURRENT_PASSWORD_INVALID');
  }
  if (current_password === new_password) {
    throw new AppError('New password must be different from current password.', 422, null, 'PASSWORD_REUSE');
  }

  const newHash = await bcrypt.hash(new_password, BCRYPT_ROUNDS);
  await db.query(
    `UPDATE users SET password_hash = ?, token_version = token_version + 1, last_activity_at = NOW() WHERE id = ?`,
    [newHash, userId]
  );
  await logAudit({ userId, action: 'PASSWORD_CHANGED', entityType: 'user', entityId: userId, ipAddress });

  const user = await getUserContext(userId);
  const token = signJwt(user);
  return { user, token };
}

async function logoutUser(userId, ipAddress) {
  if (!userId) return;
  await db.query('UPDATE users SET token_version = token_version + 1, last_activity_at = NULL WHERE id = ?', [userId]);
  await logAudit({ userId, action: 'USER_LOGOUT', entityType: 'user', entityId: userId, ipAddress });
}

module.exports = {
  getUserContext,
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  changePassword,
  logoutUser,
  signJwt,
  cookieOptions,
  csrfCookieOptions,
};
