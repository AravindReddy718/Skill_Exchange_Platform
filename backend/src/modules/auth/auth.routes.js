import express from "express";
import {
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
} from "./auth.controller.js";

import authMiddleware from "../../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/verify-2fa", verify2FA);
router.post("/resend-2fa", resend2FA);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Protected routes
router.get("/me", authMiddleware, getCurrentUser);
router.patch("/2fa", authMiddleware, update2FASetting);
router.post("/setup-password", authMiddleware, setupPassword);

export default router;
