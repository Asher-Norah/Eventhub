// app/api/admin/stats/route.ts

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

// GET /api/admin/stats — platform-wide overview numbers
export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const [
      totalUsers,
      totalOrganizers,
      totalAttendees,
      totalEvents,
      totalBookings,
      ticketTypes,
      ongoingEvents,
      upcomingEvents,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "ORGANIZER" } }),
      prisma.user.count({ where: { role: "ATTENDEE" } }),
      prisma.event.count(),
      prisma.booking.count(),
      prisma.ticketType.findMany({ select: { sold: true, price: true } }),
      prisma.event.count({ where: { status: "ONGOING" } }),
      prisma.event.count({ where: { status: "UPCOMING" } }),
    ]);

    const totalTicketsSold = ticketTypes.reduce((s, t) => s + t.sold, 0);
    const totalRevenue = ticketTypes.reduce((s, t) => s + t.sold * t.price, 0);

    return NextResponse.json(
      {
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
      },
      { status: 200 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}