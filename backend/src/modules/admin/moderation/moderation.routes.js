import express from "express";
import authMiddleware from "../../../middleware/authMiddleware.js";
import roleMiddleware from "../../../middleware/roleMiddleware.js";
import {
  listReports,
  moderateReport,
} from "./moderation.controller.js";

const router = express.Router();

// Protect all moderation routes: must be logged in AND have role === "admin"
router.use(authMiddleware, roleMiddleware("admin"));

router.get("/", listReports);
router.patch("/:reportId", moderateReport);

export default router;
