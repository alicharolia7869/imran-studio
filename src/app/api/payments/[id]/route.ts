import { NextRequest, NextResponse } from "next/server";
import { getPayment } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.paymentsView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const payment = await getPayment(id);
    if (!payment) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Payment not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: payment });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}
