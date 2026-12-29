/**
 * Public customer order tracking verification.
 *
 * GET /api/tracking/verify/[token]
 *
 * Verifies a customer tracking token and returns a customer-safe view of the
 * linked order. Access is rate-limited per IP. Tokens are unpredictable
 * (crypto.randomUUID) and are scoped to a single order. Expired or revoked
 * tokens are rejected. No internal database IDs are used as credentials.
 */

import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/auth/rate-limit";
import {
  getOrderTrackingAccessByToken,
  recordOrderTrackingAccess,
  getOrder,
  getCustomer,
} from "@/db/client";
import { getOrderStatusConfig } from "@/lib/utils";
import type { CustomerOrderView } from "@/types";

export const runtime = "nodejs";

function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}

function statusLabel(status: string): string {
  return getOrderStatusConfig(status).label;
}

function asIso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return new Date(value as Date | string).toISOString();
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = getClientIp(request.headers);
  const userAgent = request.headers.get("user-agent") || undefined;

  // Rate limit verification attempts per IP to prevent token enumeration.
  const limit = rateLimit({ key: `track:verify:${ip}`, maxRequests: 15, windowMs: 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED", message: "Too many verification attempts. Please try again later." } },
      { status: 429 }
    );
  }

  if (!token || typeof token !== "string") {
    await recordOrderTrackingAccess({
      trackingAccessId: "",
      orderId: "",
      customerId: "",
      ip,
      userAgent,
      success: false,
    });
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "Invalid tracking reference." } },
      { status: 400 }
    );
  }

  const access = await getOrderTrackingAccessByToken(token);
  if (!access) {
    await recordOrderTrackingAccess({
      trackingAccessId: "",
      orderId: "",
      customerId: "",
      ip,
      userAgent,
      success: false,
    });
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Invalid tracking reference." } },
      { status: 404 }
    );
  }

  const now = new Date();
  const revoked = Boolean(access.revoked_at);
  const expired = new Date(access.expires_at) <= now;

  if (revoked || expired) {
    await recordOrderTrackingAccess({
      trackingAccessId: access.id,
      orderId: access.order_id,
      customerId: access.customer_id,
      ip,
      userAgent,
      success: false,
    });
    const reason = revoked ? "This tracking link has been revoked." : "This tracking link has expired.";
    return NextResponse.json(
      { success: false, error: { code: revoked ? "REVOKED" : "EXPIRED", message: reason } },
      { status: 403 }
    );
  }

  const order = await getOrder(access.order_id);
  if (!order) {
    await recordOrderTrackingAccess({
      trackingAccessId: access.id,
      orderId: access.order_id,
      customerId: access.customer_id,
      ip,
      userAgent,
      success: false,
    });
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Order not found." } },
      { status: 404 }
    );
  }

  // Authorization: the token must be scoped to the order's customer.
  if (order.customer_id !== access.customer_id) {
    await recordOrderTrackingAccess({
      trackingAccessId: access.id,
      orderId: access.order_id,
      customerId: access.customer_id,
      ip,
      userAgent,
      success: false,
    });
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Tracking link is not authorized for this order." } },
      { status: 403 }
    );
  }

  const customer = await getCustomer(access.customer_id);

  // Record successful access.
  await recordOrderTrackingAccess({
    trackingAccessId: access.id,
    orderId: access.order_id,
    customerId: access.customer_id,
    ip,
    userAgent,
    success: true,
  });

  const quantity = (order.items || []).reduce((sum, item) => sum + Number(item.quantity || 1), 0) || 1;
  const measurementConfirmed = Boolean(order.measurement_id);

  const delivery = (order.deliveries || []).length > 0
    ? {
        expectedDelivery: asIso(order.deliveries[0].expected_delivery) ?? "",
        actualDelivery: asIso(order.deliveries[0].actual_delivery),
        status: order.deliveries[0].status,
        deliveryAddress: order.deliveries[0].delivery_address ?? null,
        notes: order.deliveries[0].notes ?? null,
      }
    : null;

  const view: CustomerOrderView = {
    orderNumber: order.order_number,
    customerName: customer?.full_name || "Unknown customer",
    customerPhone: customer?.phone ?? null,
    garmentType: order.garment_type,
    quantity,
    status: order.status,
    statusLabel: statusLabel(order.status),
    createdAt: asIso(order.created_at) ?? "",
    expectedDelivery: asIso(order.expected_delivery) ?? "",
    actualDelivery: asIso(order.actual_delivery),
    totalAmount: Number(order.total_amount ?? 0),
    totalPaid: Number(order.total_paid ?? 0),
    outstanding: Number(order.outstanding ?? 0),
    paymentStatus: (order.payment_status ?? "unpaid") as
      | "unpaid"
      | "partial"
      | "paid"
      | "refunded",
    depositAmount: Number(order.deposit_amount ?? 0),
    notes: order.notes ?? null,
    measurementConfirmed,
    items: (order.items || []).map((item) => ({
      garmentType: item.garment_type,
      quantity: Number(item.quantity ?? 1),
      unitPrice: Number(item.unit_price ?? 0),
      notes: item.notes ?? null,
    })),
    delivery,
    statusHistory: (order.status_history || []).map((h) => ({
      previousStatus: h.previous_status ?? null,
      newStatus: h.new_status,
      changedAt: asIso(h.changed_at) ?? "",
      reason: h.reason ?? null,
    })),
  };

  return NextResponse.json({ success: true, data: view });
}
