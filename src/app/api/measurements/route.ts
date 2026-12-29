import { NextRequest, NextResponse } from "next/server";
import { listMeasurements, createMeasurement } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.measurementsView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customerId") || undefined;
    const garmentType = searchParams.get("garmentType") || undefined;
    const search = searchParams.get("search") || undefined;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    const result = await listMeasurements({ customerId, garmentType, search, page, limit });
    return NextResponse.json({ success: true, data: result.measurements, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.measurementsCreate);
  if (guard instanceof NextResponse) return guard;

  try {
    const body = await request.json();
    const measurement = await createMeasurement(body);
    return NextResponse.json({ success: true, data: measurement }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}
