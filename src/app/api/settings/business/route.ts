import { NextRequest, NextResponse } from "next/server";
import { getBusinessSettings, updateBusinessSettings } from "@/db/client";
import { requirePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/types/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.settingsView);
  if (guard instanceof NextResponse) return guard;

  try {
    const settings = await getBusinessSettings();
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const guard = await requirePermission(request.headers, PERMISSIONS.settingsEdit);
  if (guard instanceof NextResponse) return guard;

  try {
    const body = await request.json();
    const settings = await updateBusinessSettings(body);
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: error instanceof Error ? error.message : "Unknown error" } }, { status: 400 });
  }
}
