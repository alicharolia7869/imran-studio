/**
 * WhatsApp Notification Logs API
 * 
 * GET /api/whatsapp/logs - List notification logs with filters
 * DELETE /api/whatsapp/logs - Clear all logs
 */

import { NextRequest, NextResponse } from "next/server";
import { whatsappService } from "@/services/whatsapp.service";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { hasPermission } from "@/lib/auth/roles";
import { PERMISSIONS } from "@/types/auth";

export async function GET(request: NextRequest) {
  const currentUser = await getCurrentUser(request.headers);
  if (!currentUser || !hasPermission(currentUser.user, PERMISSIONS.settingsView)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const customerId = searchParams.get("customerId") || undefined;
  const orderId = searchParams.get("orderId") || undefined;
  const status = searchParams.get("status") as any || undefined;
  const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : undefined;

  const logs = whatsappService.getLogs({
    customerId,
    orderId,
    status,
    limit,
  });

  return NextResponse.json({ logs });
}

export async function DELETE(request: NextRequest) {
  const currentUser = await getCurrentUser(request.headers);
  if (!currentUser || !hasPermission(currentUser.user, PERMISSIONS.settingsEdit)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await whatsappService.clearLogs();
  return NextResponse.json({ success: true });
}