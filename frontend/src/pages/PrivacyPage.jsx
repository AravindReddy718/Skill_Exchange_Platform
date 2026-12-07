import LegalLayout from "./LegalLayout";

export default function PrivacyPage() {
  return (
    <LegalLayout
      eyebrow="Data & Privacy"
      title="Privacy Policy"
      lastUpdated="December 7, 2026"
      summary="This Privacy Policy explains what information SkillSwap collects when you create an account and use the platform, how that information is used and stored, and what choices you have."
    >
      <section className="legal-section">
        <h2>1. Information Collected from Users</h2>
        <p>
          SkillSwap collects information you directly provide when you register,
          sign in, update your profile, participate in exchanges, or report
          content. Based on how the application operates, we collect:
        </p>
        <ul className="legal-list">
          <li>
            <strong>Registration &amp; Identity Data:</strong> Full name,
            username, email address, authentication provider (local email or
            Google), and hashed password (never stored in plain text).
          </li>
          <li>
            <strong>Optional Google Sign-In Data:</strong> When you choose
            Google Sign-In, we receive your display name, email address, and
            profile picture URL from Google/Firebase authentication.
          </li>
          <li>
            <strong>Security Verification Data:</strong> Temporary hashed
            one-time passcodes (OTPs) and expiration timestamps for Two-Factor
            Authentication (2FA) and password recovery.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>2. Account and Profile Information</h2>
        <p>
          To power peer matching and collaboration, your profile stores and
          displays:
        </p>
        <ul className="legal-list">
          <li>
            Your bio, profile picture, skills you offer (with proficiency
            level), skills you want to learn, and weekly availability slots
            with timezone.
          </li>
          <li>
            Skill verification submissions, including certificate name, issuing
            organization, certificate URL, issue date, and admin review status.
          </li>
          <li>
            Platform activity records such as skill exchange requests,
            scheduled session details (title, description, start/end times, and
            meeting link), chat messages within accepted exchanges, community
            posts, comments, likes, and moderation reports.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>3. How User Information Is Used</h2>
        <p>We use your information strictly to operate and protect SkillSwap:</p>
        <ul className="legal-list">
          <li>
            Authenticating your account, enforcing role-based access (member vs.
            admin), and delivering 2FA or password-reset verification emails.
          </li>
          <li>
            Matching you with compatible members based on offered skills,
            wanted skills, and overlapping availability.
          </li>
          <li>
            Enabling accepted exchange workflows, real-time Socket.IO chat,
            calendar session scheduling, and community discussions.
          </li>
          <li>
            Reviewing verification requests and moderation reports to maintain
            platform trust and safety.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Data Storage and Security</h2>
        <p>
          Application data is stored in MongoDB databases and transmitted over
          standard web protocols. Passwords and OTP verification codes are
          cryptographically hashed with bcrypt before storage. Authenticated API
          requests and real-time chat connections require a signed JSON Web
          Token (JWT) with a fixed three-hour lifetime.
        </p>
        <p>
          While we apply reasonable technical safeguards to protect account
          credentials and platform data, no internet transmission or storage
          system can be guaranteed to be 100% secure.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Information Sharing and Third-Party Services</h2>
        <p>
          SkillSwap does not sell your personal information. Your public profile
          details (such as name, username, bio, profile picture, skills,
          availability, and community posts) are visible to other authenticated
          members as needed for skill discovery and exchanges. We also integrate
          with the following third-party services used in the application:
        </p>
        <ul className="legal-list">
          <li>
            <strong>Resend:</strong> Used to send transactional 2FA sign-in
            codes and password-reset verification emails to your email address.
          </li>
          <li>
            <strong>Firebase Authentication (Google Sign-In):</strong> Used only
            when you choose to sign in with Google.
          </li>
          <li>
            <strong>Google Fonts:</strong> Used to load the Inter typeface in
            the browser.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>6. Authentication and Account Management</h2>
        <p>
          Upon successful login (and OTP verification when 2FA is enabled), the
          application stores your signed JWT and session expiration timestamp in
          browser <code>localStorage</code>. Authenticated sessions expire
          automatically after three hours, clearing stored session credentials
          and requiring you to sign in again.
        </p>
        <p>
          You can update your profile details, skills, availability, password,
          and Two-Factor Authentication setting directly from your Member Profile
          page.
        </p>
      </section>

      <section className="legal-section">
        <h2>7. User Rights and Data Deletion Requests</h2>
        <p>
          You may review and update your profile information at any time inside
          your account. To request access to, correction of, or deletion of your
          account and associated personal data, please contact{" "}
          <strong>Skill Swap</strong> at <strong>privacy@skillswap.com</strong>{" "}
          from your registered email address. Platform administrators may also
          remove accounts when requested or required by moderation policy.
        </p>
      </section>

      <section className="legal-section">
        <h2>8. Policy Updates</h2>
        <p>
          We may revise this Privacy Policy periodically as the platform
          evolves. Any updates will be published on this page with an updated
          &ldquo;Last updated&rdquo; date.
        </p>
      </section>

      <section className="legal-section">
        <h2>9. Contact Information</h2>
        <p>
          For privacy questions or data requests, contact{" "}
          <strong>Skill Swap</strong> at <strong>privacy@skillswap.com</strong>.
        </p>
      </section>
    </LegalLayout>
  );
}
