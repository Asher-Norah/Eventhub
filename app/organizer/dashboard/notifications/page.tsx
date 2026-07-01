// app/organizer/dashboard/notifications/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

type Notification = {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
  // event is nullable — admin-deleted-event notices have no linked event
  // (the event row was deleted, so there's nothing left to link to)
  event: { id: string; name: string } | null;
  // booking is nullable — cancellation notifications have no linked booking
  // (the booking row was deleted when the attendee cancelled)
  booking: {
    quantity: number;
    totalPrice: number;
    attendee: { name: string; email: string };
    ticketType: { name: string };
  } | null;
};

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function avatarColor(name: string) {
  const colors = ["#1d4ed8", "#7c3aed", "#0891b2", "#059669", "#c2410c", "#be123c"];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingRead, setMarkingRead] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/notifications");
    const data = await res.json();
    if (data.notifications) setNotifications(data.notifications);
    setLoading(false);
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const markAllRead = async () => {
    setMarkingRead(true);
    await fetch("/api/notifications", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setMarkingRead(false);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Notifications</h1>
          <p style={styles.sub}>
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}` : "All caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} style={styles.markReadBtn} disabled={markingRead}>
            {markingRead ? "Marking…" : "Mark all as read"}
          </button>
        )}
      </div>

      {loading ? (
        <div style={styles.empty}>Loading notifications…</div>
      ) : notifications.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>🔔</div>
          <h2 style={styles.emptyTitle}>No notifications yet</h2>
          <p style={styles.emptyText}>When attendees book or cancel tickets to your events, you&apos;ll see it here.</p>
        </div>
      ) : (
        <div style={styles.list}>
          {notifications.map((n) => {
            // Booking notifications carry rich attendee/ticket data via n.booking.
            // Cancellation notifications have booking === null — render the plain message.
            // Admin-removed-event notices have event === null AND booking === null — also plain message.
            const isCancellation = n.booking === null && n.event !== null;
            const isAdminRemoval = n.event === null;
            const isPlainMessage = isCancellation || isAdminRemoval;

            return (
              <div key={n.id} style={{ ...styles.item, ...(n.read ? {} : styles.itemUnread) }}>
                {/* Avatar */}
                {isAdminRemoval ? (
                  <div style={{ ...styles.avatar, background: "#fff7ed", color: "#c2410c" }} aria-hidden="true">⚠</div>
                ) : isCancellation ? (
                  <div style={{ ...styles.avatar, background: "#fee2e2", color: "#dc2626" }} aria-hidden="true">✕</div>
                ) : (
                  <div style={{ ...styles.avatar, background: avatarColor(n.booking!.attendee.name) }}>
                    {initials(n.booking!.attendee.name)}
                  </div>
                )}

                {/* Content */}
                <div style={styles.itemContent}>
                  {isPlainMessage ? (
                    <p style={styles.itemText}>
                      {n.message}
                      {n.event && (
                        <>
                          {" — "}
                          <Link href={`/organizer/dashboard/events/${n.event.id}`} style={styles.eventLink}>
                            view event
                          </Link>
                        </>
                      )}
                    </p>
                  ) : (
                    <p style={styles.itemText}>
                      <strong style={styles.attendeeName}>{n.booking!.attendee.name}</strong>
                      {" "}booked{" "}
                      <strong>{n.booking!.quantity} {n.booking!.ticketType.name}</strong>
                      {" "}ticket{n.booking!.quantity !== 1 ? "s" : ""} for{" "}
                      <Link href={`/organizer/dashboard/events/${n.event!.id}`} style={styles.eventLink}>
                        {n.event!.name}
                      </Link>
                    </p>
                  )}

                  <p style={styles.itemMeta}>
                    {isAdminRemoval ? (
                      <span style={styles.adminTag}>Removed by admin</span>
                    ) : isCancellation ? (
                      <span style={styles.cancelledTag}>Cancelled</span>
                    ) : (
                      <>
                        <span style={styles.amount}>KES {n.booking!.totalPrice.toLocaleString()}</span>
                        <span style={styles.dot}>·</span>
                        <span style={styles.email}>{n.booking!.attendee.email}</span>
                      </>
                    )}
                    <span style={styles.dot}>·</span>
                    <span style={styles.time}>{timeAgo(n.createdAt)}</span>
                  </p>
                </div>

                {/* Unread dot */}
                {!n.read && <div style={styles.unreadDot} aria-label="Unread" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 760, margin: "0 auto" },
  header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 },
  title: { fontSize: 24, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  sub: { fontSize: 13, color: "#64748b", margin: 0 },
  markReadBtn: {
    padding: "8px 16px", background: "#fff", border: "1px solid #e2e8f0",
    borderRadius: 8, fontSize: 13, color: "#475569", cursor: "pointer", fontWeight: 500,
  },
  empty: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 14 },
  emptyState: { textAlign: "center", padding: "60px 0" },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 600, color: "#0f172a", margin: "0 0 8px" },
  emptyText: { fontSize: 14, color: "#64748b", margin: 0 },
  list: { display: "flex", flexDirection: "column", gap: 2 },
  item: {
    display: "flex", alignItems: "flex-start", gap: 14,
    padding: "16px 18px", background: "#fff", borderRadius: 12,
    border: "1px solid #e2e8f0",
  },
  itemUnread: { background: "#f8faff", borderColor: "#c7d2fe" },
  avatar: {
    width: 40, height: 40, borderRadius: "50%", color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 13, fontWeight: 700, flexShrink: 0,
  },
  itemContent: { flex: 1, minWidth: 0 },
  itemText: { fontSize: 14, color: "#0f172a", margin: "0 0 6px", lineHeight: 1.5 },
  attendeeName: { fontWeight: 700 },
  eventLink: { color: "#1d4ed8", textDecoration: "none", fontWeight: 600 },
  itemMeta: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" as const, margin: 0 },
  amount: { fontSize: 12, fontWeight: 600, color: "#15803d", background: "#f0fdf4", padding: "1px 7px", borderRadius: 99 },
  cancelledTag: { fontSize: 12, fontWeight: 600, color: "#dc2626", background: "#fff5f5", padding: "1px 7px", borderRadius: 99 },
  adminTag: { fontSize: 12, fontWeight: 600, color: "#c2410c", background: "#fff7ed", padding: "1px 7px", borderRadius: 99 },
  dot: { color: "#cbd5e1", fontSize: 12 },
  email: { fontSize: 12, color: "#94a3b8" },
  time: { fontSize: 12, color: "#94a3b8" },
  unreadDot: {
    width: 9, height: 9, borderRadius: "50%", background: "#1d4ed8",
    flexShrink: 0, marginTop: 6,
  },
};