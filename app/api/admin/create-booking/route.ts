// app/api/admin/create-booking/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

async function getAdminUser() {
  const cookieStore = await cookies();
  const userEmail = cookieStore.get("userEmail")?.value;
  if (!userEmail) return null;
  const user = await prisma.user.findUnique({ where: { email: userEmail } });
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

// POST /api/admin/create-booking — admin books a ticket on behalf of a chosen attendee
export async function POST(req: Request) {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json() as {
      attendeeId: string;
      eventId: string;
      ticketTypeId: string;
      quantity: number;
    };
    const { attendeeId, eventId, ticketTypeId, quantity } = body;

    if (!attendeeId || !eventId || !ticketTypeId || !quantity || quantity < 1) {
      return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
    }

    const attendee = await prisma.user.findUnique({ where: { id: attendeeId } });
    if (!attendee) return NextResponse.json({ error: "Attendee not found" }, { status: 404 });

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

    const result = await prisma.$transaction(async (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => {
      const booking = await tx.booking.create({
        data: { quantity, totalPrice, attendeeId, eventId, ticketTypeId },
      });

      await tx.ticketType.update({
        where: { id: ticketTypeId },
        data: { sold: { increment: quantity } },
      });

      // Notify the organizer — same as a normal booking, message just clarifies admin involvement
      await tx.notification.create({
        data: {
          message: `An admin booked ${quantity} ${ticketType.name} ticket(s) on behalf of ${attendee.name} for ${ticketType.event.name}`,
          organizerId: ticketType.event.organizerId,
          eventId,
          bookingId: booking.id,
        },
      });

      return booking;
    });

    return NextResponse.json({ booking: result, message: "Booking created" }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}