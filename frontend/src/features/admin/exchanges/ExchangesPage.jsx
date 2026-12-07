import { useEffect, useState } from "react";
import {
  LuArrowLeftRight,
  LuBan,
  LuCalendar,
  LuInfo,
  LuRefreshCw,
  LuSearch,
} from "react-icons/lu";
import {
  fetchAdminExchanges,
  fetchAdminSessions,
  forceCancelAdminExchange,
  forceCancelAdminSession,
} from "../../../services/adminApi";
import "./ExchangesPage.css";

const EXCHANGE_STATUSES = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "accepted", label: "Accepted (Active)" },
  { id: "rejected", label: "Rejected" },
  { id: "cancelled", label: "Cancelled" },
];

const SESSION_STATUSES = [
  { id: "all", label: "All" },
  { id: "scheduled", label: "Scheduled" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "U";

const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

function ExchangesPage() {
  const [activeTab, setActiveTab] = useState("exchanges");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [confirmCancel, setConfirmCancel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const params = {
          status: statusFilter !== "all" ? statusFilter : undefined,
          page,
          limit: 10,
        };
        const res =
          activeTab === "exchanges"
            ? await fetchAdminExchanges(params)
            : await fetchAdminSessions(params);

        if (cancelled) return;
        setItems(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load records.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [activeTab, statusFilter, page, refreshTick]);

  const switchTab = (nextTab) => {
    if (nextTab === activeTab) return;
    setLoading(true);
    setError("");
    setSearchText("");
    setActiveTab(nextTab);
    setStatusFilter("all");
    setPage(1);
  };

  const handleForceCancel = async () => {
    if (!confirmCancel) return;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (confirmCancel.type === "exchange") {
        const res = await forceCancelAdminExchange(confirmCancel.item._id);
        const extra =
          res.cancelledSessionsCount > 0
            ? ` (${res.cancelledSessionsCount} linked session(s) cancelled)`
            : "";
        setMessage(`${res.message || "Exchange force-cancelled."}${extra}`);
      } else {
        const res = await forceCancelAdminSession(confirmCancel.item._id);
        setMessage(res.message || "Session force-cancelled.");
      }
      setConfirmCancel(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to force-cancel.");
    } finally {
      setBusy(false);
    }
  };

  const q = searchText.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (!q) return true;
    if (activeTab === "exchanges") {
      return (
        (item.sender?.name || "").toLowerCase().includes(q) ||
        (item.receiver?.name || "").toLowerCase().includes(q) ||
        (item.skillOffered?.name || "").toLowerCase().includes(q) ||
        (item.skillRequested?.name || "").toLowerCase().includes(q)
      );
    }
    return (
      (item.title || "").toLowerCase().includes(q) ||
      (item.organizer?.name || "").toLowerCase().includes(q) ||
      (item.participant?.name || "").toLowerCase().includes(q)
    );
  });

  const statusOptions =
    activeTab === "exchanges" ? EXCHANGE_STATUSES : SESSION_STATUSES;

  return (
    <div className="exchanges-page">
      {/* Top Hero Card */}
      <section className="exchanges-hero-card">
        <div>
          <div className="exchanges-title-row">
            <h2 className="exchanges-title">Exchanges &amp; Sessions</h2>
            <span className="exchanges-total-pill">{total} Total</span>
          </div>
          <p className="exchanges-sub">
            Monitor skill exchange requests and scheduled sessions, or force-cancel disputes.
          </p>
        </div>

        <div className="exchanges-view-switch" role="tablist" aria-label="Exchange view">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "exchanges"}
            className={`exchanges-view-btn ${activeTab === "exchanges" ? "active" : ""}`}
            onClick={() => switchTab("exchanges")}
          >
            <LuArrowLeftRight size={15} />
            Exchange Requests
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sessions"}
            className={`exchanges-view-btn ${activeTab === "sessions" ? "active" : ""}`}
            onClick={() => switchTab("sessions")}
          >
            <LuCalendar size={15} />
            Sessions
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="exchanges-filter-card">
        <div className="exchanges-status-tabs" role="group" aria-label="Status filter">
          {statusOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`exchanges-status-tab ${statusFilter === opt.id ? "active" : ""}`}
              onClick={() => {
                setPage(1);
                setStatusFilter(opt.id);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="exchanges-filter-right">
          <div className="exchanges-search-wrap">
            <LuSearch className="exchanges-search-icon" size={14} />
            <input
              type="search"
              className="exchanges-search-input"
              placeholder="Search user or skill..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search exchanges or sessions"
            />
          </div>

          <button
            type="button"
            className="exchanges-refresh-btn"
            onClick={() => setRefreshTick((t) => t + 1)}
            aria-label="Refresh list"
          >
            <LuRefreshCw size={14} />
          </button>
        </div>
      </section>

      {error && (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="admin-alert admin-alert--success" role="status">
          {message}
        </div>
      )}

      {/* Table Card */}
      <section className="exchanges-table-card">
        <div className="exchanges-table-scroll">
          <table className="exchanges-table">
            <thead>
              {activeTab === "exchanges" ? (
                <tr>
                  <th>Sender</th>
                  <th>Receiver</th>
                  <th>Skill Swap</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              ) : (
                <tr>
                  <th>Session Title</th>
                  <th>Organizer</th>
                  <th>Participant</th>
                  <th>Schedule</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              )}
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={activeTab === "exchanges" ? 7 : 6}>
                    Loading {activeTab}...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={activeTab === "exchanges" ? 7 : 6}>
                    No {activeTab} match this filter.
                  </td>
                </tr>
              ) : activeTab === "exchanges" ? (
                filteredItems.map((ex) => {
                  const canCancel = ["pending", "accepted"].includes(ex.status);
                  return (
                    <tr key={ex._id}>
                      <td>
                        <div className="ex-user-cell">
                          <div className="ex-avatar">{getInitials(ex.sender?.name)}</div>
                          <div>
                            <span className="ex-user-name">
                              {ex.sender?.name || "Unknown"}
                            </span>
                            <span className="ex-user-handle">
                              @{ex.sender?.username || "—"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="ex-user-cell">
                          <div className="ex-avatar ex-avatar--alt">
                            {getInitials(ex.receiver?.name)}
                          </div>
                          <div>
                            <span className="ex-user-name">
                              {ex.receiver?.name || "Unknown"}
                            </span>
                            <span className="ex-user-handle">
                              @{ex.receiver?.username || "—"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="ex-swap-pill">
                          {ex.skillOffered?.name || "Skill"}{" "}
                          <LuArrowLeftRight size={12} />{" "}
                          {ex.skillRequested?.name || "Skill"}
                        </span>
                      </td>
                      <td>{ex.message || "—"}</td>
                      <td>
                        <span className={`ex-status-pill ex-status-pill--${ex.status}`}>
                          ● {ex.status}
                        </span>
                      </td>
                      <td>{formatDate(ex.createdAt)}</td>
                      <td>
                        {canCancel ? (
                          <button
                            type="button"
                            className="ex-cancel-btn"
                            onClick={() => setConfirmCancel({ type: "exchange", item: ex })}
                          >
                            <LuBan size={13} />
                            Force Cancel
                          </button>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                filteredItems.map((sess) => {
                  const canCancel = sess.status === "scheduled";
                  return (
                    <tr key={sess._id}>
                      <td>
                        <span className="ex-user-name">{sess.title}</span>
                      </td>
                      <td>
                        <div className="ex-user-cell">
                          <div className="ex-avatar">
                            {getInitials(sess.organizer?.name)}
                          </div>
                          <div>
                            <span className="ex-user-name">
                              {sess.organizer?.name || "Unknown"}
                            </span>
                            <span className="ex-user-handle">
                              @{sess.organizer?.username || "—"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="ex-user-cell">
                          <div className="ex-avatar ex-avatar--alt">
                            {getInitials(sess.participant?.name)}
                          </div>
                          <div>
                            <span className="ex-user-name">
                              {sess.participant?.name || "Unknown"}
                            </span>
                            <span className="ex-user-handle">
                              @{sess.participant?.username || "—"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>{formatDate(sess.startTime)}</td>
                      <td>
                        <span className={`ex-status-pill ex-status-pill--${sess.status}`}>
                          ● {sess.status}
                        </span>
                      </td>
                      <td>
                        {canCancel ? (
                          <button
                            type="button"
                            className="ex-cancel-btn"
                            onClick={() => setConfirmCancel({ type: "session", item: sess })}
                          >
                            <LuBan size={13} />
                            Force Cancel
                          </button>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="exchanges-info-strip">
          <LuInfo size={14} color="var(--accent-primary)" />
          <span>
            Force-cancelling an exchange automatically cancels its linked scheduled sessions.
          </span>
        </div>

        <div className="exchanges-pagination">
          <span>
            Showing {filteredItems.length} of {total} records (Page {page} of {totalPages})
          </span>
          <div className="pagination-btns">
            <button
              type="button"
              className="page-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="page-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Force-Cancel Modal */}
      {confirmCancel && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmCancel(null)}
        >
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="admin-modal-title">
              Force-Cancel {confirmCancel.type === "exchange" ? "Exchange Request" : "Session"}?
            </h2>
            <p className="admin-modal-body">
              {confirmCancel.type === "exchange"
                ? "Force-cancelling this exchange request will also cancel any scheduled sessions linked to it."
                : `Are you sure you want to force-cancel "${confirmCancel.item.title}"?`}
            </p>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="exchanges-refresh-btn"
                onClick={() => setConfirmCancel(null)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ex-cancel-btn"
                onClick={handleForceCancel}
                disabled={busy}
              >
                {busy ? "Cancelling..." : "Confirm Force Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ExchangesPage;
