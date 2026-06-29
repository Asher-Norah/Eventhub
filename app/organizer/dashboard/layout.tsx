// app/organizer/dashboard/layout.tsx
"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";

type UserProfile = {
  name: string;
  email: string;
  avatarUrl?: string | null;
};

export default function OrganizerDashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => d.user && setProfile(d.user))
      .catch(() => null);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const initials = profile?.name
    ? profile.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  const navItems = [
    { href: "/organizer/dashboard", label: "Dashboard", icon: <DashIcon /> },
    { href: "/organizer/dashboard/events", label: "My Events", icon: <EventsIcon /> },
    { href: "/organizer/dashboard/notifications", label: "Notifications", icon: <BellIcon /> },
    { href: "/organizer/dashboard/profile", label: "Profile", icon: <ProfileIcon /> },
  ];

  return (
    <div style={styles.shell}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        {/* Logo */}
        <div style={styles.logoArea}>
          <Image
            src="/images/logo.png"
            alt="Eventhub logo"
            width={36}
            height={36}
            style={styles.logoImg}
          />
          <span style={styles.logoText}>Eventhub</span>
        </div>

        {/* Nav */}
        <nav style={styles.nav}>
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/organizer/dashboard" && pathname.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} style={{ ...styles.navItem, ...(active ? styles.navActive : {}) }}>
                <span style={styles.navIcon}>{item.icon}</span>
                <span style={styles.navLabel}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom: user chip + logout */}
        <div style={styles.sidebarBottom}>
          <Link href="/organizer/dashboard/profile" style={styles.userChip}>
            {profile?.avatarUrl ? (
              <Image src={profile.avatarUrl} alt="Avatar" width={32} height={32} style={styles.chipAvatar} />
            ) : (
              <div style={styles.chipInitials}>{initials}</div>
            )}
            <div style={styles.chipInfo}>
              <span style={styles.chipName}>{profile?.name ?? "Organizer"}</span>
              <span style={styles.chipEmail}>{profile?.email ?? ""}</span>
            </div>
          </Link>
          <button onClick={handleLogout} style={styles.logoutBtn} aria-label="Log out">
            <LogoutIcon />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div style={styles.content}>{children}</div>
    </div>
  );
}

// ── Inline SVG icons ─────────────────────────────────────────
function DashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}
function EventsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
function ProfileIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}
function LogoutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

// ── Styles ───────────────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  shell: {
    display: "flex",
    minHeight: "100vh",
    background: "#dee5e9fa",
  },
  sidebar: {
    width: 220,
    minHeight: "100vh",
    background: "#fff",
    borderRight: "1px solid #e2e8f0",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    position: "sticky",
    top: 0,
    height: "100vh",
  },
  logoArea: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "20px 18px 16px",
    borderBottom: "1px solid #e2e8f0",
  },
  logoImg: {
    borderRadius: 8,
    objectFit: "cover",
  },
  logoText: {
    fontSize: 17,
    fontWeight: 700,
    color: "#0f172a",
    letterSpacing: "-0.3px",
  },
  nav: {
    flex: 1,
    padding: "12px 10px",
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  navItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "9px 12px",
    borderRadius: 8,
    textDecoration: "none",
    color: "#64748b",
    fontSize: 14,
    fontWeight: 500,
    transition: "background 0.15s, color 0.15s",
  },
  navActive: {
    background: "#eff6ff",
    color: "#1d4ed8",
  },
  navIcon: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
  },
  navLabel: {
    whiteSpace: "nowrap",
  },
  sidebarBottom: {
    padding: "10px 10px 14px",
    borderTop: "1px solid #e2e8f0",
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  userChip: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "8px 10px",
    borderRadius: 8,
    textDecoration: "none",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
  },
  chipAvatar: {
    borderRadius: "50%",
    objectFit: "cover",
    flexShrink: 0,
  },
  chipInitials: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    background: "#1d4ed8",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 600,
    flexShrink: 0,
  },
  chipInfo: {
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  chipName: {
    fontSize: 13,
    fontWeight: 600,
    color: "#0f172a",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  chipEmail: {
    fontSize: 11,
    color: "#94a3b8",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  logoutBtn: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #fecaca",
    background: "#fff5f5",
    color: "#dc2626",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    width: "100%",
  },
  content: {
    flex: 1,
    minWidth: 0,
    padding: 28,
  },
};