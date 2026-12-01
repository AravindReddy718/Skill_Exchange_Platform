
import { useEffect, useState } from "react";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";

function CalendarPage() {
  const { user } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [acceptedExchanges, setAcceptedExchanges] = useState([]);

  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    loadPageData();
  }, []);

  const loadPageData = async () => {
    try {
      setLoading(true);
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
        new Map(
          accepted.map((request) => [request._id, request])
        ).values()
      );

      setAcceptedExchanges(uniqueExchanges);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load calendar"
      );
    } finally {
      setLoading(false);
    }
  };

  const getOtherParticipant = (exchange) => {
    const isSender =
      String(exchange.sender?._id || exchange.sender) ===
      String(user?._id);

    return isSender ? exchange.receiver : exchange.sender;
  };

  const getSessionPartner = (session) => {
    const organizerId =
      session.organizer?._id || session.organizer;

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
        const {
          exchangeRequest,
          ...updateData
        } = formData;

        await api.put(
          `/member/calendar/${editingSessionId}`,
          updateData
        );

        setMessage("Session updated successfully");
      } else {
        await api.post("/member/calendar", formData);
        setMessage("Session scheduled successfully");
      }

      setFormData(emptyForm);
      setEditingSessionId(null);

      await loadPageData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to save session"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (session) => {
    setEditingSessionId(session._id);

    setFormData({
      exchangeRequest:
        session.exchangeRequest?._id || "",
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

  const handleCancelSession = async (sessionId) => {
    if (!window.confirm("Are you sure you want to cancel this session?")) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await api.patch(
        `/member/calendar/${sessionId}/cancel`
      );

      setMessage("Session cancelled successfully");
      await loadPageData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to cancel session"
      );
    }
  };

  const handleCompleteSession = async (sessionId) => {
    if (!window.confirm("Mark this session as completed?")) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await api.patch(
        `/member/calendar/${sessionId}/complete`
      );

      setMessage("Session marked as completed");
      await loadPageData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to complete session"
      );
    }
  };

  const filteredSessions =
    filter === "all"
      ? sessions
      : sessions.filter((session) => session.status === filter);

  if (loading) {
    return <p>Loading calendar...</p>;
  }

  return (
    <div>
      <h1>My Calendar</h1>

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      {/* Schedule / Edit Form */}
      <section>
        <h2>
          {editingSessionId ? "Edit Session" : "Schedule a Session"}
        </h2>

        <form onSubmit={handleSubmit}>
          {!editingSessionId && (
            <>
              <label htmlFor="exchangeRequest">
                Accepted Exchange
              </label>

              <select
                id="exchangeRequest"
                name="exchangeRequest"
                value={formData.exchangeRequest}
                onChange={handleFormChange}
                required
              >
                <option value="">Select an exchange</option>

                {acceptedExchanges.map((exchange) => {
                  const partner = getOtherParticipant(exchange);

                  return (
                    <option
                      key={exchange._id}
                      value={exchange._id}
                    >
                      {partner?.name || "Member"} —{" "}
                      {exchange.skillOffered?.name || "Skill"} /{" "}
                      {exchange.skillRequested?.name || "Skill"}
                    </option>
                  );
                })}
              </select>

              {acceptedExchanges.length === 0 && (
                <p>No accepted exchanges available.</p>
              )}
            </>
          )}

          <label htmlFor="title">Session Title</label>
          <input
            id="title"
            name="title"
            value={formData.title}
            onChange={handleFormChange}
            maxLength={150}
            required
          />

          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleFormChange}
          />

          <label htmlFor="startTime">Start Time</label>
          <input
            id="startTime"
            name="startTime"
            type="datetime-local"
            value={formData.startTime}
            onChange={handleFormChange}
            required
          />

          <label htmlFor="endTime">End Time</label>
          <input
            id="endTime"
            name="endTime"
            type="datetime-local"
            value={formData.endTime}
            onChange={handleFormChange}
            required
          />

          <label htmlFor="meetingLink">Meeting Link</label>
          <input
            id="meetingLink"
            name="meetingLink"
            type="url"
            value={formData.meetingLink}
            onChange={handleFormChange}
            placeholder="https://meet.google.com/..."
          />

          <button
            type="submit"
            disabled={
              saving ||
              (!editingSessionId && acceptedExchanges.length === 0)
            }
          >
            {saving
              ? "Saving..."
              : editingSessionId
                ? "Update Session"
                : "Schedule Session"}
          </button>

          {editingSessionId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={saving}
            >
              Cancel Editing
            </button>
          )}
        </form>
      </section>

      <hr />

      {/* Session List */}
      <section>
        <h2>My Sessions</h2>

        <label htmlFor="sessionFilter">Filter by status</label>

        <select
          id="sessionFilter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Sessions</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        {filteredSessions.length === 0 ? (
          <p>No sessions found.</p>
        ) : (
          filteredSessions.map((session) => {
            const partner = getSessionPartner(session);

            return (
              <article
                key={session._id}
                style={{
                  border: "1px solid #ccc",
                  padding: "16px",
                  margin: "12px 0",
                }}
              >
                <h3>{session.title}</h3>

                <p>
                  <strong>With:</strong>{" "}
                  {partner?.name || "Member"}
                </p>

                <p>{session.description}</p>

                <p>
                  <strong>Start:</strong>{" "}
                  {new Date(session.startTime).toLocaleString()}
                </p>

                <p>
                  <strong>End:</strong>{" "}
                  {new Date(session.endTime).toLocaleString()}
                </p>

                <p>
                  <strong>Status:</strong> {session.status}
                </p>

                {session.meetingLink && (
                  <p>
                    <a
                      href={session.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Join Meeting
                    </a>
                  </p>
                )}

                {session.status === "scheduled" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleEdit(session)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleCancelSession(session._id)
                      }
                    >
                      Cancel Session
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleCompleteSession(session._id)
                      }
                    >
                      Mark Completed
                    </button>
                  </>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}

export default CalendarPage;
