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

const MAGIC_BYTES = {
  pdf: [
    { offset: 0, bytes: Buffer.from('%PDF-') },
  ],
  image: [
    { offset: 0, bytes: Buffer.from([0xff, 0xd8, 0xff]) },
    { offset: 0, bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
    { offset: 0, bytes: Buffer.from('RIFF'), extra: { offset: 8, bytes: Buffer.from('WEBP') } },
  ],
};

function removeUploadedFile(file) {
  if (file?.path && fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }
}

function validateMagicBytes(field, kind) {
  const signatures = MAGIC_BYTES[kind];
  return (req, res, next) => {
    const file = req.file;
    if (!file) return next(new AppError('No file provided.', 400));

    let header;
    try {
      header = fs.readFileSync(file.path);
    } catch (err) {
      return next(err);
    }

    const isValid = signatures.some((signature) => {
      const matches = header.subarray(signature.offset, signature.offset + signature.bytes.length).equals(signature.bytes);
      if (!matches || !signature.extra) return matches;
      return header.subarray(signature.extra.offset, signature.extra.offset + signature.extra.bytes.length).equals(signature.extra.bytes);
    });

    if (!isValid) {
      removeUploadedFile(file);
      return next(new AppError('File contents do not match the selected file type.', 400));
    }
    next();
  };
}

module.exports = {
  uploadResume,
  uploadProfilePicture,
  validateMagicBytes,
  RESUMES_DIR,
  PROFILES_DIR,
};
