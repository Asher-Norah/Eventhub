// app/organizer/dashboard/events/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import CreateEventModal from "../components/CreateEventModal";

type TicketType = { id: string; name: string; price: number; capacity: number; sold: number };
type Event = {
  id: string; name: string; description: string; venue: string;
  date: string; posterUrl?: string | null;
  status: "UPCOMING" | "ONGOING" | "PAST";
  ticketTypes: TicketType[];
};

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "UPCOMING" | "ONGOING" | "PAST">("ALL");

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/events");
    const data = await res.json();
    if (data.events) setEvents(data.events);
    setLoading(false);
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this event? This cannot be undone.")) return;
    await fetch(`/api/events/${id}`, { method: "DELETE" });
    fetchEvents();
  };

  const filtered = filter === "ALL" ? events : events.filter((e) => e.status === filter);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>My Events</h1>
          <p style={styles.sub}>{events.length} event{events.length !== 1 ? "s" : ""} total</p>
        </div>
        <button style={styles.createBtn} onClick={() => setShowCreate(true)}>+ Add Event</button>
      </div>

      {/* Filter tabs */}
      <div style={styles.tabs}>
        {(["ALL", "ONGOING", "UPCOMING", "PAST"] as const).map((f) => (
          <button key={f} style={{ ...styles.tab, ...(filter === f ? styles.tabActive : {}) }} onClick={() => setFilter(f)}>
            {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
            <span style={styles.tabCount}>{f === "ALL" ? events.length : events.filter((e) => e.status === f).length}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <p style={styles.loading}>Loading events…</p>
      ) : filtered.length === 0 ? (
        <div style={styles.empty}>
          <p style={styles.emptyText}>No {filter !== "ALL" ? filter.toLowerCase() : ""} events found.</p>
          <button style={styles.createBtn} onClick={() => setShowCreate(true)}>+ Create event</button>
        </div>
      ) : (
        <div style={styles.grid}>
          {filtered.map((event) => {
            const sold = event.ticketTypes.reduce((s, t) => s + t.sold, 0);
            const cap = event.ticketTypes.reduce((s, t) => s + t.capacity, 0);
            const rev = event.ticketTypes.reduce((s, t) => s + t.sold * t.price, 0);
            const d = new Date(event.date);
            return (
              <div key={event.id} style={styles.card}>
                {event.posterUrl ? (
                  <Image src={event.posterUrl} alt={event.name} width={400} height={150} style={styles.poster} />
                ) : (
                  <div style={styles.posterPlaceholder}><span style={{ fontSize: 28 }}>🎪</span></div>
                )}
                <div style={styles.cardBody}>
                  <div style={styles.cardMeta}>
                    <span style={{ ...styles.pill, ...(statusPill[event.status]) }}>{event.status}</span>
                    <span style={styles.cardDate}>{d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                  <h2 style={styles.cardName}>{event.name}</h2>
                  <p style={styles.cardVenue}>📍 {event.venue}</p>
                  <div style={styles.barTrack}><div style={{ ...styles.barFill, width: cap > 0 ? `${Math.min((sold / cap) * 100, 100)}%` : "0%" }} /></div>
                  <p style={styles.cardTickets}>{sold} / {cap} tickets sold · KES {rev.toLocaleString()}</p>
                  <div style={styles.cardActions}>
                    <Link href={`/organizer/dashboard/events/${event.id}`} style={styles.viewBtn}>View stats →</Link>
                    <button onClick={() => handleDelete(event.id)} style={styles.deleteBtn}>Delete</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && <CreateEventModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); fetchEvents(); }} />}
    </div>
  );
}

const statusPill: Record<string, React.CSSProperties> = {
  ONGOING: { background: "#dcfce7", color: "#15803d" },
  UPCOMING: { background: "#ede9fe", color: "#6d28d9" },
  PAST: { background: "#f1f5f9", color: "#64748b" },
};

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1100, margin: "0 auto" },
  header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 22 },
  title: { fontSize: 24, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  sub: { fontSize: 13, color: "#64748b", margin: 0 },
  createBtn: { display: "flex", alignItems: "center", gap: 6, padding: "10px 18px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" },
  tabs: { display: "flex", gap: 6, marginBottom: 22 },
  tab: { padding: "7px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 },
  tabActive: { background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8" },
  tabCount: { background: "#e2e8f0", color: "#475569", borderRadius: 99, padding: "1px 6px", fontSize: 11 },
  loading: { color: "#94a3b8", fontSize: 14, textAlign: "center", padding: "60px 0" },
  empty: { textAlign: "center", padding: "60px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 },
  emptyText: { fontSize: 15, color: "#64748b", margin: 0 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 },
  card: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" },
  poster: { width: "100%", height: 150, objectFit: "cover", display: "block" },
  posterPlaceholder: { width: "100%", height: 130, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" },
  cardBody: { padding: "14px 16px" },
  cardMeta: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  pill: { fontSize: 11, fontWeight: 600, padding: "2px 10px", borderRadius: 99 },
  cardDate: { fontSize: 12, color: "#94a3b8" },
  cardName: { fontSize: 15, fontWeight: 600, color: "#0f172a", margin: "0 0 4px" },
  cardVenue: { fontSize: 12, color: "#64748b", margin: "0 0 10px" },
  barTrack: { height: 5, background: "#e2e8f0", borderRadius: 99, overflow: "hidden", marginBottom: 4 },
  barFill: { height: "100%", background: "#1d4ed8", borderRadius: 99 },
  cardTickets: { fontSize: 12, color: "#64748b", margin: "0 0 12px" },
  cardActions: { display: "flex", gap: 8 },
  viewBtn: { flex: 1, textAlign: "center" as const, padding: "7px 0", background: "#eff6ff", color: "#1d4ed8", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 500 },
  deleteBtn: { padding: "7px 14px", background: "#fff5f5", color: "#dc2626", border: "1px solid #fecaca", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 500 },
};