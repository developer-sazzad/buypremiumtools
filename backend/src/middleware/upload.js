import multer from 'multer';
import { AppError } from './errorHandler.js';

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']);
const DIGITAL_MIMES = new Set([
  'application/zip',
  'application/x-zip-compressed',
  'application/pdf',
  'application/octet-stream',
  'text/plain',
]);

export const uploadPublicImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    if (IMAGE_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Invalid image format. Allowed: JPG, PNG, WebP, GIF, SVG.', 400));
    }
  },
});

export const uploadDigitalAsset = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 250 * 1024 * 1024 }, // 250MB
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname || '').toLowerCase();
    const allowedExt = ext.endsWith('.zip') || ext.endsWith('.pdf') || ext.endsWith('.txt');
    if (DIGITAL_MIMES.has(file.mimetype) || allowedExt) {
      cb(null, true);
    } else {
      cb(new AppError('Invalid digital asset format. Allowed: ZIP, PDF, TXT.', 400));
    }
  },
});
