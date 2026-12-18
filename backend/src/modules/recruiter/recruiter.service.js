const db = require('../../config/db');
const { AppError } = require('../../utils/apiResponse');
const { uniqueSlug } = require('../../utils/slugify');
const { sendEmail } = require('../../config/mailer');
const notificationService = require('../notifications/notification.service');
const { invalidateAllRecommendations } = require('../../algorithms/jobRecommendation/recommendationEngine');
const {
  getRankingsForJob,
  recalculateRankingsForJob,
  invalidateRankingsForJob,
} = require('../../algorithms/applicantRanking/rankingEngine');

async function getRecruiterProfile(userId) {
  const rows = await db.query(
    `SELECT rp.*, u.full_name, u.email,
            c.name AS company_name, c.industry AS company_industry, c.website AS company_website,
            c.size_range AS company_size_range, c.founded_year AS company_founded_year,
            c.headquarters AS company_headquarters, c.description AS company_description,
            c.is_verified AS company_verified, c.verification_status AS company_verification_status
     FROM recruiter_profiles rp
     JOIN users u ON u.id = rp.user_id
     LEFT JOIN companies c ON c.id = rp.company_id
     WHERE rp.user_id = ? LIMIT 1`,
    [userId]
  );
  if (!rows.length) {
    throw new AppError('Recruiter profile not found.', 404);
  }
  return rows[0];
}

async function upsertCompanyProfile(userId, payload) {
  const recruiter = await getRecruiterProfile(userId);

  const companyId = await db.withTransaction(async (conn) => {
    let cid = recruiter.company_id;
    if (cid) {
      await conn.execute(
        `UPDATE companies
         SET name = ?, industry = ?, website = ?, size_range = ?, founded_year = ?, headquarters = ?, description = ?
         WHERE id = ?`,
        [
          payload.name,
          payload.industry,
          payload.website || null,
          payload.size_range || null,
          payload.founded_year || null,
          payload.headquarters || null,
          payload.description || null,
          cid,
        ]
      );
    } else {
      const [ins] = await conn.execute(
        `INSERT INTO companies (name, slug, industry, website, size_range, founded_year, headquarters, description, verification_status, is_verified, created_by_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?)`,
        [
          payload.name,
          uniqueSlug(payload.name),
          payload.industry,
          payload.website || null,
          payload.size_range || null,
          payload.founded_year || null,
          payload.headquarters || null,
          payload.description || null,
          userId,
        ]
      );
      cid = ins.insertId;
    }

    await conn.execute(
      `UPDATE recruiter_profiles SET company_id = ?, designation = ?, phone = ?, bio = ? WHERE id = ?`,
      [cid, payload.designation || recruiter.designation, payload.phone || null, payload.bio || null, recruiter.id]
    );
    return cid;
  });

  return getRecruiterProfile(userId).then((profile) => ({ ...profile, company_id: companyId }));
}

async function resolveSkillIds(conn, skillItems = []) {
  const ids = [];
  for (const item of skillItems) {
    if (typeof item === 'number' || /^\d+$/.test(String(item))) {
      ids.push(Number(item));
    } else if (typeof item === 'string' && item.trim()) {
      const name = item.trim();
      const [existing] = await conn.execute('SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1', [name]);
      if (existing.length) {
        ids.push(existing[0].id);
      } else {
        const [ins] = await conn.execute(
          'INSERT INTO skills (name, slug, category, is_active) VALUES (?, ?, ?, 1)',
          [name, uniqueSlug(name), 'other']
        );
        ids.push(ins.insertId);
      }
    }
  }
  return Array.from(new Set(ids));
}

async function createJob(userId, payload) {
  const recruiter = await getRecruiterProfile(userId);
  if (!recruiter.company_id) {
    throw new AppError('Please create or link your company profile before posting a job.', 400);
  }
  if (payload.salary_min && payload.salary_max && Number(payload.salary_min) > Number(payload.salary_max)) {
    throw new AppError('Minimum salary cannot exceed maximum salary.', 400);
  }

  // Check system setting for auto approval, default pending_approval unless draft
  let initialStatus = payload.status === 'draft' ? 'draft' : 'pending_approval';
  if (initialStatus === 'pending_approval') {
    const settingRows = await db.query("SELECT setting_value FROM system_settings WHERE setting_key = 'auto_approve_jobs' LIMIT 1");
    if (settingRows[0]?.setting_value === 'true') {
      initialStatus = 'published';
    }
  }

  const jobId = await db.withTransaction(async (conn) => {
    const [ins] = await conn.execute(
      `INSERT INTO jobs
       (recruiter_id, company_id, category_id, title, slug, description, responsibilities,
        required_education, required_experience_years, job_type, work_mode, location,
        salary_min, salary_max, salary_currency, vacancies, application_deadline, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        recruiter.id,
        recruiter.company_id,
        payload.category_id,
        payload.title,
        uniqueSlug(payload.title),
        payload.description,
        payload.responsibilities || null,
        payload.required_education,
        payload.required_experience_years ?? 0,
        payload.job_type,
        payload.work_mode,
        payload.location,
        payload.salary_min === '' ? null : payload.salary_min ?? null,
        payload.salary_max === '' ? null : payload.salary_max ?? null,
        payload.salary_currency || 'NPR',
        payload.vacancies || 1,
        new Date(payload.application_deadline).toISOString().slice(0, 10),
        initialStatus,
      ]
    );
    const createdJobId = ins.insertId;

    const reqIds = await resolveSkillIds(conn, payload.required_skills);
    const prefIds = (await resolveSkillIds(conn, payload.preferred_skills)).filter((id) => !reqIds.includes(id));

    for (const sid of reqIds) {
      await conn.execute(
        `INSERT INTO job_skills (job_id, skill_id, requirement_type, weight) VALUES (?, ?, 'required', 1.00)`,
        [createdJobId, sid]
      );
    }
    for (const sid of prefIds) {
      await conn.execute(
        `INSERT INTO job_skills (job_id, skill_id, requirement_type, weight) VALUES (?, ?, 'preferred', 0.60)`,
        [createdJobId, sid]
      );
    }

    if (initialStatus === 'pending_approval') {
      const [admins] = await conn.execute("SELECT id FROM users WHERE role = 'admin' AND status = 'active'");
      for (const admin of admins) {
        await notificationService.createNotification(
          {
            userId: admin.id,
            type: 'job_approval_request',
            title: 'Job Pending Approval',
            message: `${recruiter.company_name || recruiter.full_name} posted "${payload.title}" awaiting review.`,
            link: '/admin/jobs',
          },
          conn
        );
      }
    }

    return createdJobId;
  });

  if (initialStatus === 'published') {
    await invalidateAllRecommendations();
  }

  return getRecruiterJobById(userId, jobId);
}

async function listRecruiterJobs(userId) {
  const recruiter = await getRecruiterProfile(userId);
  return db.query(
    `SELECT j.*, jc.name AS category_name, c.name AS company_name,
            (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status != 'withdrawn') AS applicants_count,
            (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'shortlisted') AS shortlisted_count
     FROM jobs j
     JOIN job_categories jc ON jc.id = j.category_id
     JOIN companies c ON c.id = j.company_id
     WHERE j.recruiter_id = ?
     ORDER BY j.created_at DESC`,
    [recruiter.id]
  );
}

async function getRecruiterJobById(userId, jobId) {
  const recruiter = await getRecruiterProfile(userId);
  const rows = await db.query(
    `SELECT j.*, jc.name AS category_name, c.name AS company_name
     FROM jobs j
     JOIN job_categories jc ON jc.id = j.category_id
     JOIN companies c ON c.id = j.company_id
     WHERE j.id = ? AND j.recruiter_id = ? LIMIT 1`,
    [jobId, recruiter.id]
  );
  if (!rows.length) throw new AppError('Job not found or access denied.', 404);

  const skills = await db.query(
    `SELECT s.id, s.name, js.requirement_type
     FROM job_skills js JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ?`,
    [jobId]
  );

  return { ...rows[0], skills };
}

async function updateJob(userId, jobId, payload) {
  const recruiter = await getRecruiterProfile(userId);
  const existing = await db.query('SELECT * FROM jobs WHERE id = ? AND recruiter_id = ? LIMIT 1', [jobId, recruiter.id]);
  if (!existing.length) throw new AppError('Job not found or access denied.', 404);

  if (payload.salary_min && payload.salary_max && Number(payload.salary_min) > Number(payload.salary_max)) {
    throw new AppError('Minimum salary cannot exceed maximum salary.', 400);
  }

  const nextStatus = payload.status || existing[0].status;

  await db.withTransaction(async (conn) => {
    await conn.execute(
      `UPDATE jobs
       SET category_id = ?, title = ?, description = ?, responsibilities = ?,
           required_education = ?, required_experience_years = ?, job_type = ?, work_mode = ?,
           location = ?, salary_min = ?, salary_max = ?, salary_currency = ?, vacancies = ?,
           application_deadline = ?, status = ?
       WHERE id = ? AND recruiter_id = ?`,
      [
        payload.category_id,
        payload.title,
        payload.description,
        payload.responsibilities || null,
        payload.required_education,
        payload.required_experience_years ?? 0,
        payload.job_type,
        payload.work_mode,
        payload.location,
        payload.salary_min === '' ? null : payload.salary_min ?? null,
        payload.salary_max === '' ? null : payload.salary_max ?? null,
        payload.salary_currency || 'NPR',
        payload.vacancies || 1,
        new Date(payload.application_deadline).toISOString().slice(0, 10),
        nextStatus,
        jobId,
        recruiter.id,
      ]
    );

    await conn.execute('DELETE FROM job_skills WHERE job_id = ?', [jobId]);
    const reqIds = await resolveSkillIds(conn, payload.required_skills);
    const prefIds = (await resolveSkillIds(conn, payload.preferred_skills)).filter((id) => !reqIds.includes(id));

    for (const sid of reqIds) {
      await conn.execute(
        `INSERT INTO job_skills (job_id, skill_id, requirement_type, weight) VALUES (?, ?, 'required', 1.00)`,
        [jobId, sid]
      );
    }
    for (const sid of prefIds) {
      await conn.execute(
        `INSERT INTO job_skills (job_id, skill_id, requirement_type, weight) VALUES (?, ?, 'preferred', 0.60)`,
        [jobId, sid]
      );
    }
  });

  await Promise.all([invalidateAllRecommendations(), invalidateRankingsForJob(jobId)]);
  return getRecruiterJobById(userId, jobId);
}

async function getJobApplicants(userId, jobId) {
  await getRecruiterJobById(userId, jobId);
  const rows = await db.query(
    `SELECT a.*, u.id AS user_id, u.full_name, u.email, u.profile_picture,
            sp.headline, sp.city, sp.country, sp.github_url, sp.portfolio_url, sp.linkedin_url,
            r.original_filename AS resume_filename,
            ar.final_score, ar.rank_position, ar.skills_score, ar.education_score,
            ar.experience_score, ar.project_score, ar.certification_score,
            ar.matched_skills_json, ar.missing_skills_json, ar.explanation
     FROM applications a
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     LEFT JOIN resumes r ON r.id = a.resume_id
     LEFT JOIN applicant_rankings ar ON ar.application_id = a.id
     WHERE a.job_id = ? AND a.status != 'withdrawn'
     ORDER BY COALESCE(ar.rank_position, 9999) ASC, a.applied_at DESC`,
    [jobId]
  );

  return rows.map((r) => ({
    ...r,
    matched_skills: typeof r.matched_skills_json === 'string' ? JSON.parse(r.matched_skills_json) : (r.matched_skills_json || []),
    missing_skills: typeof r.missing_skills_json === 'string' ? JSON.parse(r.missing_skills_json) : (r.missing_skills_json || []),
  }));
}

async function getRankedApplicants(userId, jobId) {
  const job = await getRecruiterJobById(userId, jobId);
  const rankings = await getRankingsForJob(jobId);
  return { job, rankings };
}

async function recalculateJobRankings(userId, jobId) {
  const job = await getRecruiterJobById(userId, jobId);
  await recalculateRankingsForJob(jobId);
  const rankings = await getRankingsForJob(jobId);
  return { job, rankings };
}

async function getApplicantDetail(userId, applicationId) {
  const recruiter = await getRecruiterProfile(userId);
  const rows = await db.query(
    `SELECT a.*, j.title AS job_title, j.id AS job_id,
            u.id AS user_id, u.full_name, u.email, u.profile_picture,
            sp.phone, sp.city, sp.country, sp.headline, sp.bio, sp.github_url, sp.portfolio_url, sp.linkedin_url,
            r.id AS resume_id, r.original_filename AS resume_filename, r.uploaded_at AS resume_uploaded_at,
            ar.skills_score, ar.education_score, ar.experience_score, ar.project_score, ar.certification_score,
            ar.final_score, ar.rank_position, ar.matched_skills_json, ar.missing_skills_json, ar.explanation, ar.calculated_at
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     LEFT JOIN resumes r ON r.id = a.resume_id
     LEFT JOIN applicant_rankings ar ON ar.application_id = a.id
     WHERE a.id = ? AND j.recruiter_id = ? LIMIT 1`,
    [applicationId, recruiter.id]
  );
  if (!rows.length) throw new AppError('Applicant record not found or access denied.', 404);
  const app = rows[0];

  const [education, skills, projects, certifications, experiences, history, interviews] = await Promise.all([
    db.query('SELECT * FROM education WHERE student_id = ? ORDER BY start_year DESC', [app.student_id]),
    db.query(
      `SELECT s.name, s.category, ss.proficiency, ss.years_of_experience
       FROM student_skills ss JOIN skills s ON s.id = ss.skill_id
       WHERE ss.student_id = ?`,
      [app.student_id]
    ),
    db.query('SELECT * FROM projects WHERE student_id = ? ORDER BY created_at DESC', [app.student_id]),
    db.query('SELECT * FROM certifications WHERE student_id = ? ORDER BY issue_date DESC', [app.student_id]),
    db.query('SELECT * FROM experiences WHERE student_id = ? ORDER BY start_date DESC', [app.student_id]),
    db.query(
      `SELECT ash.*, u.full_name AS changed_by_name
       FROM application_status_history ash LEFT JOIN users u ON u.id = ash.changed_by_user_id
       WHERE ash.application_id = ? ORDER BY ash.changed_at ASC`,
      [applicationId]
    ),
    db.query('SELECT * FROM interviews WHERE application_id = ? ORDER BY scheduled_at DESC', [applicationId]),
  ]);

  return {
    application: {
      ...app,
      matched_skills: typeof app.matched_skills_json === 'string' ? JSON.parse(app.matched_skills_json) : (app.matched_skills_json || []),
      missing_skills: typeof app.missing_skills_json === 'string' ? JSON.parse(app.missing_skills_json) : (app.missing_skills_json || []),
    },
    education,
    skills,
    projects,
    certifications,
    experiences,
    history,
    interviews,
  };
}

async function updateApplicationStatus(userId, applicationId, { status, remarks = '', recruiter_notes }) {
  const recruiter = await getRecruiterProfile(userId);
  const rows = await db.query(
    `SELECT a.*, j.title AS job_title, c.name AS company_name, sp.user_id AS student_user_id, u.email AS student_email, u.full_name AS student_name
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     WHERE a.id = ? AND j.recruiter_id = ? LIMIT 1`,
    [applicationId, recruiter.id]
  );
  if (!rows.length) throw new AppError('Application not found or access denied.', 404);
  const app = rows[0];

  if (app.status === 'withdrawn') {
    throw new AppError('Cannot update an application that was withdrawn by the student.', 400);
  }
  if (status === app.status) {
    throw new AppError(`Application is already ${status}.`, 409);
  }

  const allowedTransitions = {
    submitted: ['under_review', 'shortlisted', 'rejected'],
    under_review: ['shortlisted', 'rejected'],
    shortlisted: ['interview_scheduled', 'selected', 'rejected'],
    interview_scheduled: ['selected', 'rejected'],
    selected: [],
    rejected: [],
  };
  if (!allowedTransitions[app.status]?.includes(status)) {
    throw new AppError(`Cannot change application status from ${app.status} to ${status}.`, 409);
  }

  if (status === 'interview_scheduled') {
    const interviews = await db.query(
      `SELECT id FROM interviews WHERE application_id = ? AND status = 'scheduled' LIMIT 1`,
      [applicationId]
    );
    if (!interviews.length) {
      throw new AppError('Schedule an interview before setting this status.', 409);
    }
  }

  await db.withTransaction(async (conn) => {
    await conn.execute(
      `UPDATE applications SET status = ?, recruiter_notes = COALESCE(?, recruiter_notes) WHERE id = ?`,
      [status, recruiter_notes !== undefined ? recruiter_notes : null, applicationId]
    );
    await conn.execute(
      `INSERT INTO application_status_history (application_id, previous_status, new_status, changed_by_user_id, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [applicationId, app.status, status, userId, remarks || `Status updated to ${status.replace('_', ' ')}`]
    );
    await notificationService.createNotification(
      {
        userId: app.student_user_id,
        type: 'application_status_updated',
        title: `Application ${status.replace('_', ' ').toUpperCase()}`,
        message: `Your application for ${app.job_title} at ${app.company_name} is now "${status.replace('_', ' ')}".`,
        link: `/student/applications`,
      },
      conn
    );
  });

  await sendEmail({
    to: app.student_email,
    subject: `Application Update: ${app.job_title} - ${app.company_name}`,
    text: `Hello ${app.student_name},\n\nYour application status for ${app.job_title} has been updated to: ${status.replace('_', ' ')}.`,
  });

  return getApplicantDetail(userId, applicationId);
}

async function scheduleInterview(userId, applicationId, payload) {
  const recruiter = await getRecruiterProfile(userId);
  const rows = await db.query(
    `SELECT a.*, j.title AS job_title, c.name AS company_name, sp.user_id AS student_user_id, u.email AS student_email, u.full_name AS student_name
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     WHERE a.id = ? AND j.recruiter_id = ? LIMIT 1`,
    [applicationId, recruiter.id]
  );
  if (!rows.length) throw new AppError('Application not found or access denied.', 404);
  const app = rows[0];

  if (app.status !== 'shortlisted') {
    throw new AppError('Move the application to shortlisted before scheduling an interview.', 409);
  }
  const scheduledTime = new Date(payload.scheduled_at).getTime();
  if (!Number.isFinite(scheduledTime) || scheduledTime <= Date.now()) {
    throw new AppError('Interview time must be in the future.', 422);
  }

  const existingInterviews = await db.query(
    `SELECT scheduled_at, duration_minutes FROM interviews
     WHERE application_id = ? AND status = 'scheduled'`,
    [applicationId]
  );
  const durationMs = (Number(payload.duration_minutes) || 30) * 60 * 1000;
  const proposedEnd = scheduledTime + durationMs;
  const overlaps = existingInterviews.some((item) => {
    const start = new Date(item.scheduled_at).getTime();
    const end = start + (Number(item.duration_minutes) || 30) * 60 * 1000;
    return start < proposedEnd && scheduledTime < end;
  });
  if (overlaps) {
    throw new AppError('An interview is already scheduled during this time.', 409);
  }

  const interviewId = await db.withTransaction(async (conn) => {
    const scheduledFormatted = new Date(payload.scheduled_at).toISOString().slice(0, 19).replace('T', ' ');
    const [ins] = await conn.execute(
      `INSERT INTO interviews
       (application_id, scheduled_by_recruiter_id, interview_type, scheduled_at, duration_minutes, meeting_link_or_location, instructions, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
      [
        applicationId,
        recruiter.id,
        payload.interview_type,
        scheduledFormatted,
        payload.duration_minutes || 30,
        payload.meeting_link_or_location,
        payload.instructions || null,
      ]
    );

    if (app.status !== 'interview_scheduled') {
      await conn.execute(`UPDATE applications SET status = 'interview_scheduled' WHERE id = ?`, [applicationId]);
      await conn.execute(
        `INSERT INTO application_status_history (application_id, previous_status, new_status, changed_by_user_id, remarks)
         VALUES (?, ?, 'interview_scheduled', ?, 'Interview scheduled by recruiter')`,
        [applicationId, app.status, userId]
      );
    }

    await notificationService.createNotification(
      {
        userId: app.student_user_id,
        type: 'interview_invitation',
        title: 'Interview Scheduled',
        message: `You have an ${payload.interview_type} interview for ${app.job_title} at ${app.company_name} on ${new Date(payload.scheduled_at).toLocaleString()}.`,
        link: `/student/applications`,
      },
      conn
    );

    return ins.insertId;
  });

  await sendEmail({
    to: app.student_email,
    subject: `Interview Invitation: ${app.job_title} at ${app.company_name}`,
    text: `Hello ${app.student_name},\n\nAn interview has been scheduled for ${app.job_title}.\nTime: ${payload.scheduled_at}\nLocation/Link: ${payload.meeting_link_or_location}`,
  });

  const interviewRows = await db.query('SELECT * FROM interviews WHERE id = ?', [interviewId]);
  return interviewRows[0];
}

async function listInterviews(userId) {
  const recruiter = await getRecruiterProfile(userId);
  return db.query(
    `SELECT i.*, a.status AS application_status, j.title AS job_title, j.id AS job_id,
            u.full_name AS student_name, u.email AS student_email
     FROM interviews i
     JOIN applications a ON a.id = i.application_id
     JOIN jobs j ON j.id = a.job_id
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     WHERE i.scheduled_by_recruiter_id = ?
     ORDER BY i.scheduled_at DESC`,
    [recruiter.id]
  );
}

async function getRecruiterDashboardAndAnalytics(userId) {
  const recruiter = await getRecruiterProfile(userId);

  const [jobStats, appStats, applicantsPerJob, pipeline, scoreDist, trendRows, recentApps, notificationsData] =
    await Promise.all([
      db.query(
        `SELECT
           COUNT(*) AS totalJobs,
           SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS activeJobs,
           SUM(CASE WHEN status = 'pending_approval' THEN 1 ELSE 0 END) AS pendingApprovalJobs
         FROM jobs WHERE recruiter_id = ?`,
        [recruiter.id]
      ),
      db.query(
        `SELECT
           COUNT(*) AS totalApplicants,
           SUM(CASE WHEN a.status IN ('submitted', 'under_review') THEN 1 ELSE 0 END) AS pendingApplications,
           SUM(CASE WHEN a.status = 'shortlisted' THEN 1 ELSE 0 END) AS shortlistedCandidates,
           SUM(CASE WHEN a.status = 'interview_scheduled' THEN 1 ELSE 0 END) AS interviewCandidates,
           SUM(CASE WHEN a.status = 'selected' THEN 1 ELSE 0 END) AS selectedCandidates
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE j.recruiter_id = ? AND a.status != 'withdrawn'`,
        [recruiter.id]
      ),
      db.query(
        `SELECT j.id, j.title, COUNT(a.id) AS applicants,
                SUM(CASE WHEN a.status = 'shortlisted' THEN 1 ELSE 0 END) AS shortlisted
         FROM jobs j
         LEFT JOIN applications a ON a.job_id = j.id AND a.status != 'withdrawn'
         WHERE j.recruiter_id = ?
         GROUP BY j.id
         ORDER BY applicants DESC
         LIMIT 8`,
        [recruiter.id]
      ),
      db.query(
        `SELECT a.status, COUNT(*) AS count
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE j.recruiter_id = ? AND a.status != 'withdrawn'
         GROUP BY a.status`,
        [recruiter.id]
      ),
      db.query(
        `SELECT
           CASE
             WHEN ar.final_score >= 80 THEN '80-100%'
             WHEN ar.final_score >= 60 THEN '60-79%'
             WHEN ar.final_score >= 40 THEN '40-59%'
             ELSE '0-39%'
           END AS bucket,
           COUNT(*) AS count
         FROM applicant_rankings ar
         JOIN jobs j ON j.id = ar.job_id
         WHERE j.recruiter_id = ?
         GROUP BY bucket`,
        [recruiter.id]
      ),
      db.query(
        `SELECT DATE_FORMAT(a.applied_at, '%Y-%m-%d') AS day, COUNT(*) AS count
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE j.recruiter_id = ? AND a.applied_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY day
         ORDER BY day ASC`,
        [recruiter.id]
      ),
      db.query(
        `SELECT a.id, a.status, a.applied_at, j.id AS job_id, j.title AS job_title,
                u.full_name AS student_name, ar.final_score
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN student_profiles sp ON sp.id = a.student_id
         JOIN users u ON u.id = sp.user_id
         LEFT JOIN applicant_rankings ar ON ar.application_id = a.id
         WHERE j.recruiter_id = ? AND a.status != 'withdrawn'
         ORDER BY a.applied_at DESC
         LIMIT 6`,
        [recruiter.id]
      ),
      notificationService.getUserNotifications(userId, { limit: 5 }),
    ]);

  const aStats = appStats[0] || {};
  const totalApplicants = Number(aStats.totalApplicants || 0);
  const shortlistedPlus = Number(aStats.shortlistedCandidates || 0) + Number(aStats.interviewCandidates || 0) + Number(aStats.selectedCandidates || 0);
  const shortlistingRate = totalApplicants > 0 ? Math.round((shortlistedPlus / totalApplicants) * 100) : 0;

  return {
    recruiter,
    stats: {
      totalJobs: Number(jobStats[0]?.totalJobs || 0),
      activeJobs: Number(jobStats[0]?.activeJobs || 0),
      pendingApprovalJobs: Number(jobStats[0]?.pendingApprovalJobs || 0),
      totalApplicants,
      pendingApplications: Number(aStats.pendingApplications || 0),
      shortlistedCandidates: Number(aStats.shortlistedCandidates || 0),
      interviewCandidates: Number(aStats.interviewCandidates || 0),
      selectedCandidates: Number(aStats.selectedCandidates || 0),
      shortlistingRate,
    },
    charts: {
      applicantsPerJob: applicantsPerJob.map((r) => ({ ...r, applicants: Number(r.applicants), shortlisted: Number(r.shortlisted) })),
      pipeline: pipeline.map((r) => ({ status: r.status, count: Number(r.count) })),
      scoreDistribution: scoreDist.map((r) => ({ bucket: r.bucket, count: Number(r.count) })),
      applicationTrends: trendRows.map((r) => ({ day: r.day, count: Number(r.count) })),
    },
    recentApplications: recentApps,
    recentNotifications: notificationsData.notifications,
  };
}

module.exports = {
  getRecruiterProfile,
  upsertCompanyProfile,
  createJob,
  listRecruiterJobs,
  getRecruiterJobById,
  updateJob,
  getJobApplicants,
  getRankedApplicants,
  recalculateJobRankings,
  getApplicantDetail,
  updateApplicationStatus,
  scheduleInterview,
  listInterviews,
  getRecruiterDashboardAndAnalytics,
};
