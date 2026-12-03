import { useEffect, useMemo, useState } from "react";
import {
  LuArrowDownLeft,
  LuArrowLeftRight,
  LuArrowUpRight,
  LuCalendar,
  LuCheck,
  LuCircleCheck,
  LuClock,
  LuNetwork,
  LuSend,
  LuSparkles,
  LuStar,
  LuX,
} from "react-icons/lu";
import api from "../../../services/api";
import "./DiscoveryPage.css";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "U").slice(0, 2).toUpperCase();
}

function formatSkillLabel(item) {
  if (!item) return "—";
  const level = item.level
    ? ` (${item.level.charAt(0).toUpperCase() + item.level.slice(1)})`
    : "";
  return `${item.skill?.name || "Skill"}${level}`;
}

function DiscoveryPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [sentMemberIds, setSentMemberIds] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [activeRequestMember, setActiveRequestMember] = useState(null);
  const [requestForm, setRequestForm] = useState({
    skillOffered: "",
    skillRequested: "",
    message: "",
  });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadRecommendations() {
      try {
        setError("");
        const [discRes, sentRes] = await Promise.allSettled([
          api.get("/member/discovery"),
          api.get("/member/exchanges/sent"),
        ]);

        if (cancelled) return;

        if (discRes.status === "fulfilled") {
          setRecommendations(discRes.value.data.recommendations || []);
        } else {
          setError(
            discRes.reason?.response?.data?.message ||
              "Failed to load recommendations"
          );
        }

        if (sentRes.status === "fulfilled") {
          const activeSentIds = (sentRes.value.data.requests || [])
            .filter((req) => ["pending", "accepted"].includes(req.status))
            .map((req) => String(req.receiver?._id || req.receiver))
            .filter(Boolean);
          setSentMemberIds(Array.from(new Set(activeSentIds)));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRecommendations();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const categories = useMemo(() => {
    const set = new Set();
    for (const item of recommendations) {
      for (const s of item.matchedSkills?.skillsYouCanLearn || []) {
        if (s.skill?.category) set.add(s.skill.category);
      }
      for (const s of item.matchedSkills?.skillsCandidateCanLearn || []) {
        if (s.skill?.category) set.add(s.skill.category);
      }
    }
    return ["All", ...Array.from(set)];
  }, [recommendations]);

  const openRequestForm = (item) => {
    const { skillsYouCanLearn, skillsCandidateCanLearn } = item.matchedSkills;

    setActiveRequestMember(item);
    setRequestForm({
      skillOffered: skillsCandidateCanLearn[0]?.skill._id || "",
      skillRequested: skillsYouCanLearn[0]?.skill._id || "",
      message: "",
    });

    setMessage("");
    setError("");
  };

  const closeRequestForm = () => {
    setActiveRequestMember(null);
    setRequestForm({
      skillOffered: "",
      skillRequested: "",
      message: "",
    });
    setError("");
  };

  const handleRequestChange = (e) => {
    setRequestForm({
      ...requestForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!activeRequestMember) return;

    setSending(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post("/member/exchanges", {
        receiver: activeRequestMember.member._id,
        skillOffered: requestForm.skillOffered,
        skillRequested: requestForm.skillRequested,
        message: requestForm.message,
      });

      const sentReceiverId = String(activeRequestMember.member._id);
      setSentMemberIds((prev) =>
        prev.includes(sentReceiverId) ? prev : [...prev, sentReceiverId]
      );
      setMessage(
        response.data.message || "Exchange request sent successfully"
      );
      closeRequestForm();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to send exchange request"
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="disc-page">
        <div className="disc-empty-card">Finding compatible members...</div>
      </div>
    );
  }

  if (error && recommendations.length === 0) {
    return (
      <div className="disc-page">
        <div className="disc-alert disc-alert--error">{error}</div>
        <button
          type="button"
          className="disc-request-btn"
          style={{ maxWidth: 160 }}
          onClick={() => {
            setLoading(true);
            setRefreshTick((t) => t + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const featured = recommendations[0] || null;
  const remaining = recommendations.slice(1).filter((item) => {
    if (selectedCategory === "All") return true;
    const allSkills = [
      ...(item.matchedSkills?.skillsYouCanLearn || []),
      ...(item.matchedSkills?.skillsCandidateCanLearn || []),
    ];
    return allSkills.some((s) => s.skill?.category === selectedCategory);
  });

  const featuredCanExchange =
    featured &&
    featured.matchedSkills.skillsYouCanLearn.length > 0 &&
    featured.matchedSkills.skillsCandidateCanLearn.length > 0;

  return (
    <div className="disc-page">
      {/* Page Header */}
      <header className="disc-header">
        <div>
          <div className="disc-eyebrow">
            <span className="disc-eyebrow-dot" />
            Algorithmic Pairing
          </div>
          <h1 className="disc-title">Discover Your Next Skill Partner</h1>
          <p className="disc-subtitle">
            Ranked by skill compatibility, teaching level, and shared free time.
          </p>
        </div>

        <span className="disc-matches-pill">
          <LuSparkles size={14} />
          {recommendations.length} Compatible{" "}
          {recommendations.length === 1 ? "Match" : "Matches"} Found
        </span>
      </header>

      {error && (
        <div role="alert" className="disc-alert disc-alert--error">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="disc-alert disc-alert--success">
          {message}
        </div>
      )}

      {recommendations.length === 0 ? (
        <div className="disc-empty-card">
          No compatible members found yet. Add more skills to your profile to
          discover potential learning partners.
        </div>
      ) : (
        <>
          {/* Featured Best Match */}
          {featured && (
            <section
              className="disc-featured-card"
              aria-label="Best Compatibility Match"
            >
              <div>
                <span className="disc-best-badge">
                  <LuStar size={12} />
                  Best Compatibility Match
                </span>

                <div className="disc-member-head">
                  <div className="disc-avatar">
                    {featured.member.profilePicture ? (
                      <img
                        src={featured.member.profilePicture}
                        alt={featured.member.name}
                      />
                    ) : (
                      getInitials(featured.member.name)
                    )}
                  </div>
                  <div>
                    <div className="disc-member-name-row">
                      <h2 className="disc-member-name">
                        {featured.member.name}
                      </h2>
                      {featured.member.isVerified && (
                        <LuCircleCheck
                          size={16}
                          className="disc-verified-icon"
                          title="Verified Member"
                        />
                      )}
                    </div>
                    <p className="disc-member-handle">
                      @{featured.member.username}
                    </p>
                  </div>
                </div>

                <p className="disc-member-bio">
                  {featured.member.bio || "No bio available."}
                </p>

                <div className="disc-swap-row">
                  <div className="disc-swap-box">
                    <div className="disc-swap-label">You Learn</div>
                    <div className="disc-swap-val">
                      {featured.matchedSkills.skillsYouCanLearn.length
                        ? featured.matchedSkills.skillsYouCanLearn
                            .map(formatSkillLabel)
                            .join(", ")
                        : "No matching skills"}
                    </div>
                  </div>

                  <span className="disc-swap-arrow" aria-hidden="true">
                    <LuArrowLeftRight size={14} />
                  </span>

                  <div className="disc-swap-box disc-swap-box--teach">
                    <div className="disc-swap-label">You Teach</div>
                    <div className="disc-swap-val">
                      {featured.matchedSkills.skillsCandidateCanLearn.length
                        ? featured.matchedSkills.skillsCandidateCanLearn
                            .map(formatSkillLabel)
                            .join(", ")
                        : "No matching skills"}
                    </div>
                  </div>
                </div>

                <div className="disc-overlap-row">
                  <span className="disc-overlap-label">
                    Availability Overlap:
                  </span>
                  {featured.availabilityOverlap.length ? (
                    featured.availabilityOverlap.map((overlap) => (
                      <span key={overlap.day} className="disc-overlap-pill">
                        <LuClock size={12} />
                        {overlap.day} · {overlap.minutes} mins
                      </span>
                    ))
                  ) : (
                    <span className="disc-overlap-label">
                      No common availability detected
                    </span>
                  )}
                </div>
              </div>

              <div className="disc-score-panel">
                <div className="disc-score-top">
                  <div>
                    <div className="disc-score-big">{featured.score}%</div>
                    <div className="disc-score-caption">
                      Compatibility Score
                    </div>
                  </div>
                  <span className="disc-score-icon-badge">
                    <LuNetwork size={18} />
                  </span>
                </div>

                <div className="disc-bars">
                  <div>
                    <div className="disc-bar-head">
                      <span>Skill Match</span>
                      <strong>
                        {featured.breakdown.skillScore} / 60
                      </strong>
                    </div>
                    <div className="disc-bar-track">
                      <div
                        className="disc-bar-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            (featured.breakdown.skillScore / 60) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="disc-bar-head">
                      <span>Teaching Proficiency</span>
                      <strong>
                        {featured.breakdown.proficiencyScore} / 20
                      </strong>
                    </div>
                    <div className="disc-bar-track">
                      <div
                        className="disc-bar-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            (featured.breakdown.proficiencyScore / 20) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="disc-bar-head">
                      <span>Availability Overlap</span>
                      <strong>
                        {featured.breakdown.availabilityScore} / 20
                      </strong>
                    </div>
                    <div className="disc-bar-track">
                      <div
                        className="disc-bar-fill disc-bar-fill--amber"
                        style={{
                          width: `${Math.min(
                            100,
                            (featured.breakdown.availabilityScore / 20) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {sentMemberIds.includes(String(featured.member._id)) ? (
                  <button
                    type="button"
                    className="disc-request-btn disc-request-btn--sent"
                    disabled
                  >
                    <LuCheck size={15} />
                    <span>Exchange Request Sent</span>
                  </button>
                ) : featuredCanExchange ? (
                  <button
                    type="button"
                    className="disc-request-btn"
                    onClick={() => openRequestForm(featured)}
                  >
                    <span>Send Exchange Request</span>
                    <LuSend size={14} />
                  </button>
                ) : (
                  <p className="disc-reciprocal-note">
                    A reciprocal skill match is needed to send an exchange
                    request.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* More Compatible Members */}
          {recommendations.length > 1 && (
            <>
              <div className="disc-section-bar">
                <div className="disc-section-left">
                  <h2 className="disc-section-title">
                    More Compatible Members
                  </h2>
                  <span className="disc-avail-badge">
                    {remaining.length} Available
                  </span>
                </div>

                <div className="disc-cat-filters">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`disc-cat-pill ${
                        selectedCategory === cat ? "active" : ""
                      }`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat === "All" ? "All Categories" : cat}
                    </button>
                  ))}
                </div>
              </div>

              {remaining.length === 0 ? (
                <div className="disc-empty-card">
                  No members match the selected category filter.
                </div>
              ) : (
                <div className="disc-grid">
                  {remaining.map((item) => {
                    const { member, score, breakdown, matchedSkills } = item;
                    const canExchange =
                      matchedSkills.skillsYouCanLearn.length > 0 &&
                      matchedSkills.skillsCandidateCanLearn.length > 0;

                    return (
                      <article key={member._id} className="disc-card">
                        <div>
                          <div className="disc-card-top">
                            <div className="disc-member-head">
                              <div className="disc-avatar disc-avatar--sm">
                                {member.profilePicture ? (
                                  <img
                                    src={member.profilePicture}
                                    alt={member.name}
                                  />
                                ) : (
                                  getInitials(member.name)
                                )}
                              </div>
                              <div>
                                <div className="disc-member-name-row">
                                  <h3 className="disc-member-name disc-member-name--sm">
                                    {member.name}
                                  </h3>
                                  {member.isVerified && (
                                    <LuCircleCheck
                                      size={14}
                                      className="disc-verified-icon"
                                      title="Verified Member"
                                    />
                                  )}
                                </div>
                                <p className="disc-member-handle">
                                  @{member.username}
                                </p>
                              </div>
                            </div>

                            <span className="disc-match-badge">
                              {score}% Match
                            </span>
                          </div>

                          <p
                            className="disc-member-bio"
                            style={{ marginBottom: 12 }}
                          >
                            {member.bio || "No bio available."}
                          </p>

                          <div className="disc-mini-stats">
                            <span>
                              <strong>{breakdown.skillScore}</strong>/60 Match
                            </span>
                            <span>
                              <strong>{breakdown.proficiencyScore}</strong>/20
                              Teaching
                            </span>
                            <span>
                              <strong>{breakdown.availabilityScore}</strong>/20
                              Time
                            </span>
                          </div>

                          <div
                            className="disc-skill-lines"
                            style={{ marginTop: 12 }}
                          >
                            <div className="disc-skill-line">
                              <LuArrowDownLeft
                                size={14}
                                style={{ color: "var(--accent-primary)" }}
                              />
                              <span>
                                Learn:{" "}
                                <strong>
                                  {matchedSkills.skillsYouCanLearn.length
                                    ? matchedSkills.skillsYouCanLearn
                                        .map(formatSkillLabel)
                                        .join(", ")
                                    : "None"}
                                </strong>
                              </span>
                            </div>
                            <div className="disc-skill-line">
                              <LuArrowUpRight
                                size={14}
                                style={{ color: "var(--accent-amber)" }}
                              />
                              <span>
                                Teach:{" "}
                                <strong>
                                  {matchedSkills.skillsCandidateCanLearn.length
                                    ? matchedSkills.skillsCandidateCanLearn
                                        .map(formatSkillLabel)
                                        .join(", ")
                                    : "None"}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <div
                            className="disc-time-line"
                            style={{ marginTop: 10 }}
                          >
                            <LuCalendar size={13} />
                            <span>
                              {item.availabilityOverlap.length
                                ? item.availabilityOverlap
                                    .map((o) => `${o.day}: ${o.minutes}m`)
                                    .join(" · ")
                                : "No common availability detected"}
                            </span>
                          </div>
                        </div>

                        {sentMemberIds.includes(String(member._id)) ? (
                          <button
                            type="button"
                            className="disc-request-btn disc-request-btn--sent"
                            disabled
                          >
                            <LuCheck size={15} />
                            <span>Exchange Request Sent</span>
                          </button>
                        ) : canExchange ? (
                          <button
                            type="button"
                            className="disc-request-btn"
                            onClick={() => openRequestForm(item)}
                          >
                            <span>Send Exchange Request</span>
                            <LuSend size={14} />
                          </button>
                        ) : (
                          <p className="disc-reciprocal-note">
                            A reciprocal skill match is needed to send an
                            exchange request.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Send Exchange Request Modal */}
      {activeRequestMember && (
        <div
          className="disc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="disc-modal-title"
          onClick={closeRequestForm}
        >
          <div
            className="disc-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="disc-modal-head">
              <h3 id="disc-modal-title" className="disc-modal-title">
                Send Request to {activeRequestMember.member.name}
              </h3>
              <button
                type="button"
                className="disc-modal-close"
                onClick={closeRequestForm}
                aria-label="Close modal"
              >
                <LuX size={15} />
              </button>
            </div>

            <form onSubmit={handleSendRequest} className="disc-modal-form">
              <div className="disc-field">
                <label
                  htmlFor={`offered-${activeRequestMember.member._id}`}
                  className="disc-label"
                >
                  Skill you will teach
                </label>
                <select
                  id={`offered-${activeRequestMember.member._id}`}
                  name="skillOffered"
                  className="disc-select"
                  value={requestForm.skillOffered}
                  onChange={handleRequestChange}
                  required
                >
                  {activeRequestMember.matchedSkills.skillsCandidateCanLearn.map(
                    (s) => (
                      <option key={s.skill._id} value={s.skill._id}>
                        {s.skill.name}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="disc-field">
                <label
                  htmlFor={`requested-${activeRequestMember.member._id}`}
                  className="disc-label"
                >
                  Skill you want to learn
                </label>
                <select
                  id={`requested-${activeRequestMember.member._id}`}
                  name="skillRequested"
                  className="disc-select"
                  value={requestForm.skillRequested}
                  onChange={handleRequestChange}
                  required
                >
                  {activeRequestMember.matchedSkills.skillsYouCanLearn.map(
                    (s) => (
                      <option key={s.skill._id} value={s.skill._id}>
                        {s.skill.name}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="disc-field">
                <label
                  htmlFor={`message-${activeRequestMember.member._id}`}
                  className="disc-label"
                >
                  Message (optional)
                </label>
                <textarea
                  id={`message-${activeRequestMember.member._id}`}
                  name="message"
                  className="disc-textarea"
                  value={requestForm.message}
                  onChange={handleRequestChange}
                  maxLength={500}
                  placeholder="Introduce yourself and explain what you'd like to exchange..."
                />
                <p className="disc-char-count">
                  {requestForm.message.length}/500 characters
                </p>
              </div>

              <div className="disc-modal-actions">
                <button
                  type="button"
                  className="disc-btn-secondary"
                  onClick={closeRequestForm}
                  disabled={sending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="disc-request-btn"
                  style={{ width: "auto", padding: "0 18px" }}
                  disabled={sending}
                >
                  {sending ? "Sending..." : "Send Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DiscoveryPage;
