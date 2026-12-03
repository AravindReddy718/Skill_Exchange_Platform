import { useEffect, useMemo, useState } from "react";
import {
  LuCalendar,
  LuCalendarPlus,
  LuCheck,
  LuCircleCheck,
  LuCopy,
  LuExternalLink,
  LuGlobe,
  LuPencil,
  LuVideo,
} from "react-icons/lu";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import "./CalendarPage.css";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "M").slice(0, 2).toUpperCase();
}

function formatSessionRange(start, end) {
  if (!start) return "—";
  const s = new Date(start);
  const e = end ? new Date(end) : null;
  if (Number.isNaN(s.getTime())) return "—";

  const datePart = s.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const startPart = s.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endPart =
    e && !Number.isNaN(e.getTime())
      ? ` – ${e.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
      : "";

  return `${datePart} · ${startPart}${endPart}`;
}

function getDurationMinutes(start, end) {
  if (!start || !end) return null;
  const diff = Math.round(
    (new Date(end).getTime() - new Date(start).getTime()) / 60000
  );
  return diff > 0 ? diff : null;
}

function CalendarPage() {
  const { user } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [acceptedExchanges, setAcceptedExchanges] = useState([]);

  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const emptyForm = {
    exchangeRequest: "",
    title: "",
    description: "",
    startTime: "",
    endTime: "",
    meetingLink: "",
  };

  const [formData, setFormData] = useState(emptyForm);
  const [editingSessionId, setEditingSessionId] = useState(null);

  const loadPageData = async () => {
    try {
      setError("");
      const [sessionsResponse, sentResponse, receivedResponse] =
        await Promise.all([
          api.get("/member/calendar"),
          api.get("/member/exchanges/sent"),
          api.get("/member/exchanges/received"),
        ]);

      setSessions(sessionsResponse.data.sessions || []);

      const sent = sentResponse.data.requests || [];
      const received = receivedResponse.data.requests || [];

      const accepted = [...sent, ...received].filter(
        (request) => request.status === "accepted"
      );

      const uniqueExchanges = Array.from(
        new Map(accepted.map((request) => [request._id, request])).values()
      );

      setAcceptedExchanges(uniqueExchanges);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load calendar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadInitialCalendar() {
      try {
        setError("");
        const [sessionsResponse, sentResponse, receivedResponse] =
          await Promise.all([
            api.get("/member/calendar"),
            api.get("/member/exchanges/sent"),
            api.get("/member/exchanges/received"),
          ]);

        if (cancelled) return;

        setSessions(sessionsResponse.data.sessions || []);

        const sent = sentResponse.data.requests || [];
        const received = receivedResponse.data.requests || [];
        const accepted = [...sent, ...received].filter(
          (request) => request.status === "accepted"
        );
        const uniqueExchanges = Array.from(
          new Map(accepted.map((request) => [request._id, request])).values()
        );
        setAcceptedExchanges(uniqueExchanges);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load calendar");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialCalendar();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const getOtherParticipant = (exchange) => {
    const isSender =
      String(exchange.sender?._id || exchange.sender) === String(user?._id);
    return isSender ? exchange.receiver : exchange.sender;
  };

  const getSessionPartner = (session) => {
    const organizerId = session.organizer?._id || session.organizer;
    return String(organizerId) === String(user?._id)
      ? session.participant
      : session.organizer;
  };

  const handleFormChange = (e) => {
    setFormData((current) => ({
      ...current,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      if (editingSessionId) {
        const { exchangeRequest: _exchangeRequest, ...updateData } = formData;
        await api.put(`/member/calendar/${editingSessionId}`, updateData);
        setMessage("Session updated successfully");
      } else {
        await api.post("/member/calendar", formData);
        setMessage("Session scheduled successfully");
      }

      setFormData(emptyForm);
      setEditingSessionId(null);
      await loadPageData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save session");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (session) => {
    setEditingSessionId(session._id);

    setFormData({
      exchangeRequest: session.exchangeRequest?._id || "",
      title: session.title || "",
      description: session.description || "",
      startTime: session.startTime
        ? new Date(session.startTime).toISOString().slice(0, 16)
        : "",
      endTime: session.endTime
        ? new Date(session.endTime).toISOString().slice(0, 16)
        : "",
      meetingLink: session.meetingLink || "",
    });

    setError("");
    setMessage("");
  };

  const handleCancelEdit = () => {
    setEditingSessionId(null);
    setFormData(emptyForm);
    setError("");
  };

  const executeSessionAction = async () => {
    if (!confirmAction) return;
    const { sessionId, action } = confirmAction;

    try {
      setError("");
      setMessage("");

      await api.patch(`/member/calendar/${sessionId}/${action}`);
      setMessage(
        action === "complete"
          ? "Session marked as completed"
          : "Session cancelled successfully"
      );
      setConfirmAction(null);
      await loadPageData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Failed to ${action === "complete" ? "complete" : "cancel"} session`
      );
    }
  };

  const handleCopyLink = async (sessionId, link) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(sessionId);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setError("Could not copy meeting link.");
    }
  };

  const statusCounts = useMemo(() => {
    return {
      all: sessions.length,
      scheduled: sessions.filter((s) => s.status === "scheduled").length,
      completed: sessions.filter((s) => s.status === "completed").length,
      cancelled: sessions.filter((s) => s.status === "cancelled").length,
    };
  }, [sessions]);

  const filteredSessions =
    filter === "all"
      ? sessions
      : sessions.filter((session) => session.status === filter);

  if (loading) {
    return (
      <div className="cal-page">
        <div className="cal-empty-card">Loading calendar...</div>
      </div>
    );
  }

  return (
    <div className="cal-page">
      {/* Header */}
      <header className="cal-header">
        <div>
          <h1 className="cal-title">Learning Calendar</h1>
          <p className="cal-subtitle">
            Schedule and manage your 1-on-1 skill exchange sessions.
          </p>
        </div>

        <span className="cal-summary-pill">
          <LuCalendar size={14} />
          {statusCounts.scheduled} Active Sessions · {statusCounts.completed}{" "}
          Completed
        </span>
      </header>

      {error && (
        <div role="alert" className="cal-alert cal-alert--error">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="cal-alert cal-alert--success">
          {message}
        </div>
      )}

      <div className="cal-grid">
        {/* Left: Sessions List */}
        <div className="cal-left">
          <div className="cal-tabs" role="tablist" aria-label="Session status">
            {[
              { key: "all", label: "All" },
              { key: "scheduled", label: "Scheduled" },
              { key: "completed", label: "Completed" },
              { key: "cancelled", label: "Cancelled" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                className={`cal-tab ${filter === tab.key ? "active" : ""}`}
                onClick={() => setFilter(tab.key)}
              >
                <span>{tab.label}</span>
                <span className="cal-tab-count">{statusCounts[tab.key]}</span>
              </button>
            ))}
          </div>

          {filteredSessions.length === 0 ? (
            <div className="cal-empty-card">No sessions found.</div>
          ) : (
            <div className="cal-sessions-list">
              {filteredSessions.map((session) => {
                const partner = getSessionPartner(session);
                const durationMins = getDurationMinutes(
                  session.startTime,
                  session.endTime
                );

                return (
                  <article key={session._id} className="cal-session-card">
                    <div className="cal-session-head">
                      <div className="cal-session-title-row">
                        <span
                          className={`cal-title-dot cal-title-dot--${session.status}`}
                        />
                        <h2 className="cal-session-title">{session.title}</h2>
                      </div>

                      <span
                        className={`cal-status-pill cal-status-pill--${session.status}`}
                      >
                        {session.status === "completed" && (
                          <LuCircleCheck size={12} />
                        )}
                        {session.status}
                      </span>
                    </div>

                    <div className="cal-partner-row">
                      <div className="cal-partner-left">
                        <span className="cal-avatar">
                          {partner?.profilePicture ? (
                            <img
                              src={partner.profilePicture}
                              alt={partner.name || "Member"}
                            />
                          ) : (
                            getInitials(partner?.name)
                          )}
                        </span>
                        <span>
                          with <strong>{partner?.name || "Member"}</strong>
                          {partner?.username ? ` (@${partner.username})` : ""}
                        </span>
                      </div>
                    </div>

                    <div className="cal-time-strip">
                      <span className="cal-time-left">
                        <LuCalendar size={14} />
                        <span>
                          {formatSessionRange(
                            session.startTime,
                            session.endTime
                          )}
                        </span>
                      </span>
                      {durationMins && (
                        <span className="cal-duration-text">
                          Duration: {durationMins} mins
                        </span>
                      )}
                    </div>

                    {session.description && (
                      <p className="cal-session-desc">{session.description}</p>
                    )}

                    {session.meetingLink && (
                      <div className="cal-meeting-strip">
                        <span className="cal-meeting-url">
                          <LuVideo size={14} />
                          <span>{session.meetingLink}</span>
                        </span>
                        <div className="cal-meeting-actions">
                          <button
                            type="button"
                            className="cal-btn-outline"
                            onClick={() =>
                              handleCopyLink(session._id, session.meetingLink)
                            }
                          >
                            {copiedId === session._id ? (
                              <>
                                <LuCheck size={13} />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <LuCopy size={13} />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>

                          <a
                            href={session.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cal-btn-primary"
                          >
                            <span>Join Meeting</span>
                            <LuExternalLink size={13} />
                          </a>
                        </div>
                      </div>
                    )}

                    {session.status === "scheduled" && (
                      <div className="cal-session-footer">
                        <button
                          type="button"
                          className="cal-btn-outline cal-btn-outline--danger"
                          onClick={() =>
                            setConfirmAction({
                              sessionId: session._id,
                              action: "cancel",
                            })
                          }
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="cal-btn-outline"
                          onClick={() => handleEdit(session)}
                        >
                          <LuPencil size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="cal-btn-primary"
                          onClick={() =>
                            setConfirmAction({
                              sessionId: session._id,
                              action: "complete",
                            })
                          }
                        >
                          <LuCircleCheck size={14} />
                          <span>Mark Completed</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Schedule / Edit Session Card */}
        <aside className="cal-form-card" aria-label="Schedule a session">
          <div className="cal-form-head">
            <div>
              <h2 className="cal-form-title">
                {editingSessionId ? "Edit Session" : "Schedule a Session"}
              </h2>
              <p className="cal-form-sub">
                Book a confirmed session with an exchange partner.
              </p>
            </div>
            <span className="cal-form-badge">
              <LuCalendarPlus size={17} />
            </span>
          </div>

          <form onSubmit={handleSubmit} className="cal-form">
            {!editingSessionId && (
              <div className="cal-field">
                <div className="cal-label-row">
                  <label htmlFor="exchangeRequest" className="cal-label">
                    Select Exchange Partner &amp; Skill
                  </label>
                  <span className="cal-label-tag">Active Swap</span>
                </div>

                <select
                  id="exchangeRequest"
                  name="exchangeRequest"
                  className="cal-select"
                  value={formData.exchangeRequest}
                  onChange={handleFormChange}
                  required
                >
                  <option value="">Select an exchange</option>
                  {acceptedExchanges.map((exchange) => {
                    const partner = getOtherParticipant(exchange);
                    return (
                      <option key={exchange._id} value={exchange._id}>
                        {partner?.name || "Member"} —{" "}
                        {exchange.skillOffered?.name || "Skill"} ↔{" "}
                        {exchange.skillRequested?.name || "Skill"}
                      </option>
                    );
                  })}
                </select>

                {acceptedExchanges.length === 0 && (
                  <p className="cal-form-sub">
                    No accepted exchanges available. Accept an exchange first.
                  </p>
                )}
              </div>
            )}

            <div className="cal-field">
              <label htmlFor="title" className="cal-label">
                Session Title
              </label>
              <input
                id="title"
                name="title"
                className="cal-input"
                placeholder="Python Basics & FastAPI Setup"
                value={formData.title}
                onChange={handleFormChange}
                maxLength={150}
                required
              />
            </div>

            <div className="cal-field">
              <label htmlFor="description" className="cal-label">
                Session Agenda &amp; Notes
              </label>
              <textarea
                id="description"
                name="description"
                className="cal-textarea"
                placeholder="What topics or exercises will you cover during this session?"
                value={formData.description}
                onChange={handleFormChange}
              />
            </div>

            <div className="cal-time-row">
              <div className="cal-field">
                <label htmlFor="startTime" className="cal-label">
                  Start Time
                </label>
                <input
                  id="startTime"
                  name="startTime"
                  type="datetime-local"
                  className="cal-input"
                  value={formData.startTime}
                  onChange={handleFormChange}
                  required
                />
              </div>

              <div className="cal-field">
                <label htmlFor="endTime" className="cal-label">
                  End Time
                </label>
                <input
                  id="endTime"
                  name="endTime"
                  type="datetime-local"
                  className="cal-input"
                  value={formData.endTime}
                  onChange={handleFormChange}
                  required
                />
              </div>
            </div>

            <div className="cal-field">
              <label htmlFor="meetingLink" className="cal-label">
                Video Meeting Link
              </label>
              <input
                id="meetingLink"
                name="meetingLink"
                type="url"
                className="cal-input"
                value={formData.meetingLink}
                onChange={handleFormChange}
                placeholder="https://meet.google.com/..."
              />
            </div>

            <div className="cal-tz-note">
              <LuGlobe size={14} />
              <span>Times are shown in your local timezone.</span>
            </div>

            <button
              type="submit"
              className="cal-btn-primary"
              style={{ height: 42, width: "100%", fontSize: 13.5 }}
              disabled={
                saving || (!editingSessionId && acceptedExchanges.length === 0)
              }
            >
              <LuCalendarPlus size={15} />
              <span>
                {saving
                  ? "Saving..."
                  : editingSessionId
                  ? "Update Session"
                  : "Schedule Session"}
              </span>
            </button>

            {editingSessionId && (
              <button
                type="button"
                className="cal-btn-outline"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancel Editing
              </button>
            )}
          </form>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          className="cal-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmAction(null)}
        >
          <div
            className="cal-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="cal-modal-title">
              {confirmAction.action === "complete"
                ? "Mark Session Completed?"
                : "Cancel Session?"}
            </h3>
            <p className="cal-modal-text">
              {confirmAction.action === "complete"
                ? "Confirm that this 1-on-1 skill exchange session has been completed."
                : "Are you sure you want to cancel this scheduled session?"}
            </p>
            <div className="cal-modal-actions">
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => setConfirmAction(null)}
              >
                Keep
              </button>
              <button
                type="button"
                className={
                  confirmAction.action === "complete"
                    ? "cal-btn-primary"
                    : "cal-btn-outline cal-btn-outline--danger"
                }
                onClick={executeSessionAction}
              >
                {confirmAction.action === "complete"
                  ? "Mark Completed"
                  : "Cancel Session"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CalendarPage;
