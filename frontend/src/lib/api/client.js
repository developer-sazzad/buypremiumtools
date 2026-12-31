import { auth } from '@/lib/firebase/client';
import { getCartSessionId } from '@/lib/utils/format';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
export const TOKEN_KEY = 'bpt_jwt_token';

// Fast in-memory GET cache (stale-while-revalidate style) for instant dashboard navigation
const getCache = new Map();
const CACHE_TTL_MS = 15000; // 15 seconds

export function invalidateApiCache() {
  getCache.clear();
}

export function getStoredToken() {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function clearStoredToken() {
  invalidateApiCache();
  setStoredToken('');
}

export async function apiFetch(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const cacheKey = `${path}:${getStoredToken().slice(-8)}`;

  // Return fresh cached GET instantly when navigating dashboard tabs
  if (isGet && !options.skipCache && typeof window !== 'undefined') {
    const cached = getCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = { ...(options.headers || {}) };
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (typeof window !== 'undefined') {
    const sessionId = getCartSessionId();
    if (sessionId) headers['x-cart-session'] = sessionId;

    let token = getStoredToken();
    if (!token && auth?.currentUser) {
      try {
        token = await auth.currentUser.getIdToken();
      } catch {
        // ignore
      }
    }
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: options.cache || 'no-store',
  });

  const data = await res.json().catch(() => ({ success: false, message: 'Invalid JSON response' }));
  if (res.status === 401 && typeof window !== 'undefined') {
    clearStoredToken();
  }
  if (!res.ok || data.success === false) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = data.errors;
    throw err;
  }

  if (isGet && typeof window !== 'undefined') {
    getCache.set(cacheKey, { data, ts: Date.now() });
  } else if (!isGet) {
    invalidateApiCache();
  }

  return data;
}

export async function serverFetch(path, revalidate = 60) {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? json : null;
  } catch {
    return null;
  }
}
