"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/translations";
import { consentT } from "@/lib/translations/consent";
import { CONSENT_OPEN, saveConsent, useConsent } from "@/lib/consent";

function detectLang(): Lang {
  const code = (navigator.language || "es").toLowerCase();
  if (code.startsWith("ca")) return "ca";
  if (code.startsWith("en")) return "en";
  return "es";
}

/**
 * Banner de cookies + enlaces del pie. Solo se muestra si app_config.cookie_consent_enabled = true
 * (con el interruptor apagado no renderiza nada). "Aceptar" y "Rechazar" tienen el mismo peso visual.
 */
export default function CookieConsent() {
  const pathname = usePathname();
  const { enabled, consent } = useConsent();
  const [lang, setLang] = useState<Lang>("es");
  const [reopened, setReopened] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLang(detectLang());
    const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
    const onOpen = () => setReopened(true);
    window.addEventListener("ctc-lang", onLang);
    window.addEventListener(CONSENT_OPEN, onOpen);
    return () => {
      window.removeEventListener("ctc-lang", onLang);
      window.removeEventListener(CONSENT_OPEN, onOpen);
    };
  }, []);

  const isAdmin = pathname?.startsWith("/admin");
  const visible = enabled === true && !isAdmin && (consent === null || reopened);

  // Reserva sitio al final de la página para que el banner fijo nunca tape el formulario en el móvil.
  useEffect(() => {
    if (!visible || !barRef.current) return;
    const el = barRef.current;
    const apply = () => { document.body.style.paddingBottom = `${el.offsetHeight}px`; };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => { ro.disconnect(); document.body.style.paddingBottom = ""; };
  }, [visible]);

  if (enabled !== true || isAdmin) return null;
  const t = consentT(lang);

  function decide(value: "granted" | "denied") {
    saveConsent(value);
    setReopened(false);
  }

  const btn = "flex-1 sm:flex-none sm:min-w-[130px] px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition-colors";

  return (
    <>
      {visible && (
        <div
          ref={barRef}
          role="dialog"
          aria-label={t.banner.title}
          className="fixed bottom-0 inset-x-0 z-[60] bg-slate-900 border-t border-white/15 shadow-2xl px-4 py-3"
        >
          <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
            <p className="text-xs text-slate-300 leading-snug flex-1">
              <strong className="text-white">{t.banner.title}. </strong>
              {t.banner.body}{" "}
              <Link href="/privacidad#cookies" className="text-blue-400 underline whitespace-nowrap">
                {t.banner.configure}
              </Link>
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => decide("denied")}
                className={`${btn} bg-white text-slate-900 border-white hover:bg-slate-200`}>
                {t.banner.reject}
              </button>
              <button type="button" onClick={() => decide("granted")}
                className={`${btn} bg-white text-slate-900 border-white hover:bg-slate-200`}>
                {t.banner.accept}
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="text-center text-[11px] text-slate-500 bg-slate-950 py-3 px-4">
        <Link href="/privacidad#cookies" className="underline hover:text-slate-300">{t.footer.policy}</Link>
        {" · "}
        <button type="button" onClick={() => setReopened(true)} className="underline hover:text-slate-300">
          {t.footer.settings}
        </button>
      </footer>
    </>
  );
}
