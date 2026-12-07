import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LuArrowLeft,
  LuArrowRight,
  LuEye,
  LuEyeOff,
  LuKeyRound,
} from "react-icons/lu";
import api from "../services/api";
import ThemeToggle from "../components/ThemeToggle";
import signupHeroImg from "../assets/signup-hero.png";
import "./AuthPage.css";

function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const otpRefs = useRef([]);

  const handleSendCode = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/forgot-password", {
        email: cleanEmail,
      });

      if (response.data?.resetToken) {
        setResetToken(response.data.resetToken);
        setOtpDigits(["", "", "", "", "", ""]);
        setStep("reset");
        setInfo("Password reset code sent to your email.");
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to send reset code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError("");
    setInfo("");
    setResending(true);

    try {
      const response = await api.post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });
      if (response.data?.resetToken) {
        setResetToken(response.data.resetToken);
      }
      setOtpDigits(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
      setInfo("A new reset code has been sent to your email.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend code.");
    } finally {
      setResending(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const updated = [...otpDigits];
    updated[index] = value.slice(-1);
    setOtpDigits(updated);
    setError("");

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;

    const updated = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i += 1) {
      updated[i] = pasted[i];
    }
    setOtpDigits(updated);
    setError("");
    const nextIndex = Math.min(pasted.length, 5);
    otpRefs.current[nextIndex]?.focus();
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const code = otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    if (newPassword.trim().length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/reset-password", {
        resetToken,
        otp: code,
        newPassword,
      });

      navigate("/login", {
        replace: true,
        state: {
          message:
            response.data?.message ||
            "Password reset successful! Please sign in with your new password.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to reset password. Please check your code."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-page">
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
      </aside>

      <main className="auth-form-panel">
        <div className="auth-theme-corner">
          <ThemeToggle />
        </div>
        <div className="auth-card">
          <div className="auth-eyebrow">
            <span className="auth-eyebrow-badge">
              <LuKeyRound size={11} />
            </span>
            Account Recovery
          </div>

          {step === "email" ? (
            <>
              <h2 className="auth-card-title">Forgot Password?</h2>
              <p className="auth-card-subtitle">
                Enter your email address and we&apos;ll send a 6-digit reset
                code.
              </p>

              <form onSubmit={handleSendCode} className="auth-form">
                <div className="auth-field">
                  <label htmlFor="reset-email" className="auth-label">
                    Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    className="auth-input"
                    placeholder="alex@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                {error && (
                  <p role="alert" className="auth-error">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={loading}
                >
                  <span>{loading ? "Sending Code..." : "Send Reset Code"}</span>
                  <LuArrowRight size={16} />
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="auth-card-title">Reset Password</h2>
              <p className="auth-card-subtitle">
                Enter the 6-digit code sent to <strong>{email}</strong> and your
                new password.
              </p>

              {info && (
                <p role="status" className="auth-success">
                  {info}
                </p>
              )}

              <form onSubmit={handleResetPassword} className="auth-form">
                <div className="auth-otp-grid" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      disabled={loading}
                      aria-label={`Reset code digit ${index + 1}`}
                      className="auth-otp-box"
                    />
                  ))}
                </div>

                <div className="auth-field">
                  <label htmlFor="reset-new-password" className="auth-label">
                    New Password
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="reset-new-password"
                      type={showNewPassword ? "text" : "password"}
                      className="auth-input auth-input--with-icon"
                      placeholder="At least 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={
                        showNewPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showNewPassword ? (
                        <LuEyeOff size={16} />
                      ) : (
                        <LuEye size={16} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="auth-field">
                  <label
                    htmlFor="reset-confirm-password"
                    className="auth-label"
                  >
                    Confirm New Password
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      className="auth-input auth-input--with-icon"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={loading}
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showConfirmPassword ? (
                        <LuEyeOff size={16} />
                      ) : (
                        <LuEye size={16} />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="auth-error">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={loading}
                >
                  <span>{loading ? "Resetting..." : "Reset Password"}</span>
                  <LuArrowRight size={16} />
                </button>
              </form>

              <div className="auth-otp-actions">
                <button
                  type="button"
                  className="auth-otp-link"
                  onClick={() => {
                    setStep("email");
                    setError("");
                    setInfo("");
                  }}
                  disabled={loading || resending}
                >
                  <LuArrowLeft size={14} />
                  <span>Change Email</span>
                </button>

                <button
                  type="button"
                  className="auth-otp-link auth-otp-link--accent"
                  onClick={handleResendCode}
                  disabled={loading || resending}
                >
                  {resending ? "Sending..." : "Resend Code"}
                </button>
              </div>
            </>
          )}

          <p className="auth-footer-text">
            Remember your password?{" "}
            <Link to="/login" className="auth-footer-link">
              Back to Login
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default ForgotPasswordPage;
