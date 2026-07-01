import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const email = cookieStore.get("userEmail")?.value;

    if (!email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const organizer = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true },
    });

    if (!organizer || organizer.role !== "ORGANIZER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const organizerId = organizer.id;

    const [totalEvents, ongoingEvents, upcomingEvents, unreadNotifications, events, notifications] =
      await Promise.all([
        prisma.event.count({
          where: { organizerId },
        }),
        prisma.event.count({
          where: {
            organizerId,
            date: {
              lte: new Date(),
            },
          },
        }),
        prisma.event.count({
          where: {
            organizerId,
            date: {
              gt: new Date(),
            },
          },
        }),
        prisma.notification.count({
          where: {
            organizerId,
            read: false,
          },
        }),
        prisma.event.findMany({
          where: { organizerId },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            description: true,
            venue: true,
            date: true,
            posterUrl: true,
            status: true,
          },
        }),
        prisma.notification.findMany({
          where: { organizerId },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            message: true,
            read: true,
            createdAt: true,
          },
        }),
      ]);

    return NextResponse.json({
      stats: {
        totalEvents,
        ongoingEvents,
        upcomingEvents,
        unreadNotifications,
      },
      events,
      notifications,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load dashboard" },
      { status: 500 }
    );
  }
}