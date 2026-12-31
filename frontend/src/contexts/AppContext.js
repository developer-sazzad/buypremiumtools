'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithPopup, signOut, sendPasswordResetEmail, updatePassword } from 'firebase/auth';
import { auth, googleProvider, isFirebaseReady, formatFirebaseAuthError } from '@/lib/firebase/client';
import { apiFetch, clearStoredToken, getStoredToken, setStoredToken } from '@/lib/api/client';
import Swal from 'sweetalert2';

const MiniToast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.onmouseenter = Swal.stopTimer;
    toast.onmouseleave = Swal.resumeTimer;
  },
});

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const router = useRouter();
  const notify = useCallback((message, type = 'success') => {
    const icon = type === 'error' ? 'error' : type === 'warning' ? 'warning' : type === 'info' ? 'info' : 'success';
    MiniToast.fire({ icon, title: String(message || '') });
  }, []);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authDrawerOpen, setAuthDrawerOpen] = useState(false);

  const [cart, setCart] = useState({ items: [], subtotal: 0, discount_amount: 0, total_amount: 0, item_count: 0 });
  const [cartLoading, setCartLoading] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState({});

  const refreshSiteSettings = useCallback(async () => {
    try {
      const res = await apiFetch('/settings/public', { skipCache: true });
      if (res.data) setSiteSettings(res.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshSiteSettings();
  }, [refreshSiteSettings]);

  const refreshCart = useCallback(async () => {
    try {
      const res = await apiFetch('/cart');
      if (res.data) setCart(res.data);
    } catch {
      // Backend might not be running yet
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await apiFetch('/auth/me');
    setUser(res.data);
    return res.data;
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // Restore persistent JWT session on app boot
  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      const token = getStoredToken();
      if (!token) {
        if (mounted) {
          setUser(null);
          setAuthLoading(false);
        }
        return;
      }
      try {
        const res = await apiFetch('/auth/me');
        if (mounted) setUser(res.data);
      } catch {
        clearStoredToken();
        if (mounted) setUser(null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    }
    restoreSession();
    return () => { mounted = false; };
  }, []);

  const getDashboardPath = (u) => (u?.isAdmin ? '/admin/dashboard' : '/customer/dashboard');

  const login = async (email, password, { redirect = true } = {}) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const { user: loggedUser, token } = res.data;
    setStoredToken(token);
    setUser(loggedUser);
    notify('Signed in successfully!');
    setAuthDrawerOpen(false);
    refreshCart();
    if (redirect) router.replace(getDashboardPath(loggedUser));
    return loggedUser;
  };

  const register = async ({ fullName, email, password, phone = '' }, { redirect = true } = {}) => {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name: fullName, email, password, phone }),
    });
    const { user: newUser, token } = res.data;
    setStoredToken(token);
    setUser(newUser);
    notify('Account created! Welcome to BuyPremiumTools.');
    setAuthDrawerOpen(false);
    if (redirect) router.replace(getDashboardPath(newUser));
    return newUser;
  };

  const loginWithGoogle = async ({ redirect = true } = {}) => {
    if (!isFirebaseReady() || !auth || !googleProvider) {
      throw new Error('Google Sign-In requires Firebase Authentication enabled in Firebase Console.');
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const res = await apiFetch('/auth/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          full_name: cred.user.displayName || '',
          avatar_url: cred.user.photoURL || '',
        }),
      });
      if (res.data?.token) setStoredToken(res.data.token);
      setUser(res.data);
      notify('Signed in with Google!');
      setAuthDrawerOpen(false);
      if (redirect) router.replace(getDashboardPath(res.data));
      return res.data;
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const logout = async ({ redirectToLogin = true } = {}) => {
    clearStoredToken();
    setUser(null);
    if (auth?.currentUser) {
      try { await signOut(auth); } catch { /* ignore */ }
    }
    notify('Logged out securely');
    if (redirectToLogin) router.replace('/login');
  };

  const resetPassword = async (email) => {
    if (!isFirebaseReady() || !auth) {
      throw new Error('Firebase is not configured yet.');
    }
    try {
      await sendPasswordResetEmail(auth, email);
      notify('Password reset email sent!');
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const changePassword = async (currentPasswordOrNew, newPasswordArg, confirmPasswordArg) => {
    // Supports both changePassword(currentPassword, newPassword, confirmPassword) and legacy changePassword(newPassword)
    const isLegacy = newPasswordArg === undefined;
    const payload = isLegacy
      ? { new_password: currentPasswordOrNew, confirm_password: currentPasswordOrNew }
      : {
          current_password: currentPasswordOrNew,
          new_password: newPasswordArg,
          confirm_password: confirmPasswordArg ?? newPasswordArg,
        };
    await apiFetch('/users/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    notify('Password updated successfully');
  };

  const addToCart = async (productId, variationId = null, quantity = 1, openDrawer = true) => {
    setCartLoading(true);
    try {
      const res = await apiFetch('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, variation_id: variationId, quantity }),
      });
      setCart(res.data);
      notify('Added to cart');
      if (openDrawer) setCartDrawerOpen(true);
    } catch (err) {
      notify(err.message || 'Could not add to cart', 'error');
    } finally {
      setCartLoading(false);
    }
  };

  const updateCartItem = async (itemId, quantity) => {
    setCartLoading(true);
    try {
      const res = await apiFetch(`/cart/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setCart(res.data);
    } catch (err) {
      notify(err.message || 'Failed to update cart', 'error');
    } finally {
      setCartLoading(false);
    }
  };

  const removeCartItem = async (itemId) => {
    setCartLoading(true);
    try {
      const res = await apiFetch(`/cart/items/${itemId}`, { method: 'DELETE' });
      setCart(res.data);
      notify('Removed from cart');
    } catch (err) {
      notify(err.message || 'Failed to remove item', 'error');
    } finally {
      setCartLoading(false);
    }
  };

  const clearCart = async () => {
    try {
      const res = await apiFetch('/cart', { method: 'DELETE' });
      setCart(res.data);
    } catch {
      setCart({ items: [], subtotal: 0, discount_amount: 0, total_amount: 0, item_count: 0 });
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        profile: user,
        isAuthenticated: Boolean(user && getStoredToken()),
        authLoading,
        login,
        register,
        loginWithGoogle,
        logout,
        resetPassword,
        changePassword,
        refreshProfile,
        getDashboardPath,
        authDrawerOpen,
        setAuthDrawerOpen,
        cart,
        cartLoading,
        cartDrawerOpen,
        setCartDrawerOpen,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        notify,
        siteSettings,
        refreshSiteSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
