import { useEffect, useRef, useState } from "react";
import { LuArrowLeft, LuArrowRight, LuShieldCheck } from "react-icons/lu";
import api from "../services/api";

function OtpVerification({
  email,
  tempToken,
  onBack,
  onSuccess,
  title = "Two-Factor Verification",
  backLabel = "Back",
}) {
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const otpRefs = useRef([]);

  useEffect(() => {
    const timer = setTimeout(() => otpRefs.current[0]?.focus(), 80);
    return () => clearTimeout(timer);
  }, []);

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

  const handleVerify = async (e) => {
    e.preventDefault();
    const code = otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setError("");
    setInfo("");
    setVerifying(true);

    try {
      const response = await api.post("/auth/verify-2fa", {
        tempToken,
        otp: code,
      });
      onSuccess(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid or expired verification code."
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfo("");
    setResending(true);

    try {
      await api.post("/auth/resend-2fa", { tempToken });
      setOtpDigits(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
      setInfo("A new 6-digit verification code has been sent.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend code.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-otp-wrap">
      <div className="auth-otp-header">
        <div className="auth-otp-shield">
          <LuShieldCheck size={26} />
        </div>
        <h2 className="auth-card-title">{title}</h2>
        <p className="auth-card-subtitle">
          Enter the 6-digit code sent to <strong>{email}</strong>
        </p>
      </div>

      {info && (
        <p role="status" className="auth-success">
          {info}
        </p>
      )}

      <form onSubmit={handleVerify} className="auth-form">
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
              disabled={verifying}
              aria-label={`Verification digit ${index + 1}`}
              className="auth-otp-box"
            />
          ))}
        </div>

        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="auth-submit-btn"
          disabled={verifying}
        >
          <span>{verifying ? "Verifying..." : "Verify & Continue"}</span>
          <LuArrowRight size={16} />
        </button>
      </form>

      <div className="auth-otp-actions">
        <button
          type="button"
          className="auth-otp-link"
          onClick={onBack}
          disabled={verifying || resending}
        >
          <LuArrowLeft size={14} />
          <span>{backLabel}</span>
        </button>

        <button
          type="button"
          className="auth-otp-link auth-otp-link--accent"
          onClick={handleResend}
          disabled={verifying || resending}
        >
          {resending ? "Sending..." : "Resend Code"}
        </button>
      </div>
    </div>
  );
}

export default OtpVerification;
