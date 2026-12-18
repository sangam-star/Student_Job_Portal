const db = require('../../config/db');
const { preprocessText, computeIDF, buildTfIdfVector } = require('./tfidf');
const { cosineSimilarity } = require('./cosineSimilarity');

const ALGORITHM_VERSION = 'tfidf-cosine-v1.0';

const DEGREE_RANK = {
  any: 0,
  high_school: 1,
  diploma: 2,
  bachelor: 3,
  master: 4,
  phd: 5,
};

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

function calculateExperienceYears(experiences = []) {
  if (!experiences.length) return 0;
  let totalMonths = 0;
  const now = new Date();
  for (const exp of experiences) {
    if (!exp.start_date) continue;
    const start = new Date(exp.start_date);
    const end = exp.is_current || !exp.end_date ? now : new Date(exp.end_date);
    const diffMs = Math.max(0, end.getTime() - start.getTime());
    totalMonths += diffMs / (1000 * 60 * 60 * 24 * 30.44);
  }
  return round2(totalMonths / 12);
}

function computeEducationCompatibility(studentEducations = [], requiredEducation = 'any') {
  if (!requiredEducation || requiredEducation === 'any') return 100;
  if (!studentEducations.length) return 0;

  const requiredRank = DEGREE_RANK[requiredEducation] || 0;
  let highestRank = 0;
  for (const edu of studentEducations) {
    const rank = DEGREE_RANK[edu.degree_level] || 0;
    if (rank > highestRank) highestRank = rank;
  }

  if (highestRank >= requiredRank) return 100;
  if (highestRank === requiredRank - 1) return 60;
  return 25;
}

function computeExperienceCompatibility(studentExperiences = [], requiredYears = 0) {
  const req = Number(requiredYears || 0);
  if (req <= 0) return 100;
  const studentYears = calculateExperienceYears(studentExperiences);
  if (studentYears <= 0) return 10;
  return round2(Math.min(100, (studentYears / req) * 100));
}

function computePreferenceCompatibility(studentProfile, job) {
  let score = 0;

  // Job Type (40 pts)
  const prefType = studentProfile?.preferred_job_type || 'any';
  if (prefType === 'any' || prefType === job.job_type) {
    score += 40;
  }

  // Work Mode (30 pts)
  const prefMode = studentProfile?.preferred_work_mode || 'any';
  if (prefMode === 'any' || prefMode === job.work_mode) {
    score += 30;
  }

  // Location or Category (30 pts)
  const prefLoc = (studentProfile?.preferred_location || '').trim().toLowerCase();
  const jobLoc = (job.location || '').trim().toLowerCase();
  const prefCats = (studentProfile?.preferred_categories || '')
    .split(',')
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);
  const jobCat = (job.category_name || '').trim().toLowerCase();

  const locMatches = !prefLoc || job.work_mode === 'remote' || jobLoc.includes(prefLoc) || prefLoc.includes(jobLoc);
  const catMatches = prefCats.length === 0 || prefCats.some((c) => jobCat.includes(c) || c.includes(jobCat));

  if (locMatches && catMatches) score += 30;
  else if (locMatches || catMatches) score += 18;

  return score;
}

function buildStudentDocumentText(studentData) {
  const parts = [];
  const { profile, skills = [], education = [], projects = [], certifications = [], experiences = [] } = studentData;

  if (profile?.headline) parts.push(profile.headline, profile.headline);
  if (profile?.bio) parts.push(profile.bio);
  if (profile?.preferred_categories) parts.push(profile.preferred_categories);

  // Emphasize student skills (repeat twice for stronger TF signal)
  for (const s of skills) {
    parts.push(s.name, s.name);
  }
  for (const edu of education) {
    parts.push(`${edu.degree_title} ${edu.field_of_study} ${edu.degree_level}`);
  }
  for (const proj of projects) {
    parts.push(`${proj.title} ${proj.technologies_used} ${proj.description}`);
  }
  for (const cert of certifications) {
    parts.push(`${cert.name} ${cert.issuing_organization}`);
  }
  for (const exp of experiences) {
    parts.push(`${exp.job_title} ${exp.description || ''}`);
  }

  return parts.join(' ');
}

function buildJobDocumentText(job) {
  const parts = [job.title, job.title];
  if (job.category_name) parts.push(job.category_name);
  if (job.description) parts.push(job.description);
  if (job.responsibilities) parts.push(job.responsibilities);
  if (job.required_education && job.required_education !== 'any') parts.push(job.required_education);

  for (const s of job.skills || []) {
    // Repeat required skills twice for TF emphasis
    if (s.requirement_type === 'required') {
      parts.push(s.name, s.name);
    } else {
      parts.push(s.name);
    }
  }
  return parts.join(' ');
}

function getRecommendationCategory(score) {
  if (score >= 75) return 'Top Match';
  if (score >= 55) return 'Strong Match';
  if (score >= 35) return 'Good Match';
  return 'Explore';
}

/**
 * Pure algorithmic function: scores an array of candidate jobs for a single student profile.
 * Useful for both database-backed execution and isolated unit tests.
 */
function scoreJobsForStudent(studentData, jobs = [], options = {}) {
  const { includeApplied = false, appliedJobIds = new Set(), today = new Date() } = options;

  const todayIso = today.toISOString().slice(0, 10);
  const eligibleJobs = jobs.filter((job) => {
    if (job.status && job.status !== 'published') return false;
    if (job.application_deadline) {
      const deadlineStr =
        typeof job.application_deadline === 'string'
          ? job.application_deadline.slice(0, 10)
          : new Date(job.application_deadline).toISOString().slice(0, 10);
      if (deadlineStr < todayIso) return false;
    }
    if (!includeApplied && appliedJobIds.has(job.id)) return false;
    return true;
  });

  if (!eligibleJobs.length) return [];

  const studentTokens = preprocessText(buildStudentDocumentText(studentData));
  const jobTokenList = eligibleJobs.map((job) => preprocessText(buildJobDocumentText(job)));

  const corpusTokens = [studentTokens, ...jobTokenList];
  const idfMap = computeIDF(corpusTokens);
  const studentVec = buildTfIdfVector(studentTokens, idfMap);

  const studentSkillSet = new Set((studentData.skills || []).map((s) => s.name.trim().toLowerCase()));

  const results = eligibleJobs.map((job, idx) => {
    const jobVec = buildTfIdfVector(jobTokenList[idx], idfMap);
    const cosSim = cosineSimilarity(studentVec, jobVec);
    const textSimilarityScore = round2(cosSim * 100);

    const educationScore = round2(computeEducationCompatibility(studentData.education, job.required_education));
    const experienceScore = round2(computeExperienceCompatibility(studentData.experiences, job.required_experience_years));
    const preferenceScore = round2(computePreferenceCompatibility(studentData.profile, job));

    // Weighted formula: 70% TF-IDF Cosine + 15% Education + 10% Experience + 5% Preference
    const finalScore = round2(
      0.70 * textSimilarityScore +
      0.15 * educationScore +
      0.10 * experienceScore +
      0.05 * preferenceScore
    );

    const jobSkills = job.skills || [];
    const matchedSkills = [];
    const missingSkills = [];
    for (const js of jobSkills) {
      if (studentSkillSet.has(js.name.trim().toLowerCase())) {
        matchedSkills.push(js.name);
      } else {
        missingSkills.push(js.name);
      }
    }

    const category = getRecommendationCategory(finalScore);
    const explanationParts = [];
    if (studentTokens.length === 0) {
      explanationParts.push('Complete your skills, projects, and education to improve match accuracy.');
    } else {
      if (matchedSkills.length > 0) {
        explanationParts.push(`Matches ${matchedSkills.length}/${jobSkills.length || matchedSkills.length} listed skills (${matchedSkills.slice(0, 4).join(', ')})`);
      } else if (jobSkills.length > 0) {
        explanationParts.push(`Missing listed skills (${missingSkills.slice(0, 3).join(', ')})`);
      }
      explanationParts.push(`Text similarity ${textSimilarityScore}%`);
      if (educationScore >= 100) {
        explanationParts.push('meets education requirement');
      } else if (educationScore < 60) {
        explanationParts.push('below preferred education level');
      }
      if (preferenceScore >= 70) {
        explanationParts.push('aligns with job preferences');
      }
    }

    return {
      jobId: job.id,
      job,
      textSimilarityScore,
      educationScore,
      experienceScore,
      preferenceScore,
      finalScore,
      matchedSkills,
      missingSkills,
      recommendationCategory: category,
      explanation: explanationParts.join('; ') + '.',
      algorithmVersion: ALGORITHM_VERSION,
    };
  });

  results.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    if (b.textSimilarityScore !== a.textSimilarityScore) return b.textSimilarityScore - a.textSimilarityScore;
    return a.jobId - b.jobId;
  });

  return results;
}

async function loadStudentRecommendationData(studentId) {
  const [profiles, skills, education, projects, certifications, experiences] = await Promise.all([
    db.query('SELECT * FROM student_profiles WHERE id = ? LIMIT 1', [studentId]),
    db.query(
      `SELECT s.id, s.name, s.category, ss.proficiency
       FROM student_skills ss
       JOIN skills s ON s.id = ss.skill_id
       WHERE ss.student_id = ?`,
      [studentId]
    ),
    db.query('SELECT * FROM education WHERE student_id = ?', [studentId]),
    db.query('SELECT * FROM projects WHERE student_id = ?', [studentId]),
    db.query('SELECT * FROM certifications WHERE student_id = ?', [studentId]),
    db.query('SELECT * FROM experiences WHERE student_id = ?', [studentId]),
  ]);

  if (!profiles.length) return null;
  return {
    profile: profiles[0],
    skills,
    education,
    projects,
    certifications,
    experiences,
  };
}

async function loadPublishedJobsWithSkills() {
  const jobs = await db.query(
    `SELECT j.*, c.name AS company_name, c.logo_path AS company_logo, c.is_verified AS company_verified,
            jc.name AS category_name
     FROM jobs j
     JOIN companies c ON c.id = j.company_id
     JOIN job_categories jc ON jc.id = j.category_id
     WHERE j.status = 'published' AND j.application_deadline >= CURDATE()`
  );

  if (!jobs.length) return [];

  const jobIds = jobs.map((j) => j.id);
  const placeholders = jobIds.map(() => '?').join(',');
  const skillRows = await db.query(
    `SELECT js.job_id, s.id, s.name, js.requirement_type, js.weight
     FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id IN (${placeholders})`,
    jobIds
  );

  const skillMap = new Map();
  for (const row of skillRows) {
    if (!skillMap.has(row.job_id)) skillMap.set(row.job_id, []);
    skillMap.get(row.job_id).push(row);
  }

  return jobs.map((j) => ({
    ...j,
    skills: skillMap.get(j.id) || [],
  }));
}

async function recalculateForStudent(studentId, { persist = true, includeApplied = false } = {}) {
  const studentData = await loadStudentRecommendationData(studentId);
  if (!studentData) return [];

  const [jobs, appliedRows] = await Promise.all([
    loadPublishedJobsWithSkills(),
    db.query("SELECT job_id FROM applications WHERE student_id = ? AND status != 'withdrawn'", [studentId]),
  ]);

  const appliedJobIds = new Set(appliedRows.map((r) => r.job_id));
  // Compute for all published jobs so job-detail match % always works even if applied, then filter on return
  const allScored = scoreJobsForStudent(studentData, jobs, { includeApplied: true, appliedJobIds });

  if (persist) {
    await db.query('DELETE FROM job_recommendations WHERE student_id = ?', [studentId]);
    for (const rec of allScored) {
      await db.query(
        `INSERT INTO job_recommendations
         (student_id, job_id, text_similarity_score, education_score, experience_score, preference_score,
          final_score, matched_skills_json, missing_skills_json, explanation, recommendation_category, algorithm_version, is_stale)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          studentId,
          rec.jobId,
          rec.textSimilarityScore,
          rec.educationScore,
          rec.experienceScore,
          rec.preferenceScore,
          rec.finalScore,
          JSON.stringify(rec.matchedSkills),
          JSON.stringify(rec.missingSkills),
          rec.explanation,
          rec.recommendationCategory,
          rec.algorithmVersion,
        ]
      );
    }
  }

  if (includeApplied) return allScored;
  return allScored.filter((r) => !appliedJobIds.has(r.jobId));
}

async function getRecommendationsForStudent(studentId, { includeApplied = false } = {}) {
  const staleCheck = await db.query(
    'SELECT COUNT(*) AS total, SUM(CASE WHEN is_stale = 1 THEN 1 ELSE 0 END) AS staleCount FROM job_recommendations WHERE student_id = ?',
    [studentId]
  );

  const total = Number(staleCheck[0]?.total || 0);
  const staleCount = Number(staleCheck[0]?.staleCount || 0);

  if (total === 0 || staleCount > 0) {
    return recalculateForStudent(studentId, { persist: true, includeApplied });
  }

  const appliedFilter = includeApplied
    ? ''
    : `AND j.id NOT IN (SELECT job_id FROM applications WHERE student_id = ? AND status != 'withdrawn')`;
  const params = includeApplied ? [studentId] : [studentId, studentId];

  const rows = await db.query(
    `SELECT jr.*, j.title, j.slug, j.job_type, j.work_mode, j.location, j.salary_min, j.salary_max,
            j.salary_currency, j.application_deadline, j.vacancies, j.required_education, j.required_experience_years,
            j.created_at AS job_created_at,
            c.name AS company_name, c.logo_path AS company_logo, c.is_verified AS company_verified,
            jc.name AS category_name
     FROM job_recommendations jr
     JOIN jobs j ON j.id = jr.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN job_categories jc ON jc.id = j.category_id
     WHERE jr.student_id = ?
       AND j.status = 'published'
       AND j.application_deadline >= CURDATE()
       ${appliedFilter}
     ORDER BY jr.final_score DESC, jr.text_similarity_score DESC`,
    params
  );

  return rows.map((r) => ({
    jobId: r.job_id,
    textSimilarityScore: Number(r.text_similarity_score),
    educationScore: Number(r.education_score),
    experienceScore: Number(r.experience_score),
    preferenceScore: Number(r.preference_score),
    finalScore: Number(r.final_score),
    matchedSkills: typeof r.matched_skills_json === 'string' ? JSON.parse(r.matched_skills_json) : (r.matched_skills_json || []),
    missingSkills: typeof r.missing_skills_json === 'string' ? JSON.parse(r.missing_skills_json) : (r.missing_skills_json || []),
    explanation: r.explanation,
    recommendationCategory: r.recommendation_category,
    algorithmVersion: r.algorithm_version,
    calculatedAt: r.calculated_at,
    job: {
      id: r.job_id,
      title: r.title,
      slug: r.slug,
      job_type: r.job_type,
      work_mode: r.work_mode,
      location: r.location,
      salary_min: r.salary_min,
      salary_max: r.salary_max,
      salary_currency: r.salary_currency,
      application_deadline: r.application_deadline,
      vacancies: r.vacancies,
      required_education: r.required_education,
      required_experience_years: Number(r.required_experience_years),
      company_name: r.company_name,
      company_logo: r.company_logo,
      company_verified: Boolean(r.company_verified),
      category_name: r.category_name,
    },
  }));
}

async function invalidateStudentRecommendations(studentId) {
  await db.query('UPDATE job_recommendations SET is_stale = 1 WHERE student_id = ?', [studentId]);
}

async function invalidateAllRecommendations() {
  await db.query('UPDATE job_recommendations SET is_stale = 1');
}

module.exports = {
  ALGORITHM_VERSION,
  scoreJobsForStudent,
  recalculateForStudent,
  getRecommendationsForStudent,
  invalidateStudentRecommendations,
  invalidateAllRecommendations,
  computeEducationCompatibility,
  computeExperienceCompatibility,
  computePreferenceCompatibility,
};
