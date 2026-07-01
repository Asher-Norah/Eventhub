// app/api/admin/events/route.ts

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

// GET /api/admin/events?search=xxx&status=ONGOING
export async function GET(req: Request) {
  try {
    const admin = await getAdminUser();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;

    const events = await prisma.event.findMany({
      where: {
        ...(status && status !== "ALL" && { status: status as "UPCOMING" | "ONGOING" | "PAST" }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { venue: { contains: search, mode: "insensitive" } },
          ],
        }),
      },
      include: {
        organizer: { select: { id: true, name: true, avatarUrl: true, email: true } },
        ticketTypes: true,
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({ events }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}