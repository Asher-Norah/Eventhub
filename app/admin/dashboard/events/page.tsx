// app/admin/dashboard/events/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import ConfirmModal from "../components/ConfirmModal";

type TicketType = { id: string; name: string; price: number; capacity: number; sold: number };

type Event = {
  id: string;
  name: string;
  venue: string;
  date: string;
  posterUrl?: string | null;
  status: "UPCOMING" | "ONGOING" | "PAST";
  organizer: { id: string; name: string; email: string; avatarUrl?: string | null };
  ticketTypes: TicketType[];
};

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

const statusPill: Record<string, React.CSSProperties> = {
  ONGOING: { background: "#dcfce7", color: "#15803d" },
  UPCOMING: { background: "#ede9fe", color: "#6d28d9" },
  PAST: { background: "#f1f5f9", color: "#64748b" },
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [confirmDelete, setConfirmDelete] = useState<Event | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    const res = await fetch(`/api/admin/events?${params}`);
    const data = await res.json();
    if (data.events) setEvents(data.events);
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchEvents, 300);
    return () => clearTimeout(t);
  }, [fetchEvents]);

  const handleDelete = async (event: Event) => {
    const res = await fetch(`/api/admin/events/${event.id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      showToast(`"${event.name}" removed. Organizer has been notified.`);
    } else {
      showToast(data.error || "Delete failed", false);
    }
    setConfirmDelete(null);
  };

  return (
    <div style={styles.page}>
      {toast && (
        <div style={{ ...styles.toast, ...(toast.ok ? styles.toastOk : styles.toastErr) }}>
          {toast.msg}
        </div>
      )}

      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Events</h1>
          <p style={styles.sub}>{events.length} event{events.length !== 1 ? "s" : ""} platform-wide</p>
        </div>
      </div>

      {/* Search + status filter */}
      <div style={styles.filterRow}>
        <div style={styles.searchBox}>
          <span style={{ opacity: 0.5, fontSize: 14 }}>🔍</span>
          <input
            type="text" placeholder="Search by name or venue…"
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={styles.searchInput}
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={styles.select}>
          <option value="ALL">All statuses</option>
          <option value="ONGOING">Ongoing</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="PAST">Past</option>
        </select>
      </div>

      {/* Events grid */}
      {loading ? (
        <p style={styles.loading}>Loading events…</p>
      ) : events.length === 0 ? (
        <div style={styles.empty}>
          <p style={styles.emptyText}>No events found.</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {events.map((event) => {
            const totalSold = event.ticketTypes.reduce((s, t) => s + t.sold, 0);
            const totalCap = event.ticketTypes.reduce((s, t) => s + t.capacity, 0);
            const revenue = event.ticketTypes.reduce((s, t) => s + t.sold * t.price, 0);
            const d = new Date(event.date);

            return (
              <div key={event.id} style={styles.card}>
                {event.posterUrl ? (
                  <Image src={event.posterUrl} alt={event.name} width={400} height={140} style={styles.poster} />
                ) : (
                  <div style={styles.posterPlaceholder}><span style={{ fontSize: 28 }}>🎪</span></div>
                )}

                <div style={styles.cardBody}>
                  {/* Organizer chip */}
                  <div style={styles.organizerChip}>
                    {event.organizer.avatarUrl ? (
                      <Image src={event.organizer.avatarUrl} alt={event.organizer.name} width={20} height={20} style={styles.orgAvatar} />
                    ) : (
                      <div style={styles.orgInitials}>{initials(event.organizer.name)}</div>
                    )}
                    <span style={styles.orgName}>{event.organizer.name}</span>
                  </div>

                  <div style={styles.cardMeta}>
                    <span style={{ ...styles.pill, ...statusPill[event.status] }}>{event.status}</span>
                    <span style={styles.cardDate}>{d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>

                  <h3 style={styles.eventName}>{event.name}</h3>
                  <p style={styles.eventVenue}>📍 {event.venue}</p>

                  <div style={styles.barTrack}>
                    <div style={{ ...styles.barFill, width: totalCap > 0 ? `${Math.min((totalSold / totalCap) * 100, 100)}%` : "0%" }} />
                  </div>
                  <p style={styles.ticketText}>{totalSold}/{totalCap} tickets · KES {revenue.toLocaleString()}</p>

                  <div style={styles.cardActions}>
                    <Link href={`/organizer/dashboard/events/${event.id}`} target="_blank" style={styles.viewBtn}>View stats ↗</Link>
                    <button onClick={() => setConfirmDelete(event)} style={styles.deleteBtn}>Remove</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmDelete && (
        <ConfirmModal
          title={`Remove "${confirmDelete.name}"?`}
          message={`This will permanently delete the event and all its bookings and ticket types. The organizer (${confirmDelete.organizer.name}) will be notified that their event was removed. This cannot be undone.`}
          confirmLabel="Yes, remove event"
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1100, margin: "0 auto" },
  toast: { position: "fixed", top: 20, right: 20, zIndex: 2000, padding: "12px 18px", borderRadius: 10, fontSize: 13, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" },
  toastOk: { background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d" },
  toastErr: { background: "#fff5f5", border: "1px solid #fecaca", color: "#dc2626" },
  header: { marginBottom: 22 },
  title: { fontSize: 24, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  sub: { fontSize: 13, color: "#64748b", margin: 0 },
  filterRow: { display: "flex", gap: 10, marginBottom: 20 },
  searchBox: { flex: 1, display: "flex", alignItems: "center", gap: 8, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "9px 14px" },
  searchInput: { border: "none", outline: "none", fontSize: 14, color: "#0f172a", flex: 1, background: "transparent" },
  select: { padding: "9px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", fontSize: 14, color: "#374151", minWidth: 160, cursor: "pointer" },
  loading: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 14 },
  empty: { textAlign: "center", padding: "60px 0" },
  emptyText: { fontSize: 14, color: "#64748b" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 },
  card: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" },
  poster: { width: "100%", height: 140, objectFit: "cover", display: "block" },
  posterPlaceholder: { width: "100%", height: 120, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" },
  cardBody: { padding: "12px 14px" },
  organizerChip: { display: "flex", alignItems: "center", gap: 6, marginBottom: 8 },
  orgAvatar: { borderRadius: "50%", objectFit: "cover" },
  orgInitials: { width: 20, height: 20, borderRadius: "50%", background: "#7c3aed", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 700 },
  orgName: { fontSize: 12, color: "#64748b", fontWeight: 500 },
  cardMeta: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  pill: { fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 99 },
  cardDate: { fontSize: 11, color: "#94a3b8" },
  eventName: { fontSize: 14, fontWeight: 600, color: "#0f172a", margin: "0 0 3px" },
  eventVenue: { fontSize: 12, color: "#64748b", margin: "0 0 8px" },
  barTrack: { height: 5, background: "#e2e8f0", borderRadius: 99, overflow: "hidden", marginBottom: 3 },
  barFill: { height: "100%", background: "#1d4ed8", borderRadius: 99 },
  ticketText: { fontSize: 11, color: "#64748b", margin: "0 0 10px" },
  cardActions: { display: "flex", gap: 8 },
  viewBtn: { flex: 1, textAlign: "center" as const, padding: "6px 0", background: "#eff6ff", color: "#1d4ed8", borderRadius: 8, textDecoration: "none", fontSize: 12, fontWeight: 500 },
  deleteBtn: { padding: "6px 12px", background: "#fff5f5", color: "#dc2626", border: "1px solid #fecaca", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 500 },
};