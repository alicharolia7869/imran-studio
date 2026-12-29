/**
 * Imran Studio - DELETE /api/auth/sessions/[id]
 *
 * Admin (or the session owner) revokes a session.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { isAdmin } from "@/lib/auth/roles";
import { sessionStore, revokeSession } from "@/lib/auth/sessions";
import { writeAuditLog } from "@/lib/auth/audit";

export const runtime = "nodejs";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id?: string }> },
) {
  const current = await getCurrentUser(request.headers);
  if (!current) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { id } = await params;
  const sessionId = String(id);
  const session = await sessionStore.get(sessionId);
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  const isSelf = session.userId === current.user.id;
  if (!isAdmin(current.user) && !isSelf) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await revokeSession(sessionId);
  await writeAuditLog({
    userId: current.user.id,
    action: "auth.session_revoked",
    entityType: "session",
    entityId: sessionId,
    metadata: { targetUserId: session.userId },
  });

  return NextResponse.json({ success: true });
}
