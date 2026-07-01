"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  BarChart,
  Bar,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type StatBlock = {
  totalUsers: number;
  totalOrganizers: number;
  totalAttendees: number;
  totalEvents: number;
  totalBookings: number;
  totalTicketsSold: number;
  totalRevenue: number;
  ongoingEvents: number;
  upcomingEvents: number;
};

type FeedItem = {
  id: string;
  message: string;
  createdAt: string;
  type: "booking" | "cancellation" | "alert";
  event?: { id: string; name: string };
};

type EventSummary = {
  id: string;
  name: string;
  venue: string;
  date: string;
  status: string;
  posterUrl?: string | null;
  organizerName: string;
  ticketsSold: number;
  capacity: number;
  revenue: number;
};

type DashboardOverview = {
  stats: StatBlock;
  revenueData: { month: string; revenue: number; tickets: number }[];
  ticketTypeNames: string[];
  salesByType: Record<string, number>[];
  topEvents: EventSummary[];
  calendarHighlights: string[];
  activityFeed: FeedItem[];
};

const chartColors = ["#4f7d14", "#166534", "#65a30d", "#a3e635", "#15803d"];

function formatCurrency(value: number) {
  return `KES ${value.toLocaleString()}`;
}

function timeAgo(dateString: string) {
  const diff = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(diff / 86400000);
  return `${days}d ago`;
}

export default function AdminOverviewPage() {
  const [dashboard, setDashboard] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard/overview")
      .then((res) => res.json())
      .then((data) => setDashboard(data.dashboard))
      .catch(() => setDashboard(null))
      .finally(() => setLoading(false));
  }, []);

  const currentMonthName = useMemo(
    () => new Date().toLocaleString("default", { month: "long" }),
    []
  );

  const highlightedDays = useMemo(
    () => new Set(dashboard?.calendarHighlights ?? []),
    [dashboard]
  );

  const mostRecentEvent = useMemo(() => {
    if (!dashboard?.topEvents?.length) return null;
    return [...dashboard.topEvents].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  }, [dashboard]);

  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const monthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

  const formatTooltipValue = (value: number | string | readonly (number | string)[] | undefined) => {
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "number") return value.toLocaleString();
    if (typeof value === "string") return value;
    return "";
  };

  const recentEventStatus = mostRecentEvent?.status ?? "UPCOMING";
  const recentEventDate = mostRecentEvent ? new Date(mostRecentEvent.date) : null;
  const recentEventTicketsSold = mostRecentEvent?.ticketsSold ?? 0;
  const recentEventCapacity = mostRecentEvent?.capacity ?? 0;

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Admin Dashboard</h1>
          <p style={styles.sub}>Platform-wide analytics, engagement, and revenue insights for your admin team.</p>
        </div>
      </div>

      {loading ? (
        <div style={styles.loading}>Loading dashboard…</div>
      ) : !dashboard ? (
        <div style={styles.loading}>Unable to load dashboard data.</div>
      ) : (
        <>
          <div style={styles.kpiGrid}>
            <MetricCard label="Total events" value={dashboard.stats.totalEvents.toString()} accent="#eff6ff" />
            <MetricCard label="Tickets sold" value={dashboard.stats.totalTicketsSold.toString()} accent="#dcfce7" />
            <MetricCard label="Upcoming events" value={dashboard.stats.upcomingEvents.toString()} accent="#f0fdf4" />
            <MetricCard label="Total revenue" value={formatCurrency(dashboard.stats.totalRevenue)} accent="#eef2ff" />
          </div>

          <div style={styles.row}>
            <section style={styles.largeCard}>
              <div style={styles.cardHeader}>
                <div>
                  <h2 style={styles.cardTitle}>Revenue breakdown</h2>
                  <p style={styles.cardSubtitle}>Bar and line view of revenue versus tickets sold over the last 8 months.</p>
                </div>
                <span style={styles.badge}>Last 8 months</span>
              </div>

              <div style={{ width: "100%", minHeight: 340 }}>
                <ResponsiveContainer width="100%" height={340}>
                  <ComposedChart data={dashboard.revenueData} margin={{ top: 16, right: 20, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={formatTooltipValue} />
                    <Legend verticalAlign="top" height={40} />
                    <Bar yAxisId="left" dataKey="revenue" name="Revenue" fill="#4f7d14" radius={[10, 10, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="tickets" name="Tickets sold" stroke="#15803d" strokeWidth={3} dot={{ fill: "#166534" }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section style={styles.sideCard}>
              <div style={styles.cardHeader}>
                <div>
                  <h2 style={styles.cardTitle}>Recent activity</h2>
                  <p style={styles.cardSubtitle}>Latest actions from bookings, cancellations and platform alerts.</p>
                </div>
              </div>

              <div style={styles.activityList}>
                {dashboard.activityFeed.length === 0 ? (
                  <div style={styles.emptyState}>No activity yet.</div>
                ) : (
                  dashboard.activityFeed.map((item) => (
                    <div key={item.id} style={styles.activityItem}>
                      <div
                        style={{
                          ...styles.activityPill,
                          background:
                            item.type === "booking"
                              ? "#dcfce7"
                              : item.type === "cancellation"
                              ? "#fee2e2"
                              : "#eef2ff",
                          color:
                            item.type === "booking"
                              ? "#166534"
                              : item.type === "cancellation"
                              ? "#991b1b"
                              : "#1d4ed8",
                        }}
                      >
                        {item.type === "booking"
                          ? "Booking"
                          : item.type === "cancellation"
                          ? "Cancellation"
                          : "Alert"}
                      </div>
                      <div style={styles.activityContent}>
                        <p style={styles.activityText}>{item.message}</p>
                        <p style={styles.activityMeta}>
                          {item.event ? item.event.name : "Platform"} · {timeAgo(item.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <div style={styles.row}>
            <section style={styles.sideCard}>
              <div style={styles.cardHeader}>
                <div>
                  <h2 style={styles.cardTitle}>Most recent event</h2>
                  <p style={styles.cardSubtitle}>A quick snapshot of the latest event currently on the platform.</p>
                </div>
              </div>

              <div style={styles.mapCard}>
                {mostRecentEvent ? (
                  <div style={styles.recentEventCard}>
                    {mostRecentEvent?.date ? (
                      <div style={styles.recentEventBadge}>Latest</div>
                    ) : null}
                    {mostRecentEvent ? (
                      <>
                        {mostRecentEvent.posterUrl ? (
                          <div style={styles.recentEventPosterWrap}>
                            <Image src={mostRecentEvent.posterUrl} alt={mostRecentEvent.name} width={400} height={140} style={styles.recentEventPoster} />
                          </div>
                        ) : (
                          <div style={styles.recentEventPosterWrap}>
                            <div style={styles.recentEventPosterPlaceholder}>🎪</div>
                          </div>
                        )}
                        <div style={styles.recentEventBody}>
                          <div style={styles.recentEventMetaRow}>
                            <span style={{ ...styles.recentEventPill, ...recentEventStatusStyle(recentEventStatus) }}>{recentEventStatus}</span>
                            <span style={styles.recentEventDate}>{recentEventDate?.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</span>
                          </div>

                          <h3 style={styles.recentEventTitle}>{mostRecentEvent.name}</h3>
                          <p style={styles.recentEventVenue}>📍 {mostRecentEvent.venue}</p>

                          <div style={styles.recentEventBarTrack}>
                            <div style={{ ...styles.recentEventBarFill, width: recentEventCapacity > 0 ? `${Math.min((recentEventTicketsSold / recentEventCapacity) * 100, 100)}%` : "0%" }} />
                          </div>
                          <p style={styles.recentEventTicketText}>{recentEventTicketsSold}/{recentEventCapacity} tickets · {formatCurrency(mostRecentEvent.revenue)}</p>
                        </div>
                      </>
                    ) : null}
                  </div>
                ) : (
                  <div style={styles.emptyState}>No events available yet.</div>
                )}
              </div>
            </section>

            <section style={styles.sideCard}>
              <div style={styles.cardHeader}>
                <div>
                  <h2 style={styles.cardTitle}>Event engagement</h2>
                  <p style={styles.cardSubtitle}>Days with booking activity highlighted for {currentMonthName}.</p>
                </div>
              </div>

              <div style={styles.calendarGrid}>
                {Array.from({ length: daysInMonth }, (_, index) => {
                  const day = index + 1;
                  const dateKey = `${monthKey}-${String(day).padStart(2, "0")}`;
                  const active = highlightedDays.has(dateKey);
                  return (
                    <div key={dateKey} style={{ ...styles.calendarCell, ...(active ? styles.calendarActive : {}) }}>
                      {day}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <section style={styles.fullCard}>
            <div style={styles.cardHeader}>
              <div>
                <h2 style={styles.cardTitle}>Ticket sales overtime</h2>
                <p style={styles.cardSubtitle}>Grouped ticket type sales for the same period.</p>
              </div>
            </div>

            <div style={{ width: "100%", minHeight: 380 }}>
              <ResponsiveContainer width="100%" height={380}>
                <BarChart data={dashboard.salesByType} margin={{ top: 16, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend verticalAlign="top" height={40} />
                  {dashboard.ticketTypeNames.map((type, index) => (
                    <Bar key={type} dataKey={type} name={type} fill={chartColors[index % chartColors.length]} stackId="ticket" />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div style={{ ...styles.metricCard, background: accent }}>
      <span style={styles.metricLabel}>{label}</span>
      <span style={styles.metricValue}>{value}</span>
    </div>
  );
}

function recentEventStatusStyle(status: string): React.CSSProperties {
  switch (status) {
    case "ONGOING":
      return { background: "#dcfce7", color: "#15803d" };
    case "PAST":
      return { background: "#f1f5f9", color: "#64748b" };
    default:
      return { background: "#ede9fe", color: "#6d28d9" };
  }
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1200, margin: "0 auto" },
  header: { marginBottom: 26 },
  title: { fontSize: 30, fontWeight: 800, color: "#0f172a", margin: "0 0 6px" },
  sub: { fontSize: 15, color: "#64748b", margin: 0, maxWidth: 680 },
  loading: { textAlign: "center", color: "#94a3b8", padding: "80px 0", fontSize: 15 },
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16, marginBottom: 24 },
  metricCard: { borderRadius: 18, padding: "22px 24px", boxShadow: "0 16px 40px rgba(15, 23, 42, 0.04)", display: "flex", flexDirection: "column", gap: 12 },
  metricLabel: { fontSize: 13, fontWeight: 600, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em" },
  metricValue: { fontSize: 28, fontWeight: 800, color: "#0f172a" },
  row: { display: "grid", gridTemplateColumns: "2.2fr 1fr", gap: 20, marginBottom: 20 },
  largeCard: { background: "#fff", borderRadius: 24, padding: 24, boxShadow: "0 20px 50px rgba(15, 23, 42, 0.05)", border: "1px solid #e2e8f0" },
  sideCard: { background: "#fff", borderRadius: 24, padding: 24, boxShadow: "0 20px 50px rgba(15, 23, 42, 0.05)", border: "1px solid #e2e8f0" },
  fullCard: { background: "#fff", borderRadius: 24, padding: 24, boxShadow: "0 20px 50px rgba(15, 23, 42, 0.05)", border: "1px solid #e2e8f0" },
  cardHeader: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 18, flexWrap: "wrap" as const },
  cardTitle: { fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" },
  cardSubtitle: { fontSize: 13, color: "#64748b", margin: 0, maxWidth: 500 },
  badge: { fontSize: 12, fontWeight: 700, color: "#166534", background: "#dcfce7", borderRadius: 999, padding: "6px 12px" },
  activityList: { display: "grid", gap: 12, maxHeight: 382, overflowY: "auto", paddingRight: 4 },
  activityItem: { padding: 16, borderRadius: 18, border: "1px solid #e2e8f0", display: "grid", gap: 10, background: "#f8fafc" },
  activityPill: { alignSelf: "start", borderRadius: 999, fontSize: 12, fontWeight: 700, padding: "5px 10px", display: "inline-flex", letterSpacing: "0.02em" },
  activityContent: { display: "grid", gap: 6 },
  activityText: { margin: 0, color: "#0f172a", fontSize: 14, lineHeight: 1.5 },
  activityMeta: { margin: 0, color: "#94a3b8", fontSize: 13 },
  emptyState: { color: "#64748b", fontSize: 14, padding: "40px 0", textAlign: "center" as const },
  mapCard: { display: "grid", gap: 16 },
  recentEventCard: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" },
  recentEventBadge: { display: "inline-flex", width: "fit-content", margin: 12, padding: "6px 10px", borderRadius: 999, background: "#166534", color: "#fff", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" },
  recentEventPosterWrap: { width: "100%", height: 140, background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center" },
  recentEventPoster: { width: "100%", height: "100%", objectFit: "cover" },
  recentEventPosterPlaceholder: { fontSize: 32 },
  recentEventBody: { padding: "12px 14px" },
  recentEventMetaRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  recentEventPill: { fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 99 },
  recentEventDate: { fontSize: 11, color: "#94a3b8" },
  recentEventTitle: { fontSize: 14, fontWeight: 600, color: "#0f172a", margin: "0 0 3px" },
  recentEventVenue: { fontSize: 12, color: "#64748b", margin: "0 0 8px" },
  recentEventBarTrack: { height: 5, background: "#e2e8f0", borderRadius: 99, overflow: "hidden", marginBottom: 3 },
  recentEventBarFill: { height: "100%", background: "#1d4ed8", borderRadius: 99 },
  recentEventTicketText: { fontSize: 11, color: "#64748b", margin: "0 0 2px" },
  calendarGrid: { display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 8 },
  calendarCell: { height: 46, borderRadius: 14, display: "grid", placeItems: "center", color: "#475569", background: "#f8fafc", fontWeight: 700 },
  calendarActive: { background: "#fef3c7", color: "#92400e", boxShadow: "inset 0 0 0 1px rgba(132, 76, 14, 0.08)" },
};
