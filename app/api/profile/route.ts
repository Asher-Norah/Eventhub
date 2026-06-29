// app/api/profile/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

// GET /api/profile — get logged-in user profile with event stats
export async function GET() {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;
    if (!userEmail) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email: userEmail },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
        events: {
          select: { id: true, status: true },
        },
      },
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const totalEvents = user.events.length;
    const ongoingEvents = user.events.filter((e) => e.status === "ONGOING").length;
    const upcomingEvents = user.events.filter((e) => e.status === "UPCOMING").length;

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt,
          stats: { totalEvents, ongoingEvents, upcomingEvents },
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

// PATCH /api/profile — update name, email, password, avatarUrl
export async function PATCH(req: Request) {
  try {
    const cookieStore = await cookies();
    const userEmail = cookieStore.get("userEmail")?.value;
    if (!userEmail) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const { name, email, password, avatarUrl } = body;

    // Check email uniqueness if changing
    if (email && email !== user.email) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json({ error: "Email already in use" }, { status: 409 });
      }
    }

    const updateData: Record<string, string> = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, avatarUrl: true },
    });

    // Update email cookie if changed
    const response = NextResponse.json({ user: updated }, { status: 200 });
    if (email && email !== userEmail) {
      response.cookies.set("userEmail", email, {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24,
      });
    }

    return response;
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

