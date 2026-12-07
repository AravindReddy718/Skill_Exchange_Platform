import { Link } from "react-router-dom";
import {
  LuArrowLeftRight,
  LuCircleCheck,
  LuMic,
  LuMonitor,
  LuPhoneOff,
  LuVideo,
} from "react-icons/lu";
import {
  AlexAvatar,
  AlexVideoIllustration,
  CodingIllustration,
  MusicIllustration,
  SarahAvatar,
  SarahVideoIllustration,
} from "./LandingIllustrations";
import ThemeToggle from "../components/ThemeToggle";
import "./LandingPage.css";

export default function LandingPage() {
  return (
    <div className="landing-page">
      {/* Top Navbar */}
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <Link to="/" className="landing-logo">
            SkillSwap
          </Link>

          <nav className="landing-nav-links" aria-label="Primary navigation">
            <a href="#how-it-works" className="landing-nav-link">
              How It Works
            </a>
            <a href="#browse" className="landing-nav-link">
              Browse
            </a>
            <a href="#connect" className="landing-nav-link">
              Community
            </a>
          </nav>

          <div className="landing-nav-actions">
            <ThemeToggle />
            <Link to="/login" className="landing-login-link">
              Log In
            </Link>
            <Link to="/register" className="landing-cta-pill">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="landing-hero">
          <div className="landing-container landing-hero-grid">
            <div>
              <h1 className="landing-hero-title">
                Trade your skills, not your money.
              </h1>
              <p className="landing-hero-subtitle">
                Learn what you want by teaching what you know. Always free.
              </p>

              <Link to="/register" className="landing-cta-pill landing-cta-pill--lg">
                Start Swapping
              </Link>

              <div className="landing-popular-row">
                <span className="landing-popular-label">Popular:</span>
                <Link
                  to="/register"
                  className="landing-topic-pill landing-topic-pill--mint"
                >
                  Coding
                </Link>
                <Link
                  to="/register"
                  className="landing-topic-pill landing-topic-pill--amber"
                >
                  UI Design
                </Link>
                <Link
                  to="/register"
                  className="landing-topic-pill landing-topic-pill--blue"
                >
                  Music
                </Link>
                <Link
                  to="/register"
                  className="landing-topic-pill landing-topic-pill--slate"
                >
                  Spanish
                </Link>
              </div>

              <div className="landing-trust-strip">
                <div>
                  <div className="landing-trust-title">Always Free</div>
                  <div className="landing-trust-sub">Zero platform fees</div>
                </div>
                <div>
                  <div className="landing-trust-title">1-on-1 Swaps</div>
                  <div className="landing-trust-sub">Direct peer learning</div>
                </div>
                <div>
                  <div className="landing-trust-title">Verified Skills</div>
                  <div className="landing-trust-sub">Community reviewed</div>
                </div>
              </div>
            </div>

            <div className="landing-swap-frame">
              <div className="landing-swap-card">
                <div className="landing-swap-eyebrow">Live Skill Swap</div>
                <div className="landing-swap-pair">
                  <div className="landing-swap-tile landing-swap-tile--teach">
                    <CodingIllustration size={76} />
                    <span className="landing-swap-role">I teach:</span>
                    <span className="landing-swap-skill">Coding</span>
                  </div>

                  <span className="landing-swap-connector" aria-hidden="true">
                    <LuArrowLeftRight size={16} />
                  </span>

                  <div className="landing-swap-tile landing-swap-tile--learn">
                    <MusicIllustration size={76} />
                    <span className="landing-swap-role">I want to learn:</span>
                    <span className="landing-swap-skill">Music</span>
                  </div>
                </div>
                <div className="landing-swap-caption">
                  100% peer-to-peer · Zero fees
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 01: Profile Setup */}
        <section
          id="how-it-works"
          className="landing-section landing-section--subtle"
        >
          <div className="landing-container landing-feature-grid">
            <div>
              <div className="landing-step-num">01</div>
              <h2 className="landing-section-title">
                List what you know (and what you want to learn)
              </h2>
              <p className="landing-section-desc">
                Set up your profile in seconds with the skills you can share and
                the ones you want to pick up.
              </p>
              <ul className="landing-check-list">
                <li className="landing-check-item">
                  <LuCircleCheck size={18} className="landing-check-icon" />
                  <span>Tag skills you teach with your experience level</span>
                </li>
                <li className="landing-check-item">
                  <LuCircleCheck size={18} className="landing-check-icon" />
                  <span>Add skills you want to learn next</span>
                </li>
              </ul>
            </div>

            <div className="landing-swap-frame">
              <div className="landing-preview-card">
                <div className="landing-profile-head">
                  <AlexAvatar size={42} />
                  <div>
                    <div className="landing-profile-name">Alex</div>
                    <div className="landing-profile-sub">Member Profile</div>
                  </div>
                </div>

                <div className="landing-skill-lines">
                  <div className="landing-skill-line">
                    <LuCircleCheck size={16} className="landing-check-icon" />
                    <span>
                      I can teach: <strong>Python</strong>
                    </span>
                  </div>
                  <div className="landing-skill-line">
                    <LuCircleCheck size={16} className="landing-check-icon" />
                    <span>
                      I want to learn: <strong>UI Design</strong>
                    </span>
                  </div>
                </div>

                <div className="landing-profile-badges">
                  <span className="landing-topic-pill landing-topic-pill--mint">
                    Verified Peer
                  </span>
                  <span className="landing-topic-pill landing-topic-pill--amber">
                    Weekends
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 02: Mutual Match */}
        <section id="browse" className="landing-section">
          <div className="landing-container landing-feature-grid landing-feature-grid--reverse">
            <div className="landing-swap-frame">
              <div className="landing-preview-card">
                <div className="landing-match-pill-wrap">
                  <span className="landing-topic-pill landing-topic-pill--mint">
                    Mutual Match
                  </span>
                </div>

                <div className="landing-match-rows">
                  <div className="landing-match-row">
                    <div className="landing-match-peer">
                      <AlexAvatar size={40} />
                      <div>
                        <div className="landing-profile-name">Alex</div>
                        <div className="landing-profile-sub">
                          Teaches Python / Wants UI Design
                        </div>
                      </div>
                    </div>
                    <span className="landing-topic-pill landing-topic-pill--amber">
                      100% Match
                    </span>
                  </div>

                  <div className="landing-match-row">
                    <div className="landing-match-peer">
                      <SarahAvatar size={40} />
                      <div>
                        <div className="landing-profile-name">Sarah</div>
                        <div className="landing-profile-sub">
                          Teaches UI Design / Wants Python
                        </div>
                      </div>
                    </div>
                    <span className="landing-topic-pill landing-topic-pill--mint">
                      Available
                    </span>
                  </div>
                </div>

                <div className="landing-match-caption">
                  Matched on Python ⇄ UI Design · Both available weekends
                </div>
              </div>
            </div>

            <div>
              <div className="landing-step-num">02</div>
              <h2 className="landing-section-title">Find your perfect match</h2>
              <p className="landing-section-desc">
                Discover peers who have the exact skill you want and are looking
                for what you teach.
              </p>
              <ul className="landing-check-list">
                <li className="landing-check-item">
                  <LuCircleCheck size={18} className="landing-check-icon" />
                  <span>Instant mutual-match filtering</span>
                </li>
                <li className="landing-check-item">
                  <LuCircleCheck size={18} className="landing-check-icon" />
                  <span>Check peer availability before sending a request</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 03: Connect & Learn */}
        <section
          id="connect"
          className="landing-section landing-section--subtle"
        >
          <div className="landing-container">
            <div className="landing-center-head">
              <div className="landing-step-num">03</div>
              <h2 className="landing-section-title">Connect and learn</h2>
            </div>

            <div className="landing-session-card">
              <div className="landing-session-topbar">
                <span className="landing-session-title">
                  Live Swap Session · Python ⇄ UI Design
                </span>
                <span className="landing-session-timer">00:24:18</span>
              </div>

              <div className="landing-session-body">
                <div className="landing-video-tile">
                  <AlexVideoIllustration size={112} />
                  <span className="landing-video-label">
                    Alex (Teaching Python)
                  </span>
                </div>

                <div className="landing-video-tile">
                  <SarahVideoIllustration size={112} />
                  <span className="landing-video-label">Sarah (Learning)</span>
                </div>

                <div className="landing-chat-box">
                  <div>
                    <div className="landing-chat-title">Session Chat</div>
                    <div className="landing-chat-messages">
                      <div className="landing-chat-bubble landing-chat-bubble--mint">
                        <span className="landing-chat-sender">Alex</span>
                        Here&apos;s the Python list comprehension example.
                      </div>
                      <div className="landing-chat-bubble landing-chat-bubble--amber">
                        <span className="landing-chat-sender">Sarah</span>
                        Got it! Mind if I share the Figma Auto Layout?
                      </div>
                    </div>
                  </div>

                  <div className="landing-chat-input-row">
                    <span className="landing-chat-placeholder">
                      Write a message...
                    </span>
                    <span className="landing-chat-send">Send</span>
                  </div>
                </div>
              </div>

              <div className="landing-session-controls">
                <span className="landing-ctrl-pill">
                  <LuMic size={13} />
                  Mic On
                </span>
                <span className="landing-ctrl-pill">
                  <LuVideo size={13} />
                  Camera On
                </span>
                <span className="landing-ctrl-pill landing-ctrl-pill--mint">
                  <LuMonitor size={13} />
                  Share Screen
                </span>
                <span className="landing-ctrl-pill landing-ctrl-pill--dark">
                  <LuPhoneOff size={13} />
                  Leave Session
                </span>
              </div>
            </div>

            <div className="landing-bottom-cta">
              <h3 className="landing-bottom-cta-title">
                No cash. Just collaboration.
              </h3>
              <Link
                to="/register"
                className="landing-cta-pill landing-cta-pill--lg"
              >
                Find Your Match Now
              </Link>
              <p className="landing-bottom-cta-note">
                Free forever · No credit card required
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span className="landing-footer-brand">SkillSwap</span>
          <nav className="landing-footer-links" aria-label="Footer navigation">
            <a href="#how-it-works" className="landing-footer-link">
              About
            </a>
            <Link to="/terms" className="landing-footer-link">
              Terms and Conditions
            </Link>
            <Link to="/privacy" className="landing-footer-link">
              Privacy Policy
            </Link>
            <Link to="/cookies" className="landing-footer-link">
              Cookie Policy
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
