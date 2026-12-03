import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuArrowLeftRight,
  LuArrowRight,
  LuBookOpen,
  LuCircleCheck,
  LuClock,
  LuRefreshCw,
  LuSparkles,
} from "react-icons/lu";
import api from "../../../services/api";
import "./ExchangesPage.css";

const STATUS_FILTERS = ["all", "pending", "accepted", "rejected", "cancelled"];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "U").slice(0, 2).toUpperCase();
}

function formatRelativeTime(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function ExchangesPage() {
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [activeTab, setActiveTab] = useState("received");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const fetchRequests = async () => {
    try {
      setError("");
      const [sentResponse, receivedResponse] = await Promise.all([
        api.get("/member/exchanges/sent"),
        api.get("/member/exchanges/received"),
      ]);

      setSentRequests(sentResponse.data.requests || []);
      setReceivedRequests(receivedResponse.data.requests || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load exchange requests"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadInitialRequests() {
      try {
        setError("");
        const [sentResponse, receivedResponse] = await Promise.all([
          api.get("/member/exchanges/sent"),
          api.get("/member/exchanges/received"),
        ]);

        if (cancelled) return;
        setSentRequests(sentResponse.data.requests || []);
        setReceivedRequests(receivedResponse.data.requests || []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Failed to load exchange requests"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialRequests();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const handleAction = async (requestId, action) => {
    setSavingId(requestId);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/member/exchanges/${requestId}/${action}`
      );
      setMessage(response.data.message || "Request updated successfully");
      await fetchRequests();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update request");
    } finally {
      setSavingId(null);
    }
  };

  const visibleRequests = useMemo(() => {
    const list = activeTab === "received" ? receivedRequests : sentRequests;
    if (statusFilter === "all") return list;
    return list.filter((req) => req.status === statusFilter);
  }, [activeTab, receivedRequests, sentRequests, statusFilter]);

  if (loading) {
    return (
      <div className="exch-page">
        <div className="exch-empty-card">Loading exchange requests...</div>
      </div>
    );
  }

  return (
    <div className="exch-page">
      <header className="exch-header">
        <div>
          <h1 className="exch-title">Exchange Requests</h1>
          <p className="exch-subtitle">
            Manage incoming invitations and track your sent swap requests.
          </p>
        </div>

        <button
          type="button"
          className="exch-refresh-btn"
          onClick={() => setRefreshTick((t) => t + 1)}
        >
          <LuRefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </header>

      {error && (
        <div role="alert" className="exch-alert exch-alert--error">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="exch-alert exch-alert--success">
          {message}
        </div>
      )}

      {/* Tabs & Status Filter Toolbar */}
      <div className="exch-toolbar">
        <div className="exch-seg-tabs" role="tablist" aria-label="Request direction">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "received"}
            className={`exch-seg-btn ${
              activeTab === "received" ? "active" : ""
            }`}
            onClick={() => setActiveTab("received")}
          >
            Received ({receivedRequests.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sent"}
            className={`exch-seg-btn ${activeTab === "sent" ? "active" : ""}`}
            onClick={() => setActiveTab("sent")}
          >
            Sent ({sentRequests.length})
          </button>
        </div>

        <div className="exch-status-filters">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              className={`exch-filter-pill ${
                statusFilter === status ? "active" : ""
              }`}
              onClick={() => setStatusFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Requests List */}
      {visibleRequests.length === 0 ? (
        <div className="exch-empty-card">
          {activeTab === "received"
            ? "No received exchange requests match this filter."
            : "No sent exchange requests match this filter."}
        </div>
      ) : (
        <div className="exch-list">
          {visibleRequests.map((request) => {
            const otherMember =
              activeTab === "sent" ? request.receiver : request.sender;
            const offerLabel = activeTab === "sent" ? "You Offer" : "Offers";
            const wantLabel = activeTab === "sent" ? "You Want" : "Wants";

            return (
              <article key={request._id} className="exch-card">
                <div className="exch-card-head">
                  <div className="exch-peer">
                    <span className="exch-avatar">
                      {otherMember?.profilePicture ? (
                        <img
                          src={otherMember.profilePicture}
                          alt={otherMember.name}
                        />
                      ) : (
                        getInitials(otherMember?.name)
                      )}
                    </span>
                    <div>
                      <h2 className="exch-peer-name">
                        {otherMember?.name || "Unknown Member"}
                      </h2>
                      <div className="exch-peer-meta">
                        @{otherMember?.username || "unknown"} ·{" "}
                        {formatRelativeTime(request.createdAt)}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`exch-status-pill exch-status-pill--${request.status}`}
                  >
                    {request.status === "accepted" && (
                      <LuCircleCheck size={13} />
                    )}
                    {request.status}
                  </span>
                </div>

                <div className="exch-swap-strip">
                  <span className="exch-skill-tag exch-skill-tag--offer">
                    <LuBookOpen size={14} />
                    {offerLabel}: {request.skillOffered?.name || "Unknown"}
                  </span>

                  <span className="exch-swap-arrow" aria-hidden="true">
                    <LuArrowLeftRight size={15} />
                  </span>

                  <span className="exch-skill-tag exch-skill-tag--want">
                    <LuSparkles size={14} />
                    {wantLabel}: {request.skillRequested?.name || "Unknown"}
                  </span>
                </div>

                <div className="exch-quote-box">
                  &ldquo;{request.message || "No personal message included."}
                  &rdquo;
                </div>

                <div className="exch-card-footer">
                  <span className="exch-time-info">
                    <LuClock size={13} />
                    Created {new Date(request.createdAt).toLocaleDateString()}
                  </span>

                  <div className="exch-actions">
                    {request.status === "pending" &&
                      (activeTab === "received" ? (
                        <>
                          <button
                            type="button"
                            className="exch-btn-reject"
                            disabled={savingId === request._id}
                            onClick={() => handleAction(request._id, "reject")}
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            className="exch-btn-accept"
                            disabled={savingId === request._id}
                            onClick={() => handleAction(request._id, "accept")}
                          >
                            {savingId === request._id
                              ? "Processing..."
                              : "Accept Swap"}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="exch-btn-reject"
                          disabled={savingId === request._id}
                          onClick={() => handleAction(request._id, "cancel")}
                        >
                          {savingId === request._id
                            ? "Cancelling..."
                            : "Cancel Request"}
                        </button>
                      ))}

                    {request.status === "accepted" && (
                      <Link to="/member/chat" className="exch-message-link">
                        <span>Message Member</span>
                        <LuArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ExchangesPage;
