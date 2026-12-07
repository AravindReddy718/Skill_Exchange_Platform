
import axios from "axios";
import {
  SESSION_EXPIRED_MESSAGE,
  getSessionExpiresAt,
  getStoredToken,
  isPublicAuthRequest,
  isSessionExpired,
  notifySessionExpired,
} from "../utils/session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to authenticated requests and reject invalid/expired tokens
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    const effectiveBaseUrl = config.baseURL || api.defaults.baseURL;

    if (token) {
      if (
        !isPublicAuthRequest(config.url, effectiveBaseUrl) &&
        isSessionExpired(token)
      ) {
        const hasValidExp = getSessionExpiresAt(token) !== null;
        notifySessionExpired({ markExpired: hasValidExp });
        const message = hasValidExp
          ? SESSION_EXPIRED_MESSAGE
          : "Invalid session token. Please log in again.";
        const expiredError = new Error(message);
        expiredError.isSessionExpired = hasValidExp;
        expiredError.response = {
          status: 401,
          data: { message },
        };
        return Promise.reject(expiredError);
      }

      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle backend 401 responses on authenticated requests consistently
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const effectiveBaseUrl = error.config?.baseURL || api.defaults.baseURL;

    if (
      error.response?.status === 401 &&
      !isPublicAuthRequest(error.config?.url, effectiveBaseUrl) &&
      error.config?.headers?.Authorization
    ) {
      notifySessionExpired();
    }

    return Promise.reject(error);
  }
);

export default api;
