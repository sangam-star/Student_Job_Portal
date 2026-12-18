const db = require('../../config/db');
const { AppError } = require('../../utils/apiResponse');
const notificationService = require('../notifications/notification.service');
const {
  getRecommendationsForStudent,
  recalculateForStudent,
} = require('../../algorithms/jobRecommendation/recommendationEngine');
const { recalculateRankingsForJob } = require('../../algorithms/applicantRanking/rankingEngine');

async function getPublicLandingData() {
  const [countsRows, featuredJobs, categories] = await Promise.all([
    db.query(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'student' AND status = 'active') AS totalStudents,
        (SELECT COUNT(*) FROM companies WHERE is_verified = 1) AS totalCompanies,
        (SELECT COUNT(*) FROM jobs j
           JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
           JOIN users u ON u.id = rp.user_id
          WHERE j.status = 'published' AND j.application_deadline >= CURDATE() AND u.status = 'active') AS activeJobs,
        (SELECT COUNT(*) FROM applications) AS totalApplications
    `),
    db.query(`
      SELECT j.id, j.title, j.slug, j.job_type, j.work_mode, j.location, j.salary_min, j.salary_max,
             j.salary_currency, j.application_deadline, j.vacancies, j.created_at,
             c.name AS company_name, c.logo_path AS company_logo, c.is_verified AS company_verified,
             jc.name AS category_name
      FROM jobs j
       JOIN companies c ON c.id = j.company_id
       JOIN job_categories jc ON jc.id = j.category_id
       JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
       JOIN users u ON u.id = rp.user_id
       WHERE j.status = 'published' AND j.application_deadline >= CURDATE() AND u.status = 'active'
       ORDER BY j.views_count DESC, j.created_at DESC
      LIMIT 6
    `),
    db.query(`
      SELECT jc.id, jc.name, jc.slug, jc.description, jc.icon,
             COUNT(j.id) AS active_jobs_count
      FROM job_categories jc
      LEFT JOIN jobs j ON j.category_id = jc.id AND j.status = 'published' AND j.application_deadline >= CURDATE()
      LEFT JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
      LEFT JOIN users u ON u.id = rp.user_id AND u.status = 'active'
      WHERE jc.is_active = 1 AND (j.id IS NULL OR u.id IS NOT NULL)
      GROUP BY jc.id
      ORDER BY active_jobs_count DESC, jc.name ASC
    `),
  ]);

  return {
    stats: {
      totalStudents: Number(countsRows[0]?.totalStudents || 0),
      totalCompanies: Number(countsRows[0]?.totalCompanies || 0),
      activeJobs: Number(countsRows[0]?.activeJobs || 0),
      totalApplications: Number(countsRows[0]?.totalApplications || 0),
    },
    featuredJobs,
    categories,
  };
}

async function listCategories() {
  return db.query(
    `SELECT jc.*, COUNT(j.id) AS active_jobs_count
     FROM job_categories jc
     LEFT JOIN jobs j ON j.category_id = jc.id AND j.status = 'published' AND j.application_deadline >= CURDATE()
     WHERE jc.is_active = 1
     GROUP BY jc.id
     ORDER BY jc.name ASC`
  );
}

async function listSkillsCatalog(search = '') {
  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    return db.query(
      'SELECT id, name, slug, category FROM skills WHERE is_active = 1 AND name LIKE ? ORDER BY name ASC LIMIT 100',
      [term]
    );
  }
  return db.query('SELECT id, name, slug, category FROM skills WHERE is_active = 1 ORDER BY name ASC');
}

async function searchJobs(queryParams, user = null) {
  const {
    q = '',
    category_id,
    job_type,
    work_mode,
    location,
    required_education,
    salary_min,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = queryParams;

  const conditions = ["j.status = 'published'", 'j.application_deadline >= CURDATE()', "u.status = 'active'"];
  const params = [];

  if (q && q.trim()) {
    const like = `%${q.trim()}%`;
    conditions.push(`(j.title LIKE ? OR j.description LIKE ? OR c.name LIKE ? OR EXISTS (
      SELECT 1 FROM job_skills js JOIN skills s ON s.id = js.skill_id
      WHERE js.job_id = j.id AND s.name LIKE ?
    ))`);
    params.push(like, like, like, like);
  }
  if (category_id) {
    conditions.push('j.category_id = ?');
    params.push(Number(category_id));
  }
  if (job_type) {
    conditions.push('j.job_type = ?');
    params.push(job_type);
  }
  if (work_mode) {
    conditions.push('j.work_mode = ?');
    params.push(work_mode);
  }
  if (location && location.trim()) {
    conditions.push('j.location LIKE ?');
    params.push(`%${location.trim()}%`);
  }
  if (required_education) {
    conditions.push('j.required_education = ?');
    params.push(required_education);
  }
  if (salary_min) {
    conditions.push('(j.salary_max >= ? OR j.salary_min >= ?)');
    params.push(Number(salary_min), Number(salary_min));
  }

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  let orderSql = 'ORDER BY j.created_at DESC';
  if (sort === 'salary_desc') orderSql = 'ORDER BY COALESCE(j.salary_max, j.salary_min, 0) DESC';
  else if (sort === 'deadline_asc') orderSql = 'ORDER BY j.application_deadline ASC';
  else if (sort === 'popular') orderSql = 'ORDER BY j.views_count DESC';

  const pageNum = Math.max(1, Number(page));
  const pageSize = Math.min(50, Math.max(1, Number(limit)));
  const offset = (pageNum - 1) * pageSize;

  const countRows = await db.query(
    `SELECT COUNT(*) AS total FROM jobs j
       JOIN companies c ON c.id = j.company_id
       JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
       JOIN users u ON u.id = rp.user_id
       ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const jobs = await db.query(
    `SELECT j.*, c.name AS company_name, c.logo_path AS company_logo, c.is_verified AS company_verified,
            jc.name AS category_name
     FROM jobs j
      JOIN companies c ON c.id = j.company_id
      JOIN job_categories jc ON jc.id = j.category_id
      JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
      JOIN users u ON u.id = rp.user_id
      ${whereSql}
      ${orderSql}
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  if (jobs.length) {
    const jobIds = jobs.map((j) => j.id);
    const placeholders = jobIds.map(() => '?').join(',');
    const skills = await db.query(
      `SELECT js.job_id, s.id, s.name, js.requirement_type
       FROM job_skills js JOIN skills s ON s.id = js.skill_id
       WHERE js.job_id IN (${placeholders})`,
      jobIds
    );
    const skillMap = new Map();
    for (const s of skills) {
      if (!skillMap.has(s.job_id)) skillMap.set(s.job_id, []);
      skillMap.get(s.job_id).push(s);
    }

    let savedSet = new Set();
    let appliedSet = new Set();
    let matchMap = new Map();

    if (user && user.role === 'student') {
      const spRows = await db.query('SELECT id FROM student_profiles WHERE user_id = ? LIMIT 1', [user.id]);
      if (spRows.length) {
        const studentId = spRows[0].id;
        const [savedRows, appRows, recRows] = await Promise.all([
          db.query(`SELECT job_id FROM saved_jobs WHERE student_id = ? AND job_id IN (${placeholders})`, [studentId, ...jobIds]),
          db.query(`SELECT job_id FROM applications WHERE student_id = ? AND status != 'withdrawn' AND job_id IN (${placeholders})`, [studentId, ...jobIds]),
          db.query(`SELECT job_id, final_score FROM job_recommendations WHERE student_id = ? AND job_id IN (${placeholders})`, [studentId, ...jobIds]),
        ]);
        savedSet = new Set(savedRows.map((r) => r.job_id));
        appliedSet = new Set(appRows.map((r) => r.job_id));
        matchMap = new Map(recRows.map((r) => [r.job_id, Number(r.final_score)]));
      }
    }

    for (const job of jobs) {
      job.skills = skillMap.get(job.id) || [];
      job.is_saved = savedSet.has(job.id);
      job.has_applied = appliedSet.has(job.id);
      job.match_score = matchMap.has(job.id) ? matchMap.get(job.id) : null;
    }
  }

  return {
    jobs,
    pagination: {
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    },
  };
}

async function getJobDetail(jobId, user = null) {
  const rows = await db.query(
    `SELECT j.*, c.name AS company_name, c.industry AS company_industry, c.website AS company_website,
            c.size_range AS company_size, c.headquarters AS company_headquarters, c.description AS company_description,
            c.logo_path AS company_logo, c.is_verified AS company_verified,
             jc.name AS category_name, u.full_name AS recruiter_name, u.status AS recruiter_status,
             rp.user_id AS recruiter_user_id
     FROM jobs j
     JOIN companies c ON c.id = j.company_id
     JOIN job_categories jc ON jc.id = j.category_id
     JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
     JOIN users u ON u.id = rp.user_id
     WHERE j.id = ? LIMIT 1`,
    [jobId]
  );

  if (!rows.length) {
    throw new AppError('Job listing not found.', 404);
  }
  const job = rows[0];

  const isPrivileged = user && (user.role === 'admin' || (user.role === 'recruiter' && user.id === job.recruiter_user_id));
  if (!isPrivileged && (job.status !== 'published' || job.recruiter_status !== 'active')) {
    throw new AppError('This job listing is not currently available.', 404);
  }

  await db.query('UPDATE jobs SET views_count = views_count + 1 WHERE id = ?', [jobId]);

  const skills = await db.query(
    `SELECT s.id, s.name, s.category, js.requirement_type, js.weight
     FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ?`,
    [jobId]
  );

  let studentContext = null;
  if (user && user.role === 'student') {
    const spRows = await db.query('SELECT id FROM student_profiles WHERE user_id = ? LIMIT 1', [user.id]);
    if (spRows.length) {
      const studentId = spRows[0].id;
      const [savedRows, appRows, recs] = await Promise.all([
        db.query('SELECT id FROM saved_jobs WHERE student_id = ? AND job_id = ? LIMIT 1', [studentId, jobId]),
        db.query("SELECT id, status, applied_at FROM applications WHERE student_id = ? AND job_id = ? AND status != 'withdrawn' LIMIT 1", [studentId, jobId]),
        getRecommendationsForStudent(studentId, { includeApplied: true }),
      ]);
      const rec = recs.find((r) => r.jobId === Number(jobId)) || null;
      studentContext = {
        is_saved: savedRows.length > 0,
        application: appRows[0] || null,
        recommendation: rec,
      };
    }
  }

  return {
    job: { ...job, skills },
    studentContext,
  };
}

async function getJobRecommendationBreakdown(userId, jobId) {
  const spRows = await db.query('SELECT id FROM student_profiles WHERE user_id = ? LIMIT 1', [userId]);
  if (!spRows.length) throw new AppError('Student profile not found.', 404);
  const recs = await getRecommendationsForStudent(spRows[0].id, { includeApplied: true });
  const match = recs.find((r) => r.jobId === Number(jobId));
  if (!match) {
    throw new AppError('Recommendation score is unavailable for this job (it may be expired or unpublished).', 404);
  }
  return match;
}

async function applyToJob(userId, jobId, { resume_id = null, cover_letter = '' }) {
  const spRows = await db.query('SELECT id FROM student_profiles WHERE user_id = ? LIMIT 1', [userId]);
  if (!spRows.length) throw new AppError('Student profile not found.', 404);
  const studentId = spRows[0].id;

  // FIX: also select the recruiter's user id (rp.user_id) so the recruiter notification has a recipient.
  const jobRows = await db.query(
    `SELECT j.*, u.status AS recruiter_status, rp.user_id AS recruiter_user_id, c.name AS company_name
     FROM jobs j
     JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
     JOIN users u ON u.id = rp.user_id
     JOIN companies c ON c.id = j.company_id
     WHERE j.id = ? LIMIT 1`,
    [jobId]
  );
  if (!jobRows.length) throw new AppError('Job listing not found.', 404);
  const job = jobRows[0];

  if (job.status !== 'published' || job.recruiter_status !== 'active') {
    throw new AppError('This job is no longer accepting applications.', 400);
  }

  const deadlineStr = new Date(job.application_deadline).toISOString().slice(0, 10);
  const todayStr = new Date().toISOString().slice(0, 10);
  if (deadlineStr < todayStr) {
    throw new AppError('The application deadline for this job has passed.', 400);
  }

  const existing = await db.query(
    'SELECT id, status FROM applications WHERE job_id = ? AND student_id = ? LIMIT 1',
    [jobId, studentId]
  );
  if (existing.length && existing[0].status !== 'withdrawn') {
    throw new AppError('You have already applied to this job.', 409);
  }

  let selectedResumeId = resume_id;
  if (selectedResumeId) {
    const resCheck = await db.query('SELECT id FROM resumes WHERE id = ? AND student_id = ? LIMIT 1', [selectedResumeId, studentId]);
    if (!resCheck.length) throw new AppError('Selected resume not found.', 400);
  } else {
    const primaryRes = await db.query(
      'SELECT id FROM resumes WHERE student_id = ? ORDER BY is_primary DESC, uploaded_at DESC LIMIT 1',
      [studentId]
    );
    selectedResumeId = primaryRes[0]?.id || null;
  }

  const applicationId = await db.withTransaction(async (conn) => {
    let appId;
    if (existing.length && existing[0].status === 'withdrawn') {
      appId = existing[0].id;
      await conn.execute(
        `UPDATE applications
         SET resume_id = ?, cover_letter = ?, status = 'submitted', applied_at = NOW()
         WHERE id = ?`,
        [selectedResumeId, cover_letter || null, appId]
      );
      await conn.execute(
        `INSERT INTO application_status_history (application_id, previous_status, new_status, changed_by_user_id, remarks)
         VALUES (?, 'withdrawn', 'submitted', ?, 'Re-submitted by student')`,
        [appId, userId]
      );
    } else {
      const [ins] = await conn.execute(
        `INSERT INTO applications (job_id, student_id, resume_id, cover_letter, status)
         VALUES (?, ?, ?, ?, 'submitted')`,
        [jobId, studentId, selectedResumeId, cover_letter || null]
      );
      appId = ins.insertId;
      await conn.execute(
        `INSERT INTO application_status_history (application_id, previous_status, new_status, changed_by_user_id, remarks)
         VALUES (?, NULL, 'submitted', ?, 'Application submitted')`,
        [appId, userId]
      );
    }

    await notificationService.createNotification(
      {
        userId,
        type: 'application_submitted',
        title: 'Application Received',
        message: `Your application for ${job.title} at ${job.company_name} has been submitted.`,
        link: `/student/applications`,
      },
      conn
    );

    await notificationService.createNotification(
      {
        userId: job.recruiter_user_id,
        type: 'new_applicant',
        title: 'New Job Application',
        message: `A student applied for your job posting: ${job.title}.`,
        link: `/recruiter/jobs/${jobId}/applicants`,
      },
      conn
    );

    return appId;
  });

  // Update applicant rankings for this job asynchronously / immediately
  await recalculateRankingsForJob(jobId);

  const appRows = await db.query('SELECT * FROM applications WHERE id = ?', [applicationId]);
  return appRows[0];
}

async function toggleSaveJob(userId, jobId) {
  const spRows = await db.query('SELECT id FROM student_profiles WHERE user_id = ? LIMIT 1', [userId]);
  if (!spRows.length) throw new AppError('Student profile not found.', 404);
  const studentId = spRows[0].id;

  const jobRows = await db.query('SELECT id FROM jobs WHERE id = ? LIMIT 1', [jobId]);
  if (!jobRows.length) throw new AppError('Job listing not found.', 404);

  const existing = await db.query(
    'SELECT id FROM saved_jobs WHERE student_id = ? AND job_id = ? LIMIT 1',
    [studentId, jobId]
  );

  if (existing.length) {
    await db.query('DELETE FROM saved_jobs WHERE id = ?', [existing[0].id]);
    return { saved: false };
  }

  await db.query('INSERT INTO saved_jobs (student_id, job_id) VALUES (?, ?)', [studentId, jobId]);
  return { saved: true };
}

async function createReport(userId, payload) {
  const result = await db.query(
    `INSERT INTO reports (reporter_user_id, target_type, target_id, reason, description, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    [userId, payload.target_type, payload.target_id, payload.reason, payload.description || null]
  );

  const admins = await db.query("SELECT id FROM users WHERE role = 'admin' AND status = 'active'");
  for (const admin of admins) {
    await notificationService.createNotification({
      userId: admin.id,
      type: 'content_reported',
      title: 'New Content Report',
      message: `A ${payload.target_type} was reported: ${payload.reason}`,
      link: '/admin/reports',
    });
  }

  return { id: result.insertId };
}

async function getRecommendations(userId, includeApplied = false) {
  const spRows = await db.query('SELECT id FROM student_profiles WHERE user_id = ? LIMIT 1', [userId]);
  if (!spRows.length) throw new AppError('Student profile not found.', 404);
  return getRecommendationsForStudent(spRows[0].id, { includeApplied });
}

async function forceRecalculateRecommendations(userId) {
  const spRows = await db.query('SELECT id FROM student_profiles WHERE user_id = ? LIMIT 1', [userId]);
  if (!spRows.length) throw new AppError('Student profile not found.', 404);
  return recalculateForStudent(spRows[0].id, { persist: true, includeApplied: false });
}

module.exports = {
  getPublicLandingData,
  listCategories,
  listSkillsCatalog,
  searchJobs,
  getJobDetail,
  getJobRecommendationBreakdown,
  applyToJob,
  toggleSaveJob,
  createReport,
  getRecommendations,
  forceRecalculateRecommendations,
};