import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LuArrowLeftRight,
  LuFolderKanban,
  LuLayoutGrid,
  LuLogOut,
  LuMenu,
  LuShieldAlert,
  LuShieldCheck,
  LuUser,
  LuUsers,
} from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";
import "./AdminLayout.css";

const NAV_ITEMS = [
  {
    to: "/admin/overview",
    label: "Overview",
    title: "Platform Overview",
    subtitle: "Monitor platform growth, active swaps, and popular skills.",
    icon: <LuLayoutGrid className="admin-nav-icon" />,
  },
  {
    to: "/admin/users",
    label: "Users",
    title: "User Management",
    subtitle: "Search registered accounts, manage suspensions, and remove accounts.",
    icon: <LuUsers className="admin-nav-icon" />,
  },
  {
    to: "/admin/verifications",
    label: "Verifications",
    title: "Verification Requests",
    subtitle: "Review certificates and approve or reject verified peer badges.",
    icon: <LuShieldCheck className="admin-nav-icon" />,
  },
  {
    to: "/admin/skills",
    label: "Categories & Skills",
    title: "Categories & Skills",
    subtitle: "Manage official skill categories and remove spam skill listings.",
    icon: <LuFolderKanban className="admin-nav-icon" />,
  },
  {
    to: "/admin/exchanges",
    label: "Exchanges & Sessions",
    title: "Exchanges & Sessions",
    subtitle: "Monitor exchange requests and sessions, or force-cancel disputes.",
    icon: <LuArrowLeftRight className="admin-nav-icon" />,
  },
  {
    to: "/admin/moderation",
    label: "Reports & Moderation",
    title: "Reports & Moderation",
    subtitle: "Review reported users, posts, and comments to take moderation action.",
    icon: <LuShieldAlert className="admin-nav-icon" />,
  },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    function handleOutsideClick(e) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [profileMenuOpen]);

  const currentNav =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) || NAV_ITEMS[0];

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="admin-shell">
      <div
        className={`admin-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Admin Navigation">
        <div className="admin-sidebar-top">
          <div className="admin-brand">
            <span className="admin-brand-title">SkillSwap</span>
            <span className="admin-brand-badge">Admin</span>
          </div>

          <nav className="admin-nav">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          <div className="admin-user-meta">
            <p className="admin-user-name">{user?.name || "Admin User"}</p>
            <p className="admin-user-email">{user?.email || ""}</p>
          </div>
          <button
            type="button"
            className="admin-logout-btn"
            onClick={handleLogout}
            aria-label="Log out"
          >
            <LuLogOut size={15} />
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              type="button"
              className="admin-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <LuMenu size={18} />
            </button>
            <div>
              <h1 className="admin-header-title">{currentNav.title}</h1>
              <p className="admin-header-subtitle">{currentNav.subtitle}</p>
            </div>
          </div>

          <div className="admin-header-right" ref={profileMenuRef}>
            <ThemeToggle />

            <button
              type="button"
              className="admin-profile-btn"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-label={`${user?.name || "Admin User"} — Admin profile menu`}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              title={user?.name || "Admin User"}
            >
              <span className="admin-profile-avatar">
                <LuUser size={16} />
              </span>
              <span className="admin-profile-name">
                {user?.name || "Admin User"}
              </span>
            </button>

            {profileMenuOpen && (
              <div className="admin-profile-popover" role="menu">
                <div className="admin-profile-popover-header">
                  <div className="admin-profile-popover-name">
                    {user?.name || "Admin User"}
                  </div>
                  <div className="admin-profile-popover-email">
                    {user?.email || ""}
                  </div>
                  <span className="admin-profile-popover-role">
                    {user?.role || "admin"}
                  </span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="admin-profile-popover-logout"
                  onClick={handleLogout}
                >
                  <LuLogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
