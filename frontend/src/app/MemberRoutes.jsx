import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import MemberLayout from "../layouts/MemberLayout";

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
        element={
          <ProtectedRoute allowedRoles={["member"]}>
            <MemberLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/member/profile" replace />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/discovery" element={<DiscoveryPage />} />
        <Route path="/exchanges" element={<ExchangesPage />} />
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
      </Route>
    </Routes>
  );
}

export default MemberRoutes;
