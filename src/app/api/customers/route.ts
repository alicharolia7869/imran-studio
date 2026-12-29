import { NextRequest, NextResponse } from "next/server";
import { listCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.customersView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const isActive = searchParams.get("isActive") === "true" ? true : searchParams.get("isActive") === "false" ? false : undefined;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    const result = await listCustomers({ search, isActive, page, limit });
    return NextResponse.json({ success: true, data: result.customers, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.customersCreate);
  if (guard instanceof NextResponse) return guard;

  try {
    const body = await request.json();

    // Server-side validation
    if (!body.full_name || !String(body.full_name).trim()) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Customer name is required" } },
        { status: 400 }
      );
    }
    if (!body.phone || !String(body.phone).trim()) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Customer phone number is required" } },
        { status: 400 }
      );
    }

    const customer = await createCustomer(body);
    return NextResponse.json({ success: true, data: customer }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}
