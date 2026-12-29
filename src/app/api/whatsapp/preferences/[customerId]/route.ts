/**
 * Customer WhatsApp Preferences API
 * 
 * GET /api/whatsapp/preferences/[customerId] - Get customer preferences
 * POST /api/whatsapp/preferences/[customerId] - Update customer preferences
 */

import { NextRequest, NextResponse } from "next/server";
import { whatsappService } from "@/services/whatsapp.service";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { hasPermission } from "@/lib/auth/roles";
import { PERMISSIONS } from "@/types/auth";

export async function GET(request: NextRequest, context: { params: Promise<{ customerId: string }> }) {
  const currentUser = await getCurrentUser(request.headers);
  if (!currentUser || !hasPermission(currentUser.user, PERMISSIONS.customersView)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { customerId } = await context.params;
  const preferences = whatsappService.getCustomerPreferences(customerId);

  return NextResponse.json({ preferences: preferences || null });
}

export async function POST(request: NextRequest, context: { params: Promise<{ customerId: string }> }) {
  const currentUser = await getCurrentUser(request.headers);
  if (!currentUser || !hasPermission(currentUser.user, PERMISSIONS.customersEdit)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { customerId } = await context.params;
  const body = await request.json();

  const preferences = await whatsappService.updateCustomerPreferences(customerId, body);

  return NextResponse.json({ preferences });
}