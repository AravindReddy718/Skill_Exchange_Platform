import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  fetchAdminOverview,
  fetchAdminReports,
  fetchAdminVerifications,
} from "../../../services/adminApi";
import { useTheme } from "../../../context/ThemeContext";
import "./OverviewPage.css";

function OverviewPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const gridStroke = isDark ? "#344256" : "#e2e8f0";
  const mutedTick = isDark ? "#94a3b8" : "#64748b";
  const primaryTick = isDark ? "#f8fafc" : "#0f172a";
  const tealBarFill = isDark ? "#e58a16" : "#0d9488";
  const amberBarFill = isDark ? "#38bdf8" : "#d97706";
  const chartTooltipStyle = {
    backgroundColor: isDark ? "#1d2a3a" : "#ffffff",
    border: `1px solid ${gridStroke}`,
    borderRadius: "10px",
    fontSize: "13px",
    color: primaryTick,
    boxShadow: isDark
      ? "0 10px 26px rgba(7, 12, 22, 0.45)"
      : "0 8px 24px -4px rgba(15, 23, 42, 0.18)",
  };

  const [data, setData] = useState(null);
  const [months, setMonths] = useState(6);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [verificationsTotal, setVerificationsTotal] = useState(0);
  const [openReports, setOpenReports] = useState([]);
  const [reportsTotal, setReportsTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const reloadOverview = () => {
    setLoading(true);
    setError("");
    setRefreshTick((t) => t + 1);
  };

  useEffect(() => {
    let cancelled = false;

    const fetchAll = async () => {
      try {
        const [overviewRes, verifRes, reportsRes] = await Promise.allSettled([
          fetchAdminOverview(),
          fetchAdminVerifications({ status: "pending", page: 1, limit: 3 }),
          fetchAdminReports({ status: "pending", page: 1, limit: 3 }),
        ]);

        if (cancelled) return;

        if (overviewRes.status === "rejected") {
          throw overviewRes.reason;
        }

        setData(overviewRes.value);

        if (verifRes.status === "fulfilled") {
          setPendingVerifications(verifRes.value.items || []);
          setVerificationsTotal(verifRes.value.total || 0);
        }

        if (reportsRes.status === "fulfilled") {
          setOpenReports(reportsRes.value.items || []);
          setReportsTotal(reportsRes.value.total || 0);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load overview stats.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchAll();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  if (loading) {
    return (
      <div className="overview-state-card">
        <p>Loading platform overview...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="overview-state-card" role="alert">
        <p>{error}</p>
        <button type="button" className="overview-retry-btn" onClick={reloadOverview}>
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const popularSkills = data?.charts?.popularSkills || [];
  const activityTimeline = (data?.charts?.activityTimeline || []).slice(-months);

  return (
    <div className="overview-grid">
      {/* Top Filter Toolbar */}
      <div className="overview-toolbar">
        <span className="overview-toolbar-meta">
          Showing activity for the last {months} months
        </span>
        <div className="overview-toolbar-actions">
          <select
            className="overview-select"
            aria-label="Filter activity months"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          >
            <option value={3}>Last 3 Months</option>
            <option value={6}>Last 6 Months</option>
          </select>
          <button
            type="button"
            className="overview-refresh-btn"
            onClick={reloadOverview}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Row 1: KPI Cards */}
      <section className="overview-kpi-row" aria-label="Platform statistics">
        <article className="kpi-card">
          <span className="kpi-label">Total Members</span>
          <strong className="kpi-value">{stats.totalUsers ?? 0}</strong>
          <span className="kpi-sub">
            {stats.verifiedUsers ?? 0} verified · {stats.suspendedUsers ?? 0} suspended
          </span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">Active Swaps</span>
          <strong className="kpi-value">{stats.activeSwaps ?? 0}</strong>
          <span className="kpi-sub">{stats.pendingExchanges ?? 0} pending requests</span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">Completed Sessions</span>
          <strong className="kpi-value">{stats.completedSessions ?? 0}</strong>
          <span className="kpi-sub">{stats.scheduledSessions ?? 0} scheduled</span>
        </article>

        <article
          className={`kpi-card ${
            (stats.pendingReports ?? 0) + verificationsTotal > 0 ? "kpi-card--alert" : ""
          }`}
        >
          <span className="kpi-label">Pending Moderation</span>
          <strong className="kpi-value">
            {(stats.pendingReports ?? 0) + verificationsTotal}
          </strong>
          <span className="kpi-sub">
            {verificationsTotal} verifications · {stats.pendingReports ?? 0} reports
          </span>
        </article>
      </section>

      {/* Row 2: Recharts Activity Timeline & Popular Skills */}
      <section className="overview-charts-row">
        <article className="chart-card">
          <div className="chart-header">
            <h2 className="chart-title">Activity Timeline (Last {months} Months)</h2>
            <div className="chart-legend">
              <span className="legend-item">
                <span className="legend-dot legend-dot--teal" />
                Exchanges
              </span>
              <span className="legend-item">
                <span className="legend-dot legend-dot--amber" />
                Completed Sessions
              </span>
            </div>
          </div>

          <div className="recharts-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityTimeline} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: mutedTick, fontSize: 12 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: mutedTick, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "rgba(13, 148, 136, 0.08)" }} />
                <Bar
                  dataKey="exchanges"
                  name="Exchanges"
                  fill={tealBarFill}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="completedSessions"
                  name="Completed Sessions"
                  fill={amberBarFill}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-card">
          <div className="chart-header">
            <h2 className="chart-title">Popular Skills Offered</h2>
          </div>

          {popularSkills.length === 0 ? (
            <p className="overview-empty">No offered skills data yet.</p>
          ) : (
            <div className="recharts-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={popularSkills}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: mutedTick, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={105}
                    tick={{ fill: primaryTick, fontSize: 12, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "rgba(13, 148, 136, 0.08)" }} />
                  <Bar
                    dataKey="count"
                    name="Members"
                    fill={tealBarFill}
                    radius={[0, 6, 6, 0]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </section>

      {/* Row 3: Quick Action Queues */}
      <section className="overview-queues-row">
        <article className="queue-card">
          <div className="queue-header">
            <div className="queue-title-wrap">
              <h2 className="chart-title">Pending Verifications</h2>
              <span className="queue-count-pill">{verificationsTotal}</span>
            </div>
            <Link to="/admin/verifications" className="queue-view-all">
              View all
            </Link>
          </div>

          {pendingVerifications.length === 0 ? (
            <p className="overview-empty">No pending verification requests.</p>
          ) : (
            <div className="queue-list">
              {pendingVerifications.map((item) => (
                <div key={item._id} className="queue-item">
                  <div>
                    <p className="queue-item-title">
                      {item.user?.name || "Member"} — {item.skill?.name || "Skill"}
                    </p>
                    <p className="queue-item-sub">
                      {item.certificateName} · {item.issuingOrganization}
                    </p>
                  </div>
                  <Link to="/admin/verifications" className="queue-action-link">
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="queue-card">
          <div className="queue-header">
            <div className="queue-title-wrap">
              <h2 className="chart-title">Open Reports</h2>
              <span className="queue-count-pill queue-count-pill--amber">
                {reportsTotal || stats.pendingReports || 0}
              </span>
            </div>
            <Link to="/admin/moderation" className="queue-view-all">
              View all
            </Link>
          </div>

          {openReports.length === 0 ? (
            <p className="overview-empty">No pending reports in queue.</p>
          ) : (
            <div className="queue-list">
              {openReports.map((report) => (
                <div key={report._id} className="queue-item">
                  <div>
                    <p className="queue-item-title">
                      {report.targetType?.toUpperCase()} · {report.reason}
                    </p>
                    <p className="queue-item-sub">
                      Reported by {report.reporter?.name || "Member"}
                    </p>
                  </div>
                  <Link to="/admin/moderation" className="queue-action-link">
                    Inspect
                  </Link>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}

export default OverviewPage;
