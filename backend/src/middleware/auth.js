import { verifyFirebaseToken } from '../config/firebase.js';
import { env, isFirebaseConfigured } from '../config/env.js';
import { verifyAuthToken } from '../utils/jwt.js';
import supabase from '../config/supabase.js';
import { AppError } from './errorHandler.js';

export async function loadUserWithRolesById(userId) {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !profile) {
    throw new AppError('User account not found.', 401);
  }
  if (profile.status === 'banned' || profile.status === 'suspended') {
    throw new AppError('Your account has been suspended. Please contact support.', 403);
  }

  const { data: userRoles } = await supabase
    .from('user_roles')
    .select(`
      role:admin_roles (
        id,
        name,
        slug,
        role_permissions (
          permission:permissions (code)
        )
      )
    `)
    .eq('user_id', profile.id);

  const roles = [];
  const permissionsSet = new Set();

  for (const ur of userRoles || []) {
    if (ur.role) {
      roles.push(ur.role.slug);
      for (const rp of ur.role.role_permissions || []) {
        if (rp.permission?.code) {
          permissionsSet.add(rp.permission.code);
        }
      }
    }
  }

  if (roles.length === 0) roles.push('customer');
  const isAdmin = roles.some((r) => r !== 'customer');

  // Never expose password hash in user object
  const safeMetadata = { ...(profile.metadata || {}) };
  delete safeMetadata.password_hash;

  return {
    ...profile,
    metadata: safeMetadata,
    roles,
    permissions: Array.from(permissionsSet),
    isAdmin,
  };
}

async function resolveUserProfileFromFirebase(decodedToken) {
  const firebaseUid = decodedToken.uid;
  const email = decodedToken.email || '';

  let { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('firebase_uid', firebaseUid)
    .maybeSingle();

  if (error) {
    throw new AppError('Failed to load user profile', 500);
  }

  if (!profile && email) {
    const { data: byEmail } = await supabase
      .from('profiles')
      .select('*')
      .ilike('email', email)
      .maybeSingle();

    if (byEmail) {
      const linkUpdates = {
        firebase_uid: firebaseUid,
        email_verified: Boolean(decodedToken.email_verified || byEmail.email_verified),
        last_login_at: new Date().toISOString(),
      };
      if (!byEmail.avatar_url && decodedToken.picture) {
        linkUpdates.avatar_url = decodedToken.picture;
      }
      const { data: linked } = await supabase
        .from('profiles')
        .update(linkUpdates)
        .eq('id', byEmail.id)
        .select('*')
        .single();
      profile = linked || byEmail;
    }
  }

  if (!profile) {
    const { data: created, error: createError } = await supabase
      .from('profiles')
      .insert({
        firebase_uid: firebaseUid,
        email,
        full_name: decodedToken.name || email.split('@')[0] || 'Customer',
        avatar_url: decodedToken.picture || '',
        email_verified: Boolean(decodedToken.email_verified),
        last_login_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (createError) {
      throw new AppError('Failed to create user profile in database', 500);
    }
    profile = created;

    const { data: customerRole } = await supabase
      .from('admin_roles')
      .select('id')
      .eq('slug', 'customer')
      .maybeSingle();

    if (customerRole) {
      await supabase
        .from('user_roles')
        .upsert({ user_id: profile.id, role_id: customerRole.id }, { onConflict: 'user_id,role_id' });
    }
  }

  return loadUserWithRolesById(profile.id);
}

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication required. Empty token.', 401);
    }

    // 1. Try verifying our signed backend JWT token first
    try {
      const payload = verifyAuthToken(token);
      if (payload?.sub) {
        req.user = await loadUserWithRolesById(payload.sub);
        return next();
      }
    } catch {
      // Not a backend JWT (or expired) -> fall through to Firebase ID token verification
    }

    // 2. Verify Firebase ID Token (Admin SDK or official Google RS256 public certs)
    if (isFirebaseConfigured() || Boolean(env.firebase.projectId)) {
      try {
        const decoded = await verifyFirebaseToken(token);
        req.firebaseUser = decoded;
        req.user = await resolveUserProfileFromFirebase(decoded);
        return next();
      } catch (err) {
        if (err.code === 'auth/id-token-expired' || err.name === 'TokenExpiredError') {
          throw new AppError('Session expired. Please log in again.', 401);
        }
      }
    }

    throw new AppError('Invalid or expired session token. Please log in again.', 401);
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return next();
  const token = authHeader.slice(7).trim();
  if (!token) return next();

  try {
    const payload = verifyAuthToken(token);
    if (payload?.sub) {
      req.user = await loadUserWithRolesById(payload.sub);
      return next();
    }
  } catch {
    // Try Firebase token
  }

  if (isFirebaseConfigured() || Boolean(env.firebase.projectId)) {
    try {
      const decoded = await verifyFirebaseToken(token);
      req.firebaseUser = decoded;
      req.user = await resolveUserProfileFromFirebase(decoded);
    } catch {
      // Ignore invalid optional token
    }
  }
  return next();
}
