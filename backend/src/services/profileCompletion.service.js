const db = require('../config/db');
const { invalidateStudentRecommendations } = require('../algorithms/jobRecommendation/recommendationEngine');
const { invalidateRankingsForStudent } = require('../algorithms/applicantRanking/rankingEngine');

/**
 * Computes real profile completion percentage and next incomplete wizard step
 * directly from MySQL records.
 *
 * Step 1: Personal Info (phone, city, headline, bio) -> 20%
 * Step 2: Education (>= 1 record) -> 20%
 * Step 3: Skills (>= 3 skills recommended, >= 1 required) -> 20%
 * Step 4: Projects & Certifications (>= 1 project or certification) -> 15%
 * Step 5: Experience (optional for freshers, or explicitly reviewed/added) -> 10%
 * Step 6: Resume & Portfolio (primary resume uploaded OR portfolio/github URL) -> 15%
 * Step 7: Review & Complete -> marks is_profile_completed = 1
 */
async function recalculateStudentCompletion(studentId, options = {}) {
  const { markStepVisited = null, completeWizard = false } = options;

  const [profiles, eduCountRows, skillCountRows, projCountRows, certCountRows, expCountRows, resumeCountRows] =
    await Promise.all([
      db.query('SELECT * FROM student_profiles WHERE id = ? LIMIT 1', [studentId]),
      db.query('SELECT COUNT(*) AS cnt FROM education WHERE student_id = ?', [studentId]),
      db.query('SELECT COUNT(*) AS cnt FROM student_skills WHERE student_id = ?', [studentId]),
      db.query('SELECT COUNT(*) AS cnt FROM projects WHERE student_id = ?', [studentId]),
      db.query('SELECT COUNT(*) AS cnt FROM certifications WHERE student_id = ?', [studentId]),
      db.query('SELECT COUNT(*) AS cnt FROM experiences WHERE student_id = ?', [studentId]),
      db.query('SELECT COUNT(*) AS cnt FROM resumes WHERE student_id = ?', [studentId]),
    ]);

  if (!profiles.length) return null;
  const profile = profiles[0];

  const step1Done = Boolean(profile.phone && profile.city && profile.headline && profile.bio);
  const step2Done = Number(eduCountRows[0].cnt) > 0;
  const step3Done = Number(skillCountRows[0].cnt) > 0;
  const step4Done = Number(projCountRows[0].cnt) > 0 || Number(certCountRows[0].cnt) > 0;
  const step5Done = Number(expCountRows[0].cnt) > 0 || (markStepVisited && markStepVisited >= 6) || Number(profile.current_wizard_step) >= 6;
  const step6Done = Number(resumeCountRows[0].cnt) > 0;

  let percentage = 0;
  if (step1Done) percentage += 20;
  if (step2Done) percentage += 20;
  if (step3Done) percentage += 20;
  if (step4Done) percentage += 15;
  if (step5Done) percentage += 10;
  if (step6Done) percentage += 15;

  // Determine first incomplete step
  let nextStep = 7;
  if (!step1Done) nextStep = 1;
  else if (!step2Done) nextStep = 2;
  else if (!step3Done) nextStep = 3;
  else if (!step4Done) nextStep = 4;
  else if (!step5Done) nextStep = 5;
  else if (!step6Done) nextStep = 6;

  if (markStepVisited && markStepVisited > nextStep && nextStep < 7) {
    // Keep sequential flow on first incomplete step
  } else if (markStepVisited === 5 && step1Done && step2Done && step3Done && step4Done && !step6Done) {
    // Explicit skip/save on Experience step advances to Step 6
    nextStep = 6;
  }

  const isCompleted = completeWizard && step1Done && step2Done && step3Done && step6Done ? 1 : Number(profile.is_profile_completed);

  await db.query(
    `UPDATE student_profiles
     SET profile_completion_percentage = ?,
         current_wizard_step = ?,
         is_profile_completed = ?
     WHERE id = ?`,
    [percentage, isCompleted ? 7 : nextStep, isCompleted, studentId]
  );

  // Invalidate cached algorithm outputs whenever student data changes
  await Promise.all([
    invalidateStudentRecommendations(studentId),
    invalidateRankingsForStudent(studentId),
  ]);

  return {
    percentage,
    current_wizard_step: isCompleted ? 7 : nextStep,
    is_profile_completed: Boolean(isCompleted),
    steps: {
      1: step1Done,
      2: step2Done,
      3: step3Done,
      4: step4Done,
      5: step5Done,
      6: step6Done,
      7: Boolean(isCompleted),
    },
  };
}

module.exports = { recalculateStudentCompletion };
