/**
 * Imran Studio - GET /api/auth/sessions
 *
 * Admin-only: list active sessions.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { isAdmin } from "@/lib/auth/roles";
import { sessionStore } from "@/lib/auth/sessions";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const current = await getCurrentUser(request.headers);
  if (!current) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!isAdmin(current.user)) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const sessions = await sessionStore.list();
  // Never return token hashes to the client.
  const safe = sessions.map(({ tokenHash, ...s }) => s);
  return NextResponse.json({ success: true, sessions: safe });
}
