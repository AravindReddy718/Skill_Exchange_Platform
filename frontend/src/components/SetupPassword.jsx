import { useState } from "react";
import { LuArrowRight, LuEye, LuEyeOff, LuLock } from "react-icons/lu";
import api from "../services/api";

function SetupPassword({ email, onComplete }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword.trim().length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/setup-password", {
        newPassword,
      });

      if (response.data?.success) {
        onComplete(response.data.user);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to set password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-otp-wrap">
      <div className="auth-otp-header">
        <div className="auth-otp-shield">
          <LuLock size={24} />
        </div>
        <h2 className="auth-card-title">Set Up Your Password</h2>
        <p className="auth-card-subtitle">
          Create a password for <strong>{email}</strong> so you can also sign in
          with email and password anytime.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label htmlFor="setup-new-password" className="auth-label">
            New Password
          </label>
          <div className="auth-input-wrap">
            <input
              id="setup-new-password"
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
              aria-label={showNewPassword ? "Hide password" : "Show password"}
            >
              {showNewPassword ? <LuEyeOff size={16} /> : <LuEye size={16} />}
            </button>
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="setup-confirm-password" className="auth-label">
            Confirm Password
          </label>
          <div className="auth-input-wrap">
            <input
              id="setup-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              className="auth-input auth-input--with-icon"
              placeholder="Re-enter your password"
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

        <button type="submit" className="auth-submit-btn" disabled={loading}>
          <span>{loading ? "Saving..." : "Save Password & Continue"}</span>
          <LuArrowRight size={16} />
        </button>
      </form>
    </div>
  );
}

export default SetupPassword;
