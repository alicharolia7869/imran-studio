import { NextRequest, NextResponse } from "next/server";
import { getMeasurement, updateMeasurement, deleteMeasurement } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.measurementsView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const measurement = await getMeasurement(id);
    if (!measurement) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Measurement not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: measurement });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.measurementsEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const measurement = await updateMeasurement(id, body);
    if (!measurement) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Measurement not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: measurement });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.measurementsDelete);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const measurement = await deleteMeasurement(id);
    if (!measurement) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Measurement not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { message: "Measurement deleted successfully" } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}
