import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuBadgeCheck,
  LuBan,
  LuDownload,
  LuLock,
  LuSearch,
  LuTrash2,
  LuUserCheck,
  LuUsers,
} from "react-icons/lu";
import {
  deleteAdminUser,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchAdminVerifications,
  updateAdminUserStatus,
} from "../../../services/adminApi";
import "./UsersPage.css";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "U";

const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");

  const [stats, setStats] = useState(null);
  const [pendingVerifications, setPendingVerifications] = useState(0);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    const fetchSummary = async () => {
      const [ovRes, verifRes] = await Promise.allSettled([
        fetchAdminOverview(),
        fetchAdminVerifications({ status: "pending", page: 1, limit: 1 }),
      ]);
      if (cancelled) return;
      if (ovRes.status === "fulfilled") {
        setStats(ovRes.value.stats || null);
      }
      if (verifRes.status === "fulfilled") {
        setPendingVerifications(verifRes.value.total || 0);
      }
    };

    fetchSummary();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    let cancelled = false;

    const fetchUsersList = async () => {
      try {
        const res = await fetchAdminUsers({
          search: search || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          role: roleFilter !== "all" ? roleFilter : undefined,
          page,
          limit: 10,
        });
        if (cancelled) return;
        setUsers(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load users.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchUsersList();
    return () => {
      cancelled = true;
    };
  }, [search, statusFilter, roleFilter, page, refreshTick]);

  const handleToggleSuspend = async (user) => {
    setBusyId(user._id);
    setError("");
    setFeedback("");
    try {
      const res = await updateAdminUserStatus(user._id, !user.isSuspended);
      setFeedback(res.message);
      if (statusFilter === "all") {
        // Update row in-place so row order and table position never shift
        setUsers((prev) =>
          prev.map((item) =>
            item._id === user._id ? { ...item, isSuspended: !user.isSuspended } : item
          )
        );
        setStats((prev) =>
          prev
            ? {
                ...prev,
                suspendedUsers: (prev.suspendedUsers || 0) + (user.isSuspended ? -1 : 1),
              }
            : prev
        );
      } else {
        setRefreshTick((t) => t + 1);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteUser) return;
    setBusyId(confirmDeleteUser._id);
    setError("");
    setFeedback("");
    try {
      const res = await deleteAdminUser(confirmDeleteUser._id);
      setFeedback(res.message || "User deleted.");
      setConfirmDeleteUser(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user.");
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const header = ["Name", "Username", "Email", "Role", "Status", "Verified", "Joined"];
    const rows = users.map((u) => [
      `"${(u.name || "").replace(/"/g, '""')}"`,
      `"@${u.username || ""}"`,
      `"${u.email || ""}"`,
      u.role,
      u.isSuspended ? "Suspended" : "Active",
      u.isVerified ? "Yes" : "No",
      `"${formatDate(u.createdAt)}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "skillswap-users.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeMembers = Math.max(
    0,
    (stats?.totalUsers ?? 0) - (stats?.suspendedUsers ?? 0)
  );

  return (
    <div className="users-page">
      {/* Row 1: 4 KPI Cards */}
      <section className="users-kpi-row" aria-label="User summary">
        <article className="users-kpi-card">
          <div>
            <span className="users-kpi-label">Total Accounts</span>
            <strong className="users-kpi-value">{total}</strong>
            <span className="users-kpi-sub">Matching current filter</span>
          </div>
          <div className="users-kpi-icon">
            <LuUsers size={18} />
          </div>
        </article>

        <article className="users-kpi-card">
          <div>
            <span className="users-kpi-label">Active Members</span>
            <strong className="users-kpi-value">{activeMembers}</strong>
            <span className="users-kpi-sub">Good standing</span>
          </div>
          <div className="users-kpi-icon">
            <LuUserCheck size={18} />
          </div>
        </article>

        <article className="users-kpi-card">
          <div>
            <span className="users-kpi-label">ID Verified</span>
            <strong className="users-kpi-value">{stats?.verifiedUsers ?? 0}</strong>
            <span className="users-kpi-sub">Verified peer badges</span>
          </div>
          <div className="users-kpi-icon">
            <LuBadgeCheck size={18} />
          </div>
        </article>

        <article className="users-kpi-card">
          <div>
            <span className="users-kpi-label">Suspended</span>
            <strong className="users-kpi-value users-kpi-value--amber">
              {stats?.suspendedUsers ?? 0}
            </strong>
            <span className="users-kpi-sub">Restricted accounts</span>
          </div>
          <div className="users-kpi-icon users-kpi-icon--amber">
            <LuBan size={18} />
          </div>
        </article>
      </section>

      {/* Row 2: Search & Filter Card */}
      <section className="users-filter-card">
        <div className="users-search-wrap">
          <LuSearch className="users-search-icon" size={16} />
          <input
            type="search"
            className="users-search-input"
            placeholder="Search by name, username, or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search users"
          />
        </div>

        <div className="users-filter-controls">
          <div className="users-filter-left">
            <div className="users-segmented" role="group" aria-label="Status filter">
              {[
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "suspended", label: "Suspended" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`users-seg-btn ${statusFilter === opt.id ? "active" : ""}`}
                  onClick={() => {
                    setPage(1);
                    setStatusFilter(opt.id);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              className="users-role-select"
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setPage(1);
                setRoleFilter(e.target.value);
              }}
            >
              <option value="all">All Roles</option>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="button"
            className="users-export-btn"
            onClick={handleExportCsv}
            disabled={users.length === 0}
          >
            <LuDownload size={14} style={{ marginRight: 6, verticalAlign: "-2px" }} />
            Export CSV
          </button>
        </div>
      </section>

      {error && (
        <div className="users-alert users-alert--error" role="alert">
          {error}
        </div>
      )}
      {feedback && (
        <div className="users-alert users-alert--success" role="status">
          {feedback}
        </div>
      )}

      {/* Row 3: Users Table */}
      <section className="users-table-card">
        <div className="users-table-scroll">
          <table className="users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>Loading users...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6}>No users match your search or filters.</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="user-cell">
                        <div
                          className={`user-avatar ${
                            u.role === "admin" ? "user-avatar--admin" : ""
                          }`}
                        >
                          {getInitials(u.name)}
                        </div>
                        <div>
                          <div className="user-name-row">
                            <span className="user-name">{u.name}</span>
                            {u.isVerified && (
                              <span className="user-verified-dot">Verified</span>
                            )}
                          </div>
                          <span className="user-username">@{u.username}</span>
                        </div>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span
                        className={`role-pill ${
                          u.role === "admin" ? "role-pill--admin" : ""
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          u.isSuspended
                            ? "status-pill--suspended"
                            : "status-pill--active"
                        }`}
                      >
                        ● {u.isSuspended ? "Suspended" : "Active"}
                      </span>
                    </td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td>
                      {u.role === "admin" ? (
                        <span className="protected-pill">
                          <LuLock size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                          Protected
                        </span>
                      ) : (
                        <div className="actions-cell">
                          <button
                            type="button"
                            className={u.isSuspended ? "btn-unsuspend" : "btn-suspend"}
                            disabled={busyId === u._id}
                            onClick={() => handleToggleSuspend(u)}
                          >
                            {u.isSuspended ? "Unsuspend" : "Suspend"}
                          </button>
                          <button
                            type="button"
                            className="btn-delete"
                            disabled={busyId === u._id}
                            onClick={() => setConfirmDeleteUser(u)}
                            aria-label={`Delete ${u.name}`}
                          >
                            <LuTrash2 size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="users-pagination">
          <span>
            Showing {users.length} of {total} users (Page {page} of {totalPages})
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
            <button type="button" className="page-btn active" disabled>
              {page}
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

      {/* Row 4: Verification Queue Banner */}
      <section className="users-banner">
        <div>
          <p className="users-banner-title">Skill Verification Requests Awaiting Review</p>
          <p className="users-banner-sub">
            {pendingVerifications} pending verification submissions in the verification portal.
          </p>
        </div>
        <Link to="/admin/verifications" className="users-banner-link">
          Review Submissions
        </Link>
      </section>

      {/* Delete Confirmation Modal */}
      {confirmDeleteUser && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h2 className="modal-title">Delete User Account?</h2>
            <p className="modal-body">
              Are you sure you want to permanently delete{" "}
              <strong>{confirmDeleteUser.name}</strong> (@{confirmDeleteUser.username})?
              This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-suspend"
                onClick={() => setConfirmDeleteUser(null)}
                disabled={busyId === confirmDeleteUser._id}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-delete"
                onClick={handleConfirmDelete}
                disabled={busyId === confirmDeleteUser._id}
              >
                {busyId === confirmDeleteUser._id ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UsersPage;
