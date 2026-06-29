// app/api/events/[id]/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

async function getOrganizerUser() {
  const cookieStore = await cookies();
  const userEmail = cookieStore.get("userEmail")?.value;
  if (!userEmail) return null;
  const user = await prisma.user.findUnique({ where: { email: userEmail } });
  if (!user || user.role !== "ORGANIZER") return null;
  return user;
}

// GET /api/events/[id] — fetch single event with full stats
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getOrganizerUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        ticketTypes: true,
        bookings: {
          include: { attendee: true, ticketType: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!event || event.organizerId !== user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ event }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

// PATCH /api/events/[id] — update event details
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getOrganizerUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const { name, description, venue, date, posterUrl } = body;

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing || existing.organizerId !== user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const eventDate = date ? new Date(date) : existing.date;
    const now = new Date();
    const status =
      eventDate < now
        ? "PAST"
        : eventDate.toDateString() === now.toDateString()
        ? "ONGOING"
        : "UPCOMING";

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description && { description }),
        ...(venue && { venue }),
        ...(date && { date: eventDate, status }),
        ...(posterUrl !== undefined && { posterUrl }),
      },
      include: { ticketTypes: true },
    });

    return NextResponse.json({ event: updated }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

// DELETE /api/events/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getOrganizerUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing || existing.organizerId !== user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.notification.deleteMany({ where: { eventId: id } });
    await prisma.booking.deleteMany({ where: { eventId: id } });
    await prisma.ticketType.deleteMany({ where: { eventId: id } });
    await prisma.event.delete({ where: { id } });

    return NextResponse.json({ message: "Event deleted" }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}