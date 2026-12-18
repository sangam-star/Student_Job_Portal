const { preprocessText } = require('../jobRecommendation/tfidf');

const DEGREE_RANK = {
  any: 0,
  high_school: 1,
  diploma: 2,
  bachelor: 3,
  master: 4,
  phd: 5,
};

const PROFICIENCY_WEIGHT = {
  beginner: 0.78,
  intermediate: 0.90,
  advanced: 0.96,
  expert: 1.00,
};

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

/**
 * 1. Skills Score (40% weight, normalized 0-100)
 * Evaluates required skills (75% sub-weight) and preferred skills (25% sub-weight).
 */
function calculateSkillsScore(studentSkills = [], jobSkills = []) {
  const studentMap = new Map();
  for (const s of studentSkills) {
    studentMap.set(s.name.trim().toLowerCase(), s.proficiency || 'intermediate');
  }

  const required = jobSkills.filter((js) => js.requirement_type === 'required');
  const preferred = jobSkills.filter((js) => js.requirement_type === 'preferred');

  const matchedSkills = [];
  const missingSkills = [];

  const scoreSubset = (subset) => {
    if (!subset.length) return null;
    let earned = 0;
    for (const js of subset) {
      const key = js.name.trim().toLowerCase();
      if (studentMap.has(key)) {
        const prof = studentMap.get(key);
        earned += PROFICIENCY_WEIGHT[prof] || 0.9;
        matchedSkills.push(js.name);
      } else {
        missingSkills.push(js.name);
      }
    }
    return (earned / subset.length) * 100;
  };

  if (!jobSkills.length) {
    return {
      score: studentSkills.length > 0 ? 85 : 50,
      matchedSkills: [],
      missingSkills: [],
    };
  }

  const reqScore = scoreSubset(required);
  const prefScore = scoreSubset(preferred);

  let finalSkillsScore = 0;
  if (reqScore !== null && prefScore !== null) {
    finalSkillsScore = 0.75 * reqScore + 0.25 * prefScore;
  } else if (reqScore !== null) {
    finalSkillsScore = reqScore;
  } else if (prefScore !== null) {
    finalSkillsScore = prefScore;
  }

  return {
    score: round2(Math.min(100, finalSkillsScore)),
    matchedSkills,
    missingSkills,
  };
}

/**
 * 2. Education Score (20% weight, normalized 0-100)
 * Degree level match (up to 70 pts) + Academic GPA ratio (up to 30 pts).
 */
function calculateEducationScore(studentEducations = [], requiredEducation = 'any') {
  if (!studentEducations.length) {
    return requiredEducation === 'any' ? 40 : 0;
  }

  const reqRank = DEGREE_RANK[requiredEducation] || 0;
  let bestEdu = studentEducations[0];
  let bestRank = DEGREE_RANK[bestEdu.degree_level] || 0;

  for (const edu of studentEducations) {
    const rank = DEGREE_RANK[edu.degree_level] || 0;
    if (rank > bestRank || (rank === bestRank && Number(edu.gpa || 0) > Number(bestEdu.gpa || 0))) {
      bestRank = rank;
      bestEdu = edu;
    }
  }

  let degreePts = 0;
  if (reqRank === 0 || bestRank >= reqRank) {
    degreePts = 70;
  } else if (bestRank === reqRank - 1) {
    degreePts = 42;
  } else {
    degreePts = 18;
  }

  let gpaPts = 15; // default neutral GPA credit if not specified
  if (bestEdu.gpa !== null && bestEdu.gpa !== undefined && Number(bestEdu.max_gpa || 4) > 0) {
    const ratio = Math.min(1, Math.max(0, Number(bestEdu.gpa) / Number(bestEdu.max_gpa || 4)));
    gpaPts = ratio * 30;
  }

  return round2(Math.min(100, degreePts + gpaPts));
}

/**
 * 3. Experience Score (15% weight, normalized 0-100)
 * Duration match (up to 70 pts) + Keyword relevance to job title/skills (up to 30 pts).
 */
function calculateExperienceScore(studentExperiences = [], job = {}) {
  const reqYears = Number(job.required_experience_years || 0);
  if (!studentExperiences.length) {
    return reqYears <= 0 ? 35 : 0;
  }

  let totalMonths = 0;
  const now = new Date();
  const expTextParts = [];

  for (const exp of studentExperiences) {
    expTextParts.push(`${exp.job_title || ''} ${exp.description || ''}`);
    if (!exp.start_date) continue;
    const start = new Date(exp.start_date);
    const end = exp.is_current || !exp.end_date ? now : new Date(exp.end_date);
    const diffMs = Math.max(0, end.getTime() - start.getTime());
    totalMonths += diffMs / (1000 * 60 * 60 * 24 * 30.44);
  }
  const years = totalMonths / 12;

  let durationPts = 0;
  if (reqYears <= 0) {
    durationPts = Math.min(70, 45 + years * 25);
  } else {
    durationPts = Math.min(70, (years / reqYears) * 70);
  }

  const jobKeywords = new Set(
    preprocessText(`${job.title || ''} ${(job.skills || []).map((s) => s.name).join(' ')}`)
  );
  const expTokens = new Set(preprocessText(expTextParts.join(' ')));
  let overlap = 0;
  for (const kw of jobKeywords) {
    if (expTokens.has(kw)) overlap++;
  }
  const relevancePts = jobKeywords.size > 0 ? Math.min(30, (overlap / Math.min(5, jobKeywords.size)) * 30) : 15;

  return round2(Math.min(100, durationPts + relevancePts));
}

/**
 * 4. Project & Portfolio Score (15% weight, normalized 0-100)
 * Evaluates number of projects (up to 35 pts), portfolio/GitHub presence (15 pts), and tech relevance (50 pts).
 */
function calculateProjectScore(studentProjects = [], studentProfile = {}, job = {}) {
  const hasLinks = Boolean(studentProfile?.github_url || studentProfile?.portfolio_url);
  const linkPts = hasLinks ? 15 : 0;

  if (!studentProjects.length) {
    return linkPts;
  }

  const countPts = Math.min(35, studentProjects.length * 14);
  const jobKeywords = new Set(
    preprocessText(`${job.title || ''} ${(job.skills || []).map((s) => s.name).join(' ')}`)
  );
  const projText = studentProjects
    .map((p) => `${p.title || ''} ${p.technologies_used || ''} ${p.description || ''}`)
    .join(' ');
  const projTokens = new Set(preprocessText(projText));

  let overlap = 0;
  for (const kw of jobKeywords) {
    if (projTokens.has(kw)) overlap++;
  }

  const relevancePts = jobKeywords.size > 0 ? Math.min(50, (overlap / Math.min(5, jobKeywords.size)) * 50) : 25;
  return round2(Math.min(100, countPts + linkPts + relevancePts));
}

/**
 * 5. Certification Score (10% weight, normalized 0-100)
 * Evaluates count (up to 45 pts) and relevance to job domain/skills (up to 55 pts).
 */
function calculateCertificationScore(studentCerts = [], job = {}) {
  if (!studentCerts.length) return 0;

  const countPts = Math.min(45, studentCerts.length * 22.5);
  const jobKeywords = new Set(
    preprocessText(`${job.title || ''} ${job.category_name || ''} ${(job.skills || []).map((s) => s.name).join(' ')}`)
  );
  const certText = studentCerts.map((c) => `${c.name || ''} ${c.issuing_organization || ''}`).join(' ');
  const certTokens = new Set(preprocessText(certText));

  let overlap = 0;
  for (const kw of jobKeywords) {
    if (certTokens.has(kw)) overlap++;
  }

  const relevancePts = jobKeywords.size > 0 ? Math.min(55, (overlap / Math.min(3, jobKeywords.size)) * 55) : 30;
  return round2(Math.min(100, countPts + relevancePts));
}

module.exports = {
  calculateSkillsScore,
  calculateEducationScore,
  calculateExperienceScore,
  calculateProjectScore,
  calculateCertificationScore,
};
