// app/api/admin/create-event/route.ts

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

// POST /api/admin/create-event — admin creates an event on behalf of a chosen organizer
export async function POST(req: Request) {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json() as {
      organizerId: string;
      name: string;
      description: string;
      venue: string;
      date: string;
      posterUrl?: string;
      ticketTypes: { name: string; price: number; capacity: number }[];
    };

    const { organizerId, name, description, venue, date, posterUrl, ticketTypes } = body;

    if (!organizerId || !name || !description || !venue || !date || !ticketTypes?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const organizer = await prisma.user.findUnique({ where: { id: organizerId } });
    if (!organizer || organizer.role !== "ORGANIZER") {
      return NextResponse.json({ error: "Selected user is not an organizer" }, { status: 400 });
    }

    const eventDate = new Date(date);
    const now = new Date();
    const status =
      eventDate < now ? "PAST" as const
      : eventDate.toDateString() === now.toDateString() ? "ONGOING" as const
      : "UPCOMING" as const;

    const event = await prisma.event.create({
      data: {
        name,
        description,
        venue,
        date: eventDate,
        posterUrl: posterUrl ?? null,
        status,
        organizerId,
        ticketTypes: {
          create: ticketTypes.map((t) => ({
            name: t.name,
            price: Number(t.price),
            capacity: Number(t.capacity),
          })),
        },
      },
      include: { ticketTypes: true },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}