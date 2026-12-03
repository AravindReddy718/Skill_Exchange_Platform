import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LuArrowLeftRight,
  LuCalendar,
  LuCompass,
  LuLogOut,
  LuMenu,
  LuMessageCircle,
  LuUser,
  LuUsers,
  LuX,
} from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";
import "./MemberLayout.css";

const MEMBER_LINKS = [
  { to: "/member/discovery", label: "Discover", icon: LuCompass },
  { to: "/member/exchanges", label: "Exchanges", icon: LuArrowLeftRight },
  { to: "/member/calendar", label: "Calendar", icon: LuCalendar },
  { to: "/member/community", label: "Community", icon: LuUsers },
  { to: "/member/chat", label: "Chat", icon: LuMessageCircle },
  { to: "/member/profile", label: "Profile", icon: LuUser },
];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "M").slice(0, 2).toUpperCase();
}

export default function MemberLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isChatPage = location.pathname.startsWith("/member/chat");

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="member-shell">
      <header className="member-nav">
        <div className="member-nav-inner">
          <Link to="/member/discovery" className="member-brand">
            <span>SkillSwap</span>
            <span className="member-brand-dot" aria-hidden="true" />
          </Link>

          <nav className="member-nav-links" aria-label="Member navigation">
            {MEMBER_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `member-nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="member-nav-right">
            <ThemeToggle />

            <Link to="/member/profile" className="member-user-chip">
              <span className="member-user-avatar">
                {user?.profilePicture ? (
                  <img src={user.profilePicture} alt={user?.name || "Member"} />
                ) : (
                  getInitials(user?.name)
                )}
              </span>
              <div className="member-user-meta">
                <div className="member-user-name">
                  {user?.name || "Member"}
                </div>
                <div className="member-user-handle">
                  @{user?.username || "member"}
                </div>
              </div>
            </Link>

            <span className="member-nav-divider" aria-hidden="true" />

            <button
              type="button"
              className="member-logout-btn"
              onClick={handleLogout}
            >
              <LuLogOut size={15} />
              <span>Log Out</span>
            </button>

            <Link
              to="/member/profile"
              className="member-profile-icon-btn"
              aria-label="My Profile"
            >
              <LuUser size={16} />
            </Link>

            <button
              type="button"
              className="member-menu-toggle"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <LuX size={18} /> : <LuMenu size={18} />}
            </button>
          </div>
        </div>

        <nav
          className={`member-mobile-drawer ${menuOpen ? "open" : ""}`}
          aria-label="Mobile member navigation"
        >
          {MEMBER_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `member-nav-link ${isActive ? "active" : ""}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </header>

      <main className="member-main">
        <Outlet />
      </main>

      <footer className="member-footer">
        <div className="member-footer-inner">
          <span>
            © 2026 SkillSwap Platform. Rigor, trust, and peer-to-peer exchange.
          </span>
        </div>
      </footer>

      {!isChatPage && (
        <Link
          to="/member/chat"
          className="member-chat-fab"
          aria-label="Open Chat"
          title="Open Chats"
        >
          <LuMessageCircle size={22} />
        </Link>
      )}
    </div>
  );
}
