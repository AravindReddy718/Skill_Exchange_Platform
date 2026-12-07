import LegalLayout from "./LegalLayout";

export default function TermsPage() {
  return (
    <LegalLayout
      eyebrow="Legal Agreement"
      title="Terms and Conditions"
      lastUpdated="December 7, 2026"
      summary="These Terms and Conditions govern your access to and use of the SkillSwap platform. By creating an account or using SkillSwap, you agree to follow these rules."
    >
      <section className="legal-section">
        <h2>1. Introduction and Acceptance of Terms</h2>
        <p>
          Welcome to SkillSwap, a peer-to-peer skill exchange platform operated
          by <strong>Skill Swap</strong>. By registering an account, accessing
          the website, or participating in skill exchanges, discussions, or
          scheduled sessions, you agree to be bound by these Terms and
          Conditions and our Privacy Policy.
        </p>
        <p>
          If you do not agree with any part of these terms, please do not use the
          platform.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. User Account Responsibilities</h2>
        <p>
          To access member features such as skill discovery, exchange requests,
          messaging, community posts, and session scheduling, you must create an
          account with accurate information.
        </p>
        <ul className="legal-list">
          <li>
            You must provide accurate registration details, including your name,
            unique username, and valid email address.
          </li>
          <li>
            You are responsible for keeping your password and Two-Factor
            Authentication (2FA) verification codes confidential.
          </li>
          <li>
            For security, authenticated sessions expire after three hours, and
            you must sign in again once a session ends.
          </li>
          <li>
            You must notify us promptly if you suspect unauthorized access to
            your account.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>3. Platform Usage Rules</h2>
        <p>
          SkillSwap is intended strictly for voluntary, non-monetary peer
          learning and knowledge sharing.
        </p>
        <ul className="legal-list">
          <li>
            Use the platform respectfully and constructively when interacting in
            direct messages, community threads, and live sessions.
          </li>
          <li>
            Keep your availability schedule, timezone, and skill listings
            accurate so peers can rely on match information.
          </li>
          <li>
            Do not attempt to bypass authentication, role-based access controls,
            rate limits, or administrative moderation actions.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Skill Exchange Responsibilities</h2>
        <p>
          SkillSwap facilitates connections between members who wish to teach
          and learn from one another. Each member is responsible for their own
          conduct and commitments during exchanges.
        </p>
        <ul className="legal-list">
          <li>
            Honesty in skills offered, proficiency levels, and verification
            certificates submitted for review.
          </li>
          <li>
            Respecting agreed session schedules, meeting links, and timely
            communication if a session needs to be rescheduled or cancelled.
          </li>
          <li>
            Understanding that SkillSwap does not guarantee learning outcomes or
            verify the real-world performance of individual members beyond
            optional certificate reviews.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>5. User-Generated Content and Community Guidelines</h2>
        <p>
          Members may create profile bios, community posts, comments, chat
          messages, and verification submissions. You retain ownership of the
          content you post, while granting SkillSwap permission to display and
          process it as needed to operate the platform.
        </p>
        <ul className="legal-list">
          <li>
            Posts, comments, and shared resources must remain relevant,
            respectful, and lawful.
          </li>
          <li>
            Community members may report users, posts, or comments for
            harassment, spam, inappropriate content, or misinformation.
          </li>
          <li>
            Administrators may review reports and remove offending content to
            keep the community safe.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>6. Prohibited Activities</h2>
        <p>You agree not to engage in any of the following activities:</p>
        <ul className="legal-list">
          <li>
            Harassment, hate speech, threats, or abusive behavior toward other
            members.
          </li>
          <li>
            Posting spam, unauthorized advertisements, phishing links, or
            malicious external meeting links.
          </li>
          <li>
            Submitting falsified certificates, impersonating another person, or
            creating misleading skill listings.
          </li>
          <li>
            Attempting to probe, scrape, disrupt, or gain unauthorized access
            to backend APIs, user accounts, or admin controls.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>7. Account Suspension and Termination</h2>
        <p>
          Platform administrators may suspend or permanently remove accounts
          that violate these Terms and Conditions, submit abusive content, or
          pose a safety risk to other members. Suspended accounts are blocked
          from signing in or accessing protected member features and real-time
          chat.
        </p>
      </section>

      <section className="legal-section">
        <h2>8. Limitation of Liability</h2>
        <p>
          SkillSwap is provided on an &ldquo;as-is&rdquo; and
          &ldquo;as-available&rdquo; basis. To the maximum extent permitted by
          applicable law, <strong>Skill Swap</strong> is not liable for
          indirect, incidental, or consequential damages, or for disputes,
          missed sessions, or external interactions occurring between members
          outside the platform.
        </p>
      </section>

      <section className="legal-section">
        <h2>9. Changes to Terms</h2>
        <p>
          We may update these Terms and Conditions from time to time to reflect
          platform improvements or legal requirements. Updated terms will be
          posted on this page with a revised &ldquo;Last updated&rdquo; date.
          Continued use of SkillSwap after changes take effect constitutes
          acceptance of the updated terms.
        </p>
      </section>

      <section className="legal-section">
        <h2>10. Contact Information</h2>
        <p>
          If you have questions about these Terms and Conditions, please contact{" "}
          <strong>Skill Swap</strong> at <strong>support@skillswap.com</strong>.
        </p>
      </section>
    </LegalLayout>
  );
}
