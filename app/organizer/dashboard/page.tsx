// app/organizer/dashboard/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import CreateEventModal from "./components/CreateEventModal";

type TicketType = {
  id: string;
  name: string;
  price: number;
  capacity: number;
  sold: number;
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
  bookings: { id: string; quantity: number; createdAt: string }[];
};

export default function OrganizerDashboardPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/events");
    const data = await res.json();
    if (data.events) setEvents(data.events);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchEvents();
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        if (d.notifications) {
          setUnreadCount(d.notifications.filter((n: { read: boolean }) => !n.read).length);
        }
      })
      .catch(() => null);
  }, [fetchEvents]);

  const totalTicketsSold = events.reduce(
    (sum, e) => sum + e.ticketTypes.reduce((s, t) => s + t.sold, 0),
    0
  );
  const totalRevenue = events.reduce(
    (sum, e) =>
      sum + e.ticketTypes.reduce((s, t) => s + t.sold * t.price, 0),
    0
  );
  const ongoingEvents = events.filter((e) => e.status === "ONGOING");
  const upcomingEvents = events.filter((e) => e.status === "UPCOMING");
  const pastEvents = events.filter((e) => e.status === "PAST");

  const handleEventCreated = () => {
    setShowCreate(false);
    fetchEvents();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this event? This cannot be undone.")) return;
    await fetch(`/api/events/${id}`, { method: "DELETE" });
    fetchEvents();
  };

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.pageTitle}>Organizer Dashboard</h1>
          <p style={styles.pageSubtitle}>Manage your events and track performance</p>
        </div>
        <div style={styles.headerRight}>
          <Link href="/organizer/dashboard/notifications" style={styles.notifBtn}>
            <BellIcon />
            {unreadCount > 0 && <span style={styles.notifBadge}>{unreadCount}</span>}
          </Link>
          <button style={styles.createBtn} onClick={() => setShowCreate(true)}>
            <span style={{ fontSize: 18, lineHeight: 1 }}>+</span> Add Event
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={styles.statsGrid}>
        <StatCard label="Total events" value={events.length} sub="all time" color="#eff6ff" textColor="#1d4ed8" />
        <StatCard label="Ongoing" value={ongoingEvents.length} sub="right now" color="#f0fdf4" textColor="#15803d" />
        <StatCard label="Upcoming" value={upcomingEvents.length} sub="scheduled" color="#faf5ff" textColor="#7c3aed" />
        <StatCard label="Tickets sold" value={totalTicketsSold} sub="across all events" color="#fff7ed" textColor="#c2410c" />
        <StatCard label="Revenue" value={`KES ${totalRevenue.toLocaleString()}`} sub="total earnings" color="#f0fdf4" textColor="#15803d" />
        <StatCard label="Notifications" value={unreadCount} sub="unread" color="#fff1f2" textColor="#be123c" />
      </div>

      {/* Events sections */}
      {loading ? (
        <div style={styles.empty}>Loading your events…</div>
      ) : events.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>💃</div>
          <h2 style={styles.emptyTitle}>No events yet</h2>
          <p style={styles.emptyText}>Create your first event to get started.</p>
          <button style={styles.createBtn} onClick={() => setShowCreate(true)}>+ Create your first event</button>
        </div>
      ) : (
        <>
          {ongoingEvents.length > 0 && (
            <EventSection title="Ongoing" events={ongoingEvents} onDelete={handleDelete} pillStyle={styles.pillOngoing} />
          )}
          {upcomingEvents.length > 0 && (
            <EventSection title="Upcoming" events={upcomingEvents} onDelete={handleDelete} pillStyle={styles.pillUpcoming} />
          )}
          {pastEvents.length > 0 && (
            <EventSection title="Past" events={pastEvents} onDelete={handleDelete} pillStyle={styles.pillPast} />
          )}
        </>
      )}

      {showCreate && (
        <CreateEventModal onClose={() => setShowCreate(false)} onCreated={handleEventCreated} />
      )}
    </div>
  );
}

// ── Subcomponents ─────────────────────────────────────────────

function StatCard({ label, value, sub, color, textColor }: {
  label: string; value: number | string; sub: string; color: string; textColor: string;
}) {
  return (
    <div style={{ ...styles.statCard, background: color }}>
      <p style={{ ...styles.statLabel }}>{label}</p>
      <p style={{ ...styles.statValue, color: textColor }}>{value}</p>
      <p style={styles.statSub}>{sub}</p>
    </div>
  );
}

function EventSection({ title, events, onDelete, pillStyle }: {
  title: string;
  events: Event[];
  onDelete: (id: string) => void;
  pillStyle: React.CSSProperties;
}) {
  return (
    <section style={styles.section}>
      <h2 style={styles.sectionTitle}>{title} <span style={styles.sectionCount}>{events.length}</span></h2>
      <div style={styles.eventGrid}>
        {events.map((event) => (
          <EventCard key={event.id} event={event} onDelete={onDelete} pillStyle={pillStyle} />
        ))}
      </div>
    </section>
  );
}

function EventCard({ event, onDelete, pillStyle }: {
  event: Event;
  onDelete: (id: string) => void;
  pillStyle: React.CSSProperties;
}) {
  const totalSold = event.ticketTypes.reduce((s, t) => s + t.sold, 0);
  const totalCapacity = event.ticketTypes.reduce((s, t) => s + t.capacity, 0);
  const revenue = event.ticketTypes.reduce((s, t) => s + t.sold * t.price, 0);
  const eventDate = new Date(event.date);

  return (
    <div style={styles.eventCard}>
      {event.posterUrl ? (
        <Image
          src={event.posterUrl}
          alt={event.name}
          width={400}
          height={160}
          style={styles.eventPoster}
        />
      ) : (
        <div style={styles.eventPosterPlaceholder}>
          <span style={{ fontSize: 32 }}>🎪</span>
        </div>
      )}
      <div style={styles.eventBody}>
        <div style={styles.eventMeta}>
          <span style={{ ...styles.statusPill, ...pillStyle }}>{event.status}</span>
          <span style={styles.eventDate}>{eventDate.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</span>
        </div>
        <h3 style={styles.eventName}>{event.name}</h3>
        <p style={styles.eventVenue}>📍 {event.venue}</p>
        <div style={styles.ticketBar}>
          <div style={styles.ticketBarTrack}>
            <div style={{ ...styles.ticketBarFill, width: totalCapacity > 0 ? `${Math.min((totalSold / totalCapacity) * 100, 100)}%` : "0%" }} />
          </div>
          <span style={styles.ticketBarLabel}>{totalSold} / {totalCapacity} tickets</span>
        </div>
        <p style={styles.eventRevenue}>KES {revenue.toLocaleString()} earned</p>
        <div style={styles.eventActions}>
          <Link href={`/organizer/dashboard/events/${event.id}`} style={styles.viewBtn}>View stats</Link>
          <button onClick={() => onDelete(event.id)} style={styles.deleteBtn} aria-label={`Delete ${event.name}`}>Delete</button>
        </div>
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

// ── Styles ───────────────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1100, margin: "0 auto" },
  header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 },
  pageTitle: { fontSize: 26, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  pageSubtitle: { fontSize: 14, color: "#64748b", margin: 0 },
  headerRight: { display: "flex", alignItems: "center", gap: 12 },
  notifBtn: {
    position: "relative", display: "flex", alignItems: "center", justifyContent: "center",
    width: 40, height: 40, borderRadius: 10, background: "#fff", border: "1px solid #e2e8f0",
    color: "#475569", textDecoration: "none",
  },
  notifBadge: {
    position: "absolute", top: 6, right: 6, width: 16, height: 16, borderRadius: "50%",
    background: "#dc2626", color: "#fff", fontSize: 9, fontWeight: 700,
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  createBtn: {
    display: "flex", alignItems: "center", gap: 6, padding: "10px 18px",
    background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10,
    fontSize: 14, fontWeight: 600, cursor: "pointer",
  },
  statsGrid: {
    display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
    gap: 14, marginBottom: 32,
  },
  statCard: { borderRadius: 12, padding: "16px 18px", border: "1px solid rgba(0,0,0,0.06)" },
  statLabel: { fontSize: 12, color: "#64748b", margin: "0 0 6px", fontWeight: 500 },
  statValue: { fontSize: 26, fontWeight: 700, margin: "0 0 2px" },
  statSub: { fontSize: 11, color: "#94a3b8", margin: 0 },
  empty: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 15 },
  emptyState: { textAlign: "center", padding: "60px 0" },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 600, color: "#0f172a", margin: "0 0 8px" },
  emptyText: { fontSize: 15, color: "#64748b", margin: "0 0 20px" },
  section: { marginBottom: 36 },
  sectionTitle: { fontSize: 17, fontWeight: 600, color: "#0f172a", margin: "0 0 14px", display: "flex", alignItems: "center", gap: 8 },
  sectionCount: { background: "#e2e8f0", color: "#475569", borderRadius: 99, padding: "1px 8px", fontSize: 13, fontWeight: 500 },
  eventGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 },
  eventCard: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" },
  eventPoster: { width: "100%", height: 160, objectFit: "cover", display: "block" },
  eventPosterPlaceholder: {
    width: "100%", height: 140, background: "#f1f5f9",
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  eventBody: { padding: "14px 16px" },
  eventMeta: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  statusPill: { fontSize: 11, fontWeight: 600, padding: "2px 10px", borderRadius: 99 },
  pillOngoing: { background: "#dcfce7", color: "#15803d" },
  pillUpcoming: { background: "#ede9fe", color: "#6d28d9" },
  pillPast: { background: "#f1f5f9", color: "#64748b" },
  eventDate: { fontSize: 12, color: "#94a3b8" },
  eventName: { fontSize: 15, fontWeight: 600, color: "#0f172a", margin: "0 0 4px" },
  eventVenue: { fontSize: 12, color: "#64748b", margin: "0 0 10px" },
  ticketBar: { marginBottom: 6 },
  ticketBarTrack: { height: 5, background: "#e2e8f0", borderRadius: 99, overflow: "hidden", marginBottom: 4 },
  ticketBarFill: { height: "100%", background: "#1d4ed8", borderRadius: 99, transition: "width 0.3s" },
  ticketBarLabel: { fontSize: 11, color: "#64748b" },
  eventRevenue: { fontSize: 13, fontWeight: 600, color: "#0f172a", margin: "4px 0 12px" },
  eventActions: { display: "flex", gap: 8 },
  viewBtn: {
    flex: 1, textAlign: "center" as const, padding: "7px 0",
    background: "#eff6ff", color: "#1d4ed8", borderRadius: 8,
    textDecoration: "none", fontSize: 13, fontWeight: 500,
  },
  deleteBtn: {
    padding: "7px 14px", background: "#fff5f5", color: "#dc2626",
    border: "1px solid #fecaca", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 500,
  },
};