import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LuLogOut, LuMenu, LuUser, LuX } from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";
import "./MemberLayout.css";

const MEMBER_LINKS = [
  { to: "/member/discovery", label: "Discover" },
  { to: "/member/exchanges", label: "Exchanges" },
  { to: "/member/calendar", label: "Calendar" },
  { to: "/member/community", label: "Community" },
  { to: "/member/chat", label: "Chat" },
  { to: "/member/profile", label: "Profile" },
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
            {MEMBER_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `member-nav-link ${isActive ? "active" : ""}`
                }
              >
                {item.label}
              </NavLink>
            ))}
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
          {MEMBER_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `member-nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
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
    </div>
  );
}
