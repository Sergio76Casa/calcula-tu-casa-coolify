import { NextRequest, NextResponse } from "next/server";
import { pbList } from "@/lib/pocketbase";

export async function GET(req: NextRequest) {
  try {
    const cfg = await pbList("app_config", `key = 'social_proof_enabled'`);
    // Por defecto desactivado hasta que el administrador lo active desde /admin
    const enabled = cfg?.[0]?.value === "true";
    const wantMeta = req.nextUrl.searchParams.get("meta") === "1";

    if (!enabled) {
      return NextResponse.json(wantMeta ? { enabled: false, banners: [] } : []);
    }

    const banners = await pbList("social_proof_banners", "is_active = true");

    const formatted = banners.map((b: any) => {
      let postalCodes: string[] = [];
      if (Array.isArray(b.postal_codes)) {
        postalCodes = b.postal_codes;
      } else if (typeof b.postal_codes === "string") {
        try {
          postalCodes = JSON.parse(b.postal_codes);
        } catch {
          postalCodes = b.postal_codes.split(",").map((s: string) => s.trim());
        }
      }
      return {
        location_name: b.location_name,
        postal_codes: postalCodes,
      };
    });

    return NextResponse.json(wantMeta ? { enabled: true, banners: formatted } : formatted);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error interno";
    console.error("[api/banners]", msg);
    const wantMeta = req.nextUrl.searchParams.get("meta") === "1";
    return NextResponse.json(wantMeta ? { enabled: false, banners: [] } : []);
  }
}
