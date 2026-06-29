import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const role = request.cookies.get("userRole")?.value;
  const { pathname } = request.nextUrl;

  const isDashboardRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/organizer") ||
    pathname.startsWith("/attendee");

  if (!isDashboardRoute) {
    return NextResponse.next();
  }

  if (!role) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
if (pathname.startsWith("/admin") && role !== "ADMIN") {
  return NextResponse.redirect(new URL("/unauthorized", request.url));
}

if (pathname.startsWith("/organizer") && role !== "ORGANIZER") {
  return NextResponse.redirect(new URL("/unauthorized", request.url));
}

if (pathname.startsWith("/attendee") && role !== "ATTENDEE") {
  return NextResponse.redirect(new URL("/unauthorized", request.url));
}

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/organizer/:path*", "/attendee/:path*"],
};