import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

async function getAdminUser() {
  const cookieStore = await cookies();
  const userEmail = cookieStore.get("userEmail")?.value;
  if (!userEmail) return null;
  const user = await prisma.user.findUnique({ where: { email: userEmail } });
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

function monthLabel(date: Date) {
  return `${date.toLocaleString("default", { month: "short" })} ${String(date.getFullYear()).slice(-2)}`;
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 7, 1);

    const [events, bookings, notifications, totalUsers, totalOrganizers, totalAttendees, totalEvents, totalBookings, ongoingEvents, upcomingEvents] =
      await Promise.all([
        prisma.event.findMany({
          select: {
            id: true,
            name: true,
            venue: true,
            date: true,
            status: true,
            posterUrl: true,
            organizer: { select: { name: true } },
            ticketTypes: true,
          },
        }),
        prisma.booking.findMany({
          where: { createdAt: { gte: startDate } },
          include: {
            ticketType: { select: { name: true } },
            event: { select: { id: true, name: true, venue: true, status: true } },
          },
        }),
        prisma.notification.findMany({
          orderBy: { createdAt: "desc" },
          take: 6,
          include: {
            event: { select: { id: true, name: true } },
            booking: {
              include: {
                attendee: { select: { name: true, email: true } },
                ticketType: { select: { name: true } },
              },
            },
          },
        }),
        prisma.user.count(),
        prisma.user.count({ where: { role: "ORGANIZER" } }),
        prisma.user.count({ where: { role: "ATTENDEE" } }),
        prisma.event.count(),
        prisma.booking.count(),
        prisma.event.count({ where: { status: "ONGOING" } }),
        prisma.event.count({ where: { status: "UPCOMING" } }),
      ]);

    const totalTicketsSold = events.reduce((sum, event) => sum + event.ticketTypes.reduce((s, type) => s + type.sold, 0), 0);
    const totalRevenue = events.reduce((sum, event) => sum + event.ticketTypes.reduce((s, type) => s + type.sold * type.price, 0), 0);

    const monthRange: Date[] = [];
    for (let offset = 7; offset >= 0; offset -= 1) {
      monthRange.push(new Date(now.getFullYear(), now.getMonth() - offset, 1));
    }

    const monthlyMap = new Map<string, { revenue: number; tickets: number }>();
    const typeMap = new Map<string, Map<string, number>>();
    const typeNames = new Set<string>();

    monthRange.forEach((month) => {
      monthlyMap.set(monthKey(month), { revenue: 0, tickets: 0 });
      typeMap.set(monthKey(month), new Map());
    });

    const calendarSet = new Set<string>();
    const last30Days = new Date(now.getTime() - 1000 * 60 * 60 * 24 * 30);

    bookings.forEach((booking) => {
      const bookingDate = new Date(booking.createdAt);
      const key = monthKey(bookingDate);
      const monthRow = monthlyMap.get(key);
      if (monthRow) {
        monthRow.revenue += booking.totalPrice;
        monthRow.tickets += 1;
      }

      typeNames.add(booking.ticketType.name);
      const typeRow = typeMap.get(key);
      if (typeRow) {
        typeRow.set(booking.ticketType.name, (typeRow.get(booking.ticketType.name) ?? 0) + 1);
      }

      if (bookingDate >= last30Days) {
        calendarSet.add(bookingDate.toISOString().slice(0, 10));
      }
    });

    const revenueData = monthRange.map((month) => {
      const key = monthKey(month);
      const summary = monthlyMap.get(key) ?? { revenue: 0, tickets: 0 };
      return {
        month: monthLabel(month),
        revenue: Math.round(summary.revenue),
        tickets: summary.tickets,
      };
    });

    const ticketTypeNames = Array.from(typeNames);
    const salesByType = monthRange.map((month) => {
      const key = monthKey(month);
      const row = { month: monthLabel(month) } as Record<string, number | string>;
      const typeRow = typeMap.get(key);
      ticketTypeNames.forEach((typeName) => {
        row[typeName] = typeRow?.get(typeName) ?? 0;
      });
      return row;
    });

    const topEvents = events
      .map((event) => {
        const ticketsSold = event.ticketTypes.reduce((sum, type) => sum + type.sold, 0);
        const capacity = event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0);
        const revenue = event.ticketTypes.reduce((sum, type) => sum + type.sold * type.price, 0);
        return {
          id: event.id,
          name: event.name,
          venue: event.venue,
          date: event.date.toISOString(),
          status: event.status,
          posterUrl: event.posterUrl,
          organizerName: event.organizer.name,
          ticketsSold,
          capacity,
          revenue,
        };
      })
      .sort((a, b) => b.ticketsSold - a.ticketsSold)
      .slice(0, 4);

    const activityFeed = notifications.map((notification) => ({
      id: notification.id,
      message: notification.message,
      createdAt: notification.createdAt.toISOString(),
      type: notification.booking ? "booking" : notification.event ? "cancellation" : "alert",
      event: notification.event ? { id: notification.event.id, name: notification.event.name } : undefined,
    }));

    return NextResponse.json(
      {
        dashboard: {
          stats: {
            totalUsers,
            totalOrganizers,
            totalAttendees,
            totalEvents,
            totalBookings,
            totalTicketsSold,
            totalRevenue,
            ongoingEvents,
            upcomingEvents,
          },
          revenueData,
          ticketTypeNames,
          salesByType,
          topEvents,
          calendarHighlights: Array.from(calendarSet),
          activityFeed,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
