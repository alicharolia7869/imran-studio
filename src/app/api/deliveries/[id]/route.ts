import { NextRequest, NextResponse } from "next/server";
import { getDelivery, updateDelivery, markDeliveryDelivered } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.deliveriesView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const delivery = await getDelivery(id);
    if (!delivery) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Delivery not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: delivery });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.deliveriesEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const delivery = await updateDelivery(id, body);
    if (!delivery) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Delivery not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: delivery });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}
