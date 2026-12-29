import { NextRequest, NextResponse } from "next/server";
import { listDeliveries, createDelivery } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.deliveriesView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { searchParams } = new URL(request.url);
    const filters = {
      status: searchParams.get("status") || undefined,
      orderId: searchParams.get("orderId") || undefined,
      page: parseInt(searchParams.get("page") || "1"),
      limit: parseInt(searchParams.get("limit") || "10"),
    };
    const result = await listDeliveries(filters);
    return NextResponse.json({ success: true, data: result.deliveries, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.deliveriesCreate);
  if (guard instanceof NextResponse) return guard;

  try {
    const body = await request.json();
    const delivery = await createDelivery(body);
    return NextResponse.json({ success: true, data: delivery }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}
