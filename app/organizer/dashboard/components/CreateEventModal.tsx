// app/organizer/dashboard/components/CreateEventModal.tsx
"use client";

import { useState, useRef } from "react";
import Image from "next/image";

type TicketTypeInput = { name: string; price: string; capacity: string };

type Props = {
  onClose: () => void;
  onCreated: () => void;
};

export default function CreateEventModal({ onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [ticketTypes, setTicketTypes] = useState<TicketTypeInput[]>([
    { name: "", price: "", capacity: "" },
  ]);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePosterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const addTicketType = () => {
    setTicketTypes([...ticketTypes, { name: "", price: "", capacity: "" }]);
  };

  const removeTicketType = (i: number) => {
    setTicketTypes(ticketTypes.filter((_, idx) => idx !== i));
  };

  const updateTicketType = (i: number, field: keyof TicketTypeInput, value: string) => {
    setTicketTypes(ticketTypes.map((t, idx) => (idx === i ? { ...t, [field]: value } : t)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name || !description || !venue || !date || !time) {
      setError("Please fill in all required fields.");
      return;
    }
    if (ticketTypes.some((t) => !t.name || !t.price || !t.capacity)) {
      setError("Please complete all ticket type fields.");
      return;
    }

    setSubmitting(true);

    try {
      // Upload poster first if provided
      let posterUrl: string | undefined;
      if (posterFile) {
        setUploading(true);
        const fd = new FormData();
        fd.append("file", posterFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = await upRes.json();
        if (!upRes.ok) throw new Error(upData.error || "Upload failed");
        posterUrl = upData.url;
        setUploading(false);
      }

      const dateTime = `${date}T${time}:00`;
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          venue,
          date: dateTime,
          posterUrl,
          ticketTypes: ticketTypes.map((t) => ({
            name: t.name,
            price: parseFloat(t.price),
            capacity: parseInt(t.capacity, 10),
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create event");

      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={styles.modal} role="dialog" aria-modal="true" aria-label="Create new event">
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>Create new event</h2>
          <button onClick={onClose} style={styles.closeBtn} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.scrollArea}>
            {/* Poster upload */}
            <div style={styles.field}>
              <label style={styles.label}>Event poster</label>
              <div
                style={styles.uploadZone}
                onClick={() => fileInputRef.current?.click()}
              >
                {posterPreview ? (
                  <Image
                    src={posterPreview}
                    alt="Poster preview"
                    width={600}
                    height={200}
                    style={styles.posterPreview}
                  />
                ) : (
                  <div style={styles.uploadPrompt}>
                    <span style={styles.uploadIcon}>🖼️</span>
                    <p style={styles.uploadText}>Click to upload poster image</p>
                    <p style={styles.uploadHint}>PNG, JPG, WebP · Max 5 MB</p>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePosterChange}
                style={{ display: "none" }}
              />
            </div>

            {/* Event name */}
            <div style={styles.field}>
              <label htmlFor="event-name" style={styles.label}>Event name <Required /></label>
              <input id="event-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jazz Night at KICC" style={styles.input} required />
            </div>

            {/* Description */}
            <div style={styles.field}>
              <label htmlFor="event-desc" style={styles.label}>Description <Required /></label>
              <textarea id="event-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell attendees what to expect…" style={{ ...styles.input, minHeight: 80, resize: "vertical" }} required />
            </div>

            {/* Venue */}
            <div style={styles.field}>
              <label htmlFor="event-venue" style={styles.label}>Venue <Required /></label>
              <input id="event-venue" type="text" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="e.g. Sarit Centre, Nairobi" style={styles.input} required />
            </div>

            {/* Date & time */}
            <div style={styles.row2}>
              <div style={styles.field}>
                <label htmlFor="event-date" style={styles.label}>Date <Required /></label>
                <input id="event-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={styles.input} required />
              </div>
              <div style={styles.field}>
                <label htmlFor="event-time" style={styles.label}>Time <Required /></label>
                <input id="event-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} style={styles.input} required />
              </div>
            </div>

            {/* Ticket types */}
            <div style={styles.field}>
              <label style={styles.label}>Ticket types <Required /></label>
              {ticketTypes.map((t, i) => (
                <div key={i} style={styles.ticketRow}>
                  <input
                    type="text" value={t.name} onChange={(e) => updateTicketType(i, "name", e.target.value)}
                    placeholder="e.g. Economy" style={{ ...styles.input, flex: 2 }} required
                  />
                  <input
                    type="number" value={t.price} onChange={(e) => updateTicketType(i, "price", e.target.value)}
                    placeholder="Price (KES)" style={{ ...styles.input, flex: 1 }} min="0" step="0.01" required
                  />
                  <input
                    type="number" value={t.capacity} onChange={(e) => updateTicketType(i, "capacity", e.target.value)}
                    placeholder="Capacity" style={{ ...styles.input, flex: 1 }} min="1" required
                  />
                  {ticketTypes.length > 1 && (
                    <button type="button" onClick={() => removeTicketType(i)} style={styles.removeTicketBtn} aria-label="Remove ticket type">✕</button>
                  )}
                </div>
              ))}
              <button type="button" onClick={addTicketType} style={styles.addTicketBtn}>+ Add ticket tier</button>
            </div>

            {error && <p style={styles.errorMsg}>{error}</p>}
          </div>

          <div style={styles.modalFooter}>
            <button type="button" onClick={onClose} style={styles.cancelBtn}>Cancel</button>
            <button type="submit" style={styles.submitBtn} disabled={submitting}>
              {uploading ? "Uploading…" : submitting ? "Creating…" : "Create event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Required() {
  return <span style={{ color: "#dc2626", marginLeft: 2 }}>*</span>;
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)",
    display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16,
  },
  modal: {
    background: "#fff", borderRadius: 16, width: "100%", maxWidth: 600,
    maxHeight: "92vh", display: "flex", flexDirection: "column", overflow: "hidden",
    boxShadow: "0 24px 64px rgba(0,0,0,0.24)",
  },
  modalHeader: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "18px 22px", borderBottom: "1px solid #e2e8f0",
  },
  modalTitle: { fontSize: 18, fontWeight: 700, color: "#0f172a", margin: 0 },
  closeBtn: { background: "none", border: "none", fontSize: 18, color: "#94a3b8", cursor: "pointer", padding: 4 },
  form: { display: "flex", flexDirection: "column", flex: 1, minHeight: 0 },
  scrollArea: { flex: 1, overflowY: "auto", padding: "18px 22px", display: "flex", flexDirection: "column", gap: 14 },
  field: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: "#374151" },
  input: {
    padding: "9px 12px", borderRadius: 8, border: "1px solid #d1d5db",
    fontSize: 14, color: "#0f172a", background: "#fff", outline: "none",
  },
  row2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  uploadZone: {
    border: "2px dashed #c7d2fe", borderRadius: 10, overflow: "hidden",
    cursor: "pointer", background: "#f8faff", minHeight: 120,
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  uploadPrompt: { textAlign: "center", padding: "24px 16px" },
  uploadIcon: { fontSize: 32, display: "block", marginBottom: 8 },
  uploadText: { fontSize: 14, color: "#4338ca", fontWeight: 500, margin: "0 0 4px" },
  uploadHint: { fontSize: 12, color: "#94a3b8", margin: 0 },
  posterPreview: { width: "100%", height: 200, objectFit: "cover", display: "block" },
  ticketRow: { display: "flex", gap: 8, alignItems: "center", marginBottom: 8 },
  removeTicketBtn: {
    background: "#fff5f5", border: "1px solid #fecaca", color: "#dc2626",
    borderRadius: 6, cursor: "pointer", padding: "6px 8px", fontSize: 12, flexShrink: 0,
  },
  addTicketBtn: {
    alignSelf: "flex-start", background: "none", border: "1px dashed #c7d2fe",
    color: "#4338ca", borderRadius: 6, padding: "6px 12px", fontSize: 13,
    cursor: "pointer", fontWeight: 500,
  },
  errorMsg: { fontSize: 13, color: "#dc2626", background: "#fff5f5", padding: "8px 12px", borderRadius: 8, margin: 0 },
  modalFooter: {
    display: "flex", gap: 10, padding: "14px 22px",
    borderTop: "1px solid #e2e8f0", background: "#fff",
  },
  cancelBtn: {
    flex: 1, padding: "10px", border: "1px solid #e2e8f0", borderRadius: 8,
    background: "#f8fafc", color: "#475569", fontSize: 14, cursor: "pointer", fontWeight: 500,
  },
  submitBtn: {
    flex: 2, padding: "10px", background: "#1d4ed8", color: "#fff",
    border: "none", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer",
  },
};