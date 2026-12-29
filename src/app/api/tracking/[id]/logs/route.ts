/**
 * Admin order tracking access activity log.
 *
 * GET /api/tracking/access/[id]/logs - View tracking activity for a grant (orders:view)
 */

import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";
import { getOrderTrackingAccessLogs } from "@/db/client";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const logs = await getOrderTrackingAccessLogs(id);
    return NextResponse.json({ success: true, data: logs });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } },
      { status: 500 }
    );
  }
}
