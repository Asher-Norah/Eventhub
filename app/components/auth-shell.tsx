import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";

type AuthShellProps = {
  title: string;
  subtitle: string;
  footerText: string;
  footerLinkText: string;
  footerHref: string;
  children: ReactNode;
};

export default function AuthShell({
  title,
  subtitle,
  footerText,
  footerLinkText,
  footerHref,
  children,
}: AuthShellProps) {
  return (
    <main style={styles.wrapper}>
      <Image
        src="/images/image.png"
        alt="Eventhub background"
        fill
        priority
        style={styles.bgImage}
      />

      <div style={styles.card}>
        <section style={styles.heroPanel}>
          <Image
            src="/images/logo.png"
            alt="Eventhub logo"
            width={92}
            height={92}
            style={styles.logo}
          />
          <h2 style={styles.heroTitle}>Eventhub</h2>
          <p style={styles.heroText}>
            Create, manage, and enjoy every event experience from one beautiful place.
          </p>
          <div style={styles.heroBadge}>Discover • Plan • Attend</div>
        </section>

        <section style={styles.formPanel}>
          <div style={styles.formHeader}>
            <h1 style={styles.title}>{title}</h1>
            <p style={styles.subtitle}>{subtitle}</p>
          </div>

          {children}

          <p style={styles.footer}>
            {footerText}{" "}
            <Link href={footerHref} style={styles.link}>
              {footerLinkText}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  wrapper: {
    position: "relative",
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "24px",
    overflow: "hidden",
    fontFamily: "Arial, sans-serif",
    background: "#0f172a10",
  },
  bgImage: {
    zIndex: -1,
    objectFit: "cover",
    objectPosition: "center",
  },
  card: {
    width: "100%",
    maxWidth: "960px",
    display: "flex",
    flexWrap: "wrap",
    borderRadius: "24px",
    overflow: "hidden",
    background: "rgba(255,255,255,0.97)",
    border: "2px solid rgba(255,255,255,0.95)",
    boxShadow: "0 16px 48px rgba(0,0,0,0.24)",
    backdropFilter: "blur(10px)",
  },
  heroPanel: {
    flex: "1 1 280px",
    padding: "28px 24px",
    background: "linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%)",
    color: "#fff",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: "10px",
  },
  logo: {
    borderRadius: "16px",
    objectFit: "cover",
    marginBottom: "8px",
  },
  heroTitle: {
    margin: 0,
    fontSize: "28px",
    fontWeight: 800,
  },
  heroText: {
    margin: 0,
    fontSize: "15px",
    lineHeight: 1.6,
    color: "rgba(255,255,255,0.9)",
  },
  heroBadge: {
    marginTop: "8px",
    display: "inline-block",
    width: "fit-content",
    padding: "8px 12px",
    borderRadius: 999,
    background: "rgba(255,255,255,0.16)",
    fontSize: "13px",
    fontWeight: 600,
  },
  formPanel: {
    flex: "1 1 340px",
    padding: "28px 24px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  formHeader: {
    marginBottom: "16px",
  },
  title: {
    margin: 0,
    fontSize: "28px",
    fontWeight: 800,
    color: "#0f172a",
  },
  subtitle: {
    margin: "8px 0 0",
    color: "#64748b",
    fontSize: "15px",
  },
  footer: {
    marginTop: "14px",
    color: "#475569",
    fontSize: "14px",
  },
  link: {
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: 700,
  },
};
