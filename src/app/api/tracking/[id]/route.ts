/**
 * Admin order tracking access detail & revocation.
 *
 * GET    /api/tracking/access/[id]   - Get a tracking access grant (orders:view)
 * DELETE /api/tracking/access/[id]   - Revoke tracking access (orders:edit)
 */

import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";
import { getOrderTrackingAccess, revokeOrderTrackingAccess } from "@/db/client";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const access = await getOrderTrackingAccess(id);
    if (!access) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Tracking access not found" } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: access });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const revoked = await revokeOrderTrackingAccess(id);
    if (!revoked) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Tracking access not found" } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: { message: "Tracking access revoked" } });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } },
      { status: 500 }
    );
  }
}
