// app/api/admin/users/[id]/route.ts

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

// PATCH /api/admin/users/[id] — change a user's role
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;
    const body = await req.json() as { role: "ADMIN" | "ORGANIZER" | "ATTENDEE" };

    if (!["ADMIN", "ORGANIZER", "ATTENDEE"].includes(body.role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    if (id === admin.id && body.role !== "ADMIN") {
      return NextResponse.json({ error: "You cannot demote yourself" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: body.role },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

// DELETE /api/admin/users/[id] — cascade delete a user and everything tied to them
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;

    if (id === admin.id) {
      return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      // If this user is an ORGANIZER, cascade through all their events first
      const organizedEvents = await tx.event.findMany({
        where: { organizerId: id },
        select: { id: true },
      });
      const eventIds = organizedEvents.map((e) => e.id);

      if (eventIds.length > 0) {
        await tx.notification.deleteMany({ where: { eventId: { in: eventIds } } });
        await tx.booking.deleteMany({ where: { eventId: { in: eventIds } } });
        await tx.ticketType.deleteMany({ where: { eventId: { in: eventIds } } });
        await tx.event.deleteMany({ where: { id: { in: eventIds } } });
      }

      // Any bookings this user made as an ATTENDEE elsewhere
      const ownBookings = await tx.booking.findMany({
        where: { attendeeId: id },
        select: { id: true, ticketTypeId: true, quantity: true },
      });
      for (const b of ownBookings) {
        await tx.notification.deleteMany({ where: { bookingId: b.id } });
        await tx.ticketType.update({
          where: { id: b.ticketTypeId },
          data: { sold: { decrement: b.quantity } },
        });
      }
      await tx.booking.deleteMany({ where: { attendeeId: id } });

      // Any notifications addressed to this user as an organizer (already cleared above via eventIds,
      // but also clear any standalone ones e.g. cancellation notices on now-deleted events)
      await tx.notification.deleteMany({ where: { organizerId: id } });

      // Finally, the user record itself
      await tx.user.delete({ where: { id } });
    });

    return NextResponse.json({ message: "User and all related data deleted" }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}