import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const isDev = env.nodeEnv !== 'production';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 5000 : 1200,
  skip: (req) =>
    req.path.startsWith('/chat') ||
    req.path.startsWith('/admin/chats') ||
    req.path.startsWith('/admin/notifications') ||
    req.path.startsWith('/analytics/visit'),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 500 : 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again shortly.' },
});

export const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 500 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Rate limit exceeded for this action.' },
});
