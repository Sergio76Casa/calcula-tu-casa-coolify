import { pbList } from "@/lib/pocketbase";

// Helpers de /api/lead extraídos de app/api/lead/route.ts (límite de 300 líneas por archivo).

export async function getDeliveryMode(): Promise<"manual" | "auto"> {
  try {
    const cfg = await pbList("app_config", `key = 'lead_delivery_mode'`);
    if (cfg.length > 0 && cfg[0].value === "auto") {
      return "auto";
    }
  } catch (err) {
    console.error("[getDeliveryMode Error]", err);
  }
  return "manual";
}

export async function extractOrLookupPostalCode(address: string): Promise<string> {
  const cpMatch = address.match(/\b\d{5}\b/);
  if (cpMatch) return cpMatch[0];

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1&addressdetails=1&countrycodes=es`;
    const res = await fetch(url, {
      headers: { "User-Agent": "CalculaTuCasa/1.2" },
      signal: AbortSignal.timeout(1800),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data[0]) {
        const postcode = data[0].address?.postcode;
        if (postcode && /^\d{5}$/.test(postcode)) return postcode;
        const dispMatch = data[0].display_name?.match(/\b\d{5}\b/);
        if (dispMatch) return dispMatch[0];
      }
    }
  } catch (err) {
    console.error("[Postal Code Lookup Error]", err);
  }
  return "";
}

export const SITUACION_OCUPADA: Record<string, string> = {
  no: "No, está libre",
  si: "Sí, ocupada o alquilada",
};
export const SITUACION_ANUNCIADA: Record<string, string> = {
  no: "Todavía no está a la venta",
  portales: "Ya anunciada en portales",
  inmobiliaria: "Ya está con una inmobiliaria",
};
export const SITUACION_MOTIVO: Record<string, string> = {
  cambio_casa: "Cambio de casa",
  herencia: "Herencia",
  economico: "Necesidad económica",
  cambio_ciudad: "Cambio de ciudad/trabajo",
  otro: "Otro",
};

export function pickAllowed(value: unknown, allowed: Record<string, string>): string {
  return typeof value === "string" && value in allowed ? value : "";
}

// Líneas legibles con la situación del inmueble (solo las que tengan dato)
export function situacionLines(lead: any): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  if (lead?.venta_ocupada && SITUACION_OCUPADA[lead.venta_ocupada]) {
    out.push({ label: "Ocupación", value: SITUACION_OCUPADA[lead.venta_ocupada] });
  }
  if (lead?.venta_anunciada && SITUACION_ANUNCIADA[lead.venta_anunciada]) {
    out.push({ label: "Estado de la venta", value: SITUACION_ANUNCIADA[lead.venta_anunciada] });
  }
  if (lead?.venta_motivo && SITUACION_MOTIVO[lead.venta_motivo]) {
    out.push({ label: "Motivo de venta", value: SITUACION_MOTIVO[lead.venta_motivo] });
  }
  return out;
}
