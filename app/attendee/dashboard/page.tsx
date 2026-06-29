export default function AttendeeDashboardPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 720,
          padding: 32,
          borderRadius: 20,
          background: "#ffffff",
          boxShadow: "0 12px 40px rgba(15, 23, 42, 0.12)",
          textAlign: "center",
        }}
      >
        <h1 style={{ margin: "0 0 12px", fontSize: 32, color: "#0f172a" }}>
          Attendee Dashboard
        </h1>
        <p style={{ margin: 0, fontSize: 18, color: "#475569" }}>
          Welcome to the attendee dashboard. View your events and tickets here.
        </p>
      </section>
    </main>
  );
}
