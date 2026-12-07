import LegalLayout from "./LegalLayout";

export default function CookiePage() {
  return (
    <LegalLayout
      eyebrow="Browser Storage & Cookies"
      title="Cookie Policy"
      lastUpdated="December 7, 2026"
      summary="This Cookie Policy explains how SkillSwap uses browser storage and whether cookies are used on the platform, based on the actual technical implementation of the application."
    >
      <section className="legal-section">
        <h2>1. What Cookies Are</h2>
        <p>
          Cookies are small text files stored in your web browser by websites
          you visit. Related browser technologies, such as{" "}
          <code>localStorage</code>, allow web applications to store small
          amounts of state locally in your browser without sending cookie
          headers on every HTTP request.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. How SkillSwap Uses Browser Storage (and Cookies)</h2>
        <p>
          SkillSwap&rsquo;s own backend server does <strong>not</strong> set
          HTTP authentication cookies, tracking cookies, or advertising cookies.
          Instead, the SkillSwap frontend uses essential browser{" "}
          <code>localStorage</code> entries so the application works properly.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Essential Browser Storage</h2>
        <p>
          The following local browser entries are strictly necessary for core
          platform functionality and interface preferences:
        </p>
        <ul className="legal-list">
          <li>
            <strong>Authentication Session (<code>token</code>,{" "}
            <code>sessionExpiresAt</code>, <code>sessionExpired</code>):</strong>{" "}
            Stores your signed JWT access token and three-hour session
            expiration state so authenticated requests and real-time chat work
            across page reloads and browser tabs until the session expires or
            you log out.
          </li>
          <li>
            <strong>Theme Preference (<code>skillswap-theme</code>):</strong>{" "}
            Remembers your chosen light or dark interface theme across visits.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Authentication and Third-Party Sign-In</h2>
        <p>
          SkillSwap does not use session cookies for standard email/password or
          2FA logins; authenticated requests send your JWT via the{" "}
          <code>Authorization</code> header.
        </p>
        <p>
          However, if you choose to sign in using{" "}
          <strong>Google Sign-In</strong> (powered by Firebase Authentication),
          Google and Firebase may use cookies or browser storage during the
          OAuth sign-in popup to complete authentication securely under
          Google&rsquo;s own policies.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Analytics and Advertising Cookies</h2>
        <p>
          SkillSwap does <strong>not</strong> currently use Google Analytics,
          advertising networks, retargeting pixels, or third-party behavioral
          analytics cookies. The application loads the Inter font stylesheet
          from Google Fonts for typography display.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. How Users Can Manage Cookies and Browser Storage</h2>
        <p>
          You can clear or block cookies and site data (including{" "}
          <code>localStorage</code>) at any time through your browser settings:
        </p>
        <ul className="legal-list">
          <li>
            Clearing site data or local storage will sign you out of SkillSwap
            and reset your saved light/dark theme preference.
          </li>
          <li>
            Blocking third-party popups or storage for Google domains may
            prevent the optional Google Sign-In flow from working; email and
            password login will continue to work normally.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>7. Cookie Policy Updates</h2>
        <p>
          If SkillSwap introduces cookies or analytics tools in the future, we
          will update this Cookie Policy and reflect the changes with a new
          &ldquo;Last updated&rdquo; date. For questions, contact{" "}
          <strong>Skill Swap</strong> at <strong>support@skillswap.com</strong>.
        </p>
      </section>
    </LegalLayout>
  );
}
