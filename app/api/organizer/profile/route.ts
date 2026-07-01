import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const organizerId = "CURRENT_ORGANIZER_ID";

    const [user, totalEvents, ongoingEvents, upcomingEvents] = await Promise.all([
      prisma.user.findUnique({
        where: { id: organizerId },
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          role: true,
        },
      }),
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
    ]);

    return NextResponse.json({
      user,
      stats: {
        totalEvents,
        ongoingEvents,
        upcomingEvents,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const organizerId = "CURRENT_ORGANIZER_ID";
    const body = await req.json();

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const avatarUrl = String(body.avatarUrl || body.profileImage || "").trim();

    const user = await prisma.user.update({
      where: { id: organizerId },
      data: {
        name,
        email,
        avatarUrl: avatarUrl || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
      },
    });

    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}