import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService';
import { ROLES } from '../utils/constants';

const AuthContext = createContext(null);

export function isAdminUser(user) {
  if (!user || !user.role) return false;
  return (
    Number(user.role.roleId) === ROLES.ADMIN_ROLE_ID &&
    String(user.role.roleName || '').trim().toLowerCase() === 'admin'
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);

  // Restore session strictly from backend /api/auth/me (HttpOnly JWT cookie)
  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const currentUser = await authService.getCurrentUser();
        if (active && currentUser?.userId) {
          setUser(currentUser);
          await authService.ensureCsrf();
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setInitializing(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('csn:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('csn:unauthorized', handleUnauthorized);
  }, []);

  const loginOfficer = useCallback(async (mobileNo, password) => {
    setLoading(true);
    try {
      const userData = await authService.loginOfficer(mobileNo, password);
      await authService.ensureCsrf();
      setUser(userData);
      return userData;
    } finally {
      setLoading(false);
    }
  }, []);

  const loginAdmin = useCallback(async (mobileNo, password, roleId = ROLES.ADMIN_ROLE_ID) => {
    setLoading(true);
    try {
      const userData = await authService.loginAdmin(roleId, mobileNo, password);
      await authService.ensureCsrf();
      setUser(userData);
      return userData;
    } finally {
      setLoading(false);
    }
  }, []);

  const loginWithOtp = useCallback(async (mobileNo, otp) => {
    setLoading(true);
    try {
      const userData = await authService.loginWithOtp(mobileNo, otp);
      await authService.ensureCsrf();
      setUser(userData);
      return userData;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const username = user?.firstName;
    try {
      await authService.logout(username);
    } catch {
      // Clear React state even if network fails
    } finally {
      setUser(null);
    }
  }, [user]);

  const value = useMemo(() => {
    const isAdmin = isAdminUser(user);
    return {
      user,
      loading: initializing || loading,
      isAuthenticated: Boolean(user?.userId),
      isAdmin,
      isOfficer: Boolean(user?.userId) && !isAdmin,
      roleName: isAdmin ? ROLES.ADMIN : user?.role?.roleName || ROLES.OFFICER,
      loginOfficer,
      loginAdmin,
      loginWithOtp,
      logout,
      updateSessionUser: setUser,
    };
  }, [user, initializing, loading, loginOfficer, loginAdmin, loginWithOtp, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
