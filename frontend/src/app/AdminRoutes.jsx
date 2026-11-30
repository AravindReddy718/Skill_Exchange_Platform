import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "../layouts/AdminLayout";
import OverviewPage from "../features/admin/overview/OverviewPage";
import UsersPage from "../features/admin/users/UsersPage";

function AdminSectionPlaceholder({ title }) {
  return (
    <section className="admin-placeholder-card">
      <h2>{title}</h2>
      <p>Ready for Phase 2 implementation.</p>
    </section>
  );
}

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
        <Route path="verifications" element={<AdminSectionPlaceholder title="Verification Requests" />} />
        <Route path="skills" element={<AdminSectionPlaceholder title="Categories & Skills" />} />
        <Route path="exchanges" element={<AdminSectionPlaceholder title="Exchanges & Sessions" />} />
        <Route path="moderation" element={<AdminSectionPlaceholder title="Reports & Moderation" />} />
      </Route>
    </Routes>
  );
}

export default AdminRoutes;
