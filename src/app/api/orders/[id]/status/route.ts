import { NextRequest, NextResponse } from "next/server";
import { updateOrderStatus } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { status, reason, changedBy } = body;
    if (!status) {
      return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Status is required" } }, { status: 400 });
    }
    const order = await updateOrderStatus(id, status, changedBy, reason);
    if (!order) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Order not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}
