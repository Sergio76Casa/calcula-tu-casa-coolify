"use client";

import { useMemo, useState } from "react";
import { T, type Lang } from "@/lib/translations";

export interface LeadRow {
  id:                     string;
  created_at:             string;
  nombre:                 string;
  telefono:               string;
  telefono_final?:        string | null;
  email:                  string;
  test_variant:           string | null;
  utm_source:             string | null;
  utm_campaign:           string | null;
  pdf_downloaded:         boolean;
  lang:                   string | null;
  venta_urgencia?:        string | null;
  venta_estado?:          string | null;
  venta_ocupada?:         string | null;
  venta_anunciada?:       string | null;
  venta_motivo?:          string | null;
  quiere_vender?:         boolean;
  direccion?:             string;
  precio?:                number;
  certificado_energetico?: string | null;
  raw_propiedad?:         any;
  raw_valoracion?:        any;
  assigned_agency?:       string | null;
  assigned_agency_phone?: string | null;
  sent_status?:           string | null;
}

type DatePreset = "all" | "today" | "7d" | "30d" | "custom";
type SentFilter = "all" | "sent" | "not_sent";
type UrgencyFilter = "all" | "1_3" | "3_6" | "any_urgency";
type SortField = "date" | "price";
type SortDir = "desc" | "asc";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(iso: string, lang: Lang) {
  return new Date(iso).toLocaleString(lang === "en" ? "en-US" : "es-ES", {
    day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit",
  });
}

function fmtFull(iso: string, lang: Lang) {
  return new Date(iso).toLocaleString(lang === "en" ? "en-US" : "es-ES", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

/** Extrae la población / municipio más probable de la propiedad o su dirección. */
function extractCity(l: LeadRow): string {
  const fromRaw = l.raw_propiedad?.ciudad || l.raw_propiedad?.poblacion || l.raw_propiedad?.localidad;
  if (typeof fromRaw === "string" && fromRaw.trim()) return fromRaw.trim();
  if (!l.direccion) return "";
  const parts = l.direccion.split(",").map((p) => p.trim()).filter(Boolean);
  // Descartar país, código postal y provincias comunes al final para quedarnos con la localidad
  const filtered = parts.filter((p) => !/^(España|Spain|\d{5})$/i.test(p));
  if (filtered.length >= 4) return filtered[filtered.length - 3];
  if (filtered.length >= 2) return filtered[filtered.length - 1];
  return filtered[0] || "";
}

const ENERGY_BADGE_CLASSES: Record<string, string> = {
  A: "bg-green-800/30 text-green-400 border border-green-500/20",
  B: "bg-green-700/30 text-green-300 border border-green-500/20",
  C: "bg-lime-700/30 text-lime-300 border border-lime-500/20",
  D: "bg-yellow-700/30 text-yellow-300 border border-yellow-500/20",
  E: "bg-orange-700/30 text-orange-300 border border-orange-500/20",
  F: "bg-red-700/30 text-red-300 border border-red-500/20",
  G: "bg-red-950/40 text-red-400 border border-red-900/30",
  PENDING: "bg-blue-900/20 text-blue-300 border border-blue-500/20",
};

function Badge({ text, cls }: { text: string; cls: string }) {
  return (
    <span className={`inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${cls}`}>
      {text}
    </span>
  );
}

function Cell({ children, className = "", title }: { children: React.ReactNode; className?: string; title?: string }) {
  return <td className={`px-2 py-1.5 text-xs ${className}`} title={title}>{children}</td>;
}

function buildAgencyWaLink(l: LeadRow): string | null {
  if (!l.assigned_agency_phone) return null;
  let cleanPhone = l.assigned_agency_phone.replace(/[^\d]/g, "");
  if (!cleanPhone) return null;
  if (cleanPhone.length === 9 && /^[6789]/.test(cleanPhone)) {
    cleanPhone = `34${cleanPhone}`;
  }
  const contactPhone = l.telefono_final || l.telefono;
  const p = l.raw_propiedad || {};
  const cert = l.certificado_energetico
    ? l.certificado_energetico === "pending"
      ? "Pendiente"
      : l.certificado_energetico.toUpperCase()
    : "No indicado";

  const lines = [
    `Hola ${l.assigned_agency || ""}, tenemos un nuevo propietario interesado en tu zona.`,
    ``,
    `👤 *Datos del Propietario:*`,
    `- Nombre: ${l.nombre}`,
    `- Teléfono: ${contactPhone}`,
    l.email ? `- Email: ${l.email}` : null,
    l.venta_urgencia || l.utm_campaign ? `- Urgencia/Intención: ${l.venta_urgencia || l.utm_campaign}` : null,
    l.venta_estado ? `- Situación venta: ${l.venta_estado}` : null,
    l.venta_ocupada ? `- Ocupada/alquilada: ${l.venta_ocupada === "si" ? "Sí" : "No (libre)"}` : null,
    l.venta_anunciada ? `- Ya a la venta: ${l.venta_anunciada}` : null,
    l.venta_motivo ? `- Motivo de venta: ${l.venta_motivo}` : null,
    ``,
    `🏠 *Datos de la Vivienda:*`,
    `- Dirección: ${l.direccion || "—"}`,
    `- Tipo: ${p.tipo || "Vivienda"}`,
    `- Superficie: ${p.m2 ? `${p.m2} m²` : "—"}`,
    `- Habitaciones: ${p.habitaciones ?? "No indicado"}`,
    `- Estado: ${p.estado || "—"}`,
    `- Ascensor: ${p.ascensor === true ? "Sí" : p.ascensor === false ? "No" : "No indicado"}`,
    `- Jardín/Terraza: ${p.jardin === true ? "Sí" : p.jardin === false ? "No" : "No indicado"}`,
    `- ${p.tipo === "piso" ? "Plaza de parking" : "Garaje"}: ${p.garaje === true ? "Sí" : p.garaje === false ? "No" : "No indicado"}`,
    `- Cert. Energético: ${cert}`,
    `- Valoración estimada IA: ${l.precio ? l.precio.toLocaleString("es-ES") + " €" : "—"}`,
  ].filter((line) => line !== null);

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

function exportCSV(rows: LeadRow[], lang: Lang) {
  const t = T(lang).admin.leads;
  const tm = T(lang).sellModal.urgencia;

  const headers = [
    "ID", t.headers[0], t.headers[1], t.headers[2], t.headers[3], t.headers[4], t.headers[5], "Población",
    t.headers[6], t.headers[7], t.headers[8], "UTM Source", "UTM Campaign", t.headers[9], t.headers[10],
    "Estado venta", "Estado Envío", "Agencia Asignada", "Fecha Envío"
  ];

  const yesWord = lang === "en" ? "Yes" : "Sí";
  const noWord = lang === "en" ? "No" : "No";
  const pendingWord = lang === "en" ? "Pending" : (lang === "ca" ? "Pendent" : "Pendiente");

  const body = rows.map(l => [
    l.id,
    fmtFull(l.created_at, lang), l.nombre, l.email, l.telefono, l.telefono_final ?? "",
    l.direccion ?? "",
    extractCity(l),
    l.certificado_energetico === "pending" ? pendingWord : (l.certificado_energetico ?? ""),
    l.precio ? l.precio.toLocaleString("es-ES") : "",
    l.lang ?? "", l.test_variant ?? "",
    l.utm_source ?? "", l.utm_campaign ?? "",
    l.pdf_downloaded ? yesWord : noWord,
    l.venta_urgencia ? (tm[l.venta_urgencia as keyof typeof tm]?.label || l.venta_urgencia) : "",
    l.venta_estado ?? "",
    l.sent_status === "Enviado" ? t.sent : t.notSent,
    l.assigned_agency ?? "—",
    l.sent_status === "Enviado" ? fmt(l.created_at, lang) : "—"
  ]);
  const csv = "\uFEFF" + [headers, ...body]
    .map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(";"))
    .join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = `leads_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function LeadsTable({ leads, onRefresh, lang = "es" }: { leads: LeadRow[]; onRefresh: () => void; lang?: Lang }) {
  const [q, setQ]                     = useState("");
  const [datePreset, setDatePreset]   = useState<DatePreset>("all");
  const [dateFrom, setDateFrom]       = useState("");
  const [dateTo, setDateTo]           = useState("");
  const [cityFilter, setCityFilter]   = useState("");
  const [sentFilter, setSentFilter]   = useState<SentFilter>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>("all");
  const [sortField, setSortField]     = useState<SortField>("date");
  const [sortDir, setSortDir]         = useState<SortDir>("desc");
  const [copiedId, setCopiedId]       = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<LeadRow | null>(null);

  const t = T(lang).admin.leads;
  const tm = T(lang).sellModal.urgencia;

  const cities = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      const c = extractCity(l);
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [leads]);

  function copyText(id: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  }

  function resetFilters() {
    setQ("");
    setDatePreset("all");
    setDateFrom("");
    setDateTo("");
    setCityFilter("");
    setSentFilter("all");
    setUrgencyFilter("all");
  }

  const hasActiveFilters = Boolean(
    q.trim() || datePreset !== "all" || cityFilter || sentFilter !== "all" || urgencyFilter !== "all"
  );

  async function handleDownloadPDF(lead: LeadRow) {
    if (!lead.raw_propiedad || !lead.raw_valoracion) return;
    try {
      const { generatePDF } = await import("@/lib/generatePDF");
      await generatePDF(
        lead.raw_valoracion as any,
        lead.raw_propiedad as any,
        lead.direccion || "",
        (lead.lang as any) || "es",
        lead.nombre
      );
    } catch (err) {
      console.error("Error generating PDF from admin:", err);
    }
  }

  const filtered = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const list = leads.filter((l) => {
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        const hit = [l.id, l.nombre, l.email, l.telefono, l.telefono_final, l.direccion, l.utm_source, l.utm_campaign, l.assigned_agency]
          .some((f) => f?.toLowerCase().includes(needle));
        if (!hit) return false;
      }

      if (datePreset !== "all") {
        const ts = new Date(l.created_at).getTime();
        if (datePreset === "today" && ts < startOfToday.getTime()) return false;
        if (datePreset === "7d" && ts < now - 7 * 86400_000) return false;
        if (datePreset === "30d" && ts < now - 30 * 86400_000) return false;
        if (datePreset === "custom") {
          if (dateFrom) {
            const fromTs = new Date(`${dateFrom}T00:00:00`).getTime();
            if (ts < fromTs) return false;
          }
          if (dateTo) {
            const toTs = new Date(`${dateTo}T23:59:59`).getTime();
            if (ts > toTs) return false;
          }
        }
      }

      if (cityFilter && extractCity(l) !== cityFilter) return false;

      if (sentFilter === "sent" && l.sent_status !== "Enviado") return false;
      if (sentFilter === "not_sent" && l.sent_status === "Enviado") return false;

      if (urgencyFilter !== "all") {
        const u = `${l.venta_urgencia ?? ""} ${l.utm_campaign ?? ""}`.toLowerCase();
        if (urgencyFilter === "1_3" && !u.includes("1_3")) return false;
        if (urgencyFilter === "3_6" && !u.includes("3_6")) return false;
        if (urgencyFilter === "any_urgency" && !l.venta_urgencia && !l.utm_campaign) return false;
      }

      return true;
    });

    return list.sort((a, b) => {
      const mul = sortDir === "desc" ? -1 : 1;
      if (sortField === "price") {
        return ((a.precio ?? 0) - (b.precio ?? 0)) * mul;
      }
      return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * mul;
    });
  }, [leads, q, datePreset, dateFrom, dateTo, cityFilter, sentFilter, urgencyFilter, sortField, sortDir]);

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">

      {/* Toolbar */}
      <div className="p-4 border-b border-white/10 space-y-2.5">
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="search" value={q} onChange={e => setQ(e.target.value)}
            placeholder="Buscar por ID, nombre, teléfono, dirección, población o UTM..."
            className="flex-1 min-w-[220px] px-3 py-2 bg-slate-800 border border-white/10 rounded-xl text-white text-xs placeholder-slate-500 outline-none focus:border-blue-400 transition-colors"
          />
          <button onClick={onRefresh}
            className="px-3 py-2 bg-slate-800 border border-white/10 hover:border-white/30 rounded-xl text-slate-400 hover:text-white text-xs transition-colors">
            {t.refresh}
          </button>
          <button onClick={() => exportCSV(filtered, lang)}
            title="Exportar los leads filtrados actuales a CSV"
            className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 rounded-xl text-slate-900 font-bold text-xs transition-colors">
            {t.exportCsv} ({filtered.length})
          </button>
        </div>

        {/* Filtros avanzados */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DatePreset)}
            className="px-2.5 py-1.5 bg-slate-800 border border-white/10 rounded-lg text-slate-300 text-xs outline-none focus:border-blue-400"
          >
            <option value="all">📅 Todas las fechas</option>
            <option value="today">Hoy</option>
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="custom">Rango personalizado…</option>
          </select>

          {datePreset === "custom" && (
            <div className="flex items-center gap-1.5">
              <input
                type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                className="px-2 py-1 bg-slate-800 border border-white/10 rounded-lg text-slate-200 text-xs outline-none focus:border-blue-400"
              />
              <span className="text-slate-500">→</span>
              <input
                type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                className="px-2 py-1 bg-slate-800 border border-white/10 rounded-lg text-slate-200 text-xs outline-none focus:border-blue-400"
              />
            </div>
          )}

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-800 border border-white/10 rounded-lg text-slate-300 text-xs outline-none focus:border-blue-400 max-w-[190px]"
          >
            <option value="">📍 Todas las poblaciones</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={sentFilter}
            onChange={(e) => setSentFilter(e.target.value as SentFilter)}
            className="px-2.5 py-1.5 bg-slate-800 border border-white/10 rounded-lg text-slate-300 text-xs outline-none focus:border-blue-400"
          >
            <option value="all">📨 Todos los envíos</option>
            <option value="sent">Enviados a agencia</option>
            <option value="not_sent">No enviados</option>
          </select>

          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value as UrgencyFilter)}
            className="px-2.5 py-1.5 bg-slate-800 border border-white/10 rounded-lg text-slate-300 text-xs outline-none focus:border-blue-400"
          >
            <option value="all">🔥 Todas las urgencias</option>
            <option value="1_3">Venta 1–3 meses</option>
            <option value="3_6">Venta 3–6 meses</option>
            <option value="any_urgency">Solo con urgencia/campaña</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-lg text-slate-300 text-xs transition-colors"
            >
              ✕ Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-xs table-fixed min-w-[980px]">
          <colgroup>
            <col className="w-[105px]" />  {/* Fecha + ID */}
            <col className="w-[100px]" />  {/* Nombre */}
            <col className="w-[115px]" />  {/* Email */}
            <col className="w-[86px]" />   {/* Tel. 1 */}
            <col className="w-[86px]" />   {/* Tel. Final */}
            <col className="w-[125px]" />  {/* Dirección / Población */}
            <col className="w-[42px]" />   {/* Cert. */}
            <col className="w-[72px]" />   {/* Valoración */}
            <col className="w-[34px]" />   {/* A/B */}
            <col className="w-[52px]" />   {/* PDF + Ficha */}
            <col className="w-[105px]" />  {/* Urgencia / Campaña */}
            <col className="w-[110px]" />  {/* Envío */}
          </colgroup>
          <thead>
            <tr className="border-b border-white/10 text-left">
              <th className="px-2 py-2 text-slate-500 font-medium text-[10px] uppercase tracking-wide">
                <button type="button" onClick={() => toggleSort("date")} className="hover:text-white flex items-center gap-1">
                  {t.headers[0]} / ID {sortField === "date" ? (sortDir === "desc" ? "↓" : "↑") : ""}
                </button>
              </th>
              {t.headers.slice(1, 7).map(h => (
                <th key={h} className="px-2 py-2 text-slate-500 font-medium text-[10px] uppercase tracking-wide truncate">
                  {h}
                </th>
              ))}
              <th className="px-2 py-2 text-slate-500 font-medium text-[10px] uppercase tracking-wide text-right">
                <button type="button" onClick={() => toggleSort("price")} className="hover:text-white inline-flex items-center gap-1">
                  {t.headers[7]} {sortField === "price" ? (sortDir === "desc" ? "↓" : "↑") : ""}
                </button>
              </th>
              {t.headers.slice(8).map(h => (
                <th key={h} className="px-2 py-2 text-slate-500 font-medium text-[10px] uppercase tracking-wide truncate">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-4 py-10 text-center text-slate-600 text-xs">
                  {hasActiveFilters ? t.emptySearch : t.empty}
                </td>
              </tr>
            ) : filtered.map(l => {
              const city = extractCity(l);
              return (
                <tr key={l.id} className="hover:bg-white/[0.03] transition-colors">
                  <Cell className="text-slate-400 whitespace-nowrap">
                    <div>{fmt(l.created_at, lang)}</div>
                    <button
                      type="button"
                      onClick={() => copyText(l.id, l.id)}
                      title={`Copiar ID completo: ${l.id}`}
                      className="font-mono text-[10px] text-slate-500 hover:text-blue-400 transition-colors"
                    >
                      {copiedId === l.id ? "✓ Copiado" : l.id}
                    </button>
                  </Cell>
                  <Cell className="text-white font-medium truncate">
                    <button
                      type="button"
                      onClick={() => setSelectedLead(l)}
                      className="hover:text-blue-400 transition-colors text-left truncate max-w-full"
                      title="Ver ficha completa del lead"
                    >
                      {l.nombre}
                    </button>
                  </Cell>
                  <Cell className="text-slate-400 truncate" title={l.email}>{l.email || <span className="text-slate-700">—</span>}</Cell>
                  <Cell className="text-slate-300 whitespace-nowrap">{l.telefono}</Cell>
                  <Cell className="text-emerald-400 font-medium whitespace-nowrap">{l.telefono_final ?? "—"}</Cell>
                  <Cell className="text-slate-400" title={l.direccion}>
                    <div className="truncate">{l.direccion ?? "—"}</div>
                    {city && <div className="text-[10px] text-slate-500 truncate">{city}</div>}
                  </Cell>
                  <Cell className="text-center">
                    {l.certificado_energetico
                      ? <Badge
                          text={l.certificado_energetico === "pending" ? t.pending : l.certificado_energetico.toUpperCase()}
                          cls={ENERGY_BADGE_CLASSES[l.certificado_energetico.toUpperCase()] || "bg-slate-800 text-slate-400"}
                        />
                      : <span className="text-slate-600">—</span>}
                  </Cell>
                  <Cell className="text-emerald-400 font-semibold whitespace-nowrap text-right">
                    {l.precio ? `${l.precio.toLocaleString("es-ES")} €` : "—"}
                  </Cell>
                  <Cell className="text-center">
                    {l.test_variant
                      ? <Badge text={l.test_variant} cls={l.test_variant === "A" ? "bg-blue-500/20 text-blue-400" : "bg-purple-500/20 text-purple-400"} />
                      : <span className="text-slate-600">—</span>}
                  </Cell>
                  <Cell className="text-center">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedLead(l)}
                        title="Ver ficha completa"
                        className="inline-flex items-center justify-center p-1 rounded-lg bg-slate-800 text-slate-400 border border-white/5 hover:bg-slate-700 hover:text-white transition-colors"
                      >
                        👁
                      </button>
                      {l.raw_propiedad && l.raw_valoracion && (
                        <button
                          onClick={() => handleDownloadPDF(l)}
                          className={`inline-flex items-center justify-center p-1 rounded-lg border transition-colors ${
                            l.pdf_downloaded
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                              : "bg-slate-800 text-slate-400 border-white/5 hover:bg-slate-700 hover:text-white"
                          }`}
                          title="Descargar PDF del informe"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                          </svg>
                        </button>
                      )}
                    </div>
                  </Cell>
                  <Cell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      {l.venta_urgencia ? (
                        <Badge text={tm[l.venta_urgencia as keyof typeof tm]?.label || l.venta_urgencia} cls="bg-amber-500/20 text-amber-400" />
                      ) : !l.utm_campaign && !l.utm_source ? (
                        <span className="text-slate-600">—</span>
                      ) : null}
                      {l.utm_campaign && (
                        <Badge
                          text={l.utm_campaign}
                          cls={
                            l.utm_campaign.includes("1_3")
                              ? "bg-rose-500/20 text-rose-300 border border-rose-400/30"
                              : l.utm_campaign.includes("3_6")
                                ? "bg-blue-500/20 text-blue-300 border border-blue-400/30"
                                : "bg-slate-800 text-slate-300 border border-white/10"
                          }
                        />
                      )}
                      {l.utm_source && (
                        <span className="text-[9px] text-slate-500 truncate max-w-[95px]" title={`Origen: ${l.utm_source}`}>
                          {l.utm_source}
                        </span>
                      )}
                      {(l.venta_ocupada || l.venta_anunciada || l.venta_motivo) && (
                        <span
                          className="text-[9px] text-emerald-300/80 truncate max-w-[110px]"
                          title={`Ocupada: ${l.venta_ocupada || "—"} | Anunciada: ${l.venta_anunciada || "—"} | Motivo: ${l.venta_motivo || "—"}`}
                        >
                          {[l.venta_anunciada, l.venta_motivo].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </div>
                  </Cell>
                  <Cell className="text-left py-1">
                    {l.sent_status === "Enviado" ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge text={t.sent} cls="bg-emerald-500/10 text-emerald-400 border border-emerald-400/20" />
                          {buildAgencyWaLink(l) && (
                            <a
                              href={buildAgencyWaLink(l)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Enviar lead por WhatsApp a ${l.assigned_agency}`}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-green-500/15 hover:bg-green-500/25 border border-green-400/30 text-green-300 text-[10px] font-semibold transition-colors"
                            >
                              💬 WhatsApp
                            </a>
                          )}
                        </div>
                        <div className="text-[10px] text-white truncate font-medium" title={l.assigned_agency || ""}>
                          {l.assigned_agency}
                        </div>
                        <div className="text-[9px] text-slate-500 font-mono">
                          {fmt(l.created_at, lang)}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <Badge text={t.notSent} cls="bg-slate-800 text-slate-400 border border-white/5" />
                        <div className="text-[10px] text-slate-500 truncate">
                          {t.noAgency}
                        </div>
                      </div>
                    )}
                  </Cell>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2 border-t border-white/10 text-[10px] text-slate-500 flex items-center justify-between">
        <span>{t.totalCount.replace("{count}", String(filtered.length)).replace("{total}", String(leads.length))}</span>
        <span className="text-slate-600">Haz clic en un ID para copiarlo o en un nombre / 👁 para ver la ficha completa</span>
      </div>

      {/* Modal de Ficha Completa del Lead */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="bg-slate-900 border border-white/15 rounded-2xl max-w-lg w-full p-5 space-y-4 text-xs shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">{selectedLead.nombre}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => copyText(`modal-${selectedLead.id}`, selectedLead.id)}
                    className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 text-blue-300 border border-white/10 hover:border-blue-400"
                  >
                    {copiedId === `modal-${selectedLead.id}` ? "✓ ID copiado" : `ID: ${selectedLead.id}`}
                  </button>
                  <span className="text-slate-400">{fmtFull(selectedLead.created_at, lang)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="text-slate-400 hover:text-white text-lg leading-none px-1"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-slate-300">
              <div><span className="text-slate-500 block text-[10px]">TELÉFONO</span>{selectedLead.telefono_final || selectedLead.telefono}</div>
              <div><span className="text-slate-500 block text-[10px]">EMAIL</span>{selectedLead.email || "—"}</div>
              <div className="col-span-2"><span className="text-slate-500 block text-[10px]">DIRECCIÓN</span>{selectedLead.direccion || "—"}</div>
              <div><span className="text-slate-500 block text-[10px]">VALORACIÓN IA</span><span className="text-emerald-400 font-bold">{selectedLead.precio ? `${selectedLead.precio.toLocaleString("es-ES")} €` : "—"}</span></div>
              <div><span className="text-slate-500 block text-[10px]">INMUEBLE</span>{[selectedLead.raw_propiedad?.tipo, selectedLead.raw_propiedad?.m2 ? `${selectedLead.raw_propiedad.m2} m²` : null, selectedLead.raw_propiedad?.estado].filter(Boolean).join(" · ") || "—"}</div>
              <div><span className="text-slate-500 block text-[10px]">UTM SOURCE / CAMPAIGN</span>{[selectedLead.utm_source, selectedLead.utm_campaign].filter(Boolean).join(" / ") || "—"}</div>
              <div><span className="text-slate-500 block text-[10px]">URGENCIA / MOTIVO</span>{[selectedLead.venta_urgencia, selectedLead.venta_motivo].filter(Boolean).join(" · ") || "—"}</div>
              <div><span className="text-slate-500 block text-[10px]">OCUPADA / ANUNCIADA</span>{[selectedLead.venta_ocupada ? `Ocupada: ${selectedLead.venta_ocupada}` : null, selectedLead.venta_anunciada ? `Anunciada: ${selectedLead.venta_anunciada}` : null].filter(Boolean).join(" · ") || "—"}</div>
              <div><span className="text-slate-500 block text-[10px]">AGENCIA / ENVÍO</span>{selectedLead.assigned_agency ? `${selectedLead.assigned_agency} (${selectedLead.sent_status || "—"})` : "Sin agencia"}</div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              {selectedLead.raw_propiedad && selectedLead.raw_valoracion && (
                <button
                  type="button"
                  onClick={() => handleDownloadPDF(selectedLead)}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-xl text-white font-semibold"
                >
                  📄 Descargar PDF
                </button>
              )}
              {buildAgencyWaLink(selectedLead) && (
                <a
                  href={buildAgencyWaLink(selectedLead)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-green-500/20 hover:bg-green-500/30 border border-green-400/30 rounded-xl text-green-300 font-semibold"
                >
                  💬 Enviar por WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
