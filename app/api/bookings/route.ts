// app/api/bookings/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// GET /api/bookings — fetch all bookings for the logged-in attendee
export async function GET() {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;
    if (!userEmail) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const bookings = await prisma.booking.findMany({
      where: { attendeeId: user.id },
      include: {
        event: {
          include: {
            organizer: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
        ticketType: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ bookings }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

// POST /api/bookings — create a new booking (reserve/confirm, no payment)
export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;
    if (!userEmail) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json() as { eventId: string; ticketTypeId: string; quantity: number };
    const { eventId, ticketTypeId, quantity } = body;

    if (!eventId || !ticketTypeId || !quantity || quantity < 1) {
      return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
    }

    const ticketType = await prisma.ticketType.findUnique({
      where: { id: ticketTypeId },
      include: { event: true },
    });

    if (!ticketType || ticketType.eventId !== eventId) {
      return NextResponse.json({ error: "Ticket type not found" }, { status: 404 });
    }

    const remaining = ticketType.capacity - ticketType.sold;
    if (quantity > remaining) {
      return NextResponse.json(
        { error: `Only ${remaining} ticket(s) left for this type` },
        { status: 409 }
      );
    }

    const totalPrice = ticketType.price * quantity;

    // Create booking, bump sold count, and create organizer notification — atomically
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          quantity,
          totalPrice,
          attendeeId: user.id,
          eventId,
          ticketTypeId,
        },
      });

      await tx.ticketType.update({
        where: { id: ticketTypeId },
        data: { sold: { increment: quantity } },
      });

      const notification = await tx.notification.create({
        data: {
          message: `${user.name} booked ${quantity} ${ticketType.name} ticket(s) for ${ticketType.event.name}`,
          organizerId: ticketType.event.organizerId,
          eventId,
          bookingId: booking.id,
        },
      });

      return { booking, notification };
    });

    return NextResponse.json(
      { booking: result.booking, message: "Booking confirmed" },
      { status: 201 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}