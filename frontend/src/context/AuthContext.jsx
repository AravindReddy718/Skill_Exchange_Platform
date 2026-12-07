import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";
import {
  EXPIRED_FLAG_KEY,
  SESSION_EXPIRED_EVENT,
  TOKEN_KEY,
  clearAuthSession,
  clearSessionExpiredFlag,
  getSessionExpiresAt,
  getStoredToken,
  hasSessionExpiredFlag,
  isSessionExpired,
  saveAuthSession,
} from "../utils/session";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => {
    const token = getStoredToken();
    return Boolean(token) && !isSessionExpired(token);
  });
  const [sessionExpiresAt, setSessionExpiresAt] = useState(() =>
    getSessionExpiresAt()
  );
  const [sessionExpired, setSessionExpired] = useState(() => {
    const token = getStoredToken();
    if (token && isSessionExpired(token)) {
      const hasValidExp = getSessionExpiresAt(token) !== null;
      clearAuthSession({ markExpired: hasValidExp });
      return hasValidExp;
    }
    return hasSessionExpiredFlag();
  });

  const expireSession = useCallback(() => {
    clearAuthSession({ markExpired: true });
    setSessionExpiresAt(null);
    setSessionExpired(true);
    setUser(null);
  }, []);

  const syncSessionFromStorage = useCallback(async () => {
    const token = getStoredToken();

    if (!token) {
      setSessionExpiresAt(null);
      setSessionExpired(hasSessionExpiredFlag());
      setUser(null);
      setLoading(false);
      return;
    }

    const expiresAt = getSessionExpiresAt(token);
    if (expiresAt === null) {
      clearAuthSession({ markExpired: false });
      setSessionExpiresAt(null);
      setSessionExpired(false);
      setUser(null);
      setLoading(false);
      return;
    }

    if (Date.now() >= expiresAt) {
      expireSession();
      setLoading(false);
      return;
    }

    try {
      const response = await api.get("/auth/me");
      const currentExpiresAt = getSessionExpiresAt(token);
      if (currentExpiresAt === null || Date.now() >= currentExpiresAt) {
        expireSession();
        return;
      }
      setSessionExpiresAt(currentExpiresAt);
      setSessionExpired(false);
      setUser(response.data.user);
    } catch (err) {
      const isUnauthorized = err?.response?.status === 401;
      clearAuthSession({ markExpired: isUnauthorized });
      setSessionExpiresAt(null);
      setSessionExpired(isUnauthorized);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [expireSession]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token || isSessionExpired(token)) {
      return undefined;
    }

    let cancelled = false;

    const loadUser = async () => {
      try {
        const response = await api.get("/auth/me");
        if (cancelled) return;
        const expiresAt = getSessionExpiresAt(token);
        if (expiresAt === null || Date.now() >= expiresAt) {
          expireSession();
          return;
        }
        setSessionExpiresAt(expiresAt);
        setSessionExpired(false);
        setUser(response.data.user);
      } catch (err) {
        if (cancelled) return;
        const isUnauthorized = err?.response?.status === 401;
        clearAuthSession({ markExpired: isUnauthorized });
        setSessionExpiresAt(null);
        setSessionExpired(isUnauthorized);
        setUser(null);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadUser();

    return () => {
      cancelled = true;
    };
  }, [expireSession]);

  // Enforce fixed 3-hour session expiration timer and wake/focus check
  useEffect(() => {
    if (!user) return undefined;

    const token = getStoredToken();
    const expiresAt = sessionExpiresAt || getSessionExpiresAt(token);
    const remainingMs =
      token && expiresAt ? Math.max(0, expiresAt - Date.now()) : 0;

    const timer = setTimeout(() => {
      expireSession();
    }, remainingMs);

    const checkExpiration = () => {
      const currentToken = getStoredToken();
      if (!currentToken || isSessionExpired(currentToken)) {
        expireSession();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkExpiration();
      }
    };

    window.addEventListener("focus", checkExpiration);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", checkExpiration);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [user, sessionExpiresAt, expireSession]);

  // Synchronize session expiration, logout, and login across tabs
  useEffect(() => {
    const handleSessionExpiredEvent = (e) => {
      const markExpired = e?.detail?.markExpired !== false;
      setSessionExpiresAt(null);
      setSessionExpired(markExpired);
      setUser(null);
    };

    const handleStorageChange = (e) => {
      if (e.key === TOKEN_KEY) {
        if (!e.newValue) {
          setSessionExpiresAt(null);
          setSessionExpired(hasSessionExpiredFlag());
          setUser(null);
        } else if (e.newValue !== e.oldValue) {
          syncSessionFromStorage();
        }
      } else if (e.key === EXPIRED_FLAG_KEY && e.newValue === "1") {
        setSessionExpiresAt(null);
        setSessionExpired(true);
        setUser(null);
      } else if (e.key === null) {
        setSessionExpiresAt(null);
        setSessionExpired(false);
        setUser(null);
      }
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpiredEvent);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpiredEvent
      );
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [syncSessionFromStorage]);

  const completeAuthSession = ({ token, user: authUser }) => {
    const expiresAt = saveAuthSession(token);
    if (expiresAt === null) {
      setSessionExpiresAt(null);
      setSessionExpired(false);
      setUser(null);
      return null;
    }
    setSessionExpiresAt(expiresAt);
    setSessionExpired(false);
    setUser(authUser);
    return authUser;
  };

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    if (response.data.require2FA) {
      return response.data;
    }

    const authUser = completeAuthSession(response.data);
    return { user: authUser };
  };

  const register = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
  };

  const googleLogin = async (googleProfile) => {
    const response = await api.post("/auth/google", googleProfile);
    if (response.data.require2FA) {
      return response.data;
    }

    const authUser = completeAuthSession(response.data);
    return { user: authUser };
  };

  const update2FASetting = async (enabled) => {
    const response = await api.patch("/auth/2fa", { enabled });
    setUser((prev) =>
      prev ? { ...prev, twoFactorEnabled: response.data.twoFactorEnabled } : prev
    );
    return response.data;
  };

  const logout = () => {
    clearAuthSession({ markExpired: false });
    setSessionExpiresAt(null);
    setSessionExpired(false);
    setUser(null);
  };

  const clearSessionExpiredNotice = () => {
    clearSessionExpiredFlag();
    setSessionExpired(false);
  };

  const updateUser = (updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  const value = {
    user,
    loading,
    sessionExpired,
    clearSessionExpiredNotice,
    login,
    register,
    googleLogin,
    completeAuthSession,
    update2FASetting,
    logout,
    updateUser,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
    isMember: user?.role === "member",
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
