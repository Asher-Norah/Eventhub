// app/organizer/dashboard/profile/page.tsx
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
  createdAt: string;
  stats: {
    totalEvents: number;
    ongoingEvents: number;
    upcomingEvents: number;
  };
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Edit form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/profile");
    const data = await res.json();
    if (data.user) {
      setProfile(data.user);
      setName(data.user.name);
      setEmail(data.user.email);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploadingAvatar(true);
    setErrorMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || "Upload failed");

      // Save to profile
      const patchRes = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: upData.url }),
      });
      if (!patchRes.ok) throw new Error("Failed to update avatar");
      await fetchProfile();
      setSuccessMsg("Profile photo updated.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Avatar upload failed");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (password && password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    if (password && password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, string> = { name, email };
      if (password) body.password = password;

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      await fetchProfile();
      setEditing(false);
      setPassword("");
      setConfirmPassword("");
      setSuccessMsg("Profile updated successfully.");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    if (!profile) return;
    setName(profile.name);
    setEmail(profile.email);
    setPassword("");
    setConfirmPassword("");
    setErrorMsg("");
    setEditing(false);
  };

  const initials = profile?.name
    ? profile.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  if (loading) return <div style={styles.loading}>Loading profile…</div>;
  if (!profile) return <div style={styles.loading}>Could not load profile.</div>;

  const memberSince = new Date(profile.createdAt).toLocaleDateString("en-KE", {
    month: "long", year: "numeric",
  });

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>Profile</h1>
      <p style={styles.sub}>Your account details and event statistics</p>

      {/* Avatar + name hero card */}
      <div style={styles.heroCard}>
        <div style={styles.avatarWrap}>
          {profile.avatarUrl ? (
            <Image
              src={profile.avatarUrl}
              alt="Profile photo"
              width={96}
              height={96}
              style={styles.avatarImg}
            />
          ) : (
            <div style={styles.avatarInitials}>{initials}</div>
          )}
          <button
            style={styles.avatarEditBtn}
            onClick={() => avatarInputRef.current?.click()}
            disabled={uploadingAvatar}
            aria-label="Upload profile photo"
            title="Upload profile photo"
          >
            {uploadingAvatar ? "…" : "✏️"}
          </button>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            style={{ display: "none" }}
          />
        </div>

        <div style={styles.heroInfo}>
          <h2 style={styles.heroName}>{profile.name}</h2>
          <p style={styles.heroEmail}>{profile.email}</p>
          <span style={styles.roleBadge}>{profile.role}</span>
          <p style={styles.memberSince}>Member since {memberSince}</p>
        </div>
      </div>

      {/* Event stats */}
      <div style={styles.statsGrid}>
        <StatCard icon="📅" label="Total events" value={profile.stats.totalEvents} color="#eff6ff" textColor="#1d4ed8" />
        <StatCard icon="🟢" label="Ongoing" value={profile.stats.ongoingEvents} color="#f0fdf4" textColor="#15803d" />
        <StatCard icon="🔜" label="Upcoming" value={profile.stats.upcomingEvents} color="#faf5ff" textColor="#7c3aed" />
      </div>

      {/* Feedback messages */}
      {successMsg && <div style={styles.successBanner}>{successMsg}</div>}
      {errorMsg && <div style={styles.errorBanner}>{errorMsg}</div>}

      {/* Edit form */}
      <div style={styles.formCard}>
        <div style={styles.formHeader}>
          <h2 style={styles.formTitle}>Account details</h2>
          {!editing && (
            <button onClick={() => setEditing(true)} style={styles.editBtn}>Edit</button>
          )}
        </div>

        {!editing ? (
          /* Read-only view */
          <div style={styles.readView}>
            <Row label="Full name" value={profile.name} />
            <Row label="Email" value={profile.email} />
            <Row label="Password" value="••••••••••" />
          </div>
        ) : (
          /* Edit form */
          <form onSubmit={handleSave} style={styles.editForm}>
            <div style={styles.field}>
              <label htmlFor="prof-name" style={styles.label}>Full name</label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={styles.input}
                required
                autoComplete="name"
              />
            </div>
            <div style={styles.field}>
              <label htmlFor="prof-email" style={styles.label}>Email address</label>
              <input
                id="prof-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={styles.input}
                required
                autoComplete="email"
              />
            </div>

            <div style={styles.divider} />
            <p style={styles.pwNote}>Leave password fields blank to keep your current password.</p>

            <div style={styles.field}>
              <label htmlFor="prof-pw" style={styles.label}>New password</label>
              <input
                id="prof-pw"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={styles.input}
                autoComplete="new-password"
                placeholder="Min. 6 characters"
              />
            </div>
            <div style={styles.field}>
              <label htmlFor="prof-pw2" style={styles.label}>Confirm new password</label>
              <input
                id="prof-pw2"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={styles.input}
                autoComplete="new-password"
                placeholder="Repeat new password"
              />
            </div>
            <label style={styles.showPwLabel}>
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                style={{ width: 14, height: 14 }}
              />
              Show passwords
            </label>

            {errorMsg && <p style={styles.errorText}>{errorMsg}</p>}

            <div style={styles.editActions}>
              <button type="button" onClick={cancelEdit} style={styles.cancelBtn}>Cancel</button>
              <button type="submit" style={styles.saveBtn} disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={rowStyles.row}>
      <span style={rowStyles.label}>{label}</span>
      <span style={rowStyles.value}>{value}</span>
    </div>
  );
}

const rowStyles: Record<string, React.CSSProperties> = {
  row: { display: "flex", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #f1f5f9" },
  label: { width: 140, fontSize: 13, color: "#64748b", fontWeight: 500, flexShrink: 0 },
  value: { fontSize: 14, color: "#0f172a" },
};

function StatCard({ icon, label, value, color, textColor }: {
  icon: string; label: string; value: number; color: string; textColor: string;
}) {
  return (
    <div style={{ ...styles.statCard, background: color }}>
      <span style={{ fontSize: 24, display: "block", marginBottom: 6 }}>{icon}</span>
      <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 4px", fontWeight: 500 }}>{label}</p>
      <p style={{ fontSize: 28, fontWeight: 700, color: textColor, margin: 0 }}>{value}</p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 680, margin: "0 auto" },
  loading: { textAlign: "center", color: "#94a3b8", padding: "80px 0", fontSize: 14 },
  title: { fontSize: 24, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" },
  sub: { fontSize: 13, color: "#64748b", margin: "0 0 24px" },

  heroCard: {
    background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16,
    padding: "24px 26px", display: "flex", alignItems: "center", gap: 22, marginBottom: 20,
  },
  avatarWrap: { position: "relative", flexShrink: 0 },
  avatarImg: { width: 96, height: 96, borderRadius: "50%", objectFit: "cover", display: "block" },
  avatarInitials: {
    width: 96, height: 96, borderRadius: "50%", background: "#1d4ed8", color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 28, fontWeight: 700,
  },
  avatarEditBtn: {
    position: "absolute", bottom: 0, right: 0, width: 28, height: 28,
    borderRadius: "50%", background: "#fff", border: "2px solid #e2e8f0",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 13, cursor: "pointer", boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
  },
  heroInfo: {},
  heroName: { fontSize: 22, fontWeight: 700, color: "#0f172a", margin: "0 0 3px" },
  heroEmail: { fontSize: 14, color: "#64748b", margin: "0 0 8px" },
  roleBadge: {
    display: "inline-block", fontSize: 11, fontWeight: 600, padding: "2px 10px",
    borderRadius: 99, background: "#eff6ff", color: "#1d4ed8", marginBottom: 6,
    textTransform: "uppercase", letterSpacing: "0.05em",
  },
  memberSince: { fontSize: 12, color: "#94a3b8", margin: 0 },

  statsGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 20 },
  statCard: { borderRadius: 12, padding: "16px 18px", border: "1px solid rgba(0,0,0,0.06)" },

  successBanner: {
    background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10,
    padding: "10px 14px", fontSize: 13, color: "#15803d", marginBottom: 16, fontWeight: 500,
  },
  errorBanner: {
    background: "#fff5f5", border: "1px solid #fecaca", borderRadius: 10,
    padding: "10px 14px", fontSize: 13, color: "#dc2626", marginBottom: 16, fontWeight: 500,
  },

  formCard: { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16, padding: "22px 26px" },
  formHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  formTitle: { fontSize: 16, fontWeight: 600, color: "#0f172a", margin: 0 },
  editBtn: {
    padding: "7px 16px", background: "#eff6ff", border: "1px solid #bfdbfe",
    borderRadius: 8, color: "#1d4ed8", fontSize: 13, fontWeight: 500, cursor: "pointer",
  },
  readView: {},

  editForm: { display: "flex", flexDirection: "column", gap: 14 },
  field: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: "#374151" },
  input: {
    padding: "9px 12px", borderRadius: 8, border: "1px solid #d1d5db",
    fontSize: 14, color: "#0f172a", background: "#fff", outline: "none",
  },
  divider: { borderTop: "1px solid #f1f5f9" },
  pwNote: { fontSize: 12, color: "#94a3b8", margin: "-4px 0 -4px" },
  showPwLabel: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#64748b", cursor: "pointer" },
  errorText: { fontSize: 13, color: "#dc2626", margin: "4px 0 0" },
  editActions: { display: "flex", gap: 10, paddingTop: 4 },
  cancelBtn: {
    flex: 1, padding: "10px", border: "1px solid #e2e8f0", borderRadius: 8,
    background: "#f8fafc", color: "#475569", fontSize: 14, cursor: "pointer", fontWeight: 500,
  },
  saveBtn: {
    flex: 2, padding: "10px", background: "#1d4ed8", color: "#fff",
    border: "none", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer",
  },
};