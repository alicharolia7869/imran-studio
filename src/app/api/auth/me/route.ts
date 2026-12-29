/**
 * Imran Studio - GET /api/auth/me
 *
 * Returns the currently authenticated user (from the session cookie) or 401.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/auth-service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const current = await getCurrentUser(request.headers);
  if (!current) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  return NextResponse.json({ success: true, user: current.user });
}
