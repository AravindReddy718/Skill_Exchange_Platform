
import express from "express";
import cors from "cors";
import authRoutes from "./modules/auth/auth.routes.js";
import adminVerificationsRoutes from "./modules/admin/verifications/verifications.routes.js";
import adminSkillsRoutes from "./modules/admin/skills/skills.routes.js";
import adminExchangesRoutes from "./modules/admin/exchanges/exchanges.routes.js";
import adminUsersRoutes from "./modules/admin/users/users.routes.js";
import adminOverviewRoutes from "./modules/admin/overview/overview.routes.js";
import adminModerationRoutes from "./modules/admin/moderation/moderation.routes.js";
import errorMiddleware from "./middleware/errorMiddleware.js";
import profileRoutes from "./modules/member/profile/profile.routes.js";
import discoveryRoutes from "./modules/member/discovery/discovery.routes.js";
import exchangeRoutes from "./modules/member/exchanges/exchanges.routes.js";
import communityRoutes from "./modules/member/community/community.routes.js";
import chatRoutes from "./modules/member/chat/chat.routes.js";
import calendarRoutes from "./modules/member/calendar/calendar.routes.js";

const app = express();

// Global middlewares
app.use(cors());
app.use(express.json());

// Health check route
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Skill Exchange API is running",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Member profile routes
app.use("/api/member/profile", profileRoutes);

// Member discovery routes
app.use("/api/member/discovery", discoveryRoutes);

// Member exchange routes
app.use("/api/member/exchanges", exchangeRoutes);

// Member community routes
app.use("/api/member/community", communityRoutes);

// Member chat routes
app.use("/api/member/chat", chatRoutes);

// Member calendar routes
app.use("/api/member/calendar", calendarRoutes);

// Admin routes
app.use("/api/admin/verifications", adminVerificationsRoutes);
app.use("/api/admin/skills", adminSkillsRoutes);
app.use("/api/admin/exchanges", adminExchangesRoutes);
app.use("/api/admin/users", adminUsersRoutes);
app.use("/api/admin/overview", adminOverviewRoutes);
app.use("/api/admin/moderation", adminModerationRoutes);

// Centralized error handling (must be last)
app.use(errorMiddleware);

export default app;
