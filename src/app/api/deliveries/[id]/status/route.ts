import { NextRequest, NextResponse } from "next/server";
import { markDeliveryDelivered } from "@/db/client";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { deliveredAt } = body;
    const delivery = await markDeliveryDelivered(id, deliveredAt ? new Date(deliveredAt) : undefined);
    if (!delivery) {
      return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Delivery not found" } }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: delivery });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}
