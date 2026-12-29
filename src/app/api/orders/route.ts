import { NextRequest, NextResponse } from "next/server";
import { listOrders, createOrder } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { searchParams } = new URL(request.url);
    const filters = {
      customerId: searchParams.get("customerId") || undefined,
      status: searchParams.get("status") || undefined,
      garmentType: searchParams.get("garmentType") || undefined,
      search: searchParams.get("search") || undefined,
      overdueOnly: searchParams.get("overdueOnly") === "true",
      dateFrom: searchParams.get("dateFrom") ? new Date(searchParams.get("dateFrom")!) : undefined,
      dateTo: searchParams.get("dateTo") ? new Date(searchParams.get("dateTo")!) : undefined,
      page: parseInt(searchParams.get("page") || "1"),
      limit: parseInt(searchParams.get("limit") || "10"),
      sortBy: searchParams.get("sortBy") || "created_at",
      sortDir: (searchParams.get("sortDir") as "asc" | "desc") || "desc",
    };

    const result = await listOrders(filters);
    return NextResponse.json({ success: true, data: result.orders, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersCreate);
  if (guard instanceof NextResponse) return guard;

  try {
    const body = await request.json();
    const order = await createOrder(body);
    return NextResponse.json({ success: true, data: order }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}
