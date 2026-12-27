// Privacidad de la URL: el Píxel de Meta envía la URL completa de la página (parámetro `dl`)
// en cada petición a facebook.com/tr, así que los datos personales NO pueden estar en ella.

const PERSONAL_PARAMS = ["utm_name", "nombre", "name", "telefono", "phone", "email"];
const PREFILL_KEY = "ctc_prefill_name";

/** Nombre guardado desde ?utm_name= (enlaces de ManyChat) para rellenar el paso 4. */
export function getStoredPrefillName(): string {
  try {
    return (window.sessionStorage.getItem(PREFILL_KEY) ?? "").slice(0, 80);
  } catch {
    return "";
  }
}

/**
 * Guarda `utm_name` en sessionStorage y elimina de la URL (history.replaceState) todos los
 * parámetros con datos personales. Es idempotente y no hace nada si la URL ya está limpia.
 * Conserva el resto de parámetros (utm_source, etc.), el hash y el history.state de Next.
 */
export function stripPersonalParamsFromUrl(): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    const found = PERSONAL_PARAMS.filter((k) => url.searchParams.has(k));
    if (found.length === 0) return;

    const name = url.searchParams.get("utm_name")?.trim();
    if (name) {
      try { window.sessionStorage.setItem(PREFILL_KEY, name.slice(0, 80)); } catch { /* sin storage */ }
    }
    found.forEach((k) => url.searchParams.delete(k));
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  } catch {
    /* nunca romper la página por esto */
  }
}
