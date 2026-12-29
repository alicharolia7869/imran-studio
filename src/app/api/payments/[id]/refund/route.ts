import { NextRequest, NextResponse } from "next/server";
import { refundPayment } from "@/db/client";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const payment = await refundPayment(id);
    if (!payment) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Payment not found or already refunded" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: payment });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}
