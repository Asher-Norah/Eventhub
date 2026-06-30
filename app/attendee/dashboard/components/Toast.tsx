// app/attendee/dashboard/components/Toast.tsx
"use client";

import { useEffect } from "react";

type ToastProps = {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
};

export default function Toast({ message, type = "success", onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const isSuccess = type === "success";

  return (
    <div style={{ ...styles.toast, ...(isSuccess ? styles.success : styles.error) }} role="status">
      <span style={styles.icon}>{isSuccess ? "✓" : "✕"}</span>
      <span style={styles.message}>{message}</span>
      <button onClick={onClose} style={styles.closeBtn} aria-label="Dismiss notification">✕</button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  toast: {
    position: "fixed",
    top: 20,
    right: 20,
    zIndex: 2000,
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "12px 16px",
    borderRadius: 10,
    boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
    minWidth: 280,
    maxWidth: 360,
    animation: "slideIn 0.25s ease-out",
  },
  success: { background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d" },
  error: { background: "#fff5f5", border: "1px solid #fecaca", color: "#dc2626" },
  icon: { fontSize: 14, fontWeight: 700, flexShrink: 0 },
  message: { flex: 1, fontSize: 13, fontWeight: 500, lineHeight: 1.4 },
  closeBtn: { background: "none", border: "none", cursor: "pointer", fontSize: 12, opacity: 0.6, flexShrink: 0 },
};