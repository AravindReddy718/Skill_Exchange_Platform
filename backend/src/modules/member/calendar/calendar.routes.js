import express from "express";
import {
  scheduleSession,
  getSessions,
  getSession,
  editSession,
  cancel,
  complete,
} from "./calendar.controller.js";

import authMiddleware from "../../../middleware/authMiddleware.js";
import roleMiddleware from "../../../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authMiddleware, roleMiddleware("member"));

// Schedule a session
router.post("/", scheduleSession);

// Get all sessions (optional filter: ?status=scheduled)
router.get("/", getSessions);

// Get a specific session
router.get("/:sessionId", getSession);

// Update session details
router.put("/:sessionId", editSession);

// Cancel a session
router.patch("/:sessionId/cancel", cancel);

// Mark session as completed
router.patch("/:sessionId/complete", complete);

export default router;