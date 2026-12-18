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

const BCRYPT_ROUNDS = 10;

function signJwt(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

async function getUserContext(userId) {
  const users = await db.query(
    `SELECT id, full_name, email, role, status, profile_picture, last_login_at, created_at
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
              c.name AS company_name, c.verification_status AS company_verification_status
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
  const existing = await db.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
  if (existing.length) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const userId = await db.withTransaction(async (conn) => {
    const [userRes] = await conn.execute(
      `INSERT INTO users (full_name, email, password_hash, role, status)
       VALUES (?, ?, ?, ?, 'active')`,
      [full_name, email, passwordHash, role]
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
            message: `${full_name} registered as a recruiter${company_name ? ` for ${company_name}` : ''}. Verification pending.`,
            link: '/admin/recruiters',
          },
          conn
        );
      }
    }

    return createdUserId;
  });

  await logAudit({
    userId,
    action: 'USER_REGISTERED',
    entityType: 'user',
    entityId: userId,
    details: { role },
    ipAddress,
  });

  const user = await getUserContext(userId);
  const token = signJwt(user);
  return { user, token };
}

async function loginUser({ email, password }, ipAddress) {
  const rows = await db.query(
    'SELECT id, full_name, email, password_hash, role, status FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  if (!rows.length) {
    throw new AppError('Invalid email or password.', 401);
  }

  const record = rows[0];
  if (record.status === 'suspended') {
    throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
  }

  const valid = await bcrypt.compare(password, record.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  await db.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [record.id]);
  await logAudit({
    userId: record.id,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: record.id,
    ipAddress,
  });

  const user = await getUserContext(record.id);
  const token = signJwt(user);
  return { user, token };
}

async function forgotPassword(email) {
  const rows = await db.query('SELECT id, full_name, email FROM users WHERE email = ? LIMIT 1', [email]);
  if (!rows.length) {
    return { sent: true };
  }

  const user = rows[0];
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  await db.query(
    `UPDATE users
     SET reset_token_hash = ?, reset_token_expires = DATE_ADD(NOW(), INTERVAL 1 HOUR)
     WHERE id = ?`,
    [tokenHash, user.id]
  );

  const resetUrl = `${env.frontendUrl}/reset-password?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Password Reset - Smart Student Job Portal',
    text: `Hello ${user.full_name},\n\nReset your password using this link: ${resetUrl}\nThis link expires in 1 hour.`,
    html: `<p>Hello ${user.full_name},</p><p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 1 hour.</p>`,
  });

  return {
    sent: true,
    ...(env.nodeEnv === 'development' ? { devResetToken: rawToken } : {}),
  };
}

async function resetPassword({ token, password }) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const rows = await db.query(
    `SELECT id FROM users
     WHERE reset_token_hash = ? AND reset_token_expires > NOW()
     LIMIT 1`,
    [tokenHash]
  );

  if (!rows.length) {
    throw new AppError('Invalid or expired password reset token.', 400);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await db.query(
    `UPDATE users
     SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL
     WHERE id = ?`,
    [passwordHash, rows[0].id]
  );

  return true;
}

async function changePassword(userId, { current_password, new_password }) {
  const rows = await db.query('SELECT id, password_hash FROM users WHERE id = ? LIMIT 1', [userId]);
  if (!rows.length) {
    throw new AppError('User not found.', 404);
  }
  const match = await bcrypt.compare(current_password, rows[0].password_hash);
  if (!match) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const newHash = await bcrypt.hash(new_password, BCRYPT_ROUNDS);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);
  return true;
}

module.exports = {
  getUserContext,
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  changePassword,
};
