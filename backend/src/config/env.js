import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5001),
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:5001',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
  dashboardUrl: process.env.DASHBOARD_URL || 'http://localhost:5173',

  jwt: {
    secret: process.env.JWT_SECRET || 'bpt-dev-jwt-secret-replace-in-production-2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  },

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  },

  supabase: {
    url: process.env.SUPABASE_URL || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    publicBucket: process.env.SUPABASE_PUBLIC_BUCKET || 'public-assets',
    privateBucket: process.env.SUPABASE_PRIVATE_BUCKET || 'digital-products',
  },

  payments: {
    mode: process.env.PAYMENT_MODE || 'sandbox',
    webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || '',
    sslcommerz: {
      storeId: process.env.SSLCOMMERZ_STORE_ID || '',
      storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || '',
      sandbox: process.env.SSLCOMMERZ_SANDBOX !== 'false',
    },
    bkash: {
      baseUrl: process.env.BKASH_BASE_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta',
      appKey: process.env.BKASH_APP_KEY || '',
      appSecret: process.env.BKASH_APP_SECRET || '',
      username: process.env.BKASH_USERNAME || '',
      password: process.env.BKASH_PASSWORD || '',
    },
    nagad: {
      baseUrl: process.env.NAGAD_BASE_URL || 'http://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs',
      merchantId: process.env.NAGAD_MERCHANT_ID || '',
      merchantNumber: process.env.NAGAD_MERCHANT_NUMBER || '',
      publicKey: process.env.NAGAD_PUBLIC_KEY || '',
      privateKey: process.env.NAGAD_PRIVATE_KEY || '',
    },
  },
};

export function isSupabaseConfigured() {
  return Boolean(
    env.supabase.url &&
    env.supabase.serviceRoleKey &&
    !env.supabase.url.includes('your-project-ref')
  );
}

export function isFirebaseConfigured() {
  return Boolean(
    env.firebase.projectId &&
    env.firebase.clientEmail &&
    env.firebase.privateKey &&
    !env.firebase.projectId.includes('your-firebase-project-id')
  );
}
