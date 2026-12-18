const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { AppError } = require('../utils/apiResponse');

const RESUMES_DIR = path.resolve(__dirname, '../../uploads/resumes');
const PROFILES_DIR = path.resolve(__dirname, '../../uploads/profiles');

[RESUMES_DIR, PROFILES_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.sh', '.ps1', '.msi', '.dll', '.js', '.mjs', '.php', '.py', '.rb', '.pl', '.jar', '.html', '.htm', '.svg'
]);

function generateSafeFilename(prefix, originalName, allowedExt) {
  const ext = path.extname(originalName).toLowerCase();
  if (BLOCKED_EXTENSIONS.has(ext) || !allowedExt.includes(ext)) {
    throw new AppError(`Invalid file extension. Allowed: ${allowedExt.join(', ')}`, 400);
  }
  const random = crypto.randomBytes(12).toString('hex');
  return `${prefix}-${Date.now()}-${random}${ext}`;
}

const resumeStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, RESUMES_DIR),
  filename: (req, file, cb) => {
    try {
      const safeName = generateSafeFilename(`resume-u${req.user?.id || '0'}`, file.originalname, ['.pdf']);
      cb(null, safeName);
    } catch (err) {
      cb(err);
    }
  },
});

const profileImageStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, PROFILES_DIR),
  filename: (req, file, cb) => {
    try {
      const safeName = generateSafeFilename(`avatar-u${req.user?.id || '0'}`, file.originalname, ['.jpg', '.jpeg', '.png', '.webp']);
      cb(null, safeName);
    } catch (err) {
      cb(err);
    }
  },
});

const uploadResume = multer({
  storage: resumeStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype !== 'application/pdf' || ext !== '.pdf') {
      return cb(new AppError('Only PDF files are allowed for resumes.', 400));
    }
    cb(null, true);
  },
});

const uploadProfilePicture = multer({
  storage: profileImageStorage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (_, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedMimes.includes(file.mimetype) || !['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      return cb(new AppError('Only JPG, PNG, or WEBP images are allowed for profile pictures.', 400));
    }
    cb(null, true);
  },
});

module.exports = {
  uploadResume,
  uploadProfilePicture,
  RESUMES_DIR,
  PROFILES_DIR,
};
