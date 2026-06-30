// app/api/organizers/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// GET /api/organizers — list all organizers (for the filter dropdown)
export async function GET() {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;
    if (!userEmail) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const organizers = await prisma.user.findMany({
      where: { role: "ORGANIZER" },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        _count: { select: { events: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ organizers }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}