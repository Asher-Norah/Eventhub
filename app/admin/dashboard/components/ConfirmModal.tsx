// app/admin/dashboard/components/ConfirmModal.tsx
"use client";

type Props = {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmModal({
  title, message, confirmLabel = "Confirm", danger = true, onConfirm, onCancel,
}: Props) {
  return (
    <div style={styles.overlay} onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div style={styles.modal} role="dialog" aria-modal="true">
        <div style={styles.iconWrap}>
          {danger ? (
            <span style={styles.dangerIcon}>⚠️</span>
          ) : (
            <span style={styles.infoIcon}>ℹ️</span>
          )}
        </div>
        <h2 style={styles.title}>{title}</h2>
        <p style={styles.message}>{message}</p>
        <div style={styles.footer}>
          <button onClick={onCancel} style={styles.cancelBtn}>Cancel</button>
          <button
            onClick={onConfirm}
            style={{ ...styles.confirmBtn, ...(danger ? styles.dangerBtn : styles.safeBtn) }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)",
    display: "flex", alignItems: "center", justifyContent: "center",
    zIndex: 1000, padding: 16,
  },
  modal: {
    background: "#fff", borderRadius: 16, padding: "28px 28px 22px",
    maxWidth: 380, width: "100%", textAlign: "center",
    boxShadow: "0 24px 64px rgba(0,0,0,0.22)",
  },
  iconWrap: { marginBottom: 12 },
  dangerIcon: { fontSize: 36 },
  infoIcon: { fontSize: 36 },
  title: { fontSize: 18, fontWeight: 700, color: "#0f172a", margin: "0 0 8px" },
  message: { fontSize: 14, color: "#64748b", margin: "0 0 22px", lineHeight: 1.6 },
  footer: { display: "flex", gap: 10 },
  cancelBtn: {
    flex: 1, padding: "10px", border: "1px solid #e2e8f0", borderRadius: 8,
    background: "#f8fafc", color: "#475569", fontSize: 14, fontWeight: 500, cursor: "pointer",
  },
  confirmBtn: { flex: 1, padding: "10px", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" },
  dangerBtn: { background: "#dc2626", color: "#fff" },
  safeBtn: { background: "#1d4ed8", color: "#fff" },
};