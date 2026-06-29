// app/organizer/dashboard/events/[id]/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";

type TicketType = {
  id: string;
  name: string;
  price: number;
  capacity: number;
  sold: number;
};

type Booking = {
  id: string;
  quantity: number;
  totalPrice: number;
  createdAt: string;
  attendee: { name: string; email: string };
  ticketType: { name: string };
};

type Event = {
  id: string;
  name: string;
  description: string;
  venue: string;
  date: string;
  posterUrl?: string | null;
  status: "UPCOMING" | "ONGOING" | "PAST";
  ticketTypes: TicketType[];
  bookings: Booking[];
};

// ── Simple SVG line chart ────────────────────────────────────
function SalesLineChart({ bookings }: { bookings: Booking[] }) {
  if (bookings.length === 0) {
    return (
      <div style={chartStyles.empty}>
        <p style={chartStyles.emptyText}>No bookings yet — chart will appear once tickets are sold.</p>
      </div>
    );
  }

  // Group bookings by date
  const grouped: Record<string, number> = {};
  bookings.forEach((b) => {
    const day = new Date(b.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short" });
    grouped[day] = (grouped[day] || 0) + b.quantity;
  });

  // Build cumulative series
  const labels = Object.keys(grouped);
  const rawCounts = Object.values(grouped);
  const cumulative: number[] = [];
  rawCounts.reduce((acc, val, i) => {
    cumulative[i] = acc + val;
    return cumulative[i];
  }, 0);

  const W = 580;
  const H = 200;
  const padL = 40;
  const padR = 20;
  const padT = 16;
  const padB = 36;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const maxVal = Math.max(...cumulative, 1);
  const points = cumulative.map((v, i) => ({
    x: padL + (i / Math.max(labels.length - 1, 1)) * chartW,
    y: padT + chartH - (v / maxVal) * chartH,
    label: labels[i],
    val: v,
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath = `M${points[0].x},${padT + chartH} ` + points.map((p) => `L${p.x},${p.y}`).join(" ") + ` L${points[points.length - 1].x},${padT + chartH} Z`;

  // Y-axis ticks
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    y: padT + chartH - f * chartH,
    val: Math.round(f * maxVal),
  }));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={chartStyles.svg} role="img" aria-label="Cumulative ticket sales over time">
      <defs>
        <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Y grid lines */}
      {yTicks.map((t) => (
        <g key={t.y}>
          <line x1={padL} y1={t.y} x2={W - padR} y2={t.y} stroke="#e2e8f0" strokeWidth="1" />
          <text x={padL - 6} y={t.y + 4} fontSize="10" fill="#94a3b8" textAnchor="end">{t.val}</text>
        </g>
      ))}

      {/* Area fill */}
      <path d={areaPath} fill="url(#salesGrad)" />

      {/* Line */}
      <polyline points={polyline} fill="none" stroke="#1d4ed8" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />

      {/* Data points + tooltips */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#1d4ed8" stroke="#fff" strokeWidth="1.5" />
          {/* X label — show every nth if crowded */}
          {(labels.length <= 8 || i % Math.ceil(labels.length / 8) === 0) && (
            <text x={p.x} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">{p.label}</text>
          )}
        </g>
      ))}

      {/* Axes */}
      <line x1={padL} y1={padT} x2={padL} y2={padT + chartH} stroke="#e2e8f0" strokeWidth="1" />
      <line x1={padL} y1={padT + chartH} x2={W - padR} y2={padT + chartH} stroke="#e2e8f0" strokeWidth="1" />
    </svg>
  );
}

const chartStyles: Record<string, React.CSSProperties> = {
  svg: { width: "100%", height: "auto", display: "block" },
  empty: { padding: "36px 0", textAlign: "center" },
  emptyText: { fontSize: 13, color: "#94a3b8", margin: 0 },
};

// ── Main page ────────────────────────────────────────────────
export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "bookings">("overview");

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/events/${id}`);
    const data = await res.json();
    if (res.ok) setEvent(data.event);
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchEvent(); }, [fetchEvent]);

  if (loading) return <div style={styles.loading}>Loading event…</div>;
  if (!event) return <div style={styles.loading}>Event not found.</div>;

  const totalSold = event.ticketTypes.reduce((s, t) => s + t.sold, 0);
  const totalCapacity = event.ticketTypes.reduce((s, t) => s + t.capacity, 0);
  const totalRevenue = event.ticketTypes.reduce((s, t) => s + t.sold * t.price, 0);
  const soldPercent = totalCapacity > 0 ? Math.round((totalSold / totalCapacity) * 100) : 0;
  const eventDate = new Date(event.date);

  const pillStyle = {
    ONGOING: { background: "#dcfce7", color: "#15803d" },
    UPCOMING: { background: "#ede9fe", color: "#6d28d9" },
    PAST: { background: "#f1f5f9", color: "#64748b" },
  }[event.status];

  return (
    <div style={styles.page}>
      {/* Back */}
      <button onClick={() => router.back()} style={styles.backBtn}>
        ← Back to events
      </button>

      {/* Hero */}
      <div style={styles.hero}>
        {event.posterUrl ? (
          <Image
            src={event.posterUrl}
            alt={event.name}
            width={1100}
            height={260}
            style={styles.heroPoster}
          />
        ) : (
          <div style={styles.heroPosterPlaceholder}>
            <span style={{ fontSize: 52 }}>🎪</span>
          </div>
        )}
        <div style={styles.heroOverlay}>
          <div style={styles.heroContent}>
            <span style={{ ...styles.statusPill, ...pillStyle }}>{event.status}</span>
            <h1 style={styles.heroTitle}>{event.name}</h1>
            <p style={styles.heroMeta}>
              📍 {event.venue} &nbsp;·&nbsp; 🗓 {eventDate.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "long", year: "numeric" })} &nbsp;·&nbsp; 🕐 {eventDate.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div style={styles.statsRow}>
        <StatCard icon="🎟" label="Tickets sold" value={`${totalSold} / ${totalCapacity}`} sub={`${soldPercent}% capacity`} accent="#eff6ff" accentText="#1d4ed8" />
        <StatCard icon="💰" label="Total revenue" value={`KES ${totalRevenue.toLocaleString()}`} sub="from all ticket types" accent="#f0fdf4" accentText="#15803d" />
        <StatCard icon="📋" label="Bookings" value={event.bookings.length} sub="total orders" accent="#faf5ff" accentText="#7c3aed" />
        <StatCard icon="📅" label="Days away" value={
          event.status === "PAST" ? "Ended" :
          event.status === "ONGOING" ? "Today" :
          `${Math.ceil((eventDate.getTime() - Date.now()) / 86400000)}`
        } sub={event.status === "UPCOMING" ? "until event" : event.status.toLowerCase()} accent="#fff7ed" accentText="#c2410c" />
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        <button style={{ ...styles.tab, ...(activeTab === "overview" ? styles.tabActive : {}) }} onClick={() => setActiveTab("overview")}>Overview & Sales</button>
        <button style={{ ...styles.tab, ...(activeTab === "bookings" ? styles.tabActive : {}) }} onClick={() => setActiveTab("bookings")}>Bookings ({event.bookings.length})</button>
      </div>

      {/* Tab content */}
      {activeTab === "overview" && (
        <div style={styles.tabContent}>
          {/* Sales line chart */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Cumulative ticket sales</h2>
            <p style={styles.cardSub}>Total tickets sold over time</p>
            <div style={{ marginTop: 16 }}>
              <SalesLineChart bookings={event.bookings} />
            </div>
          </div>

          {/* Ticket type breakdown */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Ticket breakdown</h2>
            <p style={styles.cardSub}>Sales by ticket type</p>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
              {event.ticketTypes.map((t) => {
                const pct = t.capacity > 0 ? Math.round((t.sold / t.capacity) * 100) : 0;
                return (
                  <div key={t.id}>
                    <div style={styles.ticketRowHeader}>
                      <span style={styles.ticketName}>{t.name}</span>
                      <span style={styles.ticketStats}>{t.sold} / {t.capacity} sold · KES {(t.sold * t.price).toLocaleString()}</span>
                    </div>
                    <div style={styles.barTrack}>
                      <div style={{ ...styles.barFill, width: `${pct}%` }} />
                    </div>
                    <div style={styles.ticketMeta}>
                      <span style={{ fontSize: 11, color: "#94a3b8" }}>KES {t.price.toLocaleString()} per ticket</span>
                      <span style={{ fontSize: 11, color: "#94a3b8" }}>{pct}% sold</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>About this event</h2>
            <p style={{ fontSize: 14, color: "#475569", margin: "8px 0 0", lineHeight: 1.7 }}>{event.description}</p>
          </div>
        </div>
      )}

      {activeTab === "bookings" && (
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>All bookings</h2>
          {event.bookings.length === 0 ? (
            <p style={{ fontSize: 14, color: "#94a3b8", textAlign: "center", padding: "40px 0" }}>No bookings yet.</p>
          ) : (
            <div style={{ marginTop: 14 }}>
              <div style={styles.tableHeader}>
                <span style={{ flex: 2 }}>Attendee</span>
                <span style={{ flex: 1 }}>Ticket type</span>
                <span style={{ flex: 1 }}>Qty</span>
                <span style={{ flex: 1 }}>Amount</span>
                <span style={{ flex: 1 }}>Date</span>
              </div>
              {event.bookings.map((b) => (
                <div key={b.id} style={styles.tableRow}>
                  <div style={{ flex: 2 }}>
                    <p style={styles.attendeeName}>{b.attendee.name}</p>
                    <p style={styles.attendeeEmail}>{b.attendee.email}</p>
                  </div>
                  <span style={{ flex: 1, fontSize: 13, color: "#475569" }}>{b.ticketType.name}</span>
                  <span style={{ flex: 1, fontSize: 13, color: "#475569" }}>{b.quantity}</span>
                  <span style={{ flex: 1, fontSize: 13, color: "#0f172a", fontWeight: 600 }}>KES {b.totalPrice.toLocaleString()}</span>
                  <span style={{ flex: 1, fontSize: 12, color: "#94a3b8" }}>
                    {new Date(b.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, sub, accent, accentText }: {
  icon: string; label: string; value: string | number; sub: string; accent: string; accentText: string;
}) {
  return (
    <div style={{ ...styles.statCard, background: accent }}>
      <span style={styles.statIcon}>{icon}</span>
      <p style={styles.statLabel}>{label}</p>
      <p style={{ ...styles.statValue, color: accentText }}>{value}</p>
      <p style={styles.statSub}>{sub}</p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1000, margin: "0 auto" },
  loading: { textAlign: "center", color: "#94a3b8", padding: "80px 0", fontSize: 15 },
  backBtn: { background: "none", border: "none", color: "#1d4ed8", fontSize: 14, cursor: "pointer", padding: "0 0 18px", fontWeight: 500 },
  hero: { position: "relative", borderRadius: 16, overflow: "hidden", marginBottom: 24, minHeight: 200 },
  heroPoster: { width: "100%", height: 260, objectFit: "cover", display: "block" },
  heroPosterPlaceholder: { width: "100%", height: 200, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" },
  heroOverlay: { position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.1) 60%)", display: "flex", alignItems: "flex-end" },
  heroContent: { padding: "24px 28px" },
  statusPill: { display: "inline-block", fontSize: 12, fontWeight: 600, padding: "2px 12px", borderRadius: 99, marginBottom: 8 },
  heroTitle: { fontSize: 28, fontWeight: 700, color: "#fff", margin: "0 0 6px" },
  heroMeta: { fontSize: 14, color: "rgba(255,255,255,0.85)", margin: 0 },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 },
  statCard: { borderRadius: 12, padding: "16px 18px", border: "1px solid rgba(0,0,0,0.06)" },
  statIcon: { fontSize: 22, display: "block", marginBottom: 6 },
  statLabel: { fontSize: 12, color: "#64748b", margin: "0 0 4px", fontWeight: 500 },
  statValue: { fontSize: 22, fontWeight: 700, margin: "0 0 2px" },
  statSub: { fontSize: 11, color: "#94a3b8", margin: 0 },
  tabs: { display: "flex", gap: 6, marginBottom: 20 },
  tab: { padding: "8px 16px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontSize: 13, fontWeight: 500, cursor: "pointer" },
  tabActive: { background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8" },
  tabContent: { display: "flex", flexDirection: "column", gap: 18 },
  card: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "20px 22px" },
  cardTitle: { fontSize: 16, fontWeight: 600, color: "#0f172a", margin: 0 },
  cardSub: { fontSize: 13, color: "#94a3b8", margin: "4px 0 0" },
  ticketRowHeader: { display: "flex", justifyContent: "space-between", marginBottom: 5 },
  ticketName: { fontSize: 13, fontWeight: 600, color: "#0f172a", margin: 0 },
  ticketStats: { fontSize: 12, color: "#64748b", margin: 0 },
  barTrack: { height: 8, background: "#e2e8f0", borderRadius: 99, overflow: "hidden" },
  barFill: { height: "100%", background: "#1d4ed8", borderRadius: 99, transition: "width 0.4s" },
  ticketMeta: { display: "flex", justifyContent: "space-between", marginTop: 4 },
  tableHeader: { display: "flex", padding: "8px 0", borderBottom: "1px solid #e2e8f0", fontSize: 11, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.04em" },
  tableRow: { display: "flex", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f1f5f9" },
  attendeeName: { fontSize: 13, fontWeight: 600, color: "#0f172a", margin: "0 0 2px" },
  attendeeEmail: { fontSize: 11, color: "#94a3b8", margin: 0 },
};