// app/admin/dashboard/users/page.tsx
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import ConfirmModal from "../components/ConfirmModal";

type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "ORGANIZER" | "ATTENDEE";
  avatarUrl?: string | null;
  createdAt: string;
  _count: { events: number; bookings: number };
};

type TicketTypeInput = { name: string; price: string; capacity: string };

type Event = {
  id: string;
  name: string;
  ticketTypes: { id: string; name: string; price: number; capacity: number; sold: number }[];
};

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

const roleColors: Record<string, React.CSSProperties> = {
  ADMIN: { background: "#fff7ed", color: "#c2410c" },
  ORGANIZER: { background: "#ede9fe", color: "#6d28d9" },
  ATTENDEE: { background: "#f0fdf4", color: "#15803d" },
};

export default function AdminUsersPage() {
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  // Modals
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);
  const [confirmRole, setConfirmRole] = useState<{ user: User; newRole: "ADMIN" | "ORGANIZER" | "ATTENDEE" } | null>(null);

  // Create-event-for-organizer modal
  const [createEventFor, setCreateEventFor] = useState<User | null>(null);
  const [eventForm, setEventForm] = useState({ name: "", description: "", venue: "", date: "", time: "" });
  const [ticketTypes, setTicketTypes] = useState<TicketTypeInput[]>([{ name: "", price: "", capacity: "" }]);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const posterRef = useRef<HTMLInputElement>(null);
  const [creatingEvent, setCreatingEvent] = useState(false);

  // Create-booking-for-attendee modal
  const [bookFor, setBookFor] = useState<User | null>(null);
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState("");
  const [bookQty, setBookQty] = useState(1);
  const [creatingBooking, setCreatingBooking] = useState(false);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (roleFilter !== "ALL") params.set("role", roleFilter);
    const res = await fetch(`/api/admin/users?${params}`);
    const data = await res.json();
    if (data.users) setUsers(data.users);
    setLoading(false);
  }, [search, roleFilter]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, 300);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  // Open create-event modal if ?action=create-event in URL
  useEffect(() => {
    const action = searchParams.get("action");
    if (action === "create-event" && users.length > 0) {
      const firstOrg = users.find((u) => u.role === "ORGANIZER");
      if (firstOrg) setCreateEventFor(firstOrg);
    }
    if (action === "create-booking" && users.length > 0) {
      const firstAtt = users.find((u) => u.role === "ATTENDEE");
      if (firstAtt) openBookFor(firstAtt);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, users]);

  const handleDelete = async (user: User) => {
    const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      showToast(`${user.name} deleted successfully.`);
    } else {
      showToast(data.error || "Delete failed", false);
    }
    setConfirmDelete(null);
  };

  const handleRoleChange = async ({ user, newRole }: { user: User; newRole: "ADMIN" | "ORGANIZER" | "ATTENDEE" }) => {
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    const data = await res.json();
    if (res.ok) {
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, role: newRole } : u));
      showToast(`${user.name}'s role changed to ${newRole}.`);
    } else {
      showToast(data.error || "Role change failed", false);
    }
    setConfirmRole(null);
  };

  // ── Create event for organizer ────────────────────────────
  const handlePoster = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createEventFor) return;
    setCreatingEvent(true);
    try {
      let posterUrl: string | undefined;
      if (posterFile) {
        const fd = new FormData();
        fd.append("file", posterFile);
        const up = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = await up.json();
        if (!up.ok) throw new Error(upData.error || "Upload failed");
        posterUrl = upData.url;
      }

      const res = await fetch("/api/admin/create-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizerId: createEventFor.id,
          name: eventForm.name,
          description: eventForm.description,
          venue: eventForm.venue,
          date: `${eventForm.date}T${eventForm.time}:00`,
          posterUrl,
          ticketTypes: ticketTypes.map((t) => ({
            name: t.name,
            price: parseFloat(t.price),
            capacity: parseInt(t.capacity, 10),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`Event "${eventForm.name}" added to ${createEventFor.name}'s dashboard.`);
      setCreateEventFor(null);
      setEventForm({ name: "", description: "", venue: "", date: "", time: "" });
      setTicketTypes([{ name: "", price: "", capacity: "" }]);
      setPosterFile(null);
      setPosterPreview(null);
      fetchUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed", false);
    } finally {
      setCreatingEvent(false);
    }
  };

  // ── Book for attendee ─────────────────────────────────────
  const openBookFor = async (user: User) => {
    setBookFor(user);
    setSelectedEventId("");
    setSelectedTicketTypeId("");
    setBookQty(1);
    const res = await fetch("/api/discover-events");
    const data = await res.json();
    if (data.events) setAllEvents(data.events);
  };

  const selectedEvent = allEvents.find((e) => e.id === selectedEventId);
  const selectedTicket = selectedEvent?.ticketTypes.find((t) => t.id === selectedTicketTypeId);
  const remainingTickets = selectedTicket ? selectedTicket.capacity - selectedTicket.sold : 0;

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookFor || !selectedEventId || !selectedTicketTypeId) return;
    setCreatingBooking(true);
    try {
      const res = await fetch("/api/admin/create-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendeeId: bookFor.id, eventId: selectedEventId, ticketTypeId: selectedTicketTypeId, quantity: bookQty }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`Booked ${bookQty} ticket(s) for ${bookFor.name} successfully.`);
      setBookFor(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed", false);
    } finally {
      setCreatingBooking(false);
    }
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
          <h1 style={styles.title}>Users</h1>
          <p style={styles.sub}>{users.length} user{users.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Search + filter */}
      <div style={styles.filterRow}>
        <div style={styles.searchBox}>
          <span style={{ opacity: 0.5, fontSize: 14 }}>🔍</span>
          <input
            type="text" placeholder="Search by name or email…"
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={styles.searchInput}
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={styles.select}>
          <option value="ALL">All roles</option>
          <option value="ADMIN">Admin</option>
          <option value="ORGANIZER">Organizer</option>
          <option value="ATTENDEE">Attendee</option>
        </select>
      </div>

      {/* Users table */}
      {loading ? (
        <p style={styles.loading}>Loading users…</p>
      ) : users.length === 0 ? (
        <p style={styles.loading}>No users found.</p>
      ) : (
        <div style={styles.tableWrap}>
          <div style={styles.tableHead}>
            <span style={{ flex: 2 }}>User</span>
            <span style={{ flex: 1 }}>Role</span>
            <span style={{ flex: 1 }}>Events / Bookings</span>
            <span style={{ flex: 1 }}>Joined</span>
            <span style={{ flex: 2 }}>Actions</span>
          </div>
          {users.map((user) => (
            <div key={user.id} style={styles.tableRow}>
              {/* User info */}
              <div style={{ flex: 2, display: "flex", alignItems: "center", gap: 10 }}>
                {user.avatarUrl ? (
                  <Image src={user.avatarUrl} alt={user.name} width={36} height={36} style={styles.avatar} />
                ) : (
                  <div style={{ ...styles.avatarInitials, ...roleColors[user.role] }}>{initials(user.name)}</div>
                )}
                <div>
                  <p style={styles.userName}>{user.name}</p>
                  <p style={styles.userEmail}>{user.email}</p>
                </div>
              </div>

              {/* Role badge + change */}
              <div style={{ flex: 1 }}>
                <select
                  value={user.role}
                  onChange={(e) => {
                    const newRole = e.target.value as "ADMIN" | "ORGANIZER" | "ATTENDEE";
                    setConfirmRole({ user, newRole });
                  }}
                  style={{ ...styles.roleSelect, ...roleColors[user.role] }}
                >
                  <option value="ADMIN">Admin</option>
                  <option value="ORGANIZER">Organizer</option>
                  <option value="ATTENDEE">Attendee</option>
                </select>
              </div>

              {/* Counts */}
              <div style={{ flex: 1 }}>
                <p style={styles.countText}>{user._count.events} events</p>
                <p style={styles.countText}>{user._count.bookings} bookings</p>
              </div>

              {/* Joined */}
              <div style={{ flex: 1 }}>
                <p style={styles.countText}>{new Date(user.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>

              {/* Action buttons */}
              <div style={{ flex: 2, display: "flex", gap: 6, flexWrap: "wrap" as const }}>
                {user.role === "ORGANIZER" && (
                  <button onClick={() => setCreateEventFor(user)} style={styles.actionBtn}>+ Event</button>
                )}
                {user.role === "ATTENDEE" && (
                  <button onClick={() => openBookFor(user)} style={styles.actionBtn}>+ Booking</button>
                )}
                <button onClick={() => setConfirmDelete(user)} style={styles.deleteBtn}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm delete modal */}
      {confirmDelete && (
        <ConfirmModal
          title={`Delete ${confirmDelete.name}?`}
          message={`This will permanently delete ${confirmDelete.name}'s account along with all their events, bookings, and notifications. This cannot be undone.`}
          confirmLabel="Yes, delete"
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Confirm role change modal */}
      {confirmRole && (
        <ConfirmModal
          title="Change role?"
          message={`Change ${confirmRole.user.name}'s role to ${confirmRole.newRole}? This will affect what they can access on the platform.`}
          confirmLabel="Yes, change role"
          danger={false}
          onConfirm={() => handleRoleChange(confirmRole)}
          onCancel={() => setConfirmRole(null)}
        />
      )}

      {/* Create event for organizer modal */}
      {createEventFor && (
        <div style={styles.modalOverlay} onClick={(e) => e.target === e.currentTarget && setCreateEventFor(null)}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Add event for <span style={{ color: "#1d4ed8" }}>{createEventFor.name}</span></h2>
              <button onClick={() => setCreateEventFor(null)} style={styles.closeBtn}>✕</button>
            </div>
            <form onSubmit={handleCreateEvent} style={styles.modalForm}>
              <div style={styles.scrollArea}>
                {/* Poster */}
                <div style={styles.field}>
                  <label style={styles.label}>Event poster</label>
                  <div style={styles.uploadZone} onClick={() => posterRef.current?.click()}>
                    {posterPreview
                      ? <Image src={posterPreview} alt="preview" width={500} height={160} style={{ width: "100%", height: 160, objectFit: "cover", display: "block" }} />
                      : <div style={styles.uploadPrompt}><span style={{ fontSize: 28, display: "block", marginBottom: 4 }}>🖼️</span><p style={{ fontSize: 13, color: "#4338ca", margin: 0 }}>Click to upload</p><p style={{ fontSize: 11, color: "#94a3b8", margin: "2px 0 0" }}>PNG, JPG · Max 5 MB</p></div>
                    }
                  </div>
                  <input ref={posterRef} type="file" accept="image/*" onChange={handlePoster} style={{ display: "none" }} />
                </div>
                {(["name", "description", "venue"] as const).map((field) => (
                  <div key={field} style={styles.field}>
                    <label style={styles.label}>{field.charAt(0).toUpperCase() + field.slice(1)} *</label>
                    {field === "description"
                      ? <textarea value={eventForm[field]} onChange={(e) => setEventForm((f) => ({ ...f, [field]: e.target.value }))} style={{ ...styles.input, minHeight: 70, resize: "vertical" }} required />
                      : <input type="text" value={eventForm[field]} onChange={(e) => setEventForm((f) => ({ ...f, [field]: e.target.value }))} style={styles.input} required />
                    }
                  </div>
                ))}
                <div style={styles.row2}>
                  <div style={styles.field}>
                    <label style={styles.label}>Date *</label>
                    <input type="date" value={eventForm.date} onChange={(e) => setEventForm((f) => ({ ...f, date: e.target.value }))} style={styles.input} required />
                  </div>
                  <div style={styles.field}>
                    <label style={styles.label}>Time *</label>
                    <input type="time" value={eventForm.time} onChange={(e) => setEventForm((f) => ({ ...f, time: e.target.value }))} style={styles.input} required />
                  </div>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Ticket types *</label>
                  {ticketTypes.map((t, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, marginBottom: 6, alignItems: "center" }}>
                      <input type="text" placeholder="Name" value={t.name} onChange={(e) => setTicketTypes((prev) => prev.map((tt, idx) => idx === i ? { ...tt, name: e.target.value } : tt))} style={{ ...styles.input, flex: 2 }} required />
                      <input type="number" placeholder="Price" value={t.price} onChange={(e) => setTicketTypes((prev) => prev.map((tt, idx) => idx === i ? { ...tt, price: e.target.value } : tt))} style={{ ...styles.input, flex: 1 }} required min="0" />
                      <input type="number" placeholder="Capacity" value={t.capacity} onChange={(e) => setTicketTypes((prev) => prev.map((tt, idx) => idx === i ? { ...tt, capacity: e.target.value } : tt))} style={{ ...styles.input, flex: 1 }} required min="1" />
                      {ticketTypes.length > 1 && (
                        <button type="button" onClick={() => setTicketTypes((prev) => prev.filter((_, idx) => idx !== i))} style={styles.removeBtn}>✕</button>
                      )}
                    </div>
                  ))}
                  <button type="button" onClick={() => setTicketTypes((prev) => [...prev, { name: "", price: "", capacity: "" }])} style={styles.addTierBtn}>+ Add tier</button>
                </div>
              </div>
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setCreateEventFor(null)} style={styles.cancelBtn}>Cancel</button>
                <button type="submit" style={styles.submitBtn} disabled={creatingEvent}>{creatingEvent ? "Creating…" : "Create event"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Book for attendee modal */}
      {bookFor && (
        <div style={styles.modalOverlay} onClick={(e) => e.target === e.currentTarget && setBookFor(null)}>
          <div style={{ ...styles.modal, maxWidth: 440 }}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Book ticket for <span style={{ color: "#1d4ed8" }}>{bookFor.name}</span></h2>
              <button onClick={() => setBookFor(null)} style={styles.closeBtn}>✕</button>
            </div>
            <form onSubmit={handleCreateBooking} style={styles.modalForm}>
              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={styles.field}>
                  <label style={styles.label}>Select event *</label>
                  <select value={selectedEventId} onChange={(e) => { setSelectedEventId(e.target.value); setSelectedTicketTypeId(""); }} style={styles.input} required>
                    <option value="">Choose an event…</option>
                    {allEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>{ev.name}</option>
                    ))}
                  </select>
                </div>
                {selectedEvent && (
                  <div style={styles.field}>
                    <label style={styles.label}>Ticket type *</label>
                    <select value={selectedTicketTypeId} onChange={(e) => setSelectedTicketTypeId(e.target.value)} style={styles.input} required>
                      <option value="">Choose a ticket type…</option>
                      {selectedEvent.ticketTypes.map((t) => {
                        const left = t.capacity - t.sold;
                        return (
                          <option key={t.id} value={t.id} disabled={left <= 0}>
                            {t.name} — KES {t.price.toLocaleString()} ({left} left)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
                {selectedTicketTypeId && remainingTickets > 0 && (
                  <div style={styles.field}>
                    <label style={styles.label}>Quantity *</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <button type="button" onClick={() => setBookQty((q) => Math.max(1, q - 1))} style={styles.qtyBtn}>−</button>
                      <span style={{ fontSize: 16, fontWeight: 600 }}>{bookQty}</span>
                      <button type="button" onClick={() => setBookQty((q) => Math.min(remainingTickets, q + 1))} style={styles.qtyBtn}>+</button>
                    </div>
                    {selectedTicket && (
                      <p style={{ fontSize: 13, color: "#0f172a", fontWeight: 600, marginTop: 8 }}>
                        Total: KES {(selectedTicket.price * bookQty).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setBookFor(null)} style={styles.cancelBtn}>Cancel</button>
                <button type="submit" style={styles.submitBtn} disabled={creatingBooking || !selectedTicketTypeId}>{creatingBooking ? "Booking…" : "Confirm booking"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1100, margin: "0 auto" },
  toast: { position: "fixed", top: 20, right: 20, zIndex: 2000, padding: "12px 18px", borderRadius: 10, fontSize: 13, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" },
  toastOk: { background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d" },
  toastErr: { background: "#fff5f5", border: "1px solid #fecaca", color: "#dc2626" },
  header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 22 },
  title: { fontSize: 24, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  sub: { fontSize: 13, color: "#64748b", margin: 0 },
  filterRow: { display: "flex", gap: 10, marginBottom: 20 },
  searchBox: { flex: 1, display: "flex", alignItems: "center", gap: 8, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "9px 14px" },
  searchInput: { border: "none", outline: "none", fontSize: 14, color: "#0f172a", flex: 1, background: "transparent" },
  select: { padding: "9px 14px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", fontSize: 14, color: "#374151", minWidth: 160, cursor: "pointer" },
  loading: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 14 },
  tableWrap: { background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" },
  tableHead: { display: "flex", padding: "10px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", fontSize: 11, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.04em" },
  tableRow: { display: "flex", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #f1f5f9", gap: 8 },
  avatar: { borderRadius: "50%", objectFit: "cover", flexShrink: 0 },
  avatarInitials: { width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 },
  userName: { fontSize: 14, fontWeight: 600, color: "#0f172a", margin: "0 0 2px" },
  userEmail: { fontSize: 12, color: "#94a3b8", margin: 0 },
  roleSelect: { fontSize: 12, fontWeight: 600, padding: "3px 8px", borderRadius: 99, border: "none", cursor: "pointer" },
  countText: { fontSize: 12, color: "#64748b", margin: "0 0 2px" },
  actionBtn: { padding: "5px 10px", background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: "pointer" },
  deleteBtn: { padding: "5px 10px", background: "#fff5f5", color: "#dc2626", border: "1px solid #fecaca", borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: "pointer" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 },
  modal: { background: "#fff", borderRadius: 16, width: "100%", maxWidth: 580, maxHeight: "92vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 64px rgba(0,0,0,0.24)" },
  modalHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #e2e8f0" },
  modalTitle: { fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 },
  closeBtn: { background: "none", border: "none", fontSize: 16, color: "#94a3b8", cursor: "pointer" },
  modalForm: { display: "flex", flexDirection: "column", flex: 1, minHeight: 0 },
  scrollArea: { flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 },
  field: { display: "flex", flexDirection: "column", gap: 5 },
  label: { fontSize: 12, fontWeight: 600, color: "#374151" },
  input: { padding: "8px 10px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13, color: "#0f172a", background: "#fff", outline: "none" },
  row2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  uploadZone: { border: "2px dashed #c7d2fe", borderRadius: 10, overflow: "hidden", cursor: "pointer", background: "#f8faff", minHeight: 100, display: "flex", alignItems: "center", justifyContent: "center" },
  uploadPrompt: { textAlign: "center", padding: "20px 16px" },
  removeBtn: { background: "#fff5f5", border: "1px solid #fecaca", color: "#dc2626", borderRadius: 6, cursor: "pointer", padding: "5px 8px", fontSize: 11, flexShrink: 0 },
  addTierBtn: { alignSelf: "flex-start", background: "none", border: "1px dashed #c7d2fe", color: "#4338ca", borderRadius: 6, padding: "5px 12px", fontSize: 12, cursor: "pointer", fontWeight: 500 },
  qtyBtn: { width: 28, height: 28, borderRadius: 8, border: "1px solid #e2e8f0", background: "#f8fafc", fontSize: 16, cursor: "pointer", color: "#374151" },
  modalFooter: { display: "flex", gap: 10, padding: "12px 20px", borderTop: "1px solid #e2e8f0", background: "#fff" },
  cancelBtn: { flex: 1, padding: "9px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#f8fafc", color: "#475569", fontSize: 13, cursor: "pointer", fontWeight: 500 },
  submitBtn: { flex: 2, padding: "9px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" },
};