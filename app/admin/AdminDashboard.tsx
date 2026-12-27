"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { pbClient } from "@/lib/pocketbase-client";
import LoginGate   from "./LoginGate";
import MetricsRow, { type Metrics } from "./MetricsRow";
import LeadsTable,  { type LeadRow }  from "./LeadsTable";
import BannersAdmin from "./BannersAdmin";
import NamesAdmin from "./NamesAdmin";
import AgenciesAdmin from "./AgenciesAdmin";
import ProspectsAdmin from "./ProspectsAdmin";
import { T, type Lang } from "@/lib/translations";

const AdminMap = dynamic(() => import("./AdminMap"), { ssr: false });

function computeMetrics(leads: LeadRow[]): Metrics {
  const total    = leads.length;
  const pdfCount = leads.filter(l => l.pdf_downloaded).length;
  const aCount   = leads.filter(l => l.test_variant === "A").length;
  const bCount   = leads.filter(l => l.test_variant === "B").length;
  const sources: Record<string, number> = {};
  leads.forEach(l => {
    const s = l.utm_source || "directo";
    sources[s] = (sources[s] ?? 0) + 1;
  });
  const topSource = Object.entries(sources).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
  return {
    total,
    pdfPct:   total > 0 ? Math.round(pdfCount / total * 100) : 0,
    variantA: total > 0 ? Math.round(aCount   / total * 100) : 0,
    variantB: total > 0 ? Math.round(bCount   / total * 100) : 0,
    topSource,
  };
}

const DEFAULT_SECTION_ORDER = ["banners", "names", "agencies", "prospects", "map", "leads"] as const;
type SectionId = (typeof DEFAULT_SECTION_ORDER)[number];

const SECTION_ORDER_KEY = "admin_section_order_v1";

function loadSectionOrder(): SectionId[] {
  if (typeof window === "undefined") return [...DEFAULT_SECTION_ORDER];
  try {
    const raw = localStorage.getItem(SECTION_ORDER_KEY);
    if (!raw) return [...DEFAULT_SECTION_ORDER];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_SECTION_ORDER];
    const valid = parsed.filter((id): id is SectionId =>
      (DEFAULT_SECTION_ORDER as readonly string[]).includes(id)
    );
    const missing = DEFAULT_SECTION_ORDER.filter((id) => !valid.includes(id));
    return [...valid, ...missing];
  } catch {
    return [...DEFAULT_SECTION_ORDER];
  }
}

export default function AdminDashboard() {
  const [session,  setSession]  = useState<unknown>(null);
  const [checking, setChecking] = useState(true);
  const [leads,    setLeads]    = useState<LeadRow[]>([]);
  const [metrics,  setMetrics]  = useState<Metrics | null>(null);
  const [abMode,   setAbMode]   = useState("random");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [lang,     setLang]     = useState<Lang>("es");
  const [deliveryMode, setDeliveryMode] = useState<"manual" | "auto">("manual");
  const [configId, setConfigId] = useState<string | null>(null);
  const [savingMode, setSavingMode] = useState(false);

  // Orden y estado colapsado de secciones (mapa y leads abiertos por defecto)
  const [sectionOrder,   setSectionOrder]   = useState<SectionId[]>([...DEFAULT_SECTION_ORDER]);
  const [mapCollapsed,   setMapCollapsed]   = useState(false);
  const [leadsCollapsed, setLeadsCollapsed] = useState(false);
  const [draggingId,     setDraggingId]     = useState<SectionId | null>(null);
  const [dragOverId,     setDragOverId]     = useState<SectionId | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("admin_lang") as Lang;
    if (saved && ["es", "ca", "en"].includes(saved)) {
      setLang(saved);
    }
    setSectionOrder(loadSectionOrder());
  }, []);

  function handleReorder(sourceId: SectionId, targetId: SectionId) {
    if (sourceId === targetId) return;
    setSectionOrder((prev) => {
      const next = [...prev];
      const fromIdx = next.indexOf(sourceId);
      const toIdx = next.indexOf(targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      try {
        localStorage.setItem(SECTION_ORDER_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  const handleLangChange = (l: Lang) => {
    setLang(l);
    localStorage.setItem("admin_lang", l);
  };

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    const t = T(lang).admin.leads;

    try {
      const leadsData = await pbClient.collection("leads").getFullList({
        expand: "propiedad_id",
        sort: "-created"
      });
      const valData = await pbClient.collection("valoraciones").getFullList();
      const valMap = new Map();
      valData.forEach(v => valMap.set(v.propiedad_id, v));

      const zonesData = await pbClient.collection("zonas_inmobiliarias").getFullList({
        expand: "inmobiliaria_id"
      });
      const zonesMap = new Map();
      zonesData.forEach((z: any) => {
        const agency = z.expand?.inmobiliaria_id;
        if (agency && agency.estado) {
          zonesMap.set(z.codigo_postal, agency);
        }
      });
      
      const flat: LeadRow[] = leadsData.map((r: any) => {
        const val = valMap.get(r.propiedad_id);
        const prop = r.expand?.propiedad_id;
        
        const cpMatch = prop?.direccion_completa?.match(/\b\d{5}\b/);
        const cp = cpMatch ? cpMatch[0] : null;
        const assignedAgency = cp ? zonesMap.get(cp) : null;

        return {
          id: r.id, created_at: r.created,
          nombre: r.nombre, telefono: r.telefono, telefono_final: r.telefono_final, email: r.email,
          test_variant: r.test_variant, utm_source: r.utm_source, utm_campaign: r.utm_campaign,
          utm_medium: r.utm_medium, utm_content: r.utm_content, utm_term: r.utm_term,
          pdf_downloaded: r.pdf_downloaded, lang: r.lang,
          venta_urgencia: r.venta_urgencia, venta_estado: r.venta_estado, quiere_vender: r.quiere_vender,
          venta_ocupada: r.venta_ocupada, venta_anunciada: r.venta_anunciada, venta_motivo: r.venta_motivo,
          direccion: prop?.direccion_completa,
          certificado_energetico: prop?.certificado_energetico,
          precio: val?.precio_sugerido,
          assigned_agency: assignedAgency ? assignedAgency.nombre : null,
          assigned_agency_phone: assignedAgency ? assignedAgency.telefono : null,
          sent_status: assignedAgency ? "Enviado" : "No enviado",
          raw_propiedad: prop ? {
            m2: prop.m2_construidos,
            estado: prop.estado_conservacion,
            tipo: prop.tipo_propiedad,
            habitaciones: prop.habitaciones,
            ascensor: prop.ascensor,
            jardin: prop.jardin,
            garaje: prop.garaje,
            energyCertificate: prop.certificado_energetico
          } : null,
          raw_valoracion: val ? {
            precio_sugerido: val.precio_sugerido,
            rango_precios: { minimo: val.rango_minimo, maximo: val.rango_maximo },
            argumentario_venta: val.argumentario_venta
          } : null
        };
      });

      setLeads(flat);
      setMetrics(computeMetrics(flat));

      try {
        const cfg = await pbClient.collection("app_config").getFirstListItem('key = "lead_delivery_mode"');
        setConfigId(cfg.id);
        setDeliveryMode(cfg.value === "auto" ? "auto" : "manual");
      } catch {
        // Si aún no existe, mantener manual por defecto
      }

      setLoading(false);
    } catch (err: any) {
      setError(t.errorLoading + err.message);
      setLoading(false);
    }
  }, [lang]);

  async function handleAbModeChange(newMode: string) {
    const t = T(lang).admin.leads;
    setAbMode(newMode);
    alert(t.alertAb);
  }

  async function handleToggleDeliveryMode(nextMode: "manual" | "auto") {
    if (savingMode || nextMode === deliveryMode) return;
    setSavingMode(true);
    try {
      if (configId) {
        await pbClient.collection("app_config").update(configId, { value: nextMode });
      } else {
        const created = await pbClient.collection("app_config").create({
          key: "lead_delivery_mode",
          value: nextMode,
        });
        setConfigId(created.id);
      }
      setDeliveryMode(nextMode);
    } catch {
      alert("Error al cambiar el modo de envío.");
    } finally {
      setSavingMode(false);
    }
  }

  useEffect(() => {
    setSession(pbClient.authStore.isValid ? pbClient.authStore.model : null);
    setChecking(false);
    if (pbClient.authStore.isValid) fetchLeads();
    
    const unsubscribe = pbClient.authStore.onChange((token, model) => {
      setSession(model);
      if (model) fetchLeads();
      else { setLeads([]); setMetrics(null); }
    });

    return () => {
      unsubscribe();
    };
  }, [fetchLeads]);

  async function handleLogout() {
    pbClient.authStore.clear();
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-slate-700 border-t-blue-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) return <LoginGate lang={lang} />;

  const mapPins = leads
    .filter(l => l.direccion)
    .map(l => ({ address: l.direccion! }));

  const t = T(lang).admin;

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      {/* Header */}
      <header className="sticky top-0 z-10 bg-slate-950/90 backdrop-blur-sm border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-black text-white tracking-tight">{t.header.title}</h1>
          <p className="text-slate-500 text-xs">{t.header.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Selector de idioma del Admin */}
          <div className="flex gap-1 bg-white/5 border border-white/10 rounded-xl p-1 mr-2">
            {(["es", "ca", "en"] as Lang[]).map((code) => (
              <button
                key={code}
                onClick={() => handleLangChange(code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  lang === code
                    ? "bg-blue-500 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <Link
            href="/roadmap"
            className="px-4 py-2 text-sm bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center gap-1.5"
          >
            {t.header.roadmap}
          </Link>
          <button onClick={handleLogout}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white border border-white/10 hover:border-white/30 rounded-xl transition-colors">
            {t.header.logout}
          </button>
        </div>
      </header>

      <main className="p-6 space-y-6 max-w-7xl mx-auto">

        {/* Metrics */}
        {metrics && (
          <MetricsRow 
            metrics={metrics} 
            abMode={abMode} 
            onModeChange={handleAbModeChange} 
            lang={lang}
          />
        )}

        {/* Secciones reordenables por Drag & Drop */}
        {sectionOrder.map((secId) => {
          let content: React.ReactNode = null;
          if (secId === "banners")   content = <BannersAdmin lang={lang} />;
          if (secId === "names")     content = <NamesAdmin lang={lang} />;
          if (secId === "agencies")  content = <AgenciesAdmin lang={lang} />;
          if (secId === "prospects") content = <ProspectsAdmin />;

          if (secId === "map") {
            if (mapPins.length === 0) return null;
            content = (
              <section className="bg-slate-900 border border-white/10 rounded-2xl p-5">
                <button
                  type="button"
                  onClick={() => setMapCollapsed((c) => !c)}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
                >
                  <span className="text-[10px]">{mapCollapsed ? "▶" : "▼"}</span>
                  <span>
                    {t.map.title
                      .replace("{count}", String(mapPins.length))
                      .replace("{plural}", mapPins.length !== 1 ? (lang === "en" ? "es" : "es") : "")}
                  </span>
                </button>
                {!mapCollapsed && (
                  <div className="mt-4">
                    <AdminMap pins={mapPins} lang={lang} />
                  </div>
                )}
              </section>
            );
          }

          if (secId === "leads") {
            content = (
              <section className="bg-slate-900/40 border border-white/10 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setLeadsCollapsed((c) => !c)}
                      className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
                    >
                      <span className="text-[10px]">{leadsCollapsed ? "▶" : "▼"}</span>
                      <span>{t.leads.title}</span>
                    </button>
                    {loading && (
                      <div className="w-4 h-4 border-2 border-slate-700 border-t-blue-400 rounded-full animate-spin" />
                    )}
                  </div>

                  {/* Selector Modo de Envío Telegram (Manual vs Automático) */}
                  <div className="flex items-center gap-2 bg-slate-900 border border-white/10 rounded-xl p-1">
                    <span className="text-[11px] text-slate-400 px-2 hidden sm:inline">Modo Telegram:</span>
                    <button
                      type="button"
                      disabled={savingMode}
                      onClick={() => handleToggleDeliveryMode("manual")}
                      title="Te avisa a tu Telegram para que tú lo reenvíes con 1 clic por WhatsApp o Telegram"
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        deliveryMode === "manual"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      ✋ Revisar y Reenviar
                    </button>
                    <button
                      type="button"
                      disabled={savingMode}
                      onClick={() => handleToggleDeliveryMode("auto")}
                      title="Envía el lead directo al Telegram de la inmobiliaria y te confirma a ti por Telegram"
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        deliveryMode === "auto"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      ⚡ Automático a Agencia
                    </button>
                  </div>
                </div>
                {!leadsCollapsed && (
                  <div className="mt-4">
                    {error ? (
                      <div className="p-6 text-center text-red-400 text-sm bg-red-500/5 border border-red-500/20 rounded-2xl">
                        {error}
                      </div>
                    ) : (
                      <LeadsTable leads={leads} onRefresh={fetchLeads} lang={lang} />
                    )}
                  </div>
                )}
              </section>
            );
          }

          if (!content) return null;

          const isDragging = draggingId === secId;
          const isDragOver = dragOverId === secId && draggingId !== secId;

          return (
            <div
              key={secId}
              data-section-card={secId}
              onDragOver={(e) => {
                if (!draggingId) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverId !== secId) setDragOverId(secId);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const src = (e.dataTransfer.getData("text/plain") || draggingId) as SectionId | null;
                if (src) handleReorder(src, secId);
                setDraggingId(null);
                setDragOverId(null);
              }}
              className={`relative group transition-all rounded-2xl ${
                isDragging ? "opacity-50 scale-[0.99]" : ""
              } ${isDragOver ? "ring-2 ring-blue-400/70" : ""}`}
            >
              {/* Tirador siempre draggable para arrastrar y reordenar sin fallos */}
              <div
                draggable
                onDragStart={(e) => {
                  setDraggingId(secId);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", secId);
                  const card = e.currentTarget.closest("[data-section-card]") as HTMLElement | null;
                  if (card && e.dataTransfer.setDragImage) {
                    e.dataTransfer.setDragImage(card, 24, 24);
                  }
                }}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDragOverId(null);
                }}
                title="Arrastra desde aquí para mover esta sección arriba o abajo"
                className="absolute -left-3.5 top-3.5 z-20 w-6 h-8 flex items-center justify-center rounded-lg bg-slate-800 border border-white/15 text-slate-400 hover:text-white hover:border-blue-400/60 cursor-grab active:cursor-grabbing opacity-75 group-hover:opacity-100 transition-all select-none text-xs tracking-tighter shadow-md"
              >
                ⋮⋮
              </div>
              {content}
            </div>
          );
        })}

      </main>
    </div>
  );
}
