// app/api/bookings/[id]/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// DELETE /api/bookings/[id] — cancel a booking (attendee-owned only)
// Notifies the organizer that the booking was cancelled.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;
    if (!userEmail) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const { id } = await params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        event: { select: { id: true, name: true, organizerId: true } },
        ticketType: { select: { id: true, name: true } },
      },
    });

    if (!booking || booking.attendeeId !== user.id) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Remove the original "booked" notification tied to this booking
      //    (its bookingId FK would otherwise point at a row we're about to delete)
      await tx.notification.deleteMany({ where: { bookingId: id } });

      // 2. Release the reserved capacity back to the ticket type
      await tx.ticketType.update({
        where: { id: booking.ticketTypeId },
        data: { sold: { decrement: booking.quantity } },
      });

      // 3. Delete the booking itself
      await tx.booking.delete({ where: { id } });

      // 4. Create a standalone cancellation notification for the organizer.
      //    bookingId is left null since the booking no longer exists.
      await tx.notification.create({
        data: {
          message: `${user.name} cancelled ${booking.quantity} ${booking.ticketType.name} ticket(s) for ${booking.event.name}`,
          organizerId: booking.event.organizerId,
          eventId: booking.event.id,
        },
      });
    });

    return NextResponse.json({ message: "Booking cancelled" }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}