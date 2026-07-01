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

function formatDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function GET(req: Request) {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId");
    if (!eventId) return NextResponse.json({ error: "Missing eventId" }, { status: 400 });

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        organizer: { select: { name: true } },
        ticketTypes: true,
        bookings: {
          include: {
            ticketType: { select: { name: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    const dailyMap = new Map<string, { tickets: number; revenue: number }>();
    event.bookings.forEach((booking) => {
      const day = formatDay(new Date(booking.createdAt));
      const row = dailyMap.get(day) ?? { tickets: 0, revenue: 0 };
      row.tickets += 1;
      row.revenue += booking.totalPrice;
      dailyMap.set(day, row);
    });

    const dailySales = Array.from(dailyMap.entries()).map(([date, values]) => ({
      date,
      ...values,
    }));

    const ticketTypes = event.ticketTypes.map((type) => ({
      name: type.name,
      sold: type.sold,
      capacity: type.capacity,
      revenue: type.sold * type.price,
    }));

    return NextResponse.json(
      {
        event: {
          id: event.id,
          name: event.name,
          venue: event.venue,
          date: event.date.toISOString(),
          status: event.status,
          organizerName: event.organizer.name,
        },
        dailySales,
        ticketTypes,
        totals: {
          totalTickets: event.ticketTypes.reduce((sum, type) => sum + type.sold, 0),
          totalRevenue: event.ticketTypes.reduce((sum, type) => sum + type.sold * type.price, 0),
          totalCapacity: event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
