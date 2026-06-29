import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main style={styles.wrapper}>
      <div style={styles.card}>
        <h1 style={styles.title}>Unauthorized</h1>
        <p style={styles.text}>
          You do not have permission to access this page.
        </p>
        <Link href="/login" style={styles.link}>
          Go back to login
        </Link>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "#f3f4f6",
    fontFamily: "Arial, sans-serif",
    padding: "24px",
  },
  card: {
    background: "#fff",
    padding: "32px",
    borderRadius: "16px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
    textAlign: "center",
    maxWidth: "420px",
    width: "100%",
  },
  title: {
    margin: 0,
    fontSize: "32px",
    color: "#111",
  },
  text: {
    margin: "12px 0 20px",
    color: "#555",
    lineHeight: 1.6,
  },
  link: {
    display: "inline-block",
    padding: "12px 18px",
    borderRadius: "10px",
    background: "#2563eb",
    color: "#fff",
    textDecoration: "none",
    fontWeight: "700",
  },
};