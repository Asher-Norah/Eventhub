// app/attendee/dashboard/bookings/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import Toast from "../components/Toast";

type Booking = {
  id: string;
  quantity: number;
  totalPrice: number;
  createdAt: string;
  ticketType: { id: string; name: string };
  event: {
    id: string;
    name: string;
    venue: string;
    date: string;
    posterUrl?: string | null;
    status: "UPCOMING" | "ONGOING" | "PAST";
    organizer: { id: string; name: string; avatarUrl?: string | null };
  };
};

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

export default function BookedEventsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/bookings");
    const data = await res.json();
    if (data.bookings) setBookings(data.bookings);
    setLoading(false);
  }, []);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  // One-time toast after a fresh booking redirect
  useEffect(() => {
    const justBooked = sessionStorage.getItem("justBooked");
    if (justBooked) {
      setToast({ message: justBooked, type: "success" });
      sessionStorage.removeItem("justBooked");
    }
  }, []);

  const handleCancel = async (id: string, eventName: string) => {
    if (!confirm(`Cancel your booking for "${eventName}"? This cannot be undone.`)) return;
    setCancellingId(id);
    try {
      const res = await fetch(`/api/bookings/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not cancel booking");
      setBookings((prev) => prev.filter((b) => b.id !== id));
      setToast({ message: "Booking cancelled.", type: "success" });
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Cancel failed", type: "error" });
    } finally {
      setCancellingId(null);
    }
  };

  const upcoming = bookings.filter((b) => b.event.status !== "PAST");
  const past = bookings.filter((b) => b.event.status === "PAST");

  return (
    <div style={styles.page}>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div style={styles.header}>
        <h1 style={styles.title}>Booked Events</h1>
        <p style={styles.sub}>{bookings.length} booking{bookings.length !== 1 ? "s" : ""} total</p>
      </div>

      {loading ? (
        <p style={styles.loading}>Loading your bookings…</p>
      ) : bookings.length === 0 ? (
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>🎟️</div>
          <h2 style={styles.emptyTitle}>No bookings yet</h2>
          <p style={styles.emptyText}>Discover events and book your first ticket.</p>
          <Link href="/attendee/dashboard" style={styles.discoverBtn}>Discover events</Link>
        </div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <Section title="Upcoming" bookings={upcoming} onCancel={handleCancel} cancellingId={cancellingId} />
          )}
          {past.length > 0 && (
            <Section title="Past" bookings={past} onCancel={handleCancel} cancellingId={cancellingId} />
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, bookings, onCancel, cancellingId }: {
  title: string;
  bookings: Booking[];
  onCancel: (id: string, name: string) => void;
  cancellingId: string | null;
}) {
  return (
    <section style={styles.section}>
      <h2 style={styles.sectionTitle}>{title} <span style={styles.sectionCount}>{bookings.length}</span></h2>
      <div style={styles.list}>
        {bookings.map((b) => {
          const d = new Date(b.event.date);
          const isPast = b.event.status === "PAST";
          return (
            <div key={b.id} style={styles.bookingCard}>
              <Link href={`/attendee/dashboard/events/${b.event.id}`} style={styles.posterLink}>
                {b.event.posterUrl ? (
                  <Image src={b.event.posterUrl} alt={b.event.name} width={120} height={90} style={styles.poster} />
                ) : (
                  <div style={styles.posterPlaceholder}><span style={{ fontSize: 24 }}>🎪</span></div>
                )}
              </Link>

              <div style={styles.bookingBody}>
                <div style={styles.bookingTop}>
                  <Link href={`/attendee/dashboard/events/${b.event.id}`} style={styles.eventLink}>
                    <h3 style={styles.eventName}>{b.event.name}</h3>
                  </Link>
                  <span style={styles.totalPrice}>KES {b.totalPrice.toLocaleString()}</span>
                </div>

                <div style={styles.organizerChip}>
                  {b.event.organizer.avatarUrl ? (
                    <Image src={b.event.organizer.avatarUrl} alt={b.event.organizer.name} width={18} height={18} style={styles.organizerAvatar} />
                  ) : (
                    <div style={styles.organizerInitials}>{initials(b.event.organizer.name)}</div>
                  )}
                  <span style={styles.organizerName}>{b.event.organizer.name}</span>
                </div>

                <p style={styles.bookingMeta}>📍 {b.event.venue} &nbsp;·&nbsp; 🗓 {d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</p>
                <p style={styles.bookingMeta}>🎫 {b.quantity} × {b.ticketType.name}</p>

                {!isPast && (
                  <button
                    onClick={() => onCancel(b.id, b.event.name)}
                    disabled={cancellingId === b.id}
                    style={styles.cancelBtn}
                  >
                    {cancellingId === b.id ? "Cancelling…" : "Cancel booking"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 800, margin: "0 auto" },
  header: { marginBottom: 24 },
  title: { fontSize: 24, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  sub: { fontSize: 13, color: "#64748b", margin: 0 },
  loading: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 14 },
  empty: { textAlign: "center", padding: "60px 0" },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 600, color: "#0f172a", margin: "0 0 8px" },
  emptyText: { fontSize: 14, color: "#64748b", margin: "0 0 18px" },
  discoverBtn: {
    display: "inline-block", padding: "10px 20px", background: "#1d4ed8", color: "#fff",
    borderRadius: 10, textDecoration: "none", fontSize: 14, fontWeight: 600,
  },
  section: { marginBottom: 30 },
  sectionTitle: { fontSize: 16, fontWeight: 600, color: "#0f172a", margin: "0 0 12px", display: "flex", alignItems: "center", gap: 8 },
  sectionCount: { background: "#e2e8f0", color: "#475569", borderRadius: 99, padding: "1px 8px", fontSize: 12, fontWeight: 500 },
  list: { display: "flex", flexDirection: "column", gap: 12 },
  bookingCard: { display: "flex", gap: 14, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 14 },
  posterLink: { flexShrink: 0 },
  poster: { width: 120, height: 90, objectFit: "cover", borderRadius: 10, display: "block" },
  posterPlaceholder: { width: 120, height: 90, borderRadius: 10, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" },
  bookingBody: { flex: 1, minWidth: 0 },
  bookingTop: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 6 },
  eventLink: { textDecoration: "none" },
  eventName: { fontSize: 15, fontWeight: 600, color: "#0f172a", margin: 0 },
  totalPrice: { fontSize: 14, fontWeight: 700, color: "#15803d", flexShrink: 0 },
  organizerChip: { display: "flex", alignItems: "center", gap: 6, marginBottom: 6 },
  organizerAvatar: { borderRadius: "50%", objectFit: "cover" },
  organizerInitials: {
    width: 18, height: 18, borderRadius: "50%", background: "#1d4ed8", color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 700,
  },
  organizerName: { fontSize: 12, color: "#64748b" },
  bookingMeta: { fontSize: 12, color: "#64748b", margin: "0 0 3px" },
  cancelBtn: {
    marginTop: 8, padding: "6px 14px", background: "#fff5f5", color: "#dc2626",
    border: "1px solid #fecaca", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 500,
  },
};