/**
 * Imran Studio - POST /api/auth/logout
 *
 * Revokes the current session and clears the session cookie.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { logoutService } from "@/lib/auth/auth-service";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { sessionId } = await request.json().catch(() => ({}));
  await logoutService({
    headers: request.headers,
    sessionId: sessionId ? String(sessionId) : undefined,
  });
  return NextResponse.json({ success: true });
}
