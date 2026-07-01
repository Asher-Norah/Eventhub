"use client";

import { useEffect, useState } from "react";

type Notification = {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
  event: { id: string; name: string } | null;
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
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(diff / 86400000);
  return `${days}d ago`;
}

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingRead, setMarkingRead] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/notifications");
    const data = await res.json();
    if (data.notifications) setNotifications(data.notifications);
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchNotifications();
  }, []);

  const markAllRead = async () => {
    setMarkingRead(true);
    await fetch("/api/admin/notifications", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setMarkingRead(false);
  };

  const bookingActivity = notifications.filter((n) => n.booking !== null);
  const systemAlerts = notifications.filter((n) => n.booking === null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Notifications</h1>
          <p style={styles.sub}>{unreadCount ? `${unreadCount} unread notifications` : "All caught up"}</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} style={styles.markReadBtn} disabled={markingRead}>
            {markingRead ? "Marking…" : "Mark all as read"}
          </button>
        )}
      </div>

      {loading ? (
        <div style={styles.empty}>Loading notifications…</div>
      ) : (
        <>
          {bookingActivity.length > 0 && (
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>Booking activity</h2>
              <div style={styles.list}>
                {bookingActivity.map((notification) => (
                  <div key={notification.id} style={{ ...styles.item, ...(notification.read ? {} : styles.itemUnread) }}>
                    <div style={styles.avatar}>{notification.booking?.attendee.name.charAt(0).toUpperCase()}</div>
                    <div style={styles.itemContent}>
                      <p style={styles.itemText}>
                        <strong>{notification.booking?.attendee.name}</strong> booked <strong>{notification.booking?.quantity} {notification.booking?.ticketType.name}</strong> for <strong>{notification.event?.name}</strong>
                      </p>
                      <p style={styles.itemMeta}>
                        <span style={styles.amount}>KES {notification.booking?.totalPrice.toLocaleString()}</span>
                        <span style={styles.dot}>·</span>
                        <span style={styles.time}>{timeAgo(notification.createdAt)}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {systemAlerts.length > 0 && (
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>Platform alerts</h2>
              <div style={styles.list}>
                {systemAlerts.map((notification) => (
                  <div key={notification.id} style={{ ...styles.item, ...(notification.read ? {} : styles.itemUnread) }}>
                    <div style={{ ...styles.avatar, background: "#eef2ff", color: "#1d4ed8" }}>!</div>
                    <div style={styles.itemContent}>
                      <p style={styles.itemText}>{notification.message}</p>
                      <p style={styles.itemMeta}>
                        <span style={styles.time}>{timeAgo(notification.createdAt)}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {notifications.length === 0 && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>🔔</div>
              <h2 style={styles.emptyTitle}>No notifications yet</h2>
              <p style={styles.emptyText}>When users book tickets or events change, you’ll see it here.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 900, margin: "0 auto" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 24, flexWrap: "wrap" as const },
  title: { fontSize: 28, fontWeight: 800, margin: 0, color: "#0f172a" },
  sub: { fontSize: 14, color: "#64748b", margin: "4px 0 0" },
  markReadBtn: { padding: "10px 18px", borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", color: "#0f172a", cursor: "pointer", fontWeight: 700 },
  section: { marginBottom: 22 },
  sectionTitle: { fontSize: 16, fontWeight: 700, color: "#0f172a", margin: "0 0 12px" },
  list: { display: "grid", gap: 12 },
  item: { display: "grid", gridTemplateColumns: "52px 1fr", gap: 14, padding: 16, borderRadius: 18, background: "#fff", border: "1px solid #e2e8f0" },
  itemUnread: { background: "#f8fbff", borderColor: "#bfdbfe" },
  avatar: { width: 44, height: 44, borderRadius: "50%", display: "grid", placeItems: "center", background: "#dbeafe", color: "#1e3a8a", fontWeight: 700, fontSize: 16 },
  itemContent: { display: "grid", gap: 6 },
  itemText: { margin: 0, fontSize: 14, color: "#0f172a", lineHeight: 1.5 },
  itemMeta: { display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#64748b" },
  amount: { color: "#15803d", fontWeight: 700 },
  dot: { color: "#cbd5e1" },
  time: { color: "#94a3b8" },
  empty: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 14 },
  emptyState: { textAlign: "center", padding: "60px 0" },
  emptyIcon: { fontSize: 44, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 700, margin: "0 0 8px", color: "#0f172a" },
  emptyText: { fontSize: 14, color: "#64748b", margin: 0 },
};
