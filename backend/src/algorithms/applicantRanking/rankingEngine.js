const db = require('../../config/db');
const {
  calculateSkillsScore,
  calculateEducationScore,
  calculateExperienceScore,
  calculateProjectScore,
  calculateCertificationScore,
} = require('./scoring');

const ALGORITHM_VERSION = 'weighted-rank-v1.0';

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

/**
 * Pure algorithmic function: ranks an array of applicants for a single job.
 * Weights: Skills 40%, Education 20%, Experience 15%, Projects 15%, Certifications 10%.
 * Never uses sensitive personal attributes (age, gender, address).
 */
function rankApplicantsForJob(job, applicants = []) {
  if (!applicants.length) return [];

  const scored = applicants.map((applicant) => {
    const { score: skillsScore, matchedSkills, missingSkills } = calculateSkillsScore(
      applicant.skills,
      job.skills || []
    );
    const educationScore = calculateEducationScore(applicant.education, job.required_education);
    const experienceScore = calculateExperienceScore(applicant.experiences, job);
    const projectScore = calculateProjectScore(applicant.projects, applicant.profile, job);
    const certificationScore = calculateCertificationScore(applicant.certifications, job);

    const finalScore = round2(
      0.40 * skillsScore +
      0.20 * educationScore +
      0.15 * experienceScore +
      0.15 * projectScore +
      0.10 * certificationScore
    );

    const explanationParts = [
      `Skills ${skillsScore}% (${matchedSkills.length} matched${missingSkills.length ? `, ${missingSkills.length} missing` : ''})`,
      `Education ${educationScore}%`,
      `Experience ${experienceScore}%`,
      `Projects ${projectScore}%`,
      `Certifications ${certificationScore}%`,
    ];

    return {
      applicationId: applicant.applicationId,
      studentId: applicant.studentId,
      appliedAt: applicant.appliedAt,
      skillsScore,
      educationScore,
      experienceScore,
      projectScore,
      certificationScore,
      finalScore,
      matchedSkills,
      missingSkills,
      explanation: explanationParts.join(' | '),
      algorithmVersion: ALGORITHM_VERSION,
    };
  });

  // Deterministic sort with multi-level tie-breaker
  scored.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    if (b.skillsScore !== a.skillsScore) return b.skillsScore - a.skillsScore;
    if (b.experienceScore !== a.experienceScore) return b.experienceScore - a.experienceScore;
    if (b.projectScore !== a.projectScore) return b.projectScore - a.projectScore;
    const timeA = a.appliedAt ? new Date(a.appliedAt).getTime() : 0;
    const timeB = b.appliedAt ? new Date(b.appliedAt).getTime() : 0;
    if (timeA !== timeB) return timeA - timeB;
    return a.applicationId - b.applicationId;
  });

  return scored.map((item, idx) => ({
    ...item,
    rankPosition: idx + 1,
  }));
}

async function recalculateRankingsForJob(jobId) {
  const jobRows = await db.query(
    `SELECT j.*, jc.name AS category_name
     FROM jobs j
     JOIN job_categories jc ON jc.id = j.category_id
     WHERE j.id = ? LIMIT 1`,
    [jobId]
  );
  if (!jobRows.length) return [];

  const jobSkills = await db.query(
    `SELECT s.id, s.name, js.requirement_type, js.weight
     FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ?`,
    [jobId]
  );
  const job = { ...jobRows[0], skills: jobSkills };

  const applications = await db.query(
    `SELECT a.id AS application_id, a.student_id, a.applied_at, a.status,
            sp.github_url, sp.portfolio_url, sp.linkedin_url
     FROM applications a
     JOIN student_profiles sp ON sp.id = a.student_id
     WHERE a.job_id = ? AND a.status != 'withdrawn'`,
    [jobId]
  );

  if (!applications.length) {
    await db.query('DELETE FROM applicant_rankings WHERE job_id = ?', [jobId]);
    return [];
  }

  const studentIds = applications.map((a) => a.student_id);
  const placeholders = studentIds.map(() => '?').join(',');

  const [skillsRows, eduRows, expRows, projRows, certRows] = await Promise.all([
    db.query(
      `SELECT ss.student_id, s.name, ss.proficiency
       FROM student_skills ss JOIN skills s ON s.id = ss.skill_id
       WHERE ss.student_id IN (${placeholders})`,
      studentIds
    ),
    db.query(`SELECT * FROM education WHERE student_id IN (${placeholders})`, studentIds),
    db.query(`SELECT * FROM experiences WHERE student_id IN (${placeholders})`, studentIds),
    db.query(`SELECT * FROM projects WHERE student_id IN (${placeholders})`, studentIds),
    db.query(`SELECT * FROM certifications WHERE student_id IN (${placeholders})`, studentIds),
  ]);

  const groupByStudent = (rows) => {
    const map = new Map();
    for (const r of rows) {
      if (!map.has(r.student_id)) map.set(r.student_id, []);
      map.get(r.student_id).push(r);
    }
    return map;
  };

  const skillsByStudent = groupByStudent(skillsRows);
  const eduByStudent = groupByStudent(eduRows);
  const expByStudent = groupByStudent(expRows);
  const projByStudent = groupByStudent(projRows);
  const certByStudent = groupByStudent(certRows);

  const applicantInputs = applications.map((app) => ({
    applicationId: app.application_id,
    studentId: app.student_id,
    appliedAt: app.applied_at,
    profile: {
      github_url: app.github_url,
      portfolio_url: app.portfolio_url,
      linkedin_url: app.linkedin_url,
    },
    skills: skillsByStudent.get(app.student_id) || [],
    education: eduByStudent.get(app.student_id) || [],
    experiences: expByStudent.get(app.student_id) || [],
    projects: projByStudent.get(app.student_id) || [],
    certifications: certByStudent.get(app.student_id) || [],
  }));

  const ranked = rankApplicantsForJob(job, applicantInputs);

  await db.query('DELETE FROM applicant_rankings WHERE job_id = ?', [jobId]);
  for (const r of ranked) {
    await db.query(
      `INSERT INTO applicant_rankings
       (job_id, application_id, student_id, skills_score, education_score, experience_score,
        project_score, certification_score, final_score, rank_position,
        matched_skills_json, missing_skills_json, explanation, algorithm_version, is_stale)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        jobId,
        r.applicationId,
        r.studentId,
        r.skillsScore,
        r.educationScore,
        r.experienceScore,
        r.projectScore,
        r.certificationScore,
        r.finalScore,
        r.rankPosition,
        JSON.stringify(r.matchedSkills),
        JSON.stringify(r.missingSkills),
        r.explanation,
        r.algorithmVersion,
      ]
    );
  }

  return ranked;
}

async function getRankingsForJob(jobId) {
  const staleCheck = await db.query(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN is_stale = 1 THEN 1 ELSE 0 END) AS staleCount
     FROM applicant_rankings WHERE job_id = ?`,
    [jobId]
  );
  const appCountRows = await db.query(
    `SELECT COUNT(*) AS appCount FROM applications WHERE job_id = ? AND status != 'withdrawn'`,
    [jobId]
  );

  const cachedTotal = Number(staleCheck[0]?.total || 0);
  const staleCount = Number(staleCheck[0]?.staleCount || 0);
  const actualApps = Number(appCountRows[0]?.appCount || 0);

  if (actualApps > 0 && (cachedTotal !== actualApps || staleCount > 0)) {
    await recalculateRankingsForJob(jobId);
  }

  const rows = await db.query(
    `SELECT ar.*, a.status AS application_status, a.applied_at, a.cover_letter, a.resume_id,
            u.id AS user_id, u.full_name, u.email, u.profile_picture,
            sp.headline, sp.city, sp.country, sp.github_url, sp.portfolio_url, sp.linkedin_url,
            r.original_filename AS resume_filename
     FROM applicant_rankings ar
     JOIN applications a ON a.id = ar.application_id
     JOIN student_profiles sp ON sp.id = ar.student_id
     JOIN users u ON u.id = sp.user_id
     LEFT JOIN resumes r ON r.id = a.resume_id
     WHERE ar.job_id = ? AND a.status != 'withdrawn'
     ORDER BY ar.rank_position ASC`,
    [jobId]
  );

  return rows.map((r) => ({
    ...r,
    skills_score: Number(r.skills_score),
    education_score: Number(r.education_score),
    experience_score: Number(r.experience_score),
    project_score: Number(r.project_score),
    certification_score: Number(r.certification_score),
    final_score: Number(r.final_score),
    matched_skills: typeof r.matched_skills_json === 'string' ? JSON.parse(r.matched_skills_json) : (r.matched_skills_json || []),
    missing_skills: typeof r.missing_skills_json === 'string' ? JSON.parse(r.missing_skills_json) : (r.missing_skills_json || []),
  }));
}

async function invalidateRankingsForStudent(studentId) {
  await db.query('UPDATE applicant_rankings SET is_stale = 1 WHERE student_id = ?', [studentId]);
}

async function invalidateRankingsForJob(jobId) {
  await db.query('UPDATE applicant_rankings SET is_stale = 1 WHERE job_id = ?', [jobId]);
}

module.exports = {
  ALGORITHM_VERSION,
  rankApplicantsForJob,
  recalculateRankingsForJob,
  getRankingsForJob,
  invalidateRankingsForStudent,
  invalidateRankingsForJob,
};
