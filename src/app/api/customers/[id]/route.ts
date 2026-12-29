import { NextRequest, NextResponse } from "next/server";
import { getCustomer, updateCustomer, deleteCustomer } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.customersView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const customer = await getCustomer(id);
    if (!customer) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Customer not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: customer });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.customersEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const customer = await updateCustomer(id, body);
    if (!customer) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Customer not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: customer });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.customersDelete);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const customer = await deleteCustomer(id);
    if (!customer) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Customer not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { message: "Customer archived successfully" } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}
