"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams }   from "next/navigation";
import HeroSection           from "@/components/landing/HeroSection";
import PropertyDetailsStep,  { type PropertyDetails } from "@/components/landing/PropertyDetailsStep";
import LoadingValuationStep, { type ValuationInput, type ValuationResult } from "@/components/landing/LoadingValuationStep";
import LeadCaptureStep       from "@/components/landing/LeadCaptureStep";
import ValuationDashboard    from "@/components/landing/ValuationDashboard";
import LanguageSelector      from "@/components/LanguageSelector";
import SocialProofToast      from "@/components/SocialProofToast";
import ExitIntentModal       from "@/components/ExitIntentModal";
import { type Lang, type Variant } from "@/lib/translations";
import { trackPixelEvent }   from "@/components/MetaPixel";
import { getStoredPrefillName, stripPersonalParamsFromUrl } from "@/lib/urlPrivacy";

// ─── Tipos y helpers ──────────────────────────────────────────────────────────

type Step = 1 | 2 | 3 | 4 | 5;

function detectLang(): Lang {
  if (typeof navigator === "undefined") return "es";
  const code = navigator.language.toLowerCase();
  if (code.startsWith("ca")) return "ca";
  if (code.startsWith("en")) return "en";
  return "es";
}

// ─── Inner component (necesita useSearchParams → dentro de Suspense) ──────────

function HomeInner({ variant }: { variant: Variant }) {
  const [step,    setStep]    = useState<Step>(1);
  const [lang,    setLang]    = useState<Lang>("es");
  const [address, setAddress] = useState("");
  const [details, setDetails] = useState<PropertyDetails | null>(null);
  const [result,  setResult]  = useState<ValuationResult  | null>(null);
  const [leadId,  setLeadId]  = useState<string | null>(null);
  const [telefonoInicial, setTelefonoInicial] = useState<string | null>(null);
  const [leadNombre, setLeadNombre] = useState<string | null>(null);

  const searchParams  = useSearchParams();
  const utmSource     = searchParams.get("utm_source")   ?? "";
  const utmCampaign   = searchParams.get("utm_campaign") ?? "";
  const utmMedium     = searchParams.get("utm_medium")   ?? "";
  const utmContent    = searchParams.get("utm_content")  ?? "";
  const utmTerm       = searchParams.get("utm_term")     ?? "";
  // utm_name es un dato personal: se guarda en sessionStorage y se quita de la URL (no debe llegar al Píxel)
  const [utmName, setUtmName] = useState("");

  useEffect(() => {
    stripPersonalParamsFromUrl();
    setUtmName(getStoredPrefillName());
  }, []);
  useEffect(() => { setLang(detectLang()); }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("ctc-lang", { detail: lang })); }, [lang]);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  function reset() { 
    setStep(1); 
    setAddress(""); 
    setDetails(null); 
    setResult(null); 
    setLeadId(null); 
    setTelefonoInicial(null);
    setLeadNombre(null);
  }

  const valuationInput: ValuationInput | null =
    address && details
      ? { address, m2: details.m2, estado: details.estado,
          tipo: details.tipo, habitaciones: details.habitaciones,
          ascensor: details.ascensor, jardin: details.jardin,
          garaje: details.garaje, lang,
          energyCertificate: details.energyCertificate }
      : null;

  return (
    <>
      <LanguageSelector lang={lang} onChange={setLang} />
      <SocialProofToast lang={lang} currentAddress={address} />

      {step === 1 && (
        <HeroSection
          lang={lang}
          variant={variant}
          onNext={(addr) => {
            setAddress(addr);
            setStep(2);
            trackPixelEvent("IniciarValoracion"); // sin dirección: es dato personal
          }}
        />
      )}
      {step === 2 && (
        <PropertyDetailsStep
          lang={lang}
          address={address}
          onBack={() => setStep(1)}
          onCalculate={(d) => { setDetails(d); setStep(3); }}
        />
      )}
      {step === 3 && valuationInput && (
        <LoadingValuationStep
          input={valuationInput}
          onComplete={(res) => {
            setResult(res);
            setStep(4);
            trackPixelEvent("ValoracionCalculada", { tipo: details?.tipo });
          }}
          onRetry={() => setStep(2)}
        />
      )}
      {step === 4 && result && (
        <LeadCaptureStep
          lang={lang}
          variant={variant}
          utmSource={utmSource}
          utmCampaign={utmCampaign}
          utmMedium={utmMedium}
          utmContent={utmContent}
          utmTerm={utmTerm}
          result={result}
          prefillName={utmName}
          onBack={() => setStep(2)}
          onFinish={(id, tel, name) => { 
            console.log("DEBUG - HomeClient recibiendo onFinish:", { id, tel, name });
            setLeadId(id); 
            setTelefonoInicial(tel);
            setLeadNombre(name);
            setStep(5); 
            // Sin nombre/teléfono (PII). eventID = leadId para deduplicar con CAPI.
            trackPixelEvent("Lead", { content_name: "valoracion", currency: "EUR", value: 0 }, id);
          }}
        />
      )}
      {step === 4 && result && (
        <ExitIntentModal
          price={result.precio_sugerido}
          onStay={() => {/* ya está en step 4 */}}
          lang={lang}
        />
      )}
      {step === 5 && result && details && (
        <ValuationDashboard
          result={result}
          details={details}
          address={address}
          lang={lang}
          leadId={leadId}
          telefonoInicial={telefonoInicial}
          leadNombre={leadNombre}
          onReset={reset}
        />
      )}
    </>
  );
}

// ─── Export envuelto en Suspense ──────────────────────────────────────────────

export default function HomeClient({ variant }: { variant: Variant }) {
  return (
    <Suspense fallback={null}>
      <HomeInner variant={variant} />
    </Suspense>
  );
}
