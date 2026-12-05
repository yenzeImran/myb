import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const hasRealSession = !!getSessionCookie(req);
  const hasGuestSession = !!req.cookies.get("guest_session")?.value;

  const isAppRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/settings");

  // Protect app routes: require either a real session or a guest session
  if (isAppRoute && !hasRealSession && !hasGuestSession) {
    const url = new URL("/api/guest/init", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/settings/:path*"],
};