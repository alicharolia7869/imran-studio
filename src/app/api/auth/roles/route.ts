/**
 * Imran Studio - GET /api/auth/roles
 *
 * Lists available roles and their permissions. Authenticated users may read
 * roles; role mutation is reserved for admin via user management.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { listRoles } from "@/lib/auth/roles";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const current = await getCurrentUser(request.headers);
  if (!current) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const roles = await listRoles();
  return NextResponse.json({ success: true, roles });
}
