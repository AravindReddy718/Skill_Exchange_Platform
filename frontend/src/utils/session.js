export const SESSION_DURATION_MS = 3 * 60 * 60 * 1000; // 3 hours (10,800 seconds)
export const SESSION_EXPIRED_MESSAGE =
  "Your session has expired. Please log in again.";

export const TOKEN_KEY = "token";
export const EXPIRES_AT_KEY = "sessionExpiresAt";
export const EXPIRED_FLAG_KEY = "sessionExpired";
export const SESSION_EXPIRED_EVENT = "skillswap:session-expired";

const PUBLIC_AUTH_PATHS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/google",
  "/auth/verify-2fa",
  "/auth/resend-2fa",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

let expiryBroadcastPending = false;

export function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const json = atob(padded);
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getJwtExpirationMs(token) {
  const payload = decodeJwtPayload(token);
  if (!payload || payload.purpose) return null;

  if (
    typeof payload.iat !== "number" ||
    !Number.isFinite(payload.iat) ||
    typeof payload.exp !== "number" ||
    !Number.isFinite(payload.exp) ||
    payload.exp <= payload.iat
  ) {
    return null;
  }

  const jwtExpMs = payload.exp * 1000;
  const maxFromIatMs = payload.iat * 1000 + SESSION_DURATION_MS;
  return Math.min(jwtExpMs, maxFromIatMs);
}

export function computeSessionExpiresAt(token) {
  const jwtExpMs = getJwtExpirationMs(token);
  if (jwtExpMs === null) {
    return null;
  }

  return Math.min(jwtExpMs, Date.now() + SESSION_DURATION_MS);
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getSessionExpiresAt(token = getStoredToken()) {
  if (!token) return null;

  const jwtExpMs = getJwtExpirationMs(token);
  if (jwtExpMs === null) {
    return null;
  }

  try {
    const raw = localStorage.getItem(EXPIRES_AT_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.min(jwtExpMs, parsed);
      }
    }
  } catch {
    // Ignore storage access errors
  }

  return jwtExpMs;
}

export function isSessionExpired(token = getStoredToken()) {
  if (!token) return false;
  const expiresAt = getSessionExpiresAt(token);
  if (expiresAt === null) return true;
  return Date.now() >= expiresAt;
}

export function saveAuthSession(token) {
  const expiresAt = computeSessionExpiresAt(token);
  if (expiresAt === null || Date.now() >= expiresAt) {
    clearAuthSession({ markExpired: false });
    return null;
  }

  expiryBroadcastPending = false;
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EXPIRES_AT_KEY, String(expiresAt));
    localStorage.removeItem(EXPIRED_FLAG_KEY);
  } catch {
    // Ignore storage access errors
  }
  return expiresAt;
}

export function clearAuthSession({ markExpired = false } = {}) {
  try {
    if (markExpired) {
      localStorage.setItem(EXPIRED_FLAG_KEY, "1");
    } else {
      localStorage.removeItem(EXPIRED_FLAG_KEY);
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRES_AT_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function hasSessionExpiredFlag() {
  try {
    return localStorage.getItem(EXPIRED_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearSessionExpiredFlag() {
  try {
    localStorage.removeItem(EXPIRED_FLAG_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function normalizePathname(rawUrl = "") {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  try {
    const isAbsolute = /^https?:\/\//i.test(trimmed) || trimmed.startsWith("//");
    const parsed = isAbsolute
      ? new URL(trimmed, "http://localhost")
      : new URL(trimmed.startsWith("/") ? trimmed : `/${trimmed}`, "http://localhost");
    return parsed.pathname.replace(/\/+$/, "") || "/";
  } catch {
    const pathOnly = trimmed.split(/[?#]/)[0];
    const withLeadingSlash = pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`;
    return withLeadingSlash.replace(/\/+$/, "") || "/";
  }
}

export function isPublicAuthRequest(url = "", baseURL = "") {
  if (typeof url !== "string" || !url.trim()) return false;

  let pathname = normalizePathname(url);
  if (!pathname) return false;

  if (typeof baseURL === "string" && baseURL.trim()) {
    const basePathname = normalizePathname(baseURL);
    if (
      basePathname &&
      basePathname !== "/" &&
      (pathname === basePathname || pathname.startsWith(`${basePathname}/`))
    ) {
      pathname = pathname.slice(basePathname.length) || "/";
    }
  } else if (pathname.startsWith("/api/")) {
    pathname = pathname.slice("/api".length) || "/";
  }

  return PUBLIC_AUTH_PATHS.has(pathname);
}

export function notifySessionExpired({ markExpired = true } = {}) {
  clearAuthSession({ markExpired });
  if (typeof window === "undefined" || expiryBroadcastPending) return;
  expiryBroadcastPending = true;
  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { markExpired } })
  );
  setTimeout(() => {
    expiryBroadcastPending = false;
  }, 50);
}
