
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

import ProfilePage from "../features/member/profile/ProfilePage";
import DiscoveryPage from "../features/member/discovery/DiscoveryPage";
import ExchangesPage from "../features/member/exchanges/ExchangesPage";
import ChatPage from "../features/member/chat/ChatPage";
import CommunityPage from "../features/member/community/CommunityPage";
import CalendarPage from "../features/member/calendar/CalendarPage";

function MemberRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/member/profile" replace />}
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={["member"]}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/discovery"
        element={
          <ProtectedRoute allowedRoles={["member"]}>
            <DiscoveryPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/exchanges"
        element={
          <ProtectedRoute allowedRoles={["member"]}>
            <ExchangesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/community"
        element={
          <ProtectedRoute allowedRoles={["member"]}>
            <CommunityPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/chat"
        element={
          <ProtectedRoute allowedRoles={["member"]}>
            <ChatPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/calendar"
        element={
          <ProtectedRoute allowedRoles={["member"]}>
            <CalendarPage />
          </ProtectedRoute>
        }
      />

    </Routes>
  );
}

export default MemberRoutes;
