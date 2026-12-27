// Campaña (UTMs) y urgencia de venta: dos conceptos distintos que NUNCA deben mezclarse.
//  - Urgencia: solo sale de `venta_urgencia` (la elige el propietario en el modal de venta).
//  - Campaña: `utm_source / utm_medium / utm_campaign / utm_content`, solo informativa.

// Los enlaces antiguos de ManyChat metían la urgencia dentro de utm_campaign.
// Se traducen a los valores canónicos de `venta_urgencia` (los del modal de venta).
const LEGACY_CAMPAIGN_TO_URGENCY: Record<string, string> = {
  venta_1_3_meses: "menos_3_meses",
  venta_3_6_meses: "3_6_meses",
  solo_curiosidad: "solo_info",
};

/** Si `utm_campaign` es un valor de urgencia heredado de ManyChat, devuelve la urgencia canónica; si no, "". */
export function legacyUrgencyFromCampaign(campaign?: string | null): string {
  return (campaign && LEGACY_CAMPAIGN_TO_URGENCY[campaign.trim().toLowerCase()]) || "";
}

/** Urgencia efectiva de un lead: `venta_urgencia`, o (leads antiguos) la derivada de un utm_campaign heredado. */
export function effectiveUrgency(l: { venta_urgencia?: string | null; utm_campaign?: string | null }): string {
  return l.venta_urgencia || legacyUrgencyFromCampaign(l.utm_campaign);
}

/** ¿La urgencia implica ganas reales de vender pronto? (excluye "solo información") */
export function isUrgent(urgency: string): boolean {
  return urgency === "menos_3_meses" || urgency === "3_6_meses";
}

interface CampaignFields {
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
}

/**
 * "source / medium / campaign / content". Quita los vacíos del final y marca con "-" los huecos intermedios.
 * Devuelve "" si no hay ninguna UTM. Con `forMarkdown` elimina caracteres que rompen el Markdown de Telegram.
 */
export function formatCampaign(l: CampaignFields, forMarkdown = false): string {
  const parts = [l.utm_source, l.utm_medium, l.utm_campaign, l.utm_content].map((v) =>
    (v ?? "").toString().trim()
  );
  while (parts.length && !parts[parts.length - 1]) parts.pop();
  if (!parts.length) return "";
  return parts
    .map((p) => (p ? (forMarkdown ? p.replace(/[`*\[\]]/g, "") : p) : "-"))
    .join(" / ");
}
