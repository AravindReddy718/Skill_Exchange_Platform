import { useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";
import ThemeToggle from "../components/ThemeToggle";
import "./LegalPage.css";

export default function LegalLayout({
  eyebrow,
  title,
  lastUpdated,
  summary,
  children,
}) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="legal-page">
      <header className="legal-nav">
        <div className="legal-container legal-nav-inner">
          <Link to="/" className="legal-brand">
            SkillSwap
          </Link>

          <div className="legal-nav-actions">
            <ThemeToggle />
            <Link to="/" className="legal-back-link">
              <LuArrowLeft size={14} aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="legal-main">
        <div className="legal-container">
          <article className="legal-card">
            <header className="legal-header">
              <span className="legal-eyebrow">{eyebrow}</span>
              <h1 className="legal-title">{title}</h1>
              <p className="legal-meta">Last updated: {lastUpdated}</p>
            </header>

            {summary && <div className="legal-summary-box">{summary}</div>}

            <div className="legal-sections">{children}</div>
          </article>
        </div>
      </main>

      <footer className="legal-footer">
        <div className="legal-container legal-footer-inner">
          <span className="legal-footer-brand">SkillSwap</span>
          <nav className="legal-footer-links" aria-label="Legal navigation">
            <Link to="/" className="legal-footer-link">
              Home
            </Link>
            <NavLink
              to="/terms"
              className={({ isActive }) =>
                `legal-footer-link ${isActive ? "active" : ""}`
              }
            >
              Terms and Conditions
            </NavLink>
            <NavLink
              to="/privacy"
              className={({ isActive }) =>
                `legal-footer-link ${isActive ? "active" : ""}`
              }
            >
              Privacy Policy
            </NavLink>
            <NavLink
              to="/cookies"
              className={({ isActive }) =>
                `legal-footer-link ${isActive ? "active" : ""}`
              }
            >
              Cookie Policy
            </NavLink>
          </nav>
        </div>
      </footer>
    </div>
  );
}
