import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch {
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const completeAuthSession = ({ token, user: authUser }) => {
    localStorage.setItem("token", token);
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
    localStorage.removeItem("token");
    setUser(null);
  };

  const updateUser = (updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  const value = {
    user,
    loading,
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
