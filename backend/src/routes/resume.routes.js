const path = require('path');
const fs = require('fs');
const express = require('express');
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { AppError } = require('../utils/apiResponse');
const { RESUMES_DIR } = require('../middleware/upload');

const router = express.Router();

/**
 * Authorized resume file download/view endpoint.
 * Accessible only to:
 * 1) The student who owns the resume
 * 2) A recruiter whose job the student applied to (using this resume or any application)
 * 3) An administrator
 */
router.get('/:id/download', authenticate, validate(validate.idParamSchema, 'params'), async (req, res, next) => {
  try {
    const resumeId = Number(req.params.id);
    const rows = await db.query(
      `SELECT r.*, sp.user_id AS owner_user_id
       FROM resumes r
       JOIN student_profiles sp ON sp.id = r.student_id
       WHERE r.id = ? LIMIT 1`,
      [resumeId]
    );

    if (!rows.length) {
      throw new AppError('Resume not found.', 404);
    }
    const resume = rows[0];

    let authorized = req.user.role === 'admin' || req.user.id === resume.owner_user_id;

    if (!authorized && req.user.role === 'recruiter') {
      const check = await db.query(
        `SELECT a.id
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
         WHERE rp.user_id = ? AND a.student_id = ? AND a.status != 'withdrawn'
         LIMIT 1`,
        [req.user.id, resume.student_id]
      );
      authorized = check.length > 0;
    }

    if (!authorized) {
      throw new AppError('You are not authorized to access this resume.', 403);
    }

    const filePath = path.resolve(RESUMES_DIR, path.basename(resume.stored_filename));
    if (!fs.existsSync(filePath)) {
      throw new AppError('Resume file is missing on server storage.', 404);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${resume.original_filename.replace(/"/g, '')}"`);
    return res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
