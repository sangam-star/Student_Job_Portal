const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });


const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || '';

const insecureSecrets = new Set([
  'dev_fallback_secret_change_me',
  'replace_with_a_strong_64_char_secret_key_for_production',
  'your_secure_secret_key',
  'changeme',
]);

if (!jwtSecret || jwtSecret.length < 32 || insecureSecrets.has(jwtSecret)) {
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET must be set to a strong value (>= 32 chars) in production.');
  }
  console.warn('[Security] JWT_SECRET is weak/missing. Set a strong secret (>=32 chars) in backend/.env.');
}

const configuredTtl = String(process.env.JWT_EXPIRES_IN || '30m').trim();
const ttlMatch = configuredTtl.match(/^(\d+)([smhd])$/);
const ttlSeconds = ttlMatch
  ? Number(ttlMatch[1]) * ({ s: 1, m: 60, h: 3600, d: 86400 }[ttlMatch[2]])
  : null;
const accessTokenTtlSeconds = ttlSeconds && ttlSeconds >= 60 && ttlSeconds <= 1800 ? ttlSeconds : 1800;

const env = {
  nodeEnv,
  port: Number(process.env.PORT || 5000),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'student_job_portal',
  },
  jwt: {
    secret: jwtSecret || 'dev_only_insecure_secret_change_me_32_chars',
    expiresIn: accessTokenTtlSeconds,
    cookieName: process.env.COOKIE_NAME || 'ssjp_token',
  },
  session: {
    idleMinutes: Math.min(480, Math.max(5, Number(process.env.SESSION_IDLE_MINUTES || 30))),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Student Job Portal <noreply@smartportal.edu>',
  },
  demoPassword: process.env.DEMO_USER_PASSWORD || '',
};

module.exports = env;
