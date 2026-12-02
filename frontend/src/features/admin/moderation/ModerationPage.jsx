import { useEffect, useMemo, useState } from "react";
import {
  LuArrowRight,
  LuCheckCheck,
  LuCircleCheck,
  LuCircleX,
  LuFileSearch,
  LuFileText,
  LuMessageSquare,
  LuRefreshCw,
  LuSearch,
  LuShieldCheck,
  LuTriangleAlert,
  LuUser,
} from "react-icons/lu";
import { fetchAdminReports, moderateAdminReport } from "../../../services/adminApi";
import "./ModerationPage.css";

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "reviewed", label: "Reviewed" },
  { key: "resolved", label: "Resolved" },
  { key: "dismissed", label: "Dismissed" },
  { key: "all", label: "All" },
];

const REASON_LABELS = {
  harassment: "Harassment",
  spam: "Spam",
  inappropriate_content: "Inappropriate Content",
  misinformation: "Misinformation",
  other: "Other",
};

const ACTION_CONFIG = {
  dismiss: {
    title: "Dismiss Report",
    description:
      "Close this report without taking disciplinary action against the reported user or content.",
    confirmLabel: "Confirm Dismiss",
    btnClass: "moderation-action-btn--dismiss",
  },
  delete_content: {
    title: "Delete Reported Content",
    description:
      "Remove the reported post or comment and mark this report as resolved.",
    confirmLabel: "Delete Content",
    btnClass: "moderation-action-btn--delete",
  },
  suspend_user: {
    title: "Suspend Reported User",
    description:
      "Suspend the reported user's account and mark this report as resolved.",
    confirmLabel: "Suspend User",
    btnClass: "moderation-action-btn--suspend",
  },
};

function getInitials(name, username) {
  const source = (name || username || "?").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatRelativeTime(dateValue) {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function TargetBadge({ targetType }) {
  if (targetType === "comment") {
    return (
      <span className="moderation-target-pill moderation-target-pill--comment">
        <LuMessageSquare size={13} />
        Comment
      </span>
    );
  }
  if (targetType === "user") {
    return (
      <span className="moderation-target-pill moderation-target-pill--user">
        <LuUser size={13} />
        User
      </span>
    );
  }
  return (
    <span className="moderation-target-pill moderation-target-pill--post">
      <LuFileText size={13} />
      Post
    </span>
  );
}

export default function ModerationPage() {
  const [reports, setReports] = useState([]);
  const [status, setStatus] = useState("pending");
  const [targetType, setTargetType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState({
    pending: 0,
    reviewed: 0,
    resolved: 0,
    dismissed: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [pendingAction, setPendingAction] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [showPoliciesModal, setShowPoliciesModal] = useState(false);

  const limit = 20;

  useEffect(() => {
    let cancelled = false;

    async function loadReportsAndCounts() {
      setLoading(true);
      setError("");
      try {
        const [listRes, pendingRes, reviewedRes, resolvedRes, dismissedRes] =
          await Promise.allSettled([
            fetchAdminReports({ status, targetType, page, limit }),
            fetchAdminReports({ status: "pending", page: 1, limit: 1 }),
            fetchAdminReports({ status: "reviewed", page: 1, limit: 1 }),
            fetchAdminReports({ status: "resolved", page: 1, limit: 1 }),
            fetchAdminReports({ status: "dismissed", page: 1, limit: 1 }),
          ]);

        if (cancelled) return;

        if (listRes.status === "fulfilled") {
          const data = listRes.value;
          setReports(data.items || []);
          setTotal(data.total || 0);
          setTotalPages(data.totalPages || 1);
        } else {
          setError(
            listRes.reason?.response?.data?.message || "Failed to load reports."
          );
        }

        setCounts({
          pending:
            pendingRes.status === "fulfilled" ? pendingRes.value.total || 0 : 0,
          reviewed:
            reviewedRes.status === "fulfilled"
              ? reviewedRes.value.total || 0
              : 0,
          resolved:
            resolvedRes.status === "fulfilled"
              ? resolvedRes.value.total || 0
              : 0,
          dismissed:
            dismissedRes.status === "fulfilled"
              ? dismissedRes.value.total || 0
              : 0,
        });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadReportsAndCounts();
    return () => {
      cancelled = true;
    };
  }, [status, targetType, page, refreshTick]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((r) => {
      const fields = [
        r.reportedUser?.name,
        r.reportedUser?.username,
        r.reporter?.name,
        r.reporter?.username,
        r.reason,
        REASON_LABELS[r.reason],
        r.description,
        r.targetType,
      ];
      return fields.some((f) => f && String(f).toLowerCase().includes(q));
    });
  }, [reports, searchQuery]);

  function openActionModal(report, action) {
    setPendingAction({ report, action });
    setAdminNote("");
  }

  async function confirmModerationAction() {
    if (!pendingAction) return;
    const { report, action } = pendingAction;

    setBusyId(report._id);
    setError("");
    setMessage("");
    try {
      const res = await moderateAdminReport(report._id, {
        action,
        adminNote: adminNote.trim(),
      });
      setMessage(res.message || "Moderation action applied.");
      setPendingAction(null);
      setAdminNote("");
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to apply moderation action."
      );
    } finally {
      setBusyId("");
    }
  }

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  return (
    <div className="moderation-page">
      {/* 4 KPI Summary Cards */}
      <section className="moderation-kpis" aria-label="Moderation queue summary">
        <div className="moderation-kpi-card">
          <div className="moderation-kpi-top">
            <span className="moderation-kpi-label">Open Reports</span>
            <span
              className={`moderation-kpi-badge ${
                counts.pending > 0
                  ? "moderation-kpi-badge--amber"
                  : "moderation-kpi-badge--ok"
              }`}
            >
              {counts.pending > 0 ? "Action Needed" : "All Clear"}
            </span>
          </div>
          <div className="moderation-kpi-bottom">
            <span className="moderation-kpi-value">{counts.pending}</span>
            <span
              className={`moderation-kpi-meta ${
                counts.pending > 0 ? "moderation-kpi-meta--amber" : ""
              }`}
            >
              <LuTriangleAlert size={13} />
              {counts.pending > 0 ? "Immediate" : "No pending items"}
            </span>
          </div>
        </div>

        <div className="moderation-kpi-card">
          <div className="moderation-kpi-top">
            <span className="moderation-kpi-label">In Review</span>
            <span className="moderation-kpi-icon moderation-kpi-icon--slate">
              <LuFileSearch size={15} />
            </span>
          </div>
          <div className="moderation-kpi-bottom">
            <span className="moderation-kpi-value">{counts.reviewed}</span>
            <span className="moderation-kpi-meta">Assigned to team</span>
          </div>
        </div>

        <div className="moderation-kpi-card">
          <div className="moderation-kpi-top">
            <span className="moderation-kpi-label">Resolved</span>
            <span className="moderation-kpi-icon moderation-kpi-icon--mint">
              <LuCircleCheck size={15} />
            </span>
          </div>
          <div className="moderation-kpi-bottom">
            <span className="moderation-kpi-value">{counts.resolved}</span>
            <span className="moderation-kpi-meta moderation-kpi-meta--mint">
              Action taken
            </span>
          </div>
        </div>

        <div className="moderation-kpi-card">
          <div className="moderation-kpi-top">
            <span className="moderation-kpi-label">Dismissed</span>
            <span className="moderation-kpi-icon moderation-kpi-icon--slate">
              <LuCircleX size={15} />
            </span>
          </div>
          <div className="moderation-kpi-bottom">
            <span className="moderation-kpi-value">{counts.dismissed}</span>
            <span className="moderation-kpi-meta">Closed without action</span>
          </div>
        </div>
      </section>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}
      {message && (
        <div className="admin-alert admin-alert--success">{message}</div>
      )}

      {/* Filter & Search Toolbar */}
      <section className="moderation-toolbar" aria-label="Filter reports">
        <div className="moderation-tabs" role="tablist" aria-label="Report status">
          {STATUS_TABS.map((tab) => {
            const isActive = status === tab.key;
            const label =
              tab.key === "pending"
                ? `${tab.label} (${counts.pending})`
                : tab.label;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`moderation-tab ${
                  isActive ? "moderation-tab--active" : ""
                }`}
                onClick={() => {
                  setStatus(tab.key);
                  setPage(1);
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="moderation-controls">
          <label className="moderation-type-select-wrap">
            <span className="moderation-type-label">Type:</span>
            <select
              aria-label="Filter by target type"
              className="moderation-type-select"
              value={targetType}
              onChange={(e) => {
                setTargetType(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Types</option>
              <option value="post">Post</option>
              <option value="comment">Comment</option>
              <option value="user">User</option>
            </select>
          </label>

          <div className="moderation-search-wrap">
            <LuSearch size={15} className="moderation-search-icon" />
            <input
              type="search"
              className="moderation-search-input"
              placeholder="Search reports, users, or keywords..."
              aria-label="Search reports, users, or keywords"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="moderation-refresh-btn"
            aria-label="Refresh reports"
            title="Refresh reports"
            disabled={loading}
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            <LuRefreshCw size={15} />
          </button>
        </div>
      </section>

      {/* Moderation Queue Table */}
      <section className="moderation-table-card" aria-label="Reports queue">
        <div className="moderation-table-scroll">
          <table className="moderation-table">
            <thead>
              <tr>
                <th>Target</th>
                <th>Reported User</th>
                <th>Reason &amp; Details</th>
                <th>Reporter</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="moderation-empty-cell">
                    Loading reports...
                  </td>
                </tr>
              ) : filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="moderation-empty-cell">
                    No reports match the current filter.
                  </td>
                </tr>
              ) : (
                filteredReports.map((report) => {
                  const isBusy = busyId === report._id;
                  const canModerate =
                    report.status === "pending" || report.status === "reviewed";
                  const canDeleteContent =
                    report.targetType === "post" ||
                    report.targetType === "comment";
                  const isHighSeverity =
                    report.reason === "harassment" ||
                    report.reason === "inappropriate_content";

                  return (
                    <tr key={report._id}>
                      <td>
                        <TargetBadge targetType={report.targetType} />
                      </td>
                      <td>
                        <div className="moderation-user-cell">
                          <span className="moderation-avatar">
                            {getInitials(
                              report.reportedUser?.name,
                              report.reportedUser?.username
                            )}
                          </span>
                          <div>
                            <div className="moderation-user-name">
                              {report.reportedUser?.name || "Unknown User"}
                            </div>
                            <div className="moderation-user-handle">
                              @{report.reportedUser?.username || "unknown"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="moderation-reason-title">
                          <span
                            className={`moderation-reason-dot ${
                              isHighSeverity ? "moderation-reason-dot--high" : ""
                            }`}
                          />
                          <span>
                            {REASON_LABELS[report.reason] || report.reason}
                          </span>
                        </div>
                        <div className="moderation-reason-desc">
                          {report.description || "No additional details provided."}
                        </div>
                      </td>
                      <td>
                        <div className="moderation-reporter-name">
                          {report.reporter?.name || "Unknown"}
                        </div>
                        <div className="moderation-reporter-time">
                          {formatRelativeTime(report.createdAt)}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`moderation-status-pill moderation-status-pill--${report.status}`}
                        >
                          <span className="moderation-status-dot" />
                          {report.status.charAt(0).toUpperCase() +
                            report.status.slice(1)}
                        </span>
                        {report.adminNote && (
                          <div className="moderation-admin-note">
                            {report.adminNote}
                          </div>
                        )}
                      </td>
                      <td>
                        {canModerate ? (
                          <div className="moderation-actions-group">
                            <button
                              type="button"
                              className="moderation-action-btn moderation-action-btn--dismiss"
                              disabled={isBusy}
                              onClick={() => openActionModal(report, "dismiss")}
                            >
                              Dismiss
                            </button>
                            {canDeleteContent && (
                              <button
                                type="button"
                                className="moderation-action-btn moderation-action-btn--delete"
                                disabled={isBusy}
                                onClick={() =>
                                  openActionModal(report, "delete_content")
                                }
                              >
                                Delete Content
                              </button>
                            )}
                            <button
                              type="button"
                              className="moderation-action-btn moderation-action-btn--suspend"
                              disabled={isBusy}
                              onClick={() =>
                                openActionModal(report, "suspend_user")
                              }
                            >
                              Suspend User
                            </button>
                          </div>
                        ) : (
                          <span className="moderation-closed-pill">
                            <LuCheckCheck size={14} />
                            Actions Applied
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="moderation-table-footer">
          <span className="moderation-table-count">
            Showing {startIndex}–{endIndex} of {total} reports
          </span>
          <div className="pagination-btns">
            <button
              type="button"
              className="page-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span className="moderation-page-indicator">{page}</span>
            <button
              type="button"
              className="page-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Protocol Banner */}
      <section className="moderation-protocol-banner">
        <div className="moderation-protocol-left">
          <span className="moderation-protocol-icon">
            <LuShieldCheck size={20} />
          </span>
          <div>
            <div className="moderation-protocol-title">
              Community Guidelines &amp; Triage Protocol
            </div>
            <div className="moderation-protocol-desc">
              Review flagged users, posts, and comments fairly before deleting
              content or suspending accounts.
            </div>
          </div>
        </div>
        <button
          type="button"
          className="moderation-protocol-btn"
          onClick={() => setShowPoliciesModal(true)}
        >
          View Moderation Policies
          <LuArrowRight size={15} />
        </button>
      </section>

      {/* Moderation Confirmation Modal */}
      {pendingAction && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="moderation-modal-title"
        >
          <div className="admin-modal-card">
            <h3 id="moderation-modal-title" className="admin-modal-title">
              {ACTION_CONFIG[pendingAction.action].title}
            </h3>
            <p className="admin-modal-body">
              {ACTION_CONFIG[pendingAction.action].description}
            </p>
            <div className="moderation-modal-field">
              <label
                htmlFor="moderation-admin-note"
                className="moderation-modal-label"
              >
                Admin Note (optional)
              </label>
              <textarea
                id="moderation-admin-note"
                className="moderation-modal-textarea"
                placeholder="Add context or reason for this moderation decision..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />
            </div>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="page-btn"
                disabled={Boolean(busyId)}
                onClick={() => setPendingAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`moderation-action-btn ${
                  ACTION_CONFIG[pendingAction.action].btnClass
                }`}
                disabled={Boolean(busyId)}
                onClick={confirmModerationAction}
              >
                {busyId
                  ? "Applying..."
                  : ACTION_CONFIG[pendingAction.action].confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Moderation Policies Modal */}
      {showPoliciesModal && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="policies-modal-title"
        >
          <div className="admin-modal-card">
            <h3 id="policies-modal-title" className="admin-modal-title">
              Moderation Triage Policies
            </h3>
            <ul className="moderation-policy-list">
              <li>
                <strong>Dismiss:</strong> Use when a report lacks evidence or
                does not violate SkillSwap community guidelines.
              </li>
              <li>
                <strong>Delete Content:</strong> Removes the flagged post or
                comment while keeping the user account active.
              </li>
              <li>
                <strong>Suspend User:</strong> Immediately suspends the
                reported account for severe or repeated violations.
              </li>
              <li>
                <strong>Admin Notes:</strong> Record brief context on every
                action so other admins can audit decisions later.
              </li>
            </ul>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="moderation-action-btn moderation-action-btn--dismiss"
                onClick={() => setShowPoliciesModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
