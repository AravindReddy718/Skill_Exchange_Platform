import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LuArrowRight, LuEye, LuEyeOff, LuLock } from "react-icons/lu";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { SESSION_EXPIRED_MESSAGE } from "../utils/session";
import OtpVerification from "../components/OtpVerification";
import SetupPassword from "../components/SetupPassword";
import ThemeToggle from "../components/ThemeToggle";
import signupHeroImg from "../assets/signup-hero.png";
import "./AuthPage.css";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [infoNote, setInfoNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [twoFactorState, setTwoFactorState] = useState(null);
  const [setupPasswordUser, setSetupPasswordUser] = useState(null);

  const {
    login,
    googleLogin,
    completeAuthSession,
    updateUser,
    sessionExpired,
    clearSessionExpiredNotice,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.message || "";

  const redirectAfterAuth = (authUser) => {
    navigate(authUser.role === "admin" ? "/admin" : "/member", {
      replace: true,
    });
  };

  const handleAuthComplete = (authUser) => {
    if (authUser.hasPassword === false) {
      setTwoFactorState(null);
      setSetupPasswordUser(authUser);
      return;
    }
    redirectAfterAuth(authUser);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfoNote("");
    clearSessionExpiredNotice();
    setSubmitting(true);

    try {
      const result = await login({ email, password });
      if (result.require2FA) {
        setTwoFactorState({
          email: result.email,
          tempToken: result.tempToken,
          message: result.message,
        });
        return;
      }

      redirectAfterAuth(result.user);
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setInfoNote("");
    clearSessionExpiredNotice();

    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setError(
        "Google Sign-In is not configured yet. Add your VITE_FIREBASE_* keys to frontend/.env."
      );
      return;
    }

    setGoogleSubmitting(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const authResult = await googleLogin({
        name: result.user.displayName || "",
        email: result.user.email,
        photo: result.user.photoURL || "",
      });

      if (authResult.require2FA) {
        setTwoFactorState({
          email: authResult.email,
          tempToken: authResult.tempToken,
          message: authResult.message,
        });
        return;
      }

      handleAuthComplete(authResult.user);
    } catch (err) {
      if (err.code === "auth/popup-closed-by-user") {
        setError("Google sign-in popup was closed.");
      } else {
        setError(
          err.response?.data?.message ||
            "Could not sign in with Google. Please try again."
        );
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="auth-split-page">
      {/* Left Brand Showcase */}
      <aside className="auth-brand-panel">
        <Link to="/" className="auth-brand-logo">
          <span className="auth-brand-mark">S</span>
          <span>SkillSwap</span>
        </Link>

        <div className="auth-brand-copy">
          <h1 className="auth-brand-title">
            Swap skills.
            <br />
            Grow together.
          </h1>
          <p className="auth-brand-subtitle">
            Teach what you know, learn what you love. Join a community where
            every skill is currency.
          </p>
        </div>

        <div className="auth-brand-illustration">
          <img
            src={signupHeroImg}
            alt="Two people exchanging coding and music skills"
            className="auth-brand-illustration-img"
          />
        </div>

        <div className="auth-brand-pills">
          <span className="auth-swap-chip">
            <span className="auth-swap-dot" />
            Teach Python → Learn Guitar
          </span>
          <span className="auth-swap-chip auth-swap-chip--amber">
            <span className="auth-swap-dot" />
            Teach Design → Learn Spanish
          </span>
          <span className="auth-swap-chip">
            <span className="auth-swap-dot" />
            Teach Cooking → Learn Photography
          </span>
        </div>
      </aside>

      {/* Right Sign-In Card */}
      <main className="auth-form-panel">
        <div className="auth-theme-corner">
          <ThemeToggle />
        </div>
        <div className="auth-card">
          {setupPasswordUser ? (
            <SetupPassword
              email={setupPasswordUser.email}
              onComplete={(updatedUser) => {
                updateUser(updatedUser);
                redirectAfterAuth(updatedUser);
              }}
            />
          ) : twoFactorState ? (
            <OtpVerification
              email={twoFactorState.email}
              tempToken={twoFactorState.tempToken}
              backLabel="Back to Login"
              onBack={() => setTwoFactorState(null)}
              onSuccess={(data) => {
                const authUser = completeAuthSession(data);
                handleAuthComplete(authUser);
              }}
            />
          ) : (
            <>
              <div className="auth-eyebrow">
                <span className="auth-eyebrow-badge">
                  <LuLock size={11} />
                </span>
                Portal Access
              </div>
              <h2 className="auth-card-title">Login</h2>
              <p className="auth-card-subtitle">
                Welcome back to SkillSwap. Sign in to continue.
              </p>

          {sessionExpired && !error && (
            <p role="alert" className="auth-error">
              {SESSION_EXPIRED_MESSAGE}
            </p>
          )}
          {successMessage && (
            <p role="status" className="auth-success">
              {successMessage}
            </p>
          )}
          {infoNote && (
            <p role="status" className="auth-success">
              {infoNote}
            </p>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="email" className="auth-label">
                  Email
                </label>
                <span className="auth-label-hint">Work or personal</span>
              </div>
              <input
                id="email"
                type="email"
                className="auth-input"
                placeholder="alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="password" className="auth-label">
                  Password
                </label>
                <Link to="/forgot-password" className="auth-forgot-btn">
                  Forgot password?
                </Link>
              </div>
              <div className="auth-input-wrap">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="auth-input auth-input--with-icon"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <LuEyeOff size={16} /> : <LuEye size={16} />}
                </button>
              </div>
            </div>

            <label className="auth-remember-row">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Keep me signed in for this 3-hour session</span>
            </label>

            {error && (
              <p role="alert" className="auth-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting}
            >
              <span>{submitting ? "Logging in..." : "Login"}</span>
              <LuArrowRight size={16} />
            </button>
          </form>

          <div className="auth-divider">OR</div>

          <button
            type="button"
            className="auth-google-btn"
            onClick={handleGoogleSignIn}
            disabled={submitting || googleSubmitting}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.81Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.96-1.07 7.95-2.92l-3.87-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.25 14.26A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.55.38-2.26v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.36l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.64l4 3.1C6.2 6.89 8.86 4.77 12 4.77Z"
              />
            </svg>
            <span>
              {googleSubmitting ? "Connecting..." : "Continue with Google"}
            </span>
          </button>

          <p className="auth-footer-text">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="auth-footer-link">
              Register
            </Link>
          </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
