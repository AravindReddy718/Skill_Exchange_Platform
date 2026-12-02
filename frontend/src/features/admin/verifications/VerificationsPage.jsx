import { useEffect, useState } from "react";
import {
  LuAward,
  LuClock,
  LuDownload,
  LuExternalLink,
  LuLayers,
  LuRefreshCw,
  LuShieldCheck,
  LuShieldX,
  LuX,
} from "react-icons/lu";
import {
  fetchAdminVerifications,
  reviewAdminVerification,
} from "../../../services/adminApi";
import "./VerificationsPage.css";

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

function VerificationsPage() {
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [counts, setCounts] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    all: 0,
  });

  const [selected, setSelected] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [checklist, setChecklist] = useState({
    nameMatch: true,
    urlActive: true,
    scopeAligned: false,
  });
  const [rejectionReason, setRejectionReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    let cancelled = false;

    const loadCounts = async () => {
      const [pRes, aRes, rRes, allRes] = await Promise.allSettled([
        fetchAdminVerifications({ status: "pending", page: 1, limit: 1 }),
        fetchAdminVerifications({ status: "approved", page: 1, limit: 1 }),
        fetchAdminVerifications({ status: "rejected", page: 1, limit: 1 }),
        fetchAdminVerifications({ page: 1, limit: 1 }),
      ]);
      if (cancelled) return;
      setCounts({
        pending: pRes.status === "fulfilled" ? pRes.value.total || 0 : 0,
        approved: aRes.status === "fulfilled" ? aRes.value.total || 0 : 0,
        rejected: rRes.status === "fulfilled" ? rRes.value.total || 0 : 0,
        all: allRes.status === "fulfilled" ? allRes.value.total || 0 : 0,
      });
    };

    loadCounts();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    let cancelled = false;

    const loadVerifications = async () => {
      try {
        const res = await fetchAdminVerifications({
          status: statusFilter !== "all" ? statusFilter : undefined,
          page,
          limit: 10,
        });
        if (cancelled) return;
        setItems(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load verifications.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadVerifications();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, page, refreshTick]);

  const categories = [
    ...new Set(items.map((i) => i.skill?.category).filter(Boolean)),
  ];

  const filteredItems = items.filter((item) => {
    const matchesCat =
      categoryFilter === "all" || item.skill?.category === categoryFilter;
    const q = searchText.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (item.user?.name || "").toLowerCase().includes(q) ||
      (item.user?.username || "").toLowerCase().includes(q) ||
      (item.skill?.name || "").toLowerCase().includes(q) ||
      (item.certificateName || "").toLowerCase().includes(q) ||
      (item.issuingOrganization || "").toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const handleSelectRow = (item) => {
    setSelected(item);
    setRejectionReason(item.rejectionReason || "");
    setChecklist({ nameMatch: true, urlActive: true, scopeAligned: false });
    setError("");
  };

  const handleDecision = async (decision) => {
    if (!selected) return;

    if (decision === "rejected" && !rejectionReason.trim()) {
      setError("Please enter a rejection reason before rejecting.");
      return;
    }

    setSubmitting(true);
    setError("");
    setFeedback("");

    try {
      const payload =
        decision === "rejected"
          ? { status: "rejected", rejectionReason: rejectionReason.trim() }
          : { status: "approved" };

      const res = await reviewAdminVerification(selected._id, payload);
      setFeedback(res.message);
      setSelected(res.verification || null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const reviewedTotal = counts.approved + counts.rejected;
  const approvalRate =
    reviewedTotal > 0 ? `${((counts.approved / reviewedTotal) * 100).toFixed(1)}%` : "—";

  const tabs = [
    { id: "pending", label: "Pending", count: counts.pending },
    { id: "approved", label: "Approved", count: counts.approved },
    { id: "rejected", label: "Rejected", count: counts.rejected },
    { id: "all", label: "All Requests", count: counts.all },
  ];

  return (
    <div className="verif-page">
      {/* Row 1: 4 KPI Cards */}
      <section className="verif-kpi-row" aria-label="Verification metrics">
        <article className="verif-kpi-card">
          <div>
            <span className="verif-kpi-label">In Review Queue</span>
            <strong className="verif-kpi-value">{counts.pending}</strong>
            <span className="verif-kpi-sub verif-kpi-sub--amber">
              Awaiting decision
            </span>
          </div>
          <div className="verif-kpi-icon verif-kpi-icon--amber">
            <LuClock size={18} />
          </div>
        </article>

        <article className="verif-kpi-card">
          <div>
            <span className="verif-kpi-label">Total Verified</span>
            <strong className="verif-kpi-value">{counts.approved}</strong>
            <span className="verif-kpi-sub verif-kpi-sub--teal">
              {approvalRate} approval rate
            </span>
          </div>
          <div className="verif-kpi-icon verif-kpi-icon--teal">
            <LuShieldCheck size={18} />
          </div>
        </article>

        <article className="verif-kpi-card">
          <div>
            <span className="verif-kpi-label">Declined / Revoked</span>
            <strong className="verif-kpi-value">{counts.rejected}</strong>
            <span className="verif-kpi-sub verif-kpi-sub--red">
              Unverified credentials
            </span>
          </div>
          <div className="verif-kpi-icon verif-kpi-icon--red">
            <LuShieldX size={18} />
          </div>
        </article>

        <article className="verif-kpi-card">
          <div>
            <span className="verif-kpi-label">Lifetime Submissions</span>
            <strong className="verif-kpi-value">{counts.all}</strong>
            <span className="verif-kpi-sub">All verification requests</span>
          </div>
          <div className="verif-kpi-icon verif-kpi-icon--slate">
            <LuLayers size={18} />
          </div>
        </article>
      </section>

      {/* Row 2: Tabs & Search */}
      <section className="verif-toolbar">
        <div className="verif-tabs" role="tablist" aria-label="Verification status">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              className={`verif-tab ${statusFilter === tab.id ? "active" : ""}`}
              onClick={() => {
                setPage(1);
                setSelected(null);
                setStatusFilter(tab.id);
              }}
            >
              <span>{tab.label}</span>
              <span className="verif-tab-badge">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="verif-toolbar-right">
          <input
            type="search"
            className="verif-filter-input"
            placeholder="Filter submissions..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            aria-label="Filter submissions"
          />

          <select
            className="verif-cat-select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">Category: All</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="verif-refresh-btn"
            onClick={() => setRefreshTick((t) => t + 1)}
            aria-label="Refresh verifications"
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
      {feedback && (
        <div className="admin-alert admin-alert--success" role="status">
          {feedback}
        </div>
      )}

      {/* Row 3: Table */}
      <div className="verif-workspace">
        <section className="verif-table-card">
          <div className="verif-table-scroll">
            <table className="verif-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Skill</th>
                  <th>Certificate &amp; Issuer</th>
                  <th>Issue Date</th>
                  <th>Document</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7}>Loading verification requests...</td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={7}>No verification requests match this view.</td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr
                      key={item._id}
                      className={selected?._id === item._id ? "selected" : ""}
                      onClick={() => handleSelectRow(item)}
                    >
                      <td>
                        <div className="verif-applicant-cell">
                          <div className="verif-avatar">
                            {getInitials(item.user?.name)}
                          </div>
                          <div>
                            <span className="verif-applicant-name">
                              {item.user?.name || "Unknown User"}
                            </span>
                            <span className="verif-applicant-sub">
                              @{item.user?.username || "unknown"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="verif-skill-wrap">
                          <span className="verif-skill-name">
                            {item.skill?.name || "Skill"}
                          </span>
                          {item.skill?.category && (
                            <span className="verif-skill-pill">
                              {item.skill.category}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="verif-applicant-name">
                          {item.certificateName}
                        </span>
                        <span className="verif-applicant-sub">
                          {item.issuingOrganization}
                        </span>
                      </td>
                      <td>{formatDate(item.issueDate)}</td>
                      <td>
                        <button
                          type="button"
                          className="verif-review-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewDoc(item);
                          }}
                        >
                          View Certificate
                        </button>
                      </td>
                      <td>
                        <span
                          className={`verif-status-pill verif-status-pill--${item.status}`}
                        >
                          ● {item.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="verif-review-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectRow(item);
                          }}
                        >
                          {item.status === "pending" ? "Review" : "Details"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="verif-pagination">
            <span>
              Showing {filteredItems.length} of {total} requests (Page {page} of{" "}
              {totalPages})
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

        {selected && (
          <div
            className="verif-drawer-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={() => setSelected(null)}
          >
            <aside
              className="verif-panel"
              aria-label="Verification review panel"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="verif-panel-body">
                <div className="verif-panel-header">
                  <div className="verif-panel-user">
                    <div className="verif-avatar">{getInitials(selected.user?.name)}</div>
                    <div>
                      <h2 className="verif-panel-title">
                        {selected.user?.name || "Applicant"}
                      </h2>
                      <span className="verif-applicant-sub">
                        @{selected.user?.username}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="verif-close-btn"
                    onClick={() => setSelected(null)}
                    aria-label="Close review panel"
                  >
                    <LuX size={15} />
                  </button>
                </div>

                <div className="verif-status-banner">
                  <span>
                    {selected.status === "pending"
                      ? "Submission In Review"
                      : `Status: ${selected.status}`}
                  </span>
                  <span className="verif-id-tag">
                    ID: {selected._id.slice(-8).toUpperCase()}
                  </span>
                </div>

                <div>
                  <p className="verif-section-label">Credential Information</p>
                  <div className="verif-cred-grid">
                    <div>
                      <span className="verif-cred-label">Target Skill</span>
                      <span className="verif-cred-val">
                        {selected.skill?.name} ({selected.skill?.category})
                      </span>
                    </div>
                    <div>
                      <span className="verif-cred-label">Issue Date</span>
                      <span className="verif-cred-val">
                        {formatDate(selected.issueDate)}
                      </span>
                    </div>
                    <div className="verif-cred-span">
                      <span className="verif-cred-label">Certificate / Degree Title</span>
                      <span className="verif-cred-val">{selected.certificateName}</span>
                    </div>
                    <div className="verif-cred-span">
                      <span className="verif-cred-label">Issuing Organization</span>
                      <span className="verif-cred-val">
                        {selected.issuingOrganization}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="verif-evidence-header">
                    <p className="verif-section-label" style={{ marginBottom: 0 }}>
                      Attached Evidence
                    </p>
                    <button
                      type="button"
                      className="verif-expand-btn"
                      onClick={() => setPreviewDoc(selected)}
                    >
                      Expand Fullscreen
                    </button>
                  </div>
                  <div className="verif-evidence-box">
                    <div>
                      <span className="verif-applicant-name">Submitted Document</span>
                      <span className="verif-applicant-sub">External credential URL</span>
                    </div>
                    <div className="verif-doc-footer-actions">
                      <a
                        href={selected.certificateUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="verif-doc-link"
                      >
                        <LuExternalLink size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />
                        View
                      </a>
                      <a
                        href={selected.certificateUrl}
                        download={selected.certificateName || "certificate"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="verif-doc-link"
                      >
                        <LuDownload size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />
                        Download
                      </a>
                    </div>
                  </div>
                </div>

                {selected.status === "pending" ? (
                  <>
                    <div>
                      <p className="verif-section-label">Moderation Checklist</p>
                      <div className="verif-checklist">
                        <label className="verif-check-item">
                          <input
                            type="checkbox"
                            checked={checklist.nameMatch}
                            onChange={(e) =>
                              setChecklist((c) => ({ ...c, nameMatch: e.target.checked }))
                            }
                          />
                          Applicant name matches credential
                        </label>
                        <label className="verif-check-item">
                          <input
                            type="checkbox"
                            checked={checklist.urlActive}
                            onChange={(e) =>
                              setChecklist((c) => ({ ...c, urlActive: e.target.checked }))
                            }
                          />
                          Credential URL is active &amp; valid
                        </label>
                        <label className="verif-check-item">
                          <input
                            type="checkbox"
                            checked={checklist.scopeAligned}
                            onChange={(e) =>
                              setChecklist((c) => ({
                                ...c,
                                scopeAligned: e.target.checked,
                              }))
                            }
                          />
                          Skill scope aligns with platform standards
                        </label>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="rejectionReason" className="verif-section-label">
                        Reviewer Feedback / Rejection Reason
                      </label>
                      <textarea
                        id="rejectionReason"
                        className="verif-reason-input"
                        placeholder="Add rejection rationale (required if rejecting)..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                      />
                    </div>
                  </>
                ) : (
                  <div className="verif-cred-grid">
                    <div>
                      <span className="verif-cred-label">Reviewed By</span>
                      <span className="verif-cred-val">
                        {selected.reviewedBy?.name || "Admin"}
                      </span>
                    </div>
                    <div>
                      <span className="verif-cred-label">Reviewed At</span>
                      <span className="verif-cred-val">
                        {formatDate(selected.reviewedAt)}
                      </span>
                    </div>
                    {selected.rejectionReason && (
                      <div className="verif-cred-span">
                        <span className="verif-cred-label">Rejection Reason</span>
                        <span className="verif-cred-val">
                          {selected.rejectionReason}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {selected.status === "pending" && (
                <div className="verif-panel-actions">
                  <button
                    type="button"
                    className="verif-cancel-btn"
                    onClick={() => setSelected(null)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="verif-reject-btn"
                    disabled={submitting}
                    onClick={() => handleDecision("rejected")}
                  >
                    Reject Request
                  </button>
                  <button
                    type="button"
                    className="verif-approve-btn"
                    disabled={submitting}
                    onClick={() => handleDecision("approved")}
                  >
                    {submitting ? "Saving..." : "Grant Verified Badge"}
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>

      {/* Row 4: Trust Guardrails Banner */}
      <section className="verif-guardrail-card">
        <div>
          <p className="verif-guardrail-title">
            Verification Standards &amp; Trust Guardrails
          </p>
          <p className="verif-guardrail-sub">
            Approved badges grant peer instructors verified status across SkillSwap
            discovery and profile listings.
          </p>
        </div>
      </section>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="verif-doc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewDoc(null)}
        >
          <div className="verif-doc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="verif-doc-modal-header">
              <div className="verif-doc-modal-title-wrap">
                <span className="verif-doc-pill">Credential</span>
                <h2 className="verif-doc-modal-title">
                  {previewDoc.certificateName} – {previewDoc.user?.name || "Applicant"}
                </h2>
              </div>
              <button
                type="button"
                className="verif-close-btn"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close document preview"
              >
                <LuX size={15} />
              </button>
            </div>

            <div className="verif-doc-preview-box">
              {/^(data:image\/)|(\.(png|jpe?g|webp|gif|svg)(\?.*)?$)/i.test(
                previewDoc.certificateUrl || ""
              ) ? (
                <img
                  src={previewDoc.certificateUrl}
                  alt={previewDoc.certificateName}
                  className="verif-doc-preview-img"
                />
              ) : /^(data:application\/pdf)|(\.pdf(\?.*)?$)/i.test(
                  previewDoc.certificateUrl || ""
                ) ? (
                <iframe
                  src={previewDoc.certificateUrl}
                  title={previewDoc.certificateName || "Certificate PDF"}
                  className="verif-doc-preview-frame"
                />
              ) : (
                <>
                  <div className="verif-doc-badge-icon">
                    <LuAward size={22} />
                  </div>
                  <p className="verif-doc-preview-heading">
                    {previewDoc.certificateName} – {previewDoc.user?.name || "Applicant"}
                  </p>
                  <p className="verif-doc-preview-sub">
                    Issued by {previewDoc.issuingOrganization} ·{" "}
                    {formatDate(previewDoc.issueDate)}
                  </p>
                  <p className="verif-doc-preview-url">{previewDoc.certificateUrl}</p>
                  <span className="verif-doc-pill">
                    Skill: {previewDoc.skill?.name || "Skill"}
                  </span>
                </>
              )}
            </div>

            <div className="verif-doc-modal-footer">
              <span className="verif-doc-footer-note">
                Status: {previewDoc.status}
              </span>
              <div className="verif-doc-footer-actions">
                <button
                  type="button"
                  className="verif-reject-btn"
                  onClick={() => setPreviewDoc(null)}
                >
                  Close
                </button>
                <a
                  href={previewDoc.certificateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="verif-doc-link"
                >
                  <LuExternalLink size={14} style={{ marginRight: 6, verticalAlign: "-2px" }} />
                  Open / View
                </a>
                <a
                  href={previewDoc.certificateUrl}
                  download={previewDoc.certificateName || "certificate"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="verif-approve-btn"
                >
                  <LuDownload size={14} style={{ marginRight: 6, verticalAlign: "-2px" }} />
                  Download File
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VerificationsPage;
