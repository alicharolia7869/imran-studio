/**
 * Admin order tracking access management.
 *
 * GET    /api/tracking/access        - List tracking access grants (orders:view)
 * POST   /api/tracking/access        - Generate customer tracking access (orders:edit)
 */

import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";
import {
  createOrderTrackingAccess,
  listOrderTrackingAccess,
} from "@/db/client";

export const runtime = "nodejs";

function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}

export async function GET(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersView);
  if (guard instanceof NextResponse) return guard;

  try {
    const { searchParams } = new URL(request.url);
    const filters = {
      orderId: searchParams.get("orderId") || undefined,
      customerId: searchParams.get("customerId") || undefined,
      page: parseInt(searchParams.get("page") || "1"),
      limit: parseInt(searchParams.get("limit") || "20"),
    };
    const result = await listOrderTrackingAccess(filters);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.ordersEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const body = await request.json();
    const { orderId, customerId, expiresInDays } = body;

    if (!orderId || !customerId) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Order and customer are required" } },
        { status: 400 }
      );
    }

    const access = await createOrderTrackingAccess({
      orderId,
      customerId,
      expiresInDays: expiresInDays ? parseInt(expiresInDays, 10) : undefined,
      ip: getClientIp(request.headers),
    });

    return NextResponse.json({ success: true, data: access }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } },
      { status: 400 }
    );
  }
}
