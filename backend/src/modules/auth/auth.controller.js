import {
  registerUser,
  loginUser,
  googleAuthUser,
  verifyTwoFactor,
  resendTwoFactor,
  toggleTwoFactor,
  forgotPassword as forgotPasswordService,
  resetPassword as resetPasswordService,
  setupPassword as setupPasswordService,
} from "./auth.service.js";

const createValidationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const register = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body || {};

    if (!name || !username || !email || !password) {
      throw createValidationError("All fields are required.");
    }

    if (
      typeof name !== "string" ||
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      throw createValidationError("Invalid input types.");
    }

    const cleanName = name.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanUsername || !cleanEmail) {
      throw createValidationError("Fields cannot contain only spaces.");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      throw createValidationError("Please provide a valid email.");
    }

    if (password.length < 8) {
      throw createValidationError(
        "Password must contain at least 8 characters."
      );
    }

    const result = await registerUser({
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      password,
    });

    return res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw createValidationError("Email and password are required.");
    }

    if (typeof email !== "string" || typeof password !== "string") {
      throw createValidationError("Invalid input types.");
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw createValidationError("Email and password are required.");
    }

    const result = await loginUser({
      email: cleanEmail,
      password,
    });

    return res.status(200).json({
      success: true,
      message: result.message || "Login successful.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const googleAuth = async (req, res, next) => {
  try {
    const { name, email, photo } = req.body || {};

    if (!email || typeof email !== "string" || !email.trim()) {
      throw createValidationError("Google account email is required.");
    }

    const result = await googleAuthUser({
      name: typeof name === "string" ? name : "",
      email,
      photo: typeof photo === "string" ? photo : "",
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const verify2FA = async (req, res, next) => {
  try {
    const { tempToken, otp } = req.body || {};

    if (!tempToken || !otp) {
      throw createValidationError("Verification code is required.");
    }

    const result = await verifyTwoFactor({ tempToken, otp });

    return res.status(200).json({
      success: true,
      message: "Verification successful.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const resend2FA = async (req, res, next) => {
  try {
    const { tempToken } = req.body || {};

    if (!tempToken) {
      throw createValidationError("Invalid verification session.");
    }

    const result = await resendTwoFactor({ tempToken });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const update2FASetting = async (req, res, next) => {
  try {
    const { enabled } = req.body || {};

    if (typeof enabled !== "boolean") {
      throw createValidationError("enabled must be a boolean.");
    }

    const result = await toggleTwoFactor(req.user._id, enabled);

    return res.status(200).json({
      success: true,
      message: `Two-factor authentication ${
        result.twoFactorEnabled ? "enabled" : "disabled"
      }.`,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body || {};

    if (!email || typeof email !== "string" || !email.trim()) {
      throw createValidationError("Please enter your email address.");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim().toLowerCase())) {
      throw createValidationError("Please provide a valid email.");
    }

    const result = await forgotPasswordService({ email });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { resetToken, otp, newPassword } = req.body || {};

    if (!resetToken || !otp || !newPassword) {
      throw createValidationError(
        "Verification code and new password are required."
      );
    }

    if (typeof newPassword !== "string" || newPassword.trim().length < 8) {
      throw createValidationError(
        "New password must contain at least 8 characters."
      );
    }

    const result = await resetPasswordService({
      resetToken,
      otp,
      newPassword,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const setupPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body || {};

    if (typeof newPassword !== "string" || newPassword.trim().length < 8) {
      throw createValidationError(
        "Password must contain at least 8 characters."
      );
    }

    const result = await setupPasswordService(req.user._id, newPassword);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const getCurrentUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

export {
  register,
  login,
  googleAuth,
  verify2FA,
  resend2FA,
  update2FASetting,
  forgotPassword,
  resetPassword,
  setupPassword,
  getCurrentUser,
};
