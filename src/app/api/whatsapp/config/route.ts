/**
 * WhatsApp Configuration API
 * 
 * GET /api/whatsapp/config - Get current configuration (without token)
 * POST /api/whatsapp/config - Save configuration
 * POST /api/whatsapp/config/test - Test connection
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

  const config = whatsappService.getConfig();
  if (!config) {
    return NextResponse.json({ config: null });
  }

  const { accessToken, ...safeConfig } = config;
  return NextResponse.json({
    config: {
      ...safeConfig,
      hasToken: !!accessToken,
    },
  });
}

export async function POST(request: NextRequest) {
  const currentUser = await getCurrentUser(request.headers);
  if (!currentUser || !hasPermission(currentUser.user, PERMISSIONS.settingsEdit)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { phoneNumberId, businessAccountId, accessToken, webhookVerifyToken, apiVersion, baseUrl, enabled } = body;

  if (!phoneNumberId || !accessToken || !webhookVerifyToken) {
    return NextResponse.json({ error: "Missing required configuration fields" }, { status: 400 });
  }

  const config = {
    phoneNumberId: String(phoneNumberId),
    businessAccountId: String(businessAccountId || ""),
    accessToken: String(accessToken),
    webhookVerifyToken: String(webhookVerifyToken),
    apiVersion: String(apiVersion || "v18.0"),
    baseUrl: String(baseUrl || "https://graph.facebook.com"),
    enabled: Boolean(enabled),
  };

  await whatsappService.saveConfig(config);

  return NextResponse.json({ success: true });
}