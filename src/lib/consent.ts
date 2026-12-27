"use client";

import { useEffect, useState } from "react";

// Consentimiento de cookies (LSSI art. 22.2 / guía AEPD). La decisión se guarda en localStorage
// con fecha y caduca a los 13 meses (hay que volver a preguntar).

export type ConsentValue = "granted" | "denied";

const KEY = "ctc_cookie_consent";
export const CONSENT_CHANGED = "ctc-consent-change";
export const CONSENT_OPEN = "ctc-consent-open";
const MAX_MONTHS = 13;

export function readConsent(): ConsentValue | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const { value, date } = JSON.parse(raw) as { value?: string; date?: string };
    if (value !== "granted" && value !== "denied") return null;
    const expires = new Date(date ?? "");
    if (isNaN(expires.getTime())) return null;
    expires.setMonth(expires.getMonth() + MAX_MONTHS);
    return Date.now() > expires.getTime() ? null : value;
  } catch {
    return null;
  }
}

export function saveConsent(value: ConsentValue): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ value, date: new Date().toISOString() }));
  } catch { /* sin storage: la decisión solo vale para esta carga */ }
  window.dispatchEvent(new Event(CONSENT_CHANGED));
}

/** Pide al banner que se abra para cambiar la decisión (enlace del pie / política). */
export function openConsentSettings(): void {
  window.dispatchEvent(new Event(CONSENT_OPEN));
}

// ¿Está activado el interruptor app_config.cookie_consent_enabled? (una sola petición por carga)
let enabledPromise: Promise<boolean> | null = null;
function fetchConsentEnabled(): Promise<boolean> {
  if (!enabledPromise) {
    enabledPromise = fetch("/api/consent-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => d?.enabled === true)
      // Si no se puede comprobar, es más seguro exigir consentimiento (no cargar el Píxel).
      .catch(() => true);
  }
  return enabledPromise;
}

/** enabled: null mientras se consulta. consent: decisión vigente o null si no hay / caducó. */
export function useConsent(): { enabled: boolean | null; consent: ConsentValue | null } {
  const [state, setState] = useState<{ enabled: boolean | null; consent: ConsentValue | null }>({
    enabled: null,
    consent: null,
  });

  useEffect(() => {
    let alive = true;
    const sync = () => alive && setState((s) => ({ ...s, consent: readConsent() }));
    fetchConsentEnabled().then((enabled) => alive && setState({ enabled, consent: readConsent() }));
    window.addEventListener(CONSENT_CHANGED, sync);
    window.addEventListener("storage", sync);
    return () => {
      alive = false;
      window.removeEventListener(CONSENT_CHANGED, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return state;
}
