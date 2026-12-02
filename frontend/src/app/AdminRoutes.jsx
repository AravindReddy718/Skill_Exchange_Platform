import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "../layouts/AdminLayout";
import OverviewPage from "../features/admin/overview/OverviewPage";
import UsersPage from "../features/admin/users/UsersPage";
import VerificationsPage from "../features/admin/verifications/VerificationsPage";
import SkillsPage from "../features/admin/skills/SkillsPage";
import ExchangesPage from "../features/admin/exchanges/ExchangesPage";
import ModerationPage from "../features/admin/moderation/ModerationPage";

function AdminRoutes() {
  return (
    <Routes>
      <Route
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<OverviewPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="verifications" element={<VerificationsPage />} />
        <Route path="skills" element={<SkillsPage />} />
        <Route path="exchanges" element={<ExchangesPage />} />
        <Route path="moderation" element={<ModerationPage />} />
      </Route>
    </Routes>
  );
}

export default AdminRoutes;
