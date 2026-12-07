import crypto from "crypto";
import { Resend } from "resend";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";

const AUTH_SESSION_TTL_SECONDS = 3 * 60 * 60; // 3 hours (10,800 seconds)

const ensureJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }
};


const sendOtpEmail = async (toEmail, userName, otp, purpose = "login") => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const isReset = purpose === "reset";

  const subject = isReset
    ? "SkillSwap Password Reset Code"
    : "Your SkillSwap Verification Code";

  const heading = isReset
    ? "Reset Your Password"
    : "SkillSwap Verification";

  const description = isReset
    ? "Use the verification code below to reset your password:"
    : "Use the verification code below to complete your sign-in:";

  const { data, error } = await resend.emails.send({
    from: "SkillSwap Security <onboarding@resend.dev>",
    to: [toEmail],
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #0d9488; margin-top: 0;">${heading}</h2>
        <p style="color: #374151; font-size: 14px;">Hi ${userName || "there"},</p>
        <p style="color: #374151; font-size: 14px;">${description}</p>
        <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0f766e;">${otp}</span>
        </div>
        <p style="color: #6b7280; font-size: 12px;">This code expires in 10 minutes. If you didn't request this, please ignore this email.</p>
      </div>
    `,
  });

  if (error) {
    console.error("Resend email error:", error);
    throw new Error("Failed to send verification email.");
  }

  console.log("OTP email sent successfully:", data?.id);

  return true;
};


const generateAndSaveOtp = async (user, purpose = "login") => {
  const otp = crypto.randomInt(100000, 999999).toString();
  user.twoFactorOtp = await bcrypt.hash(otp, 10);
  user.twoFactorOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  await sendOtpEmail(user.email, user.name, otp, purpose);
  return otp;
};

const create2FAChallenge = async (user, message) => {
  ensureJwtSecret();
  await generateAndSaveOtp(user);

  const tempToken = jwt.sign(
    { id: user._id, purpose: "2fa" },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );

  return {
    require2FA: true,
    tempToken,
    email: user.email,
    message,
  };
};

const issueAuthResponse = (user) => {
  ensureJwtSecret();

  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: AUTH_SESSION_TTL_SECONDS }
  );

  return {
    token,
    user: {
      id: user._id,
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      profilePicture: user.profilePicture || "",
      hasPassword: user.hasPassword !== false,
      twoFactorEnabled: user.twoFactorEnabled !== false,
    },
  };
};

const generateUniqueUsername = async (email) => {
  const base = (email.split("@")[0] || "member")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 18) || "member";

  let candidate = base;
  let exists = await User.findOne({ username: candidate }).select("_id");
  while (exists) {
    const suffix = crypto.randomInt(1000, 9999);
    candidate = `${base}_${suffix}`;
    exists = await User.findOne({ username: candidate }).select("_id");
  }
  return candidate;
};

const registerUser = async ({ name, username, email, password }) => {
  const cleanName = name.trim();
  const cleanUsername = username.trim().toLowerCase();
  const cleanEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    $or: [{ email: cleanEmail }, { username: cleanUsername }],
  });

  if (existingUser) {
    const error = new Error("Email or username already exists.");
    error.statusCode = 409;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await User.create({
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword,
      twoFactorEnabled: true,
    });

    return create2FAChallenge(
      user,
      "Account created! Verification code sent to your email."
    );
  } catch (error) {
    if (error.code === 11000) {
      const duplicateError = new Error("Email or username already exists.");
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};

const loginUser = async ({ email, password }) => {
  const cleanEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: cleanEmail });

  if (!user) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  if (user.isSuspended) {
    const error = new Error("Your account has been suspended.");
    error.statusCode = 403;
    throw error;
  }

  if (user.twoFactorEnabled !== false) {
    return create2FAChallenge(user, "Verification code sent to your email.");
  }

  return issueAuthResponse(user);
};

const googleAuthUser = async ({ name, email, photo }) => {
  const cleanEmail = email.trim().toLowerCase();
  let user = await User.findOne({ email: cleanEmail });

  if (user) {
    if (user.isSuspended) {
      const error = new Error("Your account has been suspended.");
      error.statusCode = 403;
      throw error;
    }

    if (!user.profilePicture && photo) {
      user.profilePicture = photo;
      await user.save();
    }

    if (user.twoFactorEnabled !== false) {
      return create2FAChallenge(user, "Verification code sent to your email.");
    }

    return issueAuthResponse(user);
  }

  const generatedPassword = crypto.randomBytes(16).toString("hex");
  const hashedPassword = await bcrypt.hash(generatedPassword, 10);
  const username = await generateUniqueUsername(cleanEmail);

  const newUser = await User.create({
    name: (name && name.trim()) || cleanEmail.split("@")[0],
    username,
    email: cleanEmail,
    password: hashedPassword,
    profilePicture: photo || "",
    role: "member",
    authProvider: "google",
    hasPassword: false,
    twoFactorEnabled: true,
  });

  return create2FAChallenge(
    newUser,
    "Account created! Verification code sent to your email."
  );
};

const verifyTwoFactor = async ({ tempToken, otp }) => {
  ensureJwtSecret();

  let decoded;
  try {
    decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
  } catch {
    const error = new Error("2FA session expired. Please sign in again.");
    error.statusCode = 401;
    throw error;
  }

  if (decoded.purpose !== "2fa") {
    const error = new Error("Invalid verification session.");
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  if (!user.twoFactorOtp || !user.twoFactorOtpExpires) {
    const error = new Error(
      "No active verification code. Please request a new one."
    );
    error.statusCode = 400;
    throw error;
  }

  if (user.twoFactorOtpExpires < new Date()) {
    const error = new Error(
      "Verification code has expired. Please request a new one."
    );
    error.statusCode = 400;
    throw error;
  }

  const isOtpValid = await bcrypt.compare(
    otp.toString().trim(),
    user.twoFactorOtp
  );

  if (!isOtpValid) {
    const error = new Error("Invalid verification code.");
    error.statusCode = 400;
    throw error;
  }

  user.twoFactorOtp = null;
  user.twoFactorOtpExpires = null;
  await user.save();

  return issueAuthResponse(user);
};

const resendTwoFactor = async ({ tempToken }) => {
  ensureJwtSecret();

  let decoded;
  try {
    decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
  } catch {
    const error = new Error("2FA session expired. Please sign in again.");
    error.statusCode = 401;
    throw error;
  }

  if (decoded.purpose !== "2fa") {
    const error = new Error("Invalid verification session.");
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  await generateAndSaveOtp(user);

  return {
    message: "A new verification code has been sent.",
  };
};

const toggleTwoFactor = async (userId, enabled) => {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  user.twoFactorEnabled = Boolean(enabled);
  if (!user.twoFactorEnabled) {
    user.twoFactorOtp = null;
    user.twoFactorOtpExpires = null;
  }
  await user.save();

  return {
    twoFactorEnabled: user.twoFactorEnabled,
  };
};

const forgotPassword = async ({ email }) => {
  ensureJwtSecret();
  const cleanEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: cleanEmail });

  if (!user) {
    const error = new Error("No account found with this email address.");
    error.statusCode = 404;
    throw error;
  }

  const otp = crypto.randomInt(100000, 999999).toString();
  user.resetPasswordOtp = await bcrypt.hash(otp, 10);
  user.resetPasswordOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  await sendOtpEmail(user.email, user.name, otp, "reset");

  const resetToken = jwt.sign(
    { id: user._id, purpose: "password-reset" },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );

  return {
    resetToken,
    email: user.email,
    message: "Password reset code sent to your email.",
  };
};

const resetPassword = async ({ resetToken, otp, newPassword }) => {
  ensureJwtSecret();

  let decoded;
  try {
    decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
  } catch {
    const error = new Error("Reset session expired. Please request a new code.");
    error.statusCode = 401;
    throw error;
  }

  if (decoded.purpose !== "password-reset") {
    const error = new Error("Invalid reset session.");
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
    const error = new Error(
      "No active password reset request. Please request a new code."
    );
    error.statusCode = 400;
    throw error;
  }

  if (user.resetPasswordOtpExpires < new Date()) {
    const error = new Error(
      "Verification code has expired. Please request a new one."
    );
    error.statusCode = 400;
    throw error;
  }

  const isOtpValid = await bcrypt.compare(
    otp.toString().trim(),
    user.resetPasswordOtp
  );
  if (!isOtpValid) {
    const error = new Error("Invalid verification code.");
    error.statusCode = 400;
    throw error;
  }

  user.password = await bcrypt.hash(newPassword.trim(), 10);
  user.hasPassword = true;
  user.resetPasswordOtp = null;
  user.resetPasswordOtpExpires = null;
  await user.save();

  return {
    message:
      "Password reset successful! You can now sign in with your new password.",
  };
};

const setupPassword = async (userId, newPassword) => {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  user.password = await bcrypt.hash(newPassword.trim(), 10);
  user.hasPassword = true;
  await user.save();

  return {
    user: issueAuthResponse(user).user,
    message: "Password created successfully!",
  };
};

export {
  registerUser,
  loginUser,
  googleAuthUser,
  verifyTwoFactor,
  resendTwoFactor,
  toggleTwoFactor,
  forgotPassword,
  resetPassword,
  setupPassword,
};
