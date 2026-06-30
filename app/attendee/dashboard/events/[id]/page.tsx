// app/attendee/dashboard/events/[id]/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Toast from "../../components/Toast";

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

export default function AttendeeEventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [booking, setBooking] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/discover-events?eventId=${id}`);
    const data = await res.json();
    // discover-events doesn't filter by id directly; find it client-side from full list as fallback
    if (data.events) {
      const found = data.events.find((e: Event) => e.id === id);
      if (found) {
        setEvent(found);
        if (found.ticketTypes.length > 0) setSelectedTicketId(found.ticketTypes[0].id);
      }
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchEvent(); }, [fetchEvent]);

  const selectedTicket = event?.ticketTypes.find((t) => t.id === selectedTicketId);
  const remaining = selectedTicket ? selectedTicket.capacity - selectedTicket.sold : 0;
  const totalPrice = selectedTicket ? selectedTicket.price * quantity : 0;

  const handleBook = async () => {
    if (!selectedTicketId || !event) return;
    setBooking(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, ticketTypeId: selectedTicketId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Booking failed");

      sessionStorage.setItem("justBooked", `Booking confirmed for ${event.name}! Check "Booked Events" for details.`);
      router.push("/attendee/dashboard/bookings");
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Booking failed", type: "error" });
      setBooking(false);
    }
  };

  if (loading) return <div style={styles.loading}>Loading event…</div>;
  if (!event) return <div style={styles.loading}>Event not found.</div>;

  const eventDate = new Date(event.date);
  const isPast = event.status === "PAST";

  const pillStyle = {
    ONGOING: { background: "#dcfce7", color: "#15803d" },
    UPCOMING: { background: "#ede9fe", color: "#6d28d9" },
    PAST: { background: "#f1f5f9", color: "#64748b" },
  }[event.status];

  return (
    <div style={styles.page}>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <button onClick={() => router.back()} style={styles.backBtn}>← Back to discover</button>

      {/* Hero */}
      <div style={styles.hero}>
        {event.posterUrl ? (
          <Image src={event.posterUrl} alt={event.name} width={1100} height={280} style={styles.heroPoster} />
        ) : (
          <div style={styles.heroPosterPlaceholder}><span style={{ fontSize: 52 }}>🎪</span></div>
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

      <div style={styles.layout}>
        {/* Left: details */}
        <div style={styles.left}>
          {/* Organizer card */}
          <div style={styles.card}>
            <p style={styles.cardLabel}>Hosted by</p>
            <div style={styles.organizerRow}>
              {event.organizer.avatarUrl ? (
                <Image src={event.organizer.avatarUrl} alt={event.organizer.name} width={44} height={44} style={styles.organizerAvatar} />
              ) : (
                <div style={styles.organizerInitials}>{initials(event.organizer.name)}</div>
              )}
              <span style={styles.organizerName}>{event.organizer.name}</span>
            </div>
          </div>

          {/* About */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>About this event</h2>
            <p style={styles.description}>{event.description}</p>
          </div>
        </div>

        {/* Right: booking panel */}
        <div style={styles.right}>
          <div style={styles.bookingCard}>
            <h2 style={styles.cardTitle}>Select tickets</h2>

            {isPast ? (
              <p style={styles.pastNotice}>This event has already taken place.</p>
            ) : (
              <>
                <div style={styles.ticketOptions}>
                  {event.ticketTypes.map((t) => {
                    const left = t.capacity - t.sold;
                    const isSoldOut = left <= 0;
                    const isSelected = selectedTicketId === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => { if (!isSoldOut) { setSelectedTicketId(t.id); setQuantity(1); } }}
                        disabled={isSoldOut}
                        style={{
                          ...styles.ticketOption,
                          ...(isSelected ? styles.ticketOptionSelected : {}),
                          ...(isSoldOut ? styles.ticketOptionDisabled : {}),
                        }}
                      >
                        <div style={styles.ticketOptionLeft}>
                          <span style={styles.ticketOptionName}>{t.name}</span>
                          <span style={styles.ticketOptionLeftCount}>{isSoldOut ? "Sold out" : `${left} left`}</span>
                        </div>
                        <span style={styles.ticketOptionPrice}>KES {t.price.toLocaleString()}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedTicket && remaining > 0 && (
                  <>
                    <div style={styles.qtyRow}>
                      <span style={styles.qtyLabel}>Quantity</span>
                      <div style={styles.qtyControls}>
                        <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} style={styles.qtyBtn} aria-label="Decrease quantity">−</button>
                        <span style={styles.qtyValue}>{quantity}</span>
                        <button onClick={() => setQuantity((q) => Math.min(remaining, q + 1))} style={styles.qtyBtn} aria-label="Increase quantity">+</button>
                      </div>
                    </div>

                    <div style={styles.totalRow}>
                      <span style={styles.totalLabel}>Total</span>
                      <span style={styles.totalValue}>KES {totalPrice.toLocaleString()}</span>
                    </div>

                    <button onClick={handleBook} disabled={booking} style={styles.bookBtn}>
                      {booking ? "Confirming…" : "Reserve / Confirm booking"}
                    </button>
                    <p style={styles.noPaymentNote}>No payment required — this reserves your spot.</p>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1000, margin: "0 auto" },
  loading: { textAlign: "center", color: "#94a3b8", padding: "80px 0", fontSize: 15 },
  backBtn: { background: "none", border: "none", color: "#1d4ed8", fontSize: 14, cursor: "pointer", padding: "0 0 18px", fontWeight: 500 },
  hero: { position: "relative", borderRadius: 16, overflow: "hidden", marginBottom: 24, minHeight: 200 },
  heroPoster: { width: "100%", height: 280, objectFit: "cover", display: "block" },
  heroPosterPlaceholder: { width: "100%", height: 200, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" },
  heroOverlay: { position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.1) 60%)", display: "flex", alignItems: "flex-end" },
  heroContent: { padding: "24px 28px" },
  statusPill: { display: "inline-block", fontSize: 12, fontWeight: 600, padding: "2px 12px", borderRadius: 99, marginBottom: 8 },
  heroTitle: { fontSize: 28, fontWeight: 700, color: "#fff", margin: "0 0 6px" },
  heroMeta: { fontSize: 14, color: "rgba(255,255,255,0.85)", margin: 0 },
  layout: { display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 18, alignItems: "start" },
  left: { display: "flex", flexDirection: "column", gap: 16 },
  right: {},
  card: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "18px 20px" },
  cardLabel: { fontSize: 12, color: "#94a3b8", margin: "0 0 10px", fontWeight: 500 },
  organizerRow: { display: "flex", alignItems: "center", gap: 12 },
  organizerAvatar: { borderRadius: "50%", objectFit: "cover" },
  organizerInitials: {
    width: 44, height: 44, borderRadius: "50%", background: "#1d4ed8", color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700,
  },
  organizerName: { fontSize: 15, fontWeight: 600, color: "#0f172a" },
  cardTitle: { fontSize: 16, fontWeight: 600, color: "#0f172a", margin: "0 0 10px" },
  description: { fontSize: 14, color: "#475569", margin: 0, lineHeight: 1.7 },
  bookingCard: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "20px 22px", position: "sticky", top: 28 },
  pastNotice: { fontSize: 13, color: "#94a3b8", textAlign: "center", padding: "20px 0" },
  ticketOptions: { display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 },
  ticketOption: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0",
    background: "#fff", cursor: "pointer", textAlign: "left", width: "100%",
  },
  ticketOptionSelected: { borderColor: "#1d4ed8", background: "#eff6ff" },
  ticketOptionDisabled: { opacity: 0.5, cursor: "not-allowed" },
  ticketOptionLeft: { display: "flex", flexDirection: "column", gap: 2 },
  ticketOptionName: { fontSize: 14, fontWeight: 600, color: "#0f172a" },
  ticketOptionLeftCount: { fontSize: 11, color: "#94a3b8" },
  ticketOptionPrice: { fontSize: 14, fontWeight: 700, color: "#0f172a" },
  qtyRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  qtyLabel: { fontSize: 13, color: "#475569", fontWeight: 500 },
  qtyControls: { display: "flex", alignItems: "center", gap: 12 },
  qtyBtn: {
    width: 28, height: 28, borderRadius: 8, border: "1px solid #e2e8f0",
    background: "#f8fafc", fontSize: 16, cursor: "pointer", color: "#374151",
  },
  qtyValue: { fontSize: 15, fontWeight: 600, color: "#0f172a", minWidth: 20, textAlign: "center" },
  totalRow: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 0", borderTop: "1px solid #f1f5f9", borderBottom: "1px solid #f1f5f9", marginBottom: 16,
  },
  totalLabel: { fontSize: 14, color: "#64748b", fontWeight: 500 },
  totalValue: { fontSize: 20, fontWeight: 700, color: "#0f172a" },
  bookBtn: {
    width: "100%", padding: "12px", background: "#1d4ed8", color: "#fff",
    border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer",
  },
  noPaymentNote: { fontSize: 11, color: "#94a3b8", textAlign: "center", margin: "8px 0 0" },
};