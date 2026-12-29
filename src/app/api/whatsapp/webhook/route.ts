/**
 * WhatsApp Webhook Verification Endpoint
 * 
 * GET /api/whatsapp/webhook - Verify webhook subscription
 * POST /api/whatsapp/webhook - Receive webhook events
 */

import { NextRequest, NextResponse } from "next/server";
import { whatsappService } from "@/services/whatsapp.service";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (!mode || !token || !challenge) {
    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
  }

  const verifiedChallenge = await whatsappService.verifyWebhook(mode, token, challenge);

  if (verifiedChallenge) {
    return new NextResponse(verifiedChallenge, { status: 200 });
  }

  return NextResponse.json({ error: "Invalid verification token" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();

    await whatsappService.processWebhook(payload);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}