import admin from 'firebase-admin';
import jwt from 'jsonwebtoken';
import { env, isFirebaseConfigured } from './env.js';

let firebaseApp = null;
const GOOGLE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedCerts = null;
let certsExpiresAt = 0;

async function getGooglePublicCerts() {
  if (cachedCerts && Date.now() < certsExpiresAt) {
    return cachedCerts;
  }
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error('Failed to fetch Google Firebase public certificates');
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = await res.json();
  certsExpiresAt = Date.now() + Math.max(60, maxAgeSec - 30) * 1000;
  return cachedCerts;
}

async function verifyFirebaseTokenWithGoogleCerts(idToken) {
  const projectId = env.firebase.projectId;
  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID is not configured.');
  }

  const decodedComplete = jwt.decode(idToken, { complete: true });
  const kid = decodedComplete?.header?.kid;
  if (!kid || decodedComplete?.header?.alg !== 'RS256') {
    throw new Error('Invalid Firebase ID token header');
  }

  const certs = await getGooglePublicCerts();
  const publicKey = certs[kid];
  if (!publicKey) {
    // Force refresh certs once in case Google rotated keys
    cachedCerts = null;
    certsExpiresAt = 0;
    const freshCerts = await getGooglePublicCerts();
    if (!freshCerts[kid]) {
      throw new Error('Unknown Firebase signing key');
    }
    return verifyWithCert(idToken, freshCerts[kid], projectId);
  }

  return verifyWithCert(idToken, publicKey, projectId);
}

function verifyWithCert(idToken, publicKey, projectId) {
  const payload = jwt.verify(idToken, publicKey, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  });

  if (!payload?.sub || typeof payload.sub !== 'string') {
    throw new Error('Invalid Firebase token subject');
  }

  return {
    uid: payload.sub,
    email: payload.email || '',
    name: payload.name || '',
    picture: payload.picture || '',
    email_verified: Boolean(payload.email_verified),
  };
}

export function getFirebaseAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase Admin SDK is not configured. Please set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in backend/.env.'
    );
  }

  if (!firebaseApp) {
    if (admin.apps.length > 0) {
      firebaseApp = admin.apps[0];
    } else {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.firebase.projectId,
          clientEmail: env.firebase.clientEmail,
          privateKey: env.firebase.privateKey,
        }),
      });
    }
  }

  return admin.auth(firebaseApp);
}

export async function verifyFirebaseToken(idToken) {
  if (isFirebaseConfigured()) {
    const auth = getFirebaseAuth();
    return auth.verifyIdToken(idToken, true);
  }
  return verifyFirebaseTokenWithGoogleCerts(idToken);
}
