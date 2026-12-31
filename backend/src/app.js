import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, isFirebaseConfigured, isSupabaseConfigured } from './config/env.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

const app = express();

// Security headers
app.use(helmet());

// Strict CORS configuration allowing Storefront & Dashboard origins
const allowedOrigins = [env.frontendUrl, env.dashboardUrl, 'http://localhost:3001', 'http://localhost:5173'];
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-cart-session', 'x-webhook-signature'],
  })
);

app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use('/api', generalLimiter);

// Health & Configuration Readiness Check
app.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'BuyPremiumTools API',
    status: 'ok',
    environment: env.nodeEnv,
    integrations: {
      supabaseConfigured: isSupabaseConfigured(),
      firebaseConfigured: isFirebaseConfigured(),
      paymentMode: env.payments.mode,
    },
    timestamp: new Date().toISOString(),
  });
});

// Mount REST API
app.use('/api', apiRoutes);

// 404 & Centralized Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
