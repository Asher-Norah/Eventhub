// app/api/admin/events/[id]/route.ts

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

// DELETE /api/admin/events/[id] — moderation delete, notifies the organizer it happened
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      // Clear notifications tied to bookings on this event before deleting those bookings
      const bookings = await tx.booking.findMany({ where: { eventId: id }, select: { id: true } });
      const bookingIds = bookings.map((b) => b.id);
      if (bookingIds.length > 0) {
        await tx.notification.deleteMany({ where: { bookingId: { in: bookingIds } } });
      }

      await tx.booking.deleteMany({ where: { eventId: id } });
      await tx.ticketType.deleteMany({ where: { eventId: id } });
      // Clear any other notifications still referencing this event (e.g. earlier booking/cancel notices)
      await tx.notification.deleteMany({ where: { eventId: id } });

      // Delete the event itself
      await tx.event.delete({ where: { id } });

      // Notify the organizer that an admin removed their event.
      // eventId is left null since the event no longer exists — the
      // event name is captured in the message text instead.
      await tx.notification.create({
        data: {
          message: `An admin removed your event "${event.name}" from the platform.`,
          organizerId: event.organizerId,
        },
      });
    });

    return NextResponse.json({ message: "Event removed by admin" }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}