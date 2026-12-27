import { NextResponse } from "next/server";
import { pbList } from "@/lib/pocketbase";

export const dynamic = "force-dynamic";

// Indica si el banner de cookies está activo (app_config.cookie_consent_enabled). Por defecto: false.
export async function GET() {
  try {
    const cfg = await pbList("app_config", `key = 'cookie_consent_enabled'`);
    const enabled = cfg?.[0]?.value === "true";
    return NextResponse.json({ enabled }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[api/consent-config]", err instanceof Error ? err.message : err);
    // El cliente interpreta el error como "exigir consentimiento" (más seguro).
    return NextResponse.json({ error: true }, { status: 500 });
  }
}
