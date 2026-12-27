"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useConsent } from "@/lib/consent";
import { stripPersonalParamsFromUrl } from "@/lib/urlPrivacy";

// Eventos estándar de Meta (track). Cualquier otro nombre va por trackCustom.
const STANDARD_EVENTS = new Set([
  "PageView", "ViewContent", "Lead", "Contact", "CompleteRegistration",
  "InitiateCheckout", "Search", "SubmitApplication", "Schedule",
]);

/**
 * Envía un evento al Píxel de Meta.
 * ⚠️ NUNCA pasar datos personales (nombre, teléfono, email, dirección) en `data`:
 * lo prohíben las condiciones de Meta Business Tools y el RGPD.
 * `eventId` sirve para deduplicar con la API de Conversiones en el futuro.
 * Si el Píxel no está cargado (sin consentimiento) o está revocado, el evento se descarta.
 */
export function trackPixelEvent(eventName: string, data?: Record<string, any>, eventId?: string) {
  const method = STANDARD_EVENTS.has(eventName) ? "track" : "trackCustom";
  const options = eventId ? { eventID: eventId } : undefined;
  const w = typeof window !== "undefined" ? (window as any) : null;
  if (w && w.fbq && !w.__ctcPixelOff) {
    w.fbq(method, eventName, data ?? {}, options);
    console.log(`[Meta Pixel ${method}]: ${eventName}`, data);
  } else {
    console.log(`[Meta Pixel Event Logged (Mocked)]: ${eventName}`, data);
  }
}

// Borra _fbp/_fbc (host y dominio raíz) al retirar el consentimiento.
function clearMetaCookies() {
  const host = window.location.hostname;
  const root = host.split(".").slice(-2).join(".");
  const domains = ["", `; domain=${host}`, `; domain=.${host}`, `; domain=.${root}`];
  for (const name of ["_fbp", "_fbc"]) {
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${d}`;
    }
  }
}

export default function MetaPixel() {
  const pathname = usePathname();
  const { enabled, consent } = useConsent();
  const sentForPath = useRef<string | null>(null);

  // Mientras no sepamos si el banner está activo (enabled === null) no se carga nada.
  // Interruptor apagado → como siempre. Interruptor activo → solo con consentimiento "granted".
  const allowed = enabled === false || (enabled === true && consent === "granted");

  useEffect(() => {
    const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
    if (!pixelId) {
      console.log("[Meta Pixel Client]: Pixel ID is missing in environment variables.");
      return;
    }
    const w = window as any;

    if (!allowed) {
      // Consentimiento retirado tras haber cargado el Píxel: revocar y limpiar. Si nunca se cargó, no hay nada que hacer.
      if (w.__ctcPixelLoaded && !w.__ctcPixelOff) {
        w.fbq("consent", "revoke");
        w.__ctcPixelOff = true;
        clearMetaCookies();
      }
      sentForPath.current = null;
      return;
    }

    // La URL se limpia JUSTO antes de init/PageView: el Píxel envía la URL completa (`dl`) a Meta.
    stripPersonalParamsFromUrl();

    /* eslint-disable */
    if (!w.fbq) {
      w.fbq = function() {
        w.fbq.callMethod ? w.fbq.callMethod.apply(w.fbq, arguments) : w.fbq.queue.push(arguments);
      };
      if (!w._fbq) w._fbq = w.fbq;
      w.fbq.push = w.fbq;
      w.fbq.loaded = true;
      w.fbq.version = '2.0';
      w.fbq.queue = [];

      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);

      w.fbq('init', pixelId);
      w.__ctcPixelLoaded = true;
    } else if (w.__ctcPixelOff) {
      w.fbq("consent", "grant");
      w.__ctcPixelOff = false;
    }
    /* eslint-enable */

    // Un PageView por ruta (no depende de los query params: replaceState no lo dispara de nuevo).
    if (sentForPath.current !== pathname) {
      w.fbq("track", "PageView");
      sentForPath.current = pathname;
    }
  }, [allowed, pathname]);

  return null;
}
