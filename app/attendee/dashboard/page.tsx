// app/attendee/dashboard/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import Toast from "./components/Toast";

type Organizer = {
  id: string;
  name: string;
  avatarUrl?: string | null;
  _count: { events: number };
};

type TicketType = { id: string; name: string; price: number; capacity: number; sold: number };

type Event = {
  id: string;
  name: string;
  description: string;
  venue: string;
  date: string;
  posterUrl?: string | null;
  status: "UPCOMING" | "ONGOING" | "PAST";
  organizer: { id: string; name: string; avatarUrl?: string | null };
  ticketTypes: TicketType[];
};

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

export default function DiscoverPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [organizers, setOrganizers] = useState<Organizer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedOrganizer, setSelectedOrganizer] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedOrganizer) params.set("organizerId", selectedOrganizer);
    if (search) params.set("search", search);

    const res = await fetch(`/api/discover-events?${params.toString()}`);
    const data = await res.json();
    if (data.events) setEvents(data.events);
    setLoading(false);
  }, [selectedOrganizer, search]);

  useEffect(() => {
    fetch("/api/organizers")
      .then((r) => r.json())
      .then((d) => d.organizers && setOrganizers(d.organizers))
      .catch(() => null);
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 300); // debounce search
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  // Show a one-time success toast if redirected here after booking
  useEffect(() => {
    const justBooked = sessionStorage.getItem("justBooked");
    if (justBooked) {
      setToast(justBooked);
      sessionStorage.removeItem("justBooked");
    }
  }, []);

  return (
    <div style={styles.page}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Discover Events</h1>
          <p style={styles.sub}>Find and book tickets to events from every organizer</p>
        </div>
      </div>

      {/* Search + filter row */}
      <div style={styles.filterRow}>
        <div style={styles.searchBox}>
          <span style={styles.searchIcon}>🔍</span>
          <input
            type="text"
            placeholder="Search events or venues..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.searchInput}
          />
        </div>

        <select
          value={selectedOrganizer}
          onChange={(e) => setSelectedOrganizer(e.target.value)}
          style={styles.select}
          aria-label="Filter by organizer"
        >
          <option value="">All organizers</option>
          {organizers.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name} ({org._count.events})
            </option>
          ))}
        </select>
      </div>

      {/* Events grid */}
      {loading ? (
        <p style={styles.loading}>Loading events…</p>
      ) : events.length === 0 ? (
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>🎪</div>
          <h2 style={styles.emptyTitle}>No events found</h2>
          <p style={styles.emptyText}>
            {search || selectedOrganizer ? "Try a different search or filter." : "Check back soon for new events."}
          </p>
        </div>
      ) : (
        <div style={styles.grid}>
          {events.map((event) => {
            const totalSold = event.ticketTypes.reduce((s, t) => s + t.sold, 0);
            const totalCapacity = event.ticketTypes.reduce((s, t) => s + t.capacity, 0);
            const soldOut = totalCapacity > 0 && totalSold >= totalCapacity;
            const lowestPrice = event.ticketTypes.length > 0
              ? Math.min(...event.ticketTypes.map((t) => t.price))
              : null;
            const d = new Date(event.date);

            return (
              <Link key={event.id} href={`/attendee/dashboard/events/${event.id}`} style={styles.cardLink}>
                <div style={styles.card}>
                  {event.posterUrl ? (
                    <Image src={event.posterUrl} alt={event.name} width={400} height={160} style={styles.poster} />
                  ) : (
                    <div style={styles.posterPlaceholder}><span style={{ fontSize: 32 }}>🎪</span></div>
                  )}

                  {soldOut && <span style={styles.soldOutBadge}>Sold out</span>}

                  <div style={styles.cardBody}>
                    {/* Organizer chip */}
                    <div style={styles.organizerChip}>
                      {event.organizer.avatarUrl ? (
                        <Image src={event.organizer.avatarUrl} alt={event.organizer.name} width={20} height={20} style={styles.organizerAvatar} />
                      ) : (
                        <div style={styles.organizerInitials}>{initials(event.organizer.name)}</div>
                      )}
                      <span style={styles.organizerName}>{event.organizer.name}</span>
                    </div>

                    <h3 style={styles.eventName}>{event.name}</h3>
                    <p style={styles.eventMeta}>📍 {event.venue}</p>
                    <p style={styles.eventMeta}>🗓 {d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</p>

                    <div style={styles.cardFooter}>
                      {lowestPrice !== null && (
                        <span style={styles.price}>From KES {lowestPrice.toLocaleString()}</span>
                      )}
                      <span style={styles.viewBtn}>View →</span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1100, margin: "0 auto" },
  header: { marginBottom: 22 },
  title: { fontSize: 26, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  sub: { fontSize: 14, color: "#64748b", margin: 0 },
  filterRow: { display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap" as const },
  searchBox: {
    flex: 1, minWidth: 240, display: "flex", alignItems: "center", gap: 8,
    background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "9px 14px",
  },
  searchIcon: { fontSize: 14, opacity: 0.6 },
  searchInput: { border: "none", outline: "none", fontSize: 14, color: "#0f172a", flex: 1, background: "transparent" },
  select: {
    padding: "9px 14px", borderRadius: 10, border: "1px solid #e2e8f0",
    background: "#fff", fontSize: 14, color: "#374151", minWidth: 200, cursor: "pointer",
  },
  loading: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 14 },
  empty: { textAlign: "center", padding: "60px 0" },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 600, color: "#0f172a", margin: "0 0 8px" },
  emptyText: { fontSize: 14, color: "#64748b", margin: 0 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 },
  cardLink: { textDecoration: "none", color: "inherit" },
  card: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden", position: "relative", height: "100%" },
  poster: { width: "100%", height: 160, objectFit: "cover", display: "block" },
  posterPlaceholder: { width: "100%", height: 140, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" },
  soldOutBadge: {
    position: "absolute", top: 12, right: 12, background: "rgba(15,23,42,0.85)", color: "#fff",
    fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 99,
  },
  cardBody: { padding: "14px 16px" },
  organizerChip: { display: "flex", alignItems: "center", gap: 6, marginBottom: 8 },
  organizerAvatar: { borderRadius: "50%", objectFit: "cover" },
  organizerInitials: {
    width: 20, height: 20, borderRadius: "50%", background: "#1d4ed8", color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700,
  },
  organizerName: { fontSize: 12, color: "#64748b", fontWeight: 500 },
  eventName: { fontSize: 15, fontWeight: 600, color: "#0f172a", margin: "0 0 6px" },
  eventMeta: { fontSize: 12, color: "#64748b", margin: "0 0 3px" },
  cardFooter: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  price: { fontSize: 13, fontWeight: 600, color: "#0f172a" },
  viewBtn: { fontSize: 13, color: "#1d4ed8", fontWeight: 500 },
};