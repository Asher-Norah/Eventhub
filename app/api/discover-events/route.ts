// app/api/discover-events/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// GET /api/discover-events?organizerId=xxx&search=xxx
// Returns all events (any organizer) for attendees to browse.
export async function GET(req: Request) {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;
    if (!userEmail) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const organizerId = searchParams.get("organizerId") || undefined;
    const search = searchParams.get("search") || undefined;
    const eventId = searchParams.get("eventId") || undefined;

    const events = await prisma.event.findMany({
      where: {
        ...(eventId && { id: eventId }),
        ...(organizerId && { organizerId }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { venue: { contains: search, mode: "insensitive" } },
          ],
        }),
      },
      include: {
        organizer: {
          select: { id: true, name: true, avatarUrl: true },
        },
        ticketTypes: true,
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json({ events }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}