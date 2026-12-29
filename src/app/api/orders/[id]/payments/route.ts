import { NextRequest, NextResponse } from "next/server";
import { createPayment, listPayments, getOrder, getCustomer } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.paymentsView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const result = await listPayments({ orderId: id });
    return NextResponse.json({ success: true, data: result.payments, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission(request.headers, PERMISSIONS.paymentsCreate);
  if (guard instanceof NextResponse) return guard;

  try {
    const { id } = await context.params;
    const body = await request.json();

    // Never trust client-supplied financial ownership data. Derive order and
    // customer information server-side from the order record.
    const order = await getOrder(id);
    if (!order) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Order not found" } }, { status: 404 });
    }

    const customer = await getCustomer(order.customer_id);
    const customerName = customer?.full_name || "Unknown Customer";
    const customerPhone = customer?.phone || null;

    const payment = await createPayment({
      order_id: id,
      order_number: order.order_number,
      customer_name: customerName,
      customer_phone: customerPhone,
      amount: body.amount,
      method: body.method,
      payment_type: body.paymentType,
      paid_at: body.paidAt ? new Date(body.paidAt) : new Date(),
      transaction_reference: body.transactionReference,
      notes: body.notes,
    });

    return NextResponse.json({ success: true, data: payment }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}
