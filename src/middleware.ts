/**
 * Imran Studio - Next.js middleware (auth & route protection).
 *
 * Runs on the Edge Runtime. It only verifies the JWT signature/expiry (jose
 * works on Edge) — it does not touch the file store. Rigorous session
 * validation (revocation, expiry, ownership) happens in the Node.js API route
 * handlers.
 *
 * Public paths: /login, /api/auth/*, / (landing), /_next/*, /api/_next/*.
 * All other paths require a valid session cookie.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAccessToken } from "./lib/auth/jwt";

const PUBLIC_PATH_PREFIXES = [
  "/login",
  "/api/auth",
  "/api/tracking/verify",
  "/track",
  "/_next",
  "/api/_next",
  "/favicon.ico",
];

const PROTECTED_PATH_PREFIXES = [
  "/dashboard",
  "/customers",
  "/measurements",
  "/orders",
  "/tracking",
  "/deliveries",
  "/payments",
  "/reports",
  "/settings",
];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(p));
}

function isProtected(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(p));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublic(pathname)) return NextResponse.next();

  const token = request.cookies.get("imran_studio_session")?.value;

  if (!token) {
    if (isProtected(pathname)) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  // Verify JWT signature + expiry (Edge-safe).
  const payload = await verifyAccessToken(token);
  if (!payload) {
    // Invalid/expired token -> clear cookie and redirect to login.
    if (isProtected(pathname)) {
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.set("imran_studio_session", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        expires: new Date(0),
      });
      return response;
    }
    const response = NextResponse.next();
    response.cookies.set("imran_studio_session", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      expires: new Date(0),
    });
    return response;
  }

  // Valid session. If on login page, redirect to dashboard.
  if (pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
