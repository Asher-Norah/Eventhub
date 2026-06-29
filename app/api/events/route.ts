// app/api/events/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// GET /api/events — fetch all events for the logged-in organizer
export async function GET() {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;

    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: userEmail } });

    if (!user || user.role !== "ORGANIZER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const events = await prisma.event.findMany({
      where: { organizerId: user.id },
      include: {
        ticketTypes: true,
        bookings: {
          include: { ticketType: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json({ events }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

// POST /api/events — create a new event
export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;

    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: userEmail } });

    if (!user || user.role !== "ORGANIZER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { name, description, venue, date, posterUrl, ticketTypes } = body;

    if (!name || !description || !venue || !date || !ticketTypes?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const eventDate = new Date(date);
    const now = new Date();
    const status =
      eventDate < now
        ? "PAST"
        : eventDate.toDateString() === now.toDateString()
        ? "ONGOING"
        : "UPCOMING";

    const event = await prisma.event.create({
      data: {
        name,
        description,
        venue,
        date: eventDate,
        posterUrl: posterUrl || null,
        status,
        organizerId: user.id,
        ticketTypes: {
          create: ticketTypes.map((t: { name: string; price: number; capacity: number }) => ({
            name: t.name,
            price: Number(t.price),
            capacity: Number(t.capacity),
          })),
        },
      },
      include: { ticketTypes: true },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}