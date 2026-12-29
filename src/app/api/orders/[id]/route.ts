import { NextRequest, NextResponse } from "next/server";
import { getOrder, updateOrder, deleteOrder } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const order = await getOrder(id);
    if (!order) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Order not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const order = await updateOrder(id, body);
    if (!order) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Order not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersDelete);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const order = await deleteOrder(id);
    if (!order) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Order not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { message: "Order deleted successfully" } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}
