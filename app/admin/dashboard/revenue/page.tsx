"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type EventOption = {
  id: string;
  name: string;
  venue: string;
  date: string;
  status: string;
};

type TicketType = {
  name: string;
  sold: number;
  capacity: number;
  revenue: number;
};

type EventSales = {
  event: { id: string; name: string; venue: string; date: string; status: string; organizerName: string };
  dailySales: { date: string; tickets: number; revenue: number }[];
  ticketTypes: TicketType[];
  totals: { totalTickets: number; totalRevenue: number; totalCapacity: number };
};

export default function AdminRevenuePage() {
  const [events, setEvents] = useState<EventOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [sales, setSales] = useState<EventSales | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventLoading, setEventLoading] = useState(false);

  useEffect(() => {
    async function loadEvents() {
      const res = await fetch("/api/admin/events");
      const data = (await res.json()) as { events?: EventOption[] };
      if (data.events) {
        setEvents(data.events.map((event) => ({
          id: event.id,
          name: event.name,
          venue: event.venue,
          date: event.date,
          status: event.status,
        })));
        setSelectedId(data.events[0]?.id ?? "");
      }
      setLoading(false);
    }

    loadEvents();
  }, []);

  useEffect(() => {
    if (!selectedId) return;

    async function loadEventSales() {
      setEventLoading(true);
      try {
        const res = await fetch(`/api/admin/dashboard/event-sales?eventId=${selectedId}`);
        const data = (await res.json()) as EventSales;
        setSales(data);
      } catch {
        setSales(null);
      } finally {
        setEventLoading(false);
      }
    }

    loadEventSales();
  }, [selectedId]);

  const eventOptions = useMemo(() => events, [events]);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Revenue & Tickets</h1>
          <p style={styles.sub}>Choose an event to inspect sales, revenue, and ticket mix in detail.</p>
        </div>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          style={styles.select}
          disabled={loading}
        >
          {eventOptions.map((event) => (
            <option key={event.id} value={event.id}>
              {event.name} - {event.venue}
            </option>
          ))}
        </select>
      </div>

      {loading || eventLoading ? (
        <div style={styles.loading}>Loading chart data…</div>
      ) : !sales ? (
        <div style={styles.loading}>Select an event to view revenue trends.</div>
      ) : (
        <>
          <div style={styles.metricRow}>
            <SummaryCard label="Event" value={sales.event.name} />
            <SummaryCard label="Revenue" value={`KES ${sales.totals.totalRevenue.toLocaleString()}`} />
            <SummaryCard label="Tickets sold" value={sales.totals.totalTickets.toString()} />
            <SummaryCard label="Total capacity" value={sales.totals.totalCapacity.toString()} />
          </div>

          <section style={styles.card}>
            <div style={styles.cardHeader}>
              <div>
                <h2 style={styles.cardTitle}>Daily sales</h2>
                <p style={styles.cardSubtitle}>Revenue and booking velocity by date.</p>
              </div>
            </div>
            <div style={{ width: "100%", minHeight: 320 }}>
              <ResponsiveContainer width="100%" height={320}>
                <ComposedChart data={sales.dailySales} margin={{ top: 16, right: 20, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend verticalAlign="top" height={40} />
                  <Bar yAxisId="left" dataKey="revenue" name="Revenue" fill="#16a34a" radius={[8, 8, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="tickets" name="Tickets" stroke="#0f766e" strokeWidth={3} dot={{ fill: "#0f766e" }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section style={styles.card}>
            <div style={styles.cardHeader}>
              <div>
                <h2 style={styles.cardTitle}>Ticket type mix</h2>
                <p style={styles.cardSubtitle}>Sales by ticket category for this event.</p>
              </div>
            </div>
            <div style={{ width: "100%", minHeight: 320 }}>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={sales.ticketTypes} margin={{ top: 16, right: 20, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#475569", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value: unknown) => (value == null ? "" : Number(value as number).toLocaleString())} />
                  <Bar dataKey="sold" name="Tickets sold" fill="#047857" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.summaryCard}>
      <span style={styles.summaryLabel}>{label}</span>
      <span style={styles.summaryValue}>{value}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1100, margin: "0 auto" },
  header: { display: "flex", flexWrap: "wrap" as const, justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 800, margin: 0, color: "#0f172a" },
  sub: { fontSize: 14, color: "#64748b", margin: "4px 0 0", maxWidth: 640 },
  select: { minWidth: 260, borderRadius: 12, border: "1px solid #e2e8f0", padding: "10px 14px", background: "#fff", color: "#0f172a", fontSize: 14 },
  loading: { textAlign: "center", color: "#94a3b8", padding: "60px 0", fontSize: 14 },
  metricRow: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16, marginBottom: 20 },
  summaryCard: { borderRadius: 18, padding: "22px 24px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: 8 },
  summaryLabel: { fontSize: 13, color: "#475569", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.08em" },
  summaryValue: { fontSize: 24, fontWeight: 800, color: "#0f172a" },
  card: { background: "#fff", borderRadius: 24, padding: 24, border: "1px solid #e2e8f0", boxShadow: "0 20px 50px rgba(15, 23, 42, 0.05)", marginBottom: 20 },
  cardHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18, flexWrap: "wrap" as const },
  cardTitle: { fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" },
  cardSubtitle: { fontSize: 13, color: "#64748b", margin: 0, maxWidth: 520 },
};
