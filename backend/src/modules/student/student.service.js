const fs = require('fs');
const path = require('path');
const db = require('../../config/db');
const { AppError } = require('../../utils/apiResponse');
const { uniqueSlug } = require('../../utils/slugify');
const { recalculateStudentCompletion } = require('../../services/profileCompletion.service');
const { getRecommendationsForStudent } = require('../../algorithms/jobRecommendation/recommendationEngine');
const notificationService = require('../notifications/notification.service');

async function getStudentProfileByUserId(userId) {
  const rows = await db.query(
    `SELECT sp.*, u.full_name, u.email, u.profile_picture, u.status AS user_status
     FROM student_profiles sp
     JOIN users u ON u.id = sp.user_id
     WHERE sp.user_id = ? LIMIT 1`,
    [userId]
  );
  if (!rows.length) {
    throw new AppError('Student profile not found.', 404);
  }
  return rows[0];
}

async function getFullProfile(userId) {
  const profile = await getStudentProfileByUserId(userId);
  const studentId = profile.id;

  const [education, skills, projects, certifications, experiences, resumes] = await Promise.all([
    db.query('SELECT * FROM education WHERE student_id = ? ORDER BY start_year DESC', [studentId]),
    db.query(
      `SELECT ss.id, ss.skill_id, s.name, s.category, ss.proficiency, ss.years_of_experience
       FROM student_skills ss
       JOIN skills s ON s.id = ss.skill_id
       WHERE ss.student_id = ?
       ORDER BY s.name ASC`,
      [studentId]
    ),
    db.query('SELECT * FROM projects WHERE student_id = ? ORDER BY created_at DESC', [studentId]),
    db.query('SELECT * FROM certifications WHERE student_id = ? ORDER BY issue_date DESC, created_at DESC', [studentId]),
    db.query('SELECT * FROM experiences WHERE student_id = ? ORDER BY start_date DESC', [studentId]),
    db.query('SELECT * FROM resumes WHERE student_id = ? ORDER BY is_primary DESC, uploaded_at DESC', [studentId]),
  ]);

  const completion = await recalculateStudentCompletion(studentId);

  return {
    profile: {
      ...profile,
      profile_completion_percentage: completion.percentage,
      current_wizard_step: completion.current_wizard_step,
      is_profile_completed: completion.is_profile_completed,
    },
    completion,
    education,
    skills,
    projects,
    certifications,
    experiences,
    resumes,
  };
}

async function updateProfile(userId, payload) {
  const profile = await getStudentProfileByUserId(userId);

  if (payload.full_name) {
    await db.query('UPDATE users SET full_name = ? WHERE id = ?', [payload.full_name, userId]);
  }

  const fields = [
    'phone', 'date_of_birth', 'gender', 'address', 'city', 'state', 'country',
    'headline', 'bio', 'portfolio_url', 'github_url', 'linkedin_url',
    'preferred_job_type', 'preferred_work_mode', 'preferred_location', 'preferred_categories', 'availability_date',
  ];

  const updates = [];
  const values = [];
  for (const field of fields) {
    if (payload[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(payload[field] === '' ? null : payload[field]);
    }
  }

  if (updates.length > 0) {
    values.push(profile.id);
    await db.query(`UPDATE student_profiles SET ${updates.join(', ')} WHERE id = ?`, values);
  }

  const completion = await recalculateStudentCompletion(profile.id);
  return getFullProfile(userId).then((data) => ({ ...data, completion }));
}

async function updateProfilePicture(userId, file) {
  if (!file) throw new AppError('No image file provided.', 400);
  const relativePath = `/uploads/profiles/${file.filename}`;
  await db.query('UPDATE users SET profile_picture = ? WHERE id = ?', [relativePath, userId]);
  return { profile_picture: relativePath };
}

async function completeWizard(userId) {
  const profile = await getStudentProfileByUserId(userId);
  const completion = await recalculateStudentCompletion(profile.id, { completeWizard: true });
  if (!completion.is_profile_completed) {
    throw new AppError(
      'Please complete Personal Info, Education, Skills, and Resume upload before finishing your profile.',
      400
    );
  }
  return completion;
}

// --- Education ---
async function listEducation(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return db.query('SELECT * FROM education WHERE student_id = ? ORDER BY start_year DESC', [profile.id]);
}

async function addEducation(userId, payload) {
  const profile = await getStudentProfileByUserId(userId);
  const duplicate = await db.query(
    `SELECT id FROM education
     WHERE student_id = ? AND LOWER(degree_title) = LOWER(?) AND LOWER(institution) = LOWER(?) AND start_year = ?
     LIMIT 1`,
    [profile.id, payload.degree_title, payload.institution, payload.start_year]
  );
  if (duplicate.length) {
    throw new AppError('This education record already exists in your profile.', 409);
  }

  const result = await db.query(
    `INSERT INTO education
     (student_id, degree_level, degree_title, field_of_study, institution, start_year, end_year, is_current, gpa, max_gpa, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      profile.id,
      payload.degree_level,
      payload.degree_title,
      payload.field_of_study,
      payload.institution,
      payload.start_year,
      payload.end_year === '' ? null : payload.end_year || null,
      payload.is_current ? 1 : 0,
      payload.gpa === '' ? null : payload.gpa ?? null,
      payload.max_gpa === '' ? 4.0 : payload.max_gpa ?? 4.0,
      payload.description || null,
    ]
  );

  const completion = await recalculateStudentCompletion(profile.id);
  const rows = await db.query('SELECT * FROM education WHERE id = ?', [result.insertId]);
  return { record: rows[0], completion };
}

async function updateEducation(userId, eduId, payload) {
  const profile = await getStudentProfileByUserId(userId);
  const result = await db.query(
    `UPDATE education
     SET degree_level = ?, degree_title = ?, field_of_study = ?, institution = ?,
         start_year = ?, end_year = ?, is_current = ?, gpa = ?, max_gpa = ?, description = ?
     WHERE id = ? AND student_id = ?`,
    [
      payload.degree_level,
      payload.degree_title,
      payload.field_of_study,
      payload.institution,
      payload.start_year,
      payload.end_year === '' ? null : payload.end_year || null,
      payload.is_current ? 1 : 0,
      payload.gpa === '' ? null : payload.gpa ?? null,
      payload.max_gpa === '' ? 4.0 : payload.max_gpa ?? 4.0,
      payload.description || null,
      eduId,
      profile.id,
    ]
  );
  if (result.affectedRows === 0) throw new AppError('Education record not found.', 404);
  const completion = await recalculateStudentCompletion(profile.id);
  const rows = await db.query('SELECT * FROM education WHERE id = ?', [eduId]);
  return { record: rows[0], completion };
}

async function deleteEducation(userId, eduId) {
  const profile = await getStudentProfileByUserId(userId);
  const result = await db.query('DELETE FROM education WHERE id = ? AND student_id = ?', [eduId, profile.id]);
  if (result.affectedRows === 0) throw new AppError('Education record not found.', 404);
  const completion = await recalculateStudentCompletion(profile.id);
  return { completion };
}

// --- Skills ---
async function listSkills(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return db.query(
    `SELECT ss.id, ss.skill_id, s.name, s.category, ss.proficiency, ss.years_of_experience
     FROM student_skills ss
     JOIN skills s ON s.id = ss.skill_id
     WHERE ss.student_id = ?
     ORDER BY s.name ASC`,
    [profile.id]
  );
}

async function addSkill(userId, payload) {
  const profile = await getStudentProfileByUserId(userId);
  let skillId = payload.skill_id;

  if (!skillId && payload.skill_name) {
    const existing = await db.query('SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1', [payload.skill_name]);
    if (existing.length) {
      skillId = existing[0].id;
    } else {
      const ins = await db.query(
        'INSERT INTO skills (name, slug, category, is_active) VALUES (?, ?, ?, 1)',
        [payload.skill_name.trim(), uniqueSlug(payload.skill_name), 'other']
      );
      skillId = ins.insertId;
    }
  }

  const duplicate = await db.query(
    'SELECT id FROM student_skills WHERE student_id = ? AND skill_id = ? LIMIT 1',
    [profile.id, skillId]
  );
  if (duplicate.length) {
    throw new AppError('This skill is already added to your profile.', 409);
  }

  const result = await db.query(
    `INSERT INTO student_skills (student_id, skill_id, proficiency, years_of_experience)
     VALUES (?, ?, ?, ?)`,
    [profile.id, skillId, payload.proficiency || 'intermediate', payload.years_of_experience ?? 0.5]
  );

  const completion = await recalculateStudentCompletion(profile.id);
  const rows = await db.query(
    `SELECT ss.id, ss.skill_id, s.name, s.category, ss.proficiency, ss.years_of_experience
     FROM student_skills ss JOIN skills s ON s.id = ss.skill_id WHERE ss.id = ?`,
    [result.insertId]
  );
  return { record: rows[0], completion };
}

async function removeSkill(userId, studentSkillId) {
  const profile = await getStudentProfileByUserId(userId);
  const result = await db.query(
    'DELETE FROM student_skills WHERE id = ? AND student_id = ?',
    [studentSkillId, profile.id]
  );
  if (result.affectedRows === 0) throw new AppError('Skill entry not found.', 404);
  const completion = await recalculateStudentCompletion(profile.id);
  return { completion };
}

// --- Projects ---
async function listProjects(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return db.query('SELECT * FROM projects WHERE student_id = ? ORDER BY created_at DESC', [profile.id]);
}

async function addProject(userId, payload) {
  const profile = await getStudentProfileByUserId(userId);
  const dup = await db.query(
    'SELECT id FROM projects WHERE student_id = ? AND LOWER(title) = LOWER(?) LIMIT 1',
    [profile.id, payload.title]
  );
  if (dup.length) throw new AppError('A project with this title already exists in your profile.', 409);

  const result = await db.query(
    `INSERT INTO projects
     (student_id, title, role, description, technologies_used, project_url, repo_url, start_date, end_date, is_ongoing)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      profile.id,
      payload.title,
      payload.role || null,
      payload.description,
      payload.technologies_used,
      payload.project_url || null,
      payload.repo_url || null,
      payload.start_date || null,
      payload.end_date || null,
      payload.is_ongoing ? 1 : 0,
    ]
  );
  const completion = await recalculateStudentCompletion(profile.id);
  const rows = await db.query('SELECT * FROM projects WHERE id = ?', [result.insertId]);
  return { record: rows[0], completion };
}

async function updateProject(userId, projectId, payload) {
  const profile = await getStudentProfileByUserId(userId);
  const result = await db.query(
    `UPDATE projects
     SET title = ?, role = ?, description = ?, technologies_used = ?, project_url = ?, repo_url = ?,
         start_date = ?, end_date = ?, is_ongoing = ?
     WHERE id = ? AND student_id = ?`,
    [
      payload.title,
      payload.role || null,
      payload.description,
      payload.technologies_used,
      payload.project_url || null,
      payload.repo_url || null,
      payload.start_date || null,
      payload.end_date || null,
      payload.is_ongoing ? 1 : 0,
      projectId,
      profile.id,
    ]
  );
  if (result.affectedRows === 0) throw new AppError('Project not found.', 404);
  const completion = await recalculateStudentCompletion(profile.id);
  const rows = await db.query('SELECT * FROM projects WHERE id = ?', [projectId]);
  return { record: rows[0], completion };
}

async function deleteProject(userId, projectId) {
  const profile = await getStudentProfileByUserId(userId);
  const result = await db.query('DELETE FROM projects WHERE id = ? AND student_id = ?', [projectId, profile.id]);
  if (result.affectedRows === 0) throw new AppError('Project not found.', 404);
  const completion = await recalculateStudentCompletion(profile.id);
  return { completion };
}

// --- Certifications ---
async function listCertifications(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return db.query('SELECT * FROM certifications WHERE student_id = ? ORDER BY issue_date DESC', [profile.id]);
}

async function addCertification(userId, payload) {
  const profile = await getStudentProfileByUserId(userId);
  const dup = await db.query(
    'SELECT id FROM certifications WHERE student_id = ? AND LOWER(name) = LOWER(?) AND LOWER(issuing_organization) = LOWER(?) LIMIT 1',
    [profile.id, payload.name, payload.issuing_organization]
  );
  if (dup.length) throw new AppError('This certification already exists in your profile.', 409);

  const result = await db.query(
    `INSERT INTO certifications
     (student_id, name, issuing_organization, issue_date, expiry_date, credential_id, credential_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      profile.id,
      payload.name,
      payload.issuing_organization,
      payload.issue_date || null,
      payload.expiry_date || null,
      payload.credential_id || null,
      payload.credential_url || null,
    ]
  );
  const completion = await recalculateStudentCompletion(profile.id);
  const rows = await db.query('SELECT * FROM certifications WHERE id = ?', [result.insertId]);
  return { record: rows[0], completion };
}

async function deleteCertification(userId, certId) {
  const profile = await getStudentProfileByUserId(userId);
  const result = await db.query('DELETE FROM certifications WHERE id = ? AND student_id = ?', [certId, profile.id]);
  if (result.affectedRows === 0) throw new AppError('Certification not found.', 404);
  const completion = await recalculateStudentCompletion(profile.id);
  return { completion };
}

// --- Experience ---
async function listExperiences(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return db.query('SELECT * FROM experiences WHERE student_id = ? ORDER BY start_date DESC', [profile.id]);
}

async function addExperience(userId, payload) {
  const profile = await getStudentProfileByUserId(userId);
  const dup = await db.query(
    'SELECT id FROM experiences WHERE student_id = ? AND LOWER(job_title) = LOWER(?) AND LOWER(company_name) = LOWER(?) AND start_date = ? LIMIT 1',
    [profile.id, payload.job_title, payload.company_name, payload.start_date]
  );
  if (dup.length) throw new AppError('This experience record already exists.', 409);

  const result = await db.query(
    `INSERT INTO experiences
     (student_id, job_title, company_name, employment_type, location, start_date, end_date, is_current, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      profile.id,
      payload.job_title,
      payload.company_name,
      payload.employment_type || 'internship',
      payload.location || null,
      payload.start_date,
      payload.end_date || null,
      payload.is_current ? 1 : 0,
      payload.description || null,
    ]
  );
  const completion = await recalculateStudentCompletion(profile.id, { markStepVisited: 6 });
  const rows = await db.query('SELECT * FROM experiences WHERE id = ?', [result.insertId]);
  return { record: rows[0], completion };
}

async function deleteExperience(userId, expId) {
  const profile = await getStudentProfileByUserId(userId);
  const result = await db.query('DELETE FROM experiences WHERE id = ? AND student_id = ?', [expId, profile.id]);
  if (result.affectedRows === 0) throw new AppError('Experience record not found.', 404);
  const completion = await recalculateStudentCompletion(profile.id);
  return { completion };
}

async function skipExperienceStep(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return recalculateStudentCompletion(profile.id, { markStepVisited: 5 });
}

// --- Resumes ---
async function listResumes(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return db.query('SELECT * FROM resumes WHERE student_id = ? ORDER BY is_primary DESC, uploaded_at DESC', [profile.id]);
}

async function uploadResume(userId, file) {
  if (!file) throw new AppError('Please attach a PDF resume file.', 400);
  const profile = await getStudentProfileByUserId(userId);

  await db.query('UPDATE resumes SET is_primary = 0 WHERE student_id = ?', [profile.id]);
  const result = await db.query(
    `INSERT INTO resumes (student_id, original_filename, stored_filename, file_path, mime_type, file_size_bytes, is_primary)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [
      profile.id,
      file.originalname,
      file.filename,
      `/uploads/resumes/${file.filename}`,
      file.mimetype,
      file.size,
    ]
  );

  const completion = await recalculateStudentCompletion(profile.id);
  const rows = await db.query('SELECT * FROM resumes WHERE id = ?', [result.insertId]);
  return { record: rows[0], completion };
}

async function setPrimaryResume(userId, resumeId) {
  const profile = await getStudentProfileByUserId(userId);
  const existing = await db.query('SELECT id FROM resumes WHERE id = ? AND student_id = ?', [resumeId, profile.id]);
  if (!existing.length) throw new AppError('Resume not found.', 404);
  await db.query('UPDATE resumes SET is_primary = 0 WHERE student_id = ?', [profile.id]);
  await db.query('UPDATE resumes SET is_primary = 1 WHERE id = ?', [resumeId]);
  return true;
}

async function deleteResume(userId, resumeId) {
  const profile = await getStudentProfileByUserId(userId);
  const rows = await db.query('SELECT * FROM resumes WHERE id = ? AND student_id = ?', [resumeId, profile.id]);
  if (!rows.length) throw new AppError('Resume not found.', 404);

  const resume = rows[0];
  await db.query('DELETE FROM resumes WHERE id = ?', [resumeId]);

  const absPath = path.resolve(__dirname, '../../../uploads/resumes', resume.stored_filename);
  if (fs.existsSync(absPath)) {
    fs.unlinkSync(absPath);
  }

  const remaining = await db.query('SELECT id FROM resumes WHERE student_id = ? ORDER BY uploaded_at DESC LIMIT 1', [profile.id]);
  if (remaining.length) {
    await db.query('UPDATE resumes SET is_primary = 1 WHERE id = ?', [remaining[0].id]);
  }
  const completion = await recalculateStudentCompletion(profile.id);
  return { completion };
}

// --- Applications & Saved Jobs ---
async function listApplications(userId) {
  const profile = await getStudentProfileByUserId(userId);
  const apps = await db.query(
    `SELECT a.*, j.title AS job_title, j.slug AS job_slug, j.job_type, j.work_mode, j.location,
            j.salary_min, j.salary_max, j.salary_currency, j.application_deadline,
            c.name AS company_name, c.logo_path AS company_logo,
            r.original_filename AS resume_filename,
            jr.final_score AS match_score,
            i.id AS interview_id, i.interview_type, i.scheduled_at AS interview_scheduled_at,
            i.meeting_link_or_location, i.status AS interview_status
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     LEFT JOIN resumes r ON r.id = a.resume_id
     LEFT JOIN job_recommendations jr ON jr.student_id = a.student_id AND jr.job_id = a.job_id
     LEFT JOIN interviews i ON i.application_id = a.id
     WHERE a.student_id = ?
     ORDER BY a.applied_at DESC`,
    [profile.id]
  );
  return apps;
}

async function getApplicationDetail(userId, applicationId) {
  const profile = await getStudentProfileByUserId(userId);
  const rows = await db.query(
    `SELECT a.*, j.title AS job_title, j.description AS job_description, j.job_type, j.work_mode, j.location,
            c.name AS company_name, c.website AS company_website,
            r.original_filename AS resume_filename
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     LEFT JOIN resumes r ON r.id = a.resume_id
     WHERE a.id = ? AND a.student_id = ? LIMIT 1`,
    [applicationId, profile.id]
  );
  if (!rows.length) throw new AppError('Application not found.', 404);

  const [history, interviews] = await Promise.all([
    db.query(
      `SELECT ash.*, u.full_name AS changed_by_name
       FROM application_status_history ash
       LEFT JOIN users u ON u.id = ash.changed_by_user_id
       WHERE ash.application_id = ?
       ORDER BY ash.changed_at ASC`,
      [applicationId]
    ),
    db.query('SELECT * FROM interviews WHERE application_id = ? ORDER BY scheduled_at DESC', [applicationId]),
  ]);

  return { application: rows[0], history, interviews };
}

async function withdrawApplication(userId, applicationId) {
  const profile = await getStudentProfileByUserId(userId);
  const rows = await db.query(
    `SELECT a.*, j.title AS job_title, rp.user_id AS recruiter_user_id
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
     WHERE a.id = ? AND a.student_id = ? LIMIT 1`,
    [applicationId, profile.id]
  );
  if (!rows.length) throw new AppError('Application not found.', 404);
  const app = rows[0];

  if (['selected', 'rejected', 'withdrawn'].includes(app.status)) {
    throw new AppError(`Cannot withdraw an application with status "${app.status}".`, 400);
  }

  await db.withTransaction(async (conn) => {
    await conn.execute(`UPDATE applications SET status = 'withdrawn' WHERE id = ?`, [applicationId]);
    await conn.execute(
      `INSERT INTO application_status_history (application_id, previous_status, new_status, changed_by_user_id, remarks)
       VALUES (?, ?, 'withdrawn', ?, 'Withdrawn by student')`,
      [applicationId, app.status, userId]
    );
    await notificationService.createNotification(
      {
        userId: app.recruiter_user_id,
        type: 'application_withdrawn',
        title: 'Application Withdrawn',
        message: `A candidate withdrew their application for ${app.job_title}.`,
        link: `/recruiter/jobs/${app.job_id}/applicants`,
      },
      conn
    );
  });

  return true;
}

async function listSavedJobs(userId) {
  const profile = await getStudentProfileByUserId(userId);
  return db.query(
    `SELECT sj.id AS saved_id, sj.created_at AS saved_at,
            j.*, c.name AS company_name, c.logo_path AS company_logo, jc.name AS category_name,
            jr.final_score AS match_score
     FROM saved_jobs sj
     JOIN jobs j ON j.id = sj.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN job_categories jc ON jc.id = j.category_id
     LEFT JOIN job_recommendations jr ON jr.student_id = sj.student_id AND jr.job_id = sj.job_id
     WHERE sj.student_id = ?
     ORDER BY sj.created_at DESC`,
    [profile.id]
  );
}

async function getStudentDashboard(userId) {
  const profile = await getStudentProfileByUserId(userId);
  const completion = await recalculateStudentCompletion(profile.id);

  const [appStats, savedCountRows, recommendations, recentJobs, notificationsData, skillCategories] = await Promise.all([
    db.query(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status IN ('submitted', 'under_review') THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'shortlisted' THEN 1 ELSE 0 END) AS shortlisted,
         SUM(CASE WHEN status = 'interview_scheduled' THEN 1 ELSE 0 END) AS interviews,
         SUM(CASE WHEN status = 'selected' THEN 1 ELSE 0 END) AS selected,
         SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
       FROM applications WHERE student_id = ? AND status != 'withdrawn'`,
      [profile.id]
    ),
    db.query('SELECT COUNT(*) AS cnt FROM saved_jobs WHERE student_id = ?', [profile.id]),
    getRecommendationsForStudent(profile.id, { includeApplied: false }),
    db.query(
      `SELECT j.id, j.title, j.job_type, j.work_mode, j.location, j.salary_min, j.salary_max, j.salary_currency,
              j.application_deadline, j.created_at, c.name AS company_name, jc.name AS category_name
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       JOIN job_categories jc ON jc.id = j.category_id
       WHERE j.status = 'published' AND j.application_deadline >= CURDATE()
       ORDER BY j.created_at DESC LIMIT 5`
    ),
    notificationService.getUserNotifications(userId, { limit: 5 }),
    db.query(
      `SELECT s.category, COUNT(*) AS count
       FROM student_skills ss
       JOIN skills s ON s.id = ss.skill_id
       WHERE ss.student_id = ?
       GROUP BY s.category`,
      [profile.id]
    ),
  ]);

  const stats = appStats[0] || {};
  const statusChart = [
    { name: 'Pending', count: Number(stats.pending || 0) },
    { name: 'Shortlisted', count: Number(stats.shortlisted || 0) },
    { name: 'Interviews', count: Number(stats.interviews || 0) },
    { name: 'Selected', count: Number(stats.selected || 0) },
    { name: 'Rejected', count: Number(stats.rejected || 0) },
  ];

  // Skill demand insight: top missing skills across student's recommended jobs
  const missingFreq = new Map();
  for (const rec of recommendations.slice(0, 15)) {
    for (const ms of rec.missingSkills || []) {
      missingFreq.set(ms, (missingFreq.get(ms) || 0) + 1);
    }
  }
  const topMissingSkills = Array.from(missingFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([skill, demandCount]) => ({ skill, demandCount }));

  return {
    profile: { ...profile, profile_completion_percentage: completion.percentage },
    completion,
    stats: {
      totalApplications: Number(stats.total || 0),
      pendingApplications: Number(stats.pending || 0),
      shortlistedApplications: Number(stats.shortlisted || 0),
      interviewInvitations: Number(stats.interviews || 0),
      savedJobs: Number(savedCountRows[0]?.cnt || 0),
    },
    recommendedJobs: recommendations.slice(0, 5),
    recentJobs,
    recentNotifications: notificationsData.notifications,
    unreadNotifications: notificationsData.unreadCount,
    statusChart,
    skillDistribution: skillCategories.map((c) => ({ category: c.category, count: Number(c.count) })),
    topMissingSkills,
  };
}

module.exports = {
  getStudentProfileByUserId,
  getFullProfile,
  updateProfile,
  updateProfilePicture,
  completeWizard,
  listEducation,
  addEducation,
  updateEducation,
  deleteEducation,
  listSkills,
  addSkill,
  removeSkill,
  listProjects,
  addProject,
  updateProject,
  deleteProject,
  listCertifications,
  addCertification,
  deleteCertification,
  listExperiences,
  addExperience,
  deleteExperience,
  skipExperienceStep,
  listResumes,
  uploadResume,
  setPrimaryResume,
  deleteResume,
  listApplications,
  getApplicationDetail,
  withdrawApplication,
  listSavedJobs,
  getStudentDashboard,
};
