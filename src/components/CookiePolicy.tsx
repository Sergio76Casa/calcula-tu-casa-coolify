"use client";

import { useEffect, useState } from "react";
import type { Lang } from "@/lib/translations";
import { consentT } from "@/lib/translations/consent";
import { openConsentSettings, useConsent } from "@/lib/consent";

function detectLang(): Lang {
  const code = (navigator.language || "es").toLowerCase();
  if (code.startsWith("ca")) return "ca";
  if (code.startsWith("en")) return "en";
  return "es";
}

/** Sección "Política de cookies" de /privacidad (es/ca/en según el idioma del navegador). */
export default function CookiePolicy() {
  const [lang, setLang] = useState<Lang>("es");
  const { enabled, consent } = useConsent();
  useEffect(() => { setLang(detectLang()); }, []);
  const p = consentT(lang).policy;
  const h2 = "text-lg font-bold text-white pt-2";

  return (
    <section id="cookies" className="space-y-3 scroll-mt-6">
      <h2 className={h2}>{p.title}</h2>
      <p>{p.intro}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border border-white/10">
          <thead className="bg-white/5 text-slate-200">
            <tr>{p.headers.map((c) => <th key={c} className="text-left px-2 py-1.5 font-semibold">{c}</th>)}</tr>
          </thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.name} className="border-t border-white/10 align-top">
                <td className="px-2 py-1.5 font-mono text-white">{r.name}</td>
                <td className="px-2 py-1.5">{r.who}</td>
                <td className="px-2 py-1.5">{r.purpose}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{r.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="font-semibold text-white">{p.storageTitle}</h3>
      <p>{p.storage}</p>
      <h3 className="font-semibold text-white">{p.thirdTitle}</h3>
      <p>{p.third}</p>
      {enabled === true && (
        <>
          <h3 className="font-semibold text-white">{p.manageTitle}</h3>
          <p>{p.manage}</p>
          <p className="text-slate-400">{consent ? p.storedNow[consent] : p.storedNow.none}</p>
          <button type="button" onClick={openConsentSettings}
            className="px-4 py-2 rounded-xl bg-white text-slate-900 text-sm font-bold hover:bg-slate-200">
            {p.manageBtn}
          </button>
        </>
      )}
    </section>
  );
}
