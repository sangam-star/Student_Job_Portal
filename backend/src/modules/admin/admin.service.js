const db = require('../../config/db');
const { AppError } = require('../../utils/apiResponse');
const { uniqueSlug } = require('../../utils/slugify');
const { logAudit } = require('../../utils/auditLogger');
const notificationService = require('../notifications/notification.service');
const { invalidateAllRecommendations } = require('../../algorithms/jobRecommendation/recommendationEngine');

async function getAdminDashboard() {
  const [counts, userGrowth, jobTrends, appTrends, popularCategories, recruiterActivity, recentLogs] =
    await Promise.all([
      db.query(`
        SELECT
          (SELECT COUNT(*) FROM users WHERE role = 'student') AS totalStudents,
          (SELECT COUNT(*) FROM users WHERE role = 'recruiter') AS totalRecruiters,
          (SELECT COUNT(*) FROM jobs) AS totalJobs,
          (SELECT COUNT(*) FROM jobs j JOIN users u ON u.id = (SELECT rp.user_id FROM recruiter_profiles rp WHERE rp.id = j.recruiter_id LIMIT 1) WHERE j.status = 'published' AND j.application_deadline >= CURDATE() AND u.status = 'active') AS activeJobs,
          (SELECT COUNT(*) FROM applications WHERE status != 'withdrawn') AS totalApplications,
          (SELECT COUNT(*) FROM jobs WHERE status = 'pending_approval') AS pendingJobApprovals,
          (SELECT COUNT(*) FROM companies WHERE verification_status = 'pending') AS pendingCompanyVerifications,
          (SELECT COUNT(*) FROM reports WHERE status = 'pending') AS pendingReports
      `),
      db.query(`
        SELECT DATE_FORMAT(created_at, '%Y-%m') AS month,
               SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) AS students,
               SUM(CASE WHEN role = 'recruiter' THEN 1 ELSE 0 END) AS recruiters
        FROM users
        GROUP BY month
        ORDER BY month ASC
        LIMIT 12
      `),
      db.query(`
        SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS jobs
        FROM jobs
        WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY day
        ORDER BY day ASC
      `),
      db.query(`
        SELECT DATE_FORMAT(applied_at, '%Y-%m-%d') AS day, COUNT(*) AS applications
        FROM applications
        WHERE applied_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY day
        ORDER BY day ASC
      `),
      db.query(`
        SELECT jc.name, COUNT(j.id) AS jobs_count,
               (SELECT COUNT(*) FROM applications a JOIN jobs j2 ON j2.id = a.job_id WHERE j2.category_id = jc.id) AS applications_count
        FROM job_categories jc
        LEFT JOIN jobs j ON j.category_id = jc.id
        GROUP BY jc.id
        ORDER BY jobs_count DESC
        LIMIT 8
      `),
      db.query(`
        SELECT c.name AS company_name, COUNT(j.id) AS jobs_posted,
               (SELECT COUNT(*) FROM applications a JOIN jobs j2 ON j2.id = a.job_id WHERE j2.company_id = c.id) AS applications_received
        FROM companies c
        LEFT JOIN jobs j ON j.company_id = c.id
        GROUP BY c.id
        ORDER BY jobs_posted DESC, applications_received DESC
        LIMIT 6
      `),
      db.query(`
        SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
        FROM audit_logs al
        LEFT JOIN users u ON u.id = al.user_id
        ORDER BY al.created_at DESC
        LIMIT 10
      `),
    ]);

  const summary = counts[0] || {};
  return {
    stats: {
      totalStudents: Number(summary.totalStudents || 0),
      totalRecruiters: Number(summary.totalRecruiters || 0),
      totalJobs: Number(summary.totalJobs || 0),
      activeJobs: Number(summary.activeJobs || 0),
      totalApplications: Number(summary.totalApplications || 0),
      pendingJobApprovals: Number(summary.pendingJobApprovals || 0),
      pendingCompanyVerifications: Number(summary.pendingCompanyVerifications || 0),
      pendingReports: Number(summary.pendingReports || 0),
    },
    charts: {
      userGrowth: userGrowth.map((r) => ({ ...r, students: Number(r.students), recruiters: Number(r.recruiters) })),
      jobTrends: jobTrends.map((r) => ({ ...r, jobs: Number(r.jobs) })),
      applicationTrends: appTrends.map((r) => ({ ...r, applications: Number(r.applications) })),
      popularCategories: popularCategories.map((r) => ({
        name: r.name,
        jobs: Number(r.jobs_count),
        applications: Number(r.applications_count),
      })),
      recruiterActivity: recruiterActivity.map((r) => ({
        company: r.company_name,
        jobs: Number(r.jobs_posted),
        applications: Number(r.applications_received),
      })),
    },
    recentLogs,
  };
}

async function listUsers({ role, status, q = '', page = 1, limit = 15 }) {
  const conditions = [];
  const params = [];

  if (role) {
    conditions.push('u.role = ?');
    params.push(role);
  }
  if (status) {
    conditions.push('u.status = ?');
    params.push(status);
  }
  if (q && q.trim()) {
    const like = `%${q.trim()}%`;
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ?)');
    params.push(like, like);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = Math.max(1, Number(page));
  const pageSize = Math.min(100, Math.max(1, Number(limit)));
  const offset = (pageNum - 1) * pageSize;

  const countRows = await db.query(`SELECT COUNT(*) AS total FROM users u ${whereSql}`, params);
  const total = Number(countRows[0]?.total || 0);

  const users = await db.query(
    `SELECT u.id, u.full_name, u.email, u.role, u.status, u.last_login_at, u.created_at,
            sp.profile_completion_percentage, sp.is_profile_completed,
            rp.id AS recruiter_profile_id, rp.designation, rp.is_verified AS recruiter_verified,
            c.id AS company_id, c.name AS company_name, c.verification_status AS company_verification_status
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.id
     LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
     LEFT JOIN companies c ON c.id = rp.company_id
     ${whereSql}
     ORDER BY u.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    users,
    pagination: { total, page: pageNum, limit: pageSize, totalPages: Math.ceil(total / pageSize) || 1 },
  };
}

async function updateUserStatus(adminId, targetUserId, status, ipAddress, reason = null) {
  if (adminId === targetUserId && status !== 'active') {
    throw new AppError('You cannot suspend or deactivate your own administrator account.', 400, null, 'SELF_STATUS_CHANGE_FORBIDDEN');
  }

  const result = await db.withTransaction(async (conn) => {
    const [rows] = await conn.execute('SELECT id, role, full_name, status FROM users WHERE id = ? LIMIT 1 FOR UPDATE', [targetUserId]);
    if (!rows.length) throw new AppError('User not found.', 404, null, 'USER_NOT_FOUND');
    const target = rows[0];
    if (target.role === 'admin' && status !== 'active') {
      throw new AppError('Administrator accounts cannot be suspended from this action.', 403, null, 'ADMIN_STATUS_FORBIDDEN');
    }

    await conn.execute(
      `UPDATE users
       SET status = ?,
           token_version = CASE WHEN ? IN ('suspended','pending') THEN token_version + 1 ELSE token_version END,
           last_activity_at = CASE WHEN ? IN ('suspended','pending') THEN NULL ELSE last_activity_at END
       WHERE id = ?`,
      [status, status, status, targetUserId]
    );

    if (target.role === 'recruiter' && status === 'suspended') {
      const [recruiters] = await conn.execute('SELECT id FROM recruiter_profiles WHERE user_id = ? LIMIT 1', [targetUserId]);
      if (recruiters.length) {
        await conn.execute(
          `UPDATE jobs
           SET status = 'closed', admin_remarks = CONCAT(COALESCE(admin_remarks,''), CASE WHEN admin_remarks IS NULL OR admin_remarks = '' THEN '' ELSE ' ' END, '[System] Closed because recruiter account was suspended.')
           WHERE recruiter_id = ? AND status IN ('published','pending_approval')`,
          [recruiters[0].id]
        );
      }
    }

    return target;
  });

  await notificationService.createNotification({
    userId: targetUserId,
    type: 'account_status',
    title: status === 'active' ? 'Account Reactivated' : 'Account Status Updated',
    message: status === 'active'
      ? 'Your account has been reactivated by an administrator.'
      : `Your account status is now "${status}".${reason ? ` Reason: ${reason}` : ''} Please contact support if you believe this is a mistake.`,
    link: '/settings',
  }).catch(() => {});

  await logAudit({
    userId: adminId,
    action: 'ADMIN_UPDATE_USER_STATUS',
    entityType: 'user',
    entityId: targetUserId,
    details: { status, previousStatus: result.status, reason: reason || null },
    ipAddress,
  });

  if (result.role === 'recruiter' && status === 'suspended') {
    await invalidateAllRecommendations();
  }

  return db.query('SELECT id, full_name, email, role, status FROM users WHERE id = ?', [targetUserId]).then((r) => r[0]);
}

async function verifyRecruiter(adminId, recruiterUserId, { is_verified, verification_notes }, ipAddress) {
  const rows = await db.query(
    `SELECT rp.id, rp.company_id, rp.user_id, u.status AS user_status
     FROM recruiter_profiles rp JOIN users u ON u.id = rp.user_id
     WHERE rp.user_id = ? LIMIT 1`,
    [recruiterUserId]
  );
  if (!rows.length) throw new AppError('Recruiter profile not found.', 404, null, 'RECRUITER_NOT_FOUND');
  if (rows[0].user_status === 'suspended') {
    throw new AppError('Cannot verify a suspended recruiter account.', 400, null, 'RECRUITER_SUSPENDED');
  }

  await db.query(
    'UPDATE recruiter_profiles SET is_verified = ?, verification_notes = ? WHERE user_id = ?',
    [is_verified ? 1 : 0, verification_notes || null, recruiterUserId]
  );

  await notificationService.createNotification({
    userId: recruiterUserId,
    type: 'recruiter_verification',
    title: is_verified ? 'Recruiter Account Verified' : 'Recruiter Verification Update',
    message: is_verified
      ? 'Your recruiter account has been verified by an administrator.'
      : `Verification status updated.${verification_notes ? ` ${verification_notes}` : ''}`,
    link: '/recruiter/company',
  });

  await logAudit({
    userId: adminId,
    action: is_verified ? 'VERIFY_RECRUITER' : 'UNVERIFY_RECRUITER',
    entityType: 'recruiter',
    entityId: recruiterUserId,
    details: { is_verified, verification_notes: verification_notes || null },
    ipAddress,
  });

  return true;
}

async function listCompanies({ status, q = '' }) {
  const conditions = [];
  const params = [];
  if (status) {
    conditions.push('c.verification_status = ?');
    params.push(status);
  }
  if (q && q.trim()) {
    conditions.push('(c.name LIKE ? OR c.industry LIKE ?)');
    params.push(`%${q.trim()}%`, `%${q.trim()}%`);
  }
  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.query(
    `SELECT c.*, u.full_name AS creator_name, u.email AS creator_email,
            (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.id) AS total_jobs
     FROM companies c
     LEFT JOIN users u ON u.id = c.created_by_user_id
     ${whereSql}
     ORDER BY c.created_at DESC`,
    params
  );
}

async function verifyCompany(adminId, companyId, { verification_status, verification_notes }, ipAddress) {
  const rows = await db.query('SELECT * FROM companies WHERE id = ? LIMIT 1', [companyId]);
  if (!rows.length) throw new AppError('Company not found.', 404, null, 'COMPANY_NOT_FOUND');
  const isVerified = verification_status === 'verified' ? 1 : 0;

  await db.withTransaction(async (conn) => {
    await conn.execute(
      'UPDATE companies SET verification_status = ?, is_verified = ?, verification_notes = ? WHERE id = ?',
      [verification_status, isVerified, verification_notes || null, companyId]
    );
    if (verification_status !== 'verified') {
      await conn.execute(
        `UPDATE recruiter_profiles rp
         JOIN users u ON u.id = rp.user_id
         SET rp.is_verified = 0
         WHERE rp.company_id = ?`,
        [companyId]
      );
    }
  });

  if (rows[0].created_by_user_id) {
    await notificationService.createNotification({
      userId: rows[0].created_by_user_id,
      type: 'company_verification',
      title: `Company ${verification_status.toUpperCase()}`,
      message: `${rows[0].name} verification status is now "${verification_status}".${verification_notes ? ` ${verification_notes}` : ''}`,
      link: '/recruiter/company',
    }).catch(() => {});
  }

  await logAudit({
    userId: adminId,
    action: 'VERIFY_COMPANY',
    entityType: 'company',
    entityId: companyId,
    details: { verification_status, verification_notes: verification_notes || null },
    ipAddress,
  });

  return db.query('SELECT * FROM companies WHERE id = ?', [companyId]).then((r) => r[0]);
}

async function listAdminJobs({ status, q = '', page = 1, limit = 15 }) {
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('j.status = ?');
    params.push(status);
  }
  if (q && q.trim()) {
    const like = `%${q.trim()}%`;
    conditions.push('(j.title LIKE ? OR c.name LIKE ?)');
    params.push(like, like);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = Math.max(1, Number(page));
  const pageSize = Math.min(100, Math.max(1, Number(limit)));
  const offset = (pageNum - 1) * pageSize;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM jobs j JOIN companies c ON c.id = j.company_id ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const jobs = await db.query(
    `SELECT j.*, c.name AS company_name, jc.name AS category_name, u.full_name AS recruiter_name, u.status AS recruiter_status,
            (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status != 'withdrawn') AS applications_count
     FROM jobs j
     JOIN companies c ON c.id = j.company_id
     JOIN job_categories jc ON jc.id = j.category_id
     JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
     JOIN users u ON u.id = rp.user_id
     ${whereSql}
     ORDER BY FIELD(j.status, 'pending_approval', 'published', 'draft', 'rejected', 'closed', 'expired'), j.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    jobs,
    pagination: { total, page: pageNum, limit: pageSize, totalPages: Math.ceil(total / pageSize) || 1 },
  };
}

async function moderateJob(adminId, jobId, { status, admin_remarks }, ipAddress) {
  const rows = await db.query(
    `SELECT j.*, rp.user_id AS recruiter_user_id, u.status AS recruiter_status
     FROM jobs j
     JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
     JOIN users u ON u.id = rp.user_id
     WHERE j.id = ? LIMIT 1`,
    [jobId]
  );
  if (!rows.length) throw new AppError('Job not found.', 404, null, 'JOB_NOT_FOUND');
  const job = rows[0];
  if (status === 'published' && job.recruiter_status === 'suspended') {
    throw new AppError('Cannot publish a job for a suspended recruiter.', 400, null, 'RECRUITER_SUSPENDED');
  }

  await db.query(
    `UPDATE jobs
     SET status = ?, admin_remarks = ?, approved_by = ?, approved_at = CASE WHEN ? = 'published' THEN NOW() ELSE approved_at END
     WHERE id = ?`,
    [status, admin_remarks || null, adminId, status, jobId]
  );

  await notificationService.createNotification({
    userId: job.recruiter_user_id,
    type: 'job_moderation',
    title: `Job ${status === 'published' ? 'Approved' : status.replace('_', ' ').toUpperCase()}`,
    message: `Your job posting "${job.title}" has been marked as ${status}.${admin_remarks ? ` Remarks: ${admin_remarks}` : ''}`,
    link: '/recruiter/jobs',
  }).catch(() => {});

  await logAudit({
    userId: adminId,
    action: 'ADMIN_MODERATE_JOB',
    entityType: 'job',
    entityId: jobId,
    details: { status, admin_remarks: admin_remarks || null },
    ipAddress,
  });

  await invalidateAllRecommendations();
  return db.query('SELECT * FROM jobs WHERE id = ?', [jobId]).then((r) => r[0]);
}

async function deleteJob(adminId, jobId, ipAddress) {
  const rows = await db.query('SELECT id, title FROM jobs WHERE id = ? LIMIT 1', [jobId]);
  if (!rows.length) throw new AppError('Job not found.', 404, null, 'JOB_NOT_FOUND');

  await db.query('DELETE FROM jobs WHERE id = ?', [jobId]);
  await logAudit({
    userId: adminId,
    action: 'ADMIN_DELETE_JOB',
    entityType: 'job',
    entityId: jobId,
    details: { title: rows[0].title },
    ipAddress,
  });
  await invalidateAllRecommendations();
  return true;
}

async function listApplications({ status = '', q = '', page = 1, limit = 20 }) {
  const conditions = [];
  const params = [];
  if (status) {
    conditions.push('a.status = ?');
    params.push(status);
  }
  if (q && q.trim()) {
    const like = `%${q.trim()}%`;
    conditions.push('(u.full_name LIKE ? OR j.title LIKE ? OR c.name LIKE ?)');
    params.push(like, like, like);
  }
  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = Math.max(1, Number(page));
  const pageSize = Math.min(100, Math.max(1, Number(limit)));
  const offset = (pageNum - 1) * pageSize;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     ${whereSql}`,
    params
  );

  const rows = await db.query(
    `SELECT a.id, a.status, a.applied_at, j.title AS job_title, c.name AS company_name,
            u.full_name AS student_name, u.email AS student_email, ar.final_score
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     LEFT JOIN applicant_rankings ar ON ar.application_id = a.id
     ${whereSql}
     ORDER BY a.applied_at DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  const total = Number(countRows[0]?.total || 0);
  return {
    applications: rows,
    pagination: { total, page: pageNum, limit: pageSize, totalPages: Math.ceil(total / pageSize) || 1 },
  };
}

async function listAllCategories() {
  return db.query(
    `SELECT jc.*, COUNT(j.id) AS jobs_count
     FROM job_categories jc LEFT JOIN jobs j ON j.category_id = jc.id
     GROUP BY jc.id ORDER BY jc.name ASC`
  );
}

async function createCategory(adminId, payload, ipAddress) {
  const existing = await db.query('SELECT id FROM job_categories WHERE LOWER(name) = LOWER(?) LIMIT 1', [payload.name]);
  if (existing.length) throw new AppError('Category already exists.', 409, null, 'CATEGORY_EXISTS');

  const res = await db.query(
    'INSERT INTO job_categories (name, slug, description, icon, is_active) VALUES (?, ?, ?, ?, ?)',
    [payload.name, uniqueSlug(payload.name), payload.description || null, payload.icon || 'Briefcase', payload.is_active ? 1 : 0]
  );
  await logAudit({ userId: adminId, action: 'CREATE_CATEGORY', entityType: 'job_category', entityId: res.insertId, ipAddress });
  return db.query('SELECT * FROM job_categories WHERE id = ?', [res.insertId]).then((r) => r[0]);
}

async function updateCategory(adminId, catId, payload) {
  const res = await db.query(
    'UPDATE job_categories SET name = ?, description = ?, icon = ?, is_active = ? WHERE id = ?',
    [payload.name, payload.description || null, payload.icon || 'Briefcase', payload.is_active ? 1 : 0, catId]
  );
  if (res.affectedRows === 0) throw new AppError('Category not found.', 404, null, 'CATEGORY_NOT_FOUND');
  return db.query('SELECT * FROM job_categories WHERE id = ?', [catId]).then((r) => r[0]);
}

async function listAllSkills() {
  return db.query(
    `SELECT s.*,
            (SELECT COUNT(*) FROM student_skills ss WHERE ss.skill_id = s.id) AS student_count,
            (SELECT COUNT(*) FROM job_skills js WHERE js.skill_id = s.id) AS job_count
     FROM skills s ORDER BY s.name ASC`
  );
}

async function createSkill(adminId, payload, ipAddress) {
  const existing = await db.query('SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1', [payload.name]);
  if (existing.length) throw new AppError('Skill already exists.', 409, null, 'SKILL_EXISTS');

  const res = await db.query(
    'INSERT INTO skills (name, slug, category, is_active) VALUES (?, ?, ?, ?)',
    [payload.name, uniqueSlug(payload.name), payload.category || 'other', payload.is_active ? 1 : 0]
  );
  await logAudit({ userId: adminId, action: 'CREATE_SKILL', entityType: 'skill', entityId: res.insertId, ipAddress });
  return db.query('SELECT * FROM skills WHERE id = ?', [res.insertId]).then((r) => r[0]);
}

async function updateSkill(skillId, payload) {
  const res = await db.query(
    'UPDATE skills SET name = ?, category = ?, is_active = ? WHERE id = ?',
    [payload.name, payload.category || 'other', payload.is_active ? 1 : 0, skillId]
  );
  if (res.affectedRows === 0) throw new AppError('Skill not found.', 404, null, 'SKILL_NOT_FOUND');
  return db.query('SELECT * FROM skills WHERE id = ?', [skillId]).then((r) => r[0]);
}

async function listReports(status = '') {
  const where = status ? 'WHERE r.status = ?' : '';
  const params = status ? [status] : [];
  return db.query(
    `SELECT r.*, u.full_name AS reporter_name, u.email AS reporter_email, rev.full_name AS reviewer_name
     FROM reports r
     JOIN users u ON u.id = r.reporter_user_id
     LEFT JOIN users rev ON rev.id = r.reviewed_by
     ${where}
     ORDER BY FIELD(r.status, 'pending', 'reviewed', 'resolved', 'dismissed'), r.created_at DESC`,
    params
  );
}

async function updateReport(adminId, reportId, { status, resolution_notes }, ipAddress) {
  const res = await db.query(
    'UPDATE reports SET status = ?, resolution_notes = ?, reviewed_by = ? WHERE id = ?',
    [status, resolution_notes || null, adminId, reportId]
  );
  if (res.affectedRows === 0) throw new AppError('Report not found.', 404, null, 'REPORT_NOT_FOUND');
  await logAudit({
    userId: adminId,
    action: 'UPDATE_REPORT',
    entityType: 'report',
    entityId: reportId,
    details: { status },
    ipAddress,
  });
  return db.query('SELECT * FROM reports WHERE id = ?', [reportId]).then((r) => r[0]);
}

async function listAuditLogs(limit = 100) {
  return db.query(
    `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email, u.role AS actor_role
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ORDER BY al.created_at DESC
     LIMIT ?`,
    [Math.min(200, Number(limit))]
  );
}

async function getSettings() {
  return db.query('SELECT * FROM system_settings ORDER BY setting_key ASC');
}

const ALLOWED_SETTINGS = new Set(['site_name', 'support_email', 'max_applications_per_student', 'auto_close_expired_jobs']);

async function updateSettings(adminId, settingsMap, ipAddress) {
  const entries = Object.entries(settingsMap || {}).filter(([k]) => ALLOWED_SETTINGS.has(k));
  if (!entries.length) throw new AppError('No valid settings provided.', 422, null, 'SETTINGS_INVALID');
  for (const [key, value] of entries) {
    if (key === 'max_applications_per_student') {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > 200) throw new AppError('max_applications_per_student must be between 1 and 200.', 422);
    }
    if (key === 'auto_close_expired_jobs' && !['0', '1', 'true', 'false'].includes(String(value))) {
      throw new AppError('auto_close_expired_jobs must be boolean.', 422);
    }
    await db.query(
      `INSERT INTO system_settings (setting_key, setting_value, updated_by)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
      [key, String(value), adminId]
    );
  }
  await logAudit({
    userId: adminId,
    action: 'UPDATE_SYSTEM_SETTINGS',
    entityType: 'system_settings',
    details: Object.fromEntries(entries),
    ipAddress,
  });
  return getSettings();
}

module.exports = {
  getAdminDashboard,
  listUsers,
  updateUserStatus,
  verifyRecruiter,
  listCompanies,
  verifyCompany,
  listAdminJobs,
  moderateJob,
  deleteJob,
  listApplications,
  listAllCategories,
  createCategory,
  updateCategory,
  listAllSkills,
  createSkill,
  updateSkill,
  listReports,
  updateReport,
  listAuditLogs,
  getSettings,
  updateSettings,
};
