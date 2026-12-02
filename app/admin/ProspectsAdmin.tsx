"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { pbClient } from "@/lib/pocketbase-client";
import {
  COMARCAS_BARCELONA,
  ALL_MUNICIPIOS_BARCELONA,
  PROVINCIAS_CATALUNYA,
  PROVINCIAS_RESTO_ESPANA,
} from "@/lib/barcelonaMunicipalities";

export interface ProspectItem {
  id: string;
  nombre_agencia: string;
  persona_contacto?: string;
  telefono?: string;
  email?: string;
  web?: string;
  ciudad?: string;
  codigo_postal?: string;
  origen?: string;
  estado?: "pendiente" | "contactada" | "interesada" | "prueba_enviada" | "cliente" | "descartada";
  notas?: string;
  created: string;
}

type TemplateKey = "trojan" | "cold" | "followup" | "interested_reply";
type MsgLang = "es" | "ca" | "en";

const STATUS_META: Record<
  NonNullable<ProspectItem["estado"]>,
  { label: string; cls: string }
> = {
  pendiente: {
    label: "Pendiente",
    cls: "bg-slate-800 text-slate-300 border-white/10",
  },
  contactada: {
    label: "Contactada",
    cls: "bg-blue-500/15 text-blue-300 border-blue-400/30",
  },
  interesada: {
    label: "🔥 Interesada",
    cls: "bg-orange-500/20 text-orange-300 border-orange-400/40",
  },
  prueba_enviada: {
    label: "Prueba enviada",
    cls: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  },
  cliente: {
    label: "Cliente activo",
    cls: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  },
  descartada: {
    label: "Descartada",
    cls: "bg-red-500/10 text-red-400 border-red-400/20",
  },
};

function isMobilePhone(phone?: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return false;
  const local = digits.replace(/^34(?=\d{9}$)/, "");
  // En España, 8xx y 9xx son teléfonos fijos -> no tienen WhatsApp
  if (/^[89]\d{8}$/.test(local)) return false;
  // Móviles de España (6xx y 7xx de 9 dígitos)
  if (/^[67]\d{8}$/.test(local)) return true;
  // Otros móviles internacionales
  return digits.length >= 10 && !/^34[89]/.test(digits);
}

function cleanWaPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length === 9 && /^[67]/.test(digits)) {
    return `34${digits}`;
  }
  return digits;
}

function buildMessage(
  template: TemplateKey,
  msgLang: MsgLang,
  p: ProspectItem
): { subject: string; body: string } {
  const nombre = p.persona_contacto || p.nombre_agencia;
  const fallbackZona = msgLang === "ca" ? "la teva zona" : msgLang === "en" ? "your area" : "tu zona";
  const zona = [p.codigo_postal, p.ciudad].filter(Boolean).join(" ") || fallbackZona;
  const landingUrl = `https://calculatucasa.com/inmobiliarias?lang=${msgLang}`;

  if (msgLang === "ca") {
    if (template === "trojan") {
      return {
        subject: `Propietari interessat a vendre a ${zona}`,
        body:
          `Hola ${nombre}, t'escric des de CalculaTuCasa.com.\n\n` +
          `Tenim un propietari a ${zona} que acaba de valorar el seu habitatge i ha indicat intenció de vendre en 1-3 mesos.\n\n` +
          `Us interessa que us passi la seva fitxa completa (telèfon, adreça, m² i valoració) gratis com a prova perquè comproveu com treballem?\n\n` +
          `Més info: ${landingUrl}`,
      };
    }
    if (template === "interested_reply") {
      return {
        subject: `Re: Reserva del primer propietari gratuït a ${zona}`,
        body:
          `Bon dia ${nombre},\n\n` +
          `Moltes gràcies per respondre! Aquesta setmana estem activant la campanya de captació de propietaris a ${zona} i, com que heu estat els primers a respondre, us reservem el primer propietari que entri a la vostra zona 100% gratis perquè comproveu la qualitat del contacte.\n\n` +
          `Per poder enviar-vos la fitxa a l'instant quan entri el propietari:\n` +
          `1. Preferiu rebre-la per aquest correu, per WhatsApp o per Telegram (és automàtic)?\n` +
          `2. Si comproveu que el contacte és real i de qualitat, treballaríeu millor per pagament per lead (45 €/lead sense permanència) o per exclusiva mensual del vostre codi postal?\n\n` +
          `Seguim en contacte!\nSergio\nCalculaTuCasa.com`,
      };
    }
    if (template === "followup") {
      return {
        subject: `Última plaça exclusiva per a ${zona}`,
        body:
          `Hola ${nombre}, aquesta setmana tanquem l'exclusivitat de leads de propietaris per a ${zona} a CalculaTuCasa.com.\n\n` +
          `Si voleu rebre un lead de prova sense compromís abans d'assignar-lo a una altra immobiliària de la zona, podeu veure-ho aquí: ${landingUrl}`,
      };
    }
    return {
      subject: `Propietaris que volen vendre a ${zona}`,
      body:
        `Hola ${nombre}, sóc de CalculaTuCasa.com.\n\n` +
        `Captem propietaris a ${zona} que taxen el seu habitatge amb IA i filtrem la seva urgència de venda. Treballem en exclusiva per codi postal i entreguem la fitxa a l'instant per Telegram o WhatsApp.\n\n` +
        `Aquí pots veure un exemple i demanar 1 lead de prova gratis: ${landingUrl}`,
    };
  }

  if (msgLang === "en") {
    if (template === "trojan") {
      return {
        subject: `Homeowner looking to sell in ${zona}`,
        body:
          `Hi ${nombre}, I'm reaching out from CalculaTuCasa.com.\n\n` +
          `We have a homeowner in ${zona} who just valued their property and indicated they want to sell within 1-3 months.\n\n` +
          `Would you like us to send you their full profile (phone, address, sqm and valuation) as a free trial lead so you can see how we work?\n\n` +
          `More info: ${landingUrl}`,
      };
    }
    if (template === "interested_reply") {
      return {
        subject: `Re: Reserva del primer propietari gratuït a ${zona}`,
        body:
          `Bon dia ${nombre},\n\n` +
          `Moltes gràcies per respondre! Aquesta setmana estem activant la campanya de captació de propietaris a ${zona} i, com que heu estat els primers a respondre, us reservem el primer propietari que entri a la vostra zona 100% gratis perquè comproveu la qualitat del contacte.\n\n` +
          `Per poder enviar-vos la fitxa a l'instant quan entri el propietari:\n` +
          `1. Preferiu rebre-la per aquest correu, per WhatsApp o per Telegram (és automàtic)?\n` +
          `2. Si comproveu que el contacte és real i de qualitat, treballaríeu millor per pagament per lead (45 €/lead sense permanència) o per exclusiva mensual del vostre codi postal?\n\n` +
          `Seguim en contacte!\nSergio\nCalculaTuCasa.com`,
      };
    }
    if (template === "followup") {
      return {
        subject: `Last exclusive spot for ${zona}`,
        body:
          `Hi ${nombre}, this week we are closing the postal code exclusivity for homeowner leads in ${zona} at CalculaTuCasa.com.\n\n` +
          `If you'd like to receive a free trial lead with no obligation before we assign the area to another agency, check it out here: ${landingUrl}`,
      };
    }
    return {
      subject: `Homeowners looking to sell in ${zona}`,
      body:
        `Hi ${nombre}, I'm from CalculaTuCasa.com.\n\n` +
        `We capture homeowners in ${zona} who value their property with our AI and qualify their selling urgency. We work with postal code exclusivity and deliver the full profile instantly via Telegram or WhatsApp.\n\n` +
        `See a sample and request 1 free trial lead here: ${landingUrl}`,
    };
  }

  // Default: Español ("es")
  if (template === "trojan") {
    return {
      subject: `Propietario interesado en vender en ${zona}`,
      body:
        `Hola ${nombre}, te escribo desde CalculaTuCasa.com.\n\n` +
        `Tenemos un propietario en ${zona} que acaba de valorar su vivienda y ha indicado intención de vender en 1-3 meses.\n\n` +
        `¿Os interesa que os pase su ficha completa (teléfono, dirección, m² y valoración) gratis como prueba para que comprobéis cómo trabajamos?\n\n` +
        `Más info: ${landingUrl}`,
    };
  }
  if (template === "interested_reply") {
    return {
      subject: `Re: Reserva del primer propietario gratuito en ${zona}`,
      body:
        `Buenos días ${nombre},\n\n` +
        `¡Muchas gracias por responder! Esta semana estamos activando la campaña de captación de propietarios en ${zona} y, como habéis sido los primeros en responder, os reservamos el primer propietario que entre en vuestra zona 100% gratis para que comprobéis la calidad del contacto.\n\n` +
        `Para poder enviaros la ficha al instante cuando entre el propietario:\n` +
        `1. ¿Preferís recibirla por este correo, por WhatsApp o por Telegram (es automático)?\n` +
        `2. Si comprobáis que el contacto es real y de calidad, ¿trabajaríais mejor por pago por lead (45 €/lead sin permanencia) o por exclusiva mensual de vuestro código postal?\n\n` +
        `¡Seguimos en contacto!\nSergio\nCalculaTuCasa.com`,
    };
  }
  if (template === "followup") {
    return {
      subject: `Última plaza exclusiva para ${zona}`,
      body:
        `Hola ${nombre}, esta semana cerramos la exclusividad de leads de propietarios para ${zona} en CalculaTuCasa.com.\n\n` +
        `Si queréis recibir un lead de prueba sin compromiso antes de asignarlo a otra inmobiliaria de la zona, podéis verlo aquí: ${landingUrl}`,
    };
  }
  return {
    subject: `Propietarios que quieren vender en ${zona}`,
    body:
      `Hola ${nombre}, soy de CalculaTuCasa.com.\n\n` +
      `Captamos propietarios en ${zona} que tasan su vivienda con IA y filtramos su urgencia de venta. Trabajamos en exclusiva por código postal y entregamos la ficha al instante por Telegram o WhatsApp.\n\n` +
      `Aquí puedes ver un ejemplo y pedir 1 lead de prueba gratis: ${landingUrl}`,
  };
}

export default function ProspectsAdmin() {
  const [collapsed, setCollapsed] = useState(true);
  const [prospects, setProspects] = useState<ProspectItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [template, setTemplate] = useState<TemplateKey>("trojan");
  const [msgLang, setMsgLang] = useState<MsgLang>("ca");

  // Form manual / lote / auto-buscador
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [showAutoSearch, setShowAutoSearch] = useState(false);
  const [autoProvincia, setAutoProvincia] = useState<string>("Barcelona");
  const [autoComarca, setAutoComarca] = useState("all");
  const [autoManualMode, setAutoManualMode] = useState(false);
  const [autoCiudad, setAutoCiudad] = useState("Rubí");
  const [autoCp, setAutoCp] = useState("08191");
  const [autoSearching, setAutoSearching] = useState(false);
  const [autoResultMsg, setAutoResultMsg] = useState<string | null>(null);
  const [visitedCps, setVisitedCps] = useState<Record<string, boolean>>({});
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchStatus, setBatchStatus] = useState<{
    current: number;
    total: number;
    label: string;
    inserted: number;
    found: number;
  } | null>(null);
  const stopBatchRef = useRef(false);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [sentEmailIds, setSentEmailIds] = useState<Record<string, boolean>>({});
  const [showCompose, setShowCompose] = useState(false);
  const [composeTo, setComposeTo] = useState("");
  const [composeAgency, setComposeAgency] = useState("");
  const [composeZone, setComposeZone] = useState("Sabadell");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [composeSaveProspect, setComposeSaveProspect] = useState(true);
  const [composeSending, setComposeSending] = useState(false);
  const [composeMsg, setComposeMsg] = useState<string | null>(null);
  const [editingEmailId, setEditingEmailId] = useState<string | null>(null);
  const [editingEmailVal, setEditingEmailVal] = useState("");
  const [editingCpId, setEditingCpId] = useState<string | null>(null);
  const [editingCpVal, setEditingCpVal] = useState("");
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<"now" | "tomorrow_8" | "tomorrow_10" | "afternoon_16" | "custom">("tomorrow_8");
  const [customDateTime, setCustomDateTime] = useState("");
  const [staggerMinutes, setStaggerMinutes] = useState(1);
  const [bulkEmailRunning, setBulkEmailRunning] = useState(false);
  const [bulkEmailResult, setBulkEmailResult] = useState<string | null>(null);
  const [showScheduledList, setShowScheduledList] = useState(false);
  const [scheduledEmails, setScheduledEmails] = useState<any[]>([]);
  const [loadingScheduled, setLoadingScheduled] = useState(false);
  const [cancellingScheduled, setCancellingScheduled] = useState(false);
  const [showSentList, setShowSentList] = useState(false);
  const [sentEmails, setSentEmails] = useState<any[]>([]);
  const [loadingSent, setLoadingSent] = useState(false);
  const [unifyingDuplicates, setUnifyingDuplicates] = useState(false);
  const [emailToast, setEmailToast] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState("");
  const [nombreAgencia, setNombreAgencia] = useState("");
  const [personaContacto, setPersonaContacto] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [web, setWeb] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");
  const [notas, setNotas] = useState("");

  const fetchProspects = useCallback(async () => {
    setLoading(true);
    try {
      const list = await pbClient
        .collection("prospectos_inmobiliarias")
        .getFullList<ProspectItem>({ sort: "-created" });
      setProspects(list);
    } catch (err) {
      console.error("Error al cargar prospectos:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProspects();
    try {
      const saved = localStorage.getItem("visited_agency_cps");
      if (saved) setVisitedCps(JSON.parse(saved));
    } catch {}
  }, [fetchProspects]);

  const markCpVisited = useCallback((cp: string) => {
    if (!cp) return;
    setVisitedCps((prev) => {
      const next = { ...prev, [cp]: true };
      try {
        localStorage.setItem("visited_agency_cps", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const pendingCount = useMemo(
    () => prospects.filter((p) => (p.estado || "pendiente") === "pendiente").length,
    [prospects]
  );

  // Mapa de conteo de agencias por Código Postal y por Municipio
  const cpCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of prospects) {
      const cp = (p.codigo_postal || "").trim();
      if (cp) map[cp] = (map[cp] || 0) + 1;
    }
    return map;
  }, [prospects]);

  const isCpDone = useCallback(
    (cp: string) => (cpCounts[cp] || 0) > 0 || !!visitedCps[cp],
    [cpCounts, visitedCps]
  );

  const selectedMunicipioObj = useMemo(
    () => ALL_MUNICIPIOS_BARCELONA.find((m) => m.nombre === autoCiudad) || null,
    [autoCiudad]
  );

  const handleSelectMunicipio = useCallback(
    (nombreMuni: string, currentCpCounts: Record<string, number> = cpCounts) => {
      setAutoCiudad(nombreMuni);
      const found = ALL_MUNICIPIOS_BARCELONA.find((m) => m.nombre === nombreMuni);
      if (found && found.cps.length > 0) {
        const firstPending = found.cps.find(
          (cp) => !currentCpCounts[cp] && !visitedCps[cp]
        );
        setAutoCp(firstPending || found.cps[0]);
      } else {
        setAutoCp("");
      }
    },
    [cpCounts, visitedCps]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prospects.filter((p) => {
      const st = p.estado || "pendiente";
      if (filterStatus !== "all" && st !== filterStatus) return false;
      if (!q) return true;
      return (
        p.nombre_agencia.toLowerCase().includes(q) ||
        (p.ciudad || "").toLowerCase().includes(q) ||
        (p.codigo_postal || "").toLowerCase().includes(q) ||
        (p.telefono || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q)
      );
    });
  }, [prospects, filterStatus, search]);

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreAgencia.trim()) return;
    try {
      await pbClient.collection("prospectos_inmobiliarias").create({
        nombre_agencia: nombreAgencia.trim(),
        persona_contacto: personaContacto.trim(),
        telefono: telefono.trim(),
        email: email.trim(),
        web: web.trim(),
        ciudad: ciudad.trim(),
        codigo_postal: codigoPostal.trim(),
        origen: "manual",
        estado: "pendiente",
        notas: notas.trim(),
      });
      setNombreAgencia("");
      setPersonaContacto("");
      setTelefono("");
      setEmail("");
      setWeb("");
      setCiudad("");
      setCodigoPostal("");
      setNotas("");
      setShowAdd(false);
      await fetchProspects();
    } catch (err: any) {
      alert("Error al guardar prospecto: " + err.message);
    }
  };

  const handleBulkImport = async () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    let created = 0;
    for (const line of lines) {
      const parts = line.split(/[;,|\t]/).map((s) => s.trim());
      if (!parts[0]) continue;
      try {
        await pbClient.collection("prospectos_inmobiliarias").create({
          nombre_agencia: parts[0],
          telefono: parts[1] || "",
          email: parts[2] || "",
          ciudad: parts[3] || "",
          codigo_postal: parts[4] || "",
          origen: "importado",
          estado: "pendiente",
        });
        created++;
      } catch (err) {
        console.error("Error importando línea:", line, err);
      }
    }
    setBulkText("");
    setShowBulk(false);
    await fetchProspects();
    alert(`Se importaron ${created} inmobiliarias.`);
  };

  const handleAutoSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoCiudad.trim() && !autoCp.trim()) return;
    setAutoSearching(true);
    setAutoResultMsg(null);
    try {
      const res = await fetch("/api/inmobiliarias/buscar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ciudad: autoCiudad.trim(),
          codigo_postal: autoCp.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error al buscar agencias");
      }
      if (autoCp.trim()) markCpVisited(autoCp.trim());
      setAutoResultMsg(
        `✅ Encontradas ${data.found} agencias verificadas en ${[autoCiudad, autoCp].filter(Boolean).join(" ")}: ${data.inserted} nuevas guardadas, ${data.skipped} duplicadas omitidas.`
      );
      const updatedList = await pbClient
        .collection("prospectos_inmobiliarias")
        .getFullList<ProspectItem>({ sort: "-created" });
      setProspects(updatedList);

      // Avanzar automáticamente al siguiente CP pendiente de ese municipio
      if (!autoManualMode && selectedMunicipioObj) {
        const nextCounts: Record<string, number> = {};
        for (const p of updatedList) {
          const cp = (p.codigo_postal || "").trim();
          if (cp) nextCounts[cp] = (nextCounts[cp] || 0) + 1;
        }
        if (autoCp) nextCounts[autoCp] = (nextCounts[autoCp] || 0) + 1;
        const nextPending = selectedMunicipioObj.cps.find(
          (cp) => !nextCounts[cp] && !visitedCps[cp] && cp !== autoCp
        );
        if (nextPending) {
          setAutoCp(nextPending);
        }
      }
    } catch (err: any) {
      setAutoResultMsg(`❌ Error: ${err.message}`);
    } finally {
      setAutoSearching(false);
    }
  };

  const runBatchQueue = async (queue: { ciudad: string; cp: string }[]) => {
    if (queue.length === 0) {
      setAutoResultMsg("✅ Todos los códigos postales seleccionados ya están rastreados.");
      return;
    }
    stopBatchRef.current = false;
    setBatchRunning(true);
    setAutoSearching(true);
    setAutoResultMsg(null);

    let accInserted = 0;
    let accFound = 0;

    for (let i = 0; i < queue.length; i++) {
      if (stopBatchRef.current) break;
      const item = queue[i];
      setAutoCiudad(item.ciudad);
      setAutoCp(item.cp);
      setBatchStatus({
        current: i + 1,
        total: queue.length,
        label: `${item.ciudad} (${item.cp})`,
        inserted: accInserted,
        found: accFound,
      });

      try {
        const res = await fetch("/api/inmobiliarias/buscar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ciudad: item.ciudad,
            codigo_postal: item.cp,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          accInserted += data.inserted || 0;
          accFound += data.found || 0;
          markCpVisited(item.cp);
          setBatchStatus({
            current: i + 1,
            total: queue.length,
            label: `${item.ciudad} (${item.cp})`,
            inserted: accInserted,
            found: accFound,
          });
          const updatedList = await pbClient
            .collection("prospectos_inmobiliarias")
            .getFullList<ProspectItem>({ sort: "-created" });
          setProspects(updatedList);
        }
      } catch (e) {
        console.error("Batch error on", item, e);
      }

      if (i < queue.length - 1 && !stopBatchRef.current) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    setBatchRunning(false);
    setAutoSearching(false);
    setAutoResultMsg(
      stopBatchRef.current
        ? `⏸️ Rastreo automático pausado. Se han guardado +${accInserted} nuevas inmobiliarias (${accFound} verificadas).`
        : `🎉 Rastreo automático completado (${queue.length} CPs): +${accInserted} nuevas inmobiliarias guardadas (${accFound} verificadas).`
    );
  };

  const handleBatchMunicipio = () => {
    if (!selectedMunicipioObj) return;
    const pending = selectedMunicipioObj.cps
      .filter((cp) => !isCpDone(cp))
      .map((cp) => ({ ciudad: selectedMunicipioObj.nombre, cp }));
    const queue =
      pending.length > 0
        ? pending
        : selectedMunicipioObj.cps.map((cp) => ({
            ciudad: selectedMunicipioObj.nombre,
            cp,
          }));
    runBatchQueue(queue);
  };

  const comarcasFilteredByProv = useMemo(
    () =>
      autoProvincia === "all"
        ? COMARCAS_BARCELONA
        : autoProvincia === "catalunya"
        ? COMARCAS_BARCELONA.filter((c) => PROVINCIAS_CATALUNYA.includes(c.provincia))
        : COMARCAS_BARCELONA.filter((c) => c.provincia === autoProvincia),
    [autoProvincia]
  );

  const handleBatchComarca = () => {
    const comarcasPool =
      autoComarca === "all"
        ? comarcasFilteredByProv
        : comarcasFilteredByProv.filter((c) => c.id === autoComarca);
    const queue: { ciudad: string; cp: string }[] = [];
    for (const c of comarcasPool) {
      for (const m of c.municipios) {
        for (const cp of m.cps) {
          if (!isCpDone(cp)) {
            queue.push({ ciudad: m.nombre, cp });
          }
        }
      }
    }
    runBatchQueue(queue);
  };

  const handleStatusChange = async (
    id: string,
    newStatus: NonNullable<ProspectItem["estado"]>
  ) => {
    try {
      await pbClient
        .collection("prospectos_inmobiliarias")
        .update(id, { estado: newStatus });
      setProspects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, estado: newStatus } : p))
      );
    } catch (err: any) {
      alert("Error al actualizar estado: " + err.message);
    }
  };

  const handleConvertToAgency = async (p: ProspectItem) => {
    if (
      !confirm(
        `¿Dar de alta a "${p.nombre_agencia}" como Agencia Activa en el CRM y marcarla como cliente?`
      )
    ) {
      return;
    }
    try {
      await pbClient.collection("inmobiliarias").create({
        nombre: p.nombre_agencia,
        persona_contacto: p.persona_contacto || "",
        telefono: p.telefono || "Sin teléfono",
        email: p.email || "sin-email@pendiente.com",
        direccion: [p.ciudad, p.codigo_postal].filter(Boolean).join(" "),
        pais: "España",
        idioma: "Español",
        acuerdo: "Prueba gratuita",
        notas: p.notas || `Captada desde ${p.origen || "prospección"}`,
        estado: true,
      });
      await handleStatusChange(p.id, "cliente");
      alert(
        `✅ "${p.nombre_agencia}" añadida a Agencias Activas. Ya puedes asignarle sus Códigos Postales en "Agencias Inmobiliarias" -> "Asignación por Zonas".`
      );
    } catch (err: any) {
      alert("Error al convertir a agencia activa: " + err.message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar el prospecto "${name}"?`)) return;
    try {
      await pbClient.collection("prospectos_inmobiliarias").delete(id);
      setProspects((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert("Error al eliminar: " + err.message);
    }
  };

  const handleSendDirectEmail = async (
    p: ProspectItem,
    subject: string,
    text: string
  ) => {
    if (!p.email) return;
    setSendingEmailId(p.id);
    try {
      const res = await fetch("/api/inmobiliarias/enviar-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prospectId: p.id,
          to: p.email,
          subject,
          text,
          lang: msgLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo enviar el correo.");
      }
      setSentEmailIds((prev) => ({ ...prev, [p.id]: true }));
      setProspects((prev) =>
        prev.map((item) =>
          item.id === p.id && (item.estado || "pendiente") === "pendiente"
            ? { ...item, estado: "contactada" }
            : item
        )
      );
    } catch (err: any) {
      alert("Error al enviar email: " + err.message);
    } finally {
      setSendingEmailId(null);
    }
  };

  const openComposerForProspect = (p: ProspectItem) => {
    setComposeTo(p.email || "");
    setComposeAgency(p.persona_contacto || p.nombre_agencia);
    setComposeZone([p.codigo_postal, p.ciudad].filter(Boolean).join(" "));
    setComposeSaveProspect(false);
    setComposeMsg(null);
    const tplToUse: TemplateKey = "interested_reply";
    setTemplate(tplToUse);
    const built = buildMessage(tplToUse, msgLang, p);
    setComposeSubject(built.subject);
    setComposeBody(built.body);
    setShowCompose(true);
    setShowAutoSearch(false);
    setShowBulk(false);
    setShowAdd(false);
  };

  const handlePrefillCompose = (
    tpl: TemplateKey = template,
    l: MsgLang = msgLang,
    agName: string = composeAgency,
    zn: string = composeZone
  ) => {
    const dummy: ProspectItem = {
      id: "compose",
      nombre_agencia: agName.trim() || (l === "ca" ? "equip" : l === "en" ? "team" : "equipo"),
      ciudad: zn.trim(),
      created: "",
    };
    const built = buildMessage(tpl, l, dummy);
    setComposeSubject(built.subject);
    setComposeBody(built.body);
  };

  const handleSendCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) return;
    setComposeSending(true);
    setComposeMsg(null);
    try {
      let createdProspectId: string | undefined;
      if (composeSaveProspect) {
        try {
          const rec = await pbClient.collection("prospectos_inmobiliarias").create({
            nombre_agencia: composeAgency.trim() || composeTo.trim().split("@")[0],
            email: composeTo.trim(),
            ciudad: composeZone.trim(),
            origen: "manual",
            estado: "contactada",
            notas: `Email enviado manualmente: ${composeSubject.trim()}`,
          });
          createdProspectId = rec.id;
        } catch {
          // Si ya existe o falla guardado opcional, continuamos con el envío
        }
      }

      const res = await fetch("/api/inmobiliarias/enviar-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prospectId: createdProspectId,
          to: composeTo.trim(),
          subject: composeSubject.trim(),
          text: composeBody.trim(),
          lang: msgLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo enviar el correo.");
      }
      const sentAddress = composeTo.trim();
      setComposeTo("");
      setComposeMsg(null);
      setShowCompose(false);
      setEmailToast(`✅ Correo enviado correctamente a ${sentAddress} con firma corporativa.`);
      if (composeSaveProspect) await fetchProspects();
    } catch (err: any) {
      setComposeMsg(`❌ Error: ${err.message}`);
    } finally {
      setComposeSending(false);
    }
  };

  const handleSaveRowEmail = async (id: string) => {
    const clean = editingEmailVal.trim();
    try {
      await pbClient.collection("prospectos_inmobiliarias").update(id, { email: clean });
      setProspects((prev) =>
        prev.map((item) => (item.id === id ? { ...item, email: clean } : item))
      );
      setEditingEmailId(null);
      setEditingEmailVal("");
    } catch (err: any) {
      alert("Error al guardar email: " + err.message);
    }
  };

  const handleSaveRowCp = async (id: string) => {
    const clean = editingCpVal.trim();
    try {
      await pbClient.collection("prospectos_inmobiliarias").update(id, { codigo_postal: clean });
      setProspects((prev) =>
        prev.map((item) => (item.id === id ? { ...item, codigo_postal: clean } : item))
      );
      setEditingCpId(null);
      setEditingCpVal("");
    } catch (err: any) {
      alert("Error al guardar CP: " + err.message);
    }
  };

  const selectedProspects = useMemo(
    () => prospects.filter((p) => selectedIds[p.id] && !!(p.email || "").trim()),
    [prospects, selectedIds]
  );

  const filteredWithEmail = useMemo(
    () => filtered.filter((p) => !!(p.email || "").trim()),
    [filtered]
  );

  const allFilteredSelected =
    filteredWithEmail.length > 0 &&
    filteredWithEmail.every((p) => !!selectedIds[p.id]);

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = { ...prev };
        for (const p of filteredWithEmail) delete next[p.id];
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = { ...prev };
        for (const p of filteredWithEmail) next[p.id] = true;
        return next;
      });
    }
  };

  const discardedEmailsSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of prospects) {
      if (p.estado === "descartada" && p.email) {
        s.add(p.email.trim().toLowerCase());
      }
    }
    return s;
  }, [prospects]);

  const selectPendingWithEmail = () => {
    const next: Record<string, boolean> = {};
    const seenEmails = new Set<string>();
    for (const p of filteredWithEmail) {
      const em = (p.email || "").trim().toLowerCase();
      if (!em || discardedEmailsSet.has(em) || seenEmails.has(em)) continue;
      if ((p.estado || "pendiente") === "pendiente") {
        seenEmails.add(em);
        next[p.id] = true;
      }
    }
    setSelectedIds(next);
  };

  const computeBaseScheduleDate = (): Date | null => {
    const now = new Date();
    if (scheduleMode === "now") return null;
    if (scheduleMode === "tomorrow_8") {
      const d = new Date(now);
      d.setDate(d.getDate() + 1);
      d.setHours(8, 0, 0, 0);
      return d;
    }
    if (scheduleMode === "tomorrow_10") {
      const d = new Date(now);
      d.setDate(d.getDate() + 1);
      d.setHours(10, 0, 0, 0);
      return d;
    }
    if (scheduleMode === "afternoon_16") {
      const d = new Date(now);
      if (d.getHours() >= 16) d.setDate(d.getDate() + 1);
      d.setHours(16, 0, 0, 0);
      return d;
    }
    if (scheduleMode === "custom" && customDateTime) {
      const d = new Date(customDateTime);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  const handleBulkSendOrSchedule = async () => {
    if (selectedProspects.length === 0) return;
    const baseDate = computeBaseScheduleDate();
    if (scheduleMode === "custom" && (!baseDate || baseDate.getTime() <= Date.now())) {
      alert("Selecciona una fecha y hora futura válida.");
      return;
    }

    setBulkEmailRunning(true);
    setBulkEmailResult(null);

    // Filtrar automáticamente emails duplicados dentro del lote y emails marcados como "Descartada"
    const seenBatchEmails = new Set<string>();
    const uniqueQueue: ProspectItem[] = [];
    let skippedDupOrDiscarded = 0;

    for (const p of selectedProspects) {
      const em = (p.email || "").trim().toLowerCase();
      if (!em || seenBatchEmails.has(em) || discardedEmailsSet.has(em)) {
        skippedDupOrDiscarded++;
        continue;
      }
      seenBatchEmails.add(em);
      uniqueQueue.push(p);
    }

    if (uniqueQueue.length === 0) {
      setBulkEmailRunning(false);
      setBulkEmailResult(
        "⚠️ Todos los correos seleccionados estaban duplicados o marcados como 'Descartada'. No se envió ninguno."
      );
      return;
    }

    let okCount = 0;
    let errCount = 0;

    for (let i = 0; i < uniqueQueue.length; i++) {
      const p = uniqueQueue[i];
      const msg = buildMessage(template, msgLang, p);
      let scheduledIso: string | undefined;

      if (baseDate) {
        const itemDate = new Date(baseDate.getTime() + i * staggerMinutes * 60000);
        scheduledIso = itemDate.toISOString();
      } else if (i > 0 && staggerMinutes > 0) {
        // Incluso en "Enviar ahora" con >1 correo, escalonar en Resend para proteger reputación anti-spam
        const itemDate = new Date(Date.now() + i * staggerMinutes * 60000);
        scheduledIso = itemDate.toISOString();
      }

      try {
        const res = await fetch("/api/inmobiliarias/enviar-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prospectId: p.id,
            to: p.email,
            subject: msg.subject,
            text: msg.body,
            lang: msgLang,
            scheduledAt: scheduledIso,
          }),
        });
        if (res.ok) {
          okCount++;
          setSentEmailIds((prev) => ({ ...prev, [p.id]: true }));
        } else {
          errCount++;
        }
      } catch {
        errCount++;
      }

      // Pausa de 550ms para respetar el límite de 2 peticiones/seg de Resend y evitar errores 429
      if (i < uniqueQueue.length - 1) {
        await new Promise((r) => setTimeout(r, 550));
      }
    }

    await fetchProspects();
    setBulkEmailRunning(false);
    setSelectedIds({});
    const timeLabel = baseDate
      ? `programados a partir del ${baseDate.toLocaleString("es-ES", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })}`
      : "enviados";
    const skipText =
      skippedDupOrDiscarded > 0
        ? ` (${skippedDupOrDiscarded} duplicados/bajas omitidos automáticamente)`
        : "";
    setBulkEmailResult(
      `✅ ${okCount} correos ${timeLabel} correctamente${skipText}${
        errCount > 0 ? ` (${errCount} con error por límite diario del plan gratuito de Resend)` : ""
      }. Puedes apagar el ordenador: Resend los entrega automáticamente en la hora programada.`
    );
  };

  const fetchScheduledEmails = async () => {
    setLoadingScheduled(true);
    try {
      const res = await fetch("/api/inmobiliarias/programados");
      const data = await res.json();
      if (res.ok) {
        setScheduledEmails(data.items || []);
      }
    } catch (e) {
      console.error("Error consultando programados:", e);
    } finally {
      setLoadingScheduled(false);
    }
  };

  const handleCancelOneScheduled = async (emailId: string, toEmail: string) => {
    try {
      const res = await fetch("/api/inmobiliarias/programados", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel_one", emailId, toEmail }),
      });
      if (res.ok) {
        setScheduledEmails((prev) => prev.filter((item) => item.id !== emailId));
        await fetchProspects();
      } else {
        const d = await res.json();
        alert(d.error || "No se pudo cancelar.");
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    }
  };

  const handleCancelAllScheduled = async () => {
    if (
      !confirm(
        "¿Cancelar TODOS los correos que están programados pendientes de salir en Resend y devolver esas inmobiliarias a estado 'Pendiente'?"
      )
    ) {
      return;
    }
    setCancellingScheduled(true);
    try {
      const res = await fetch("/api/inmobiliarias/programados", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel_all" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al cancelar");
      setScheduledEmails([]);
      setBulkEmailResult(
        `🛑 Se han cancelado ${data.cancelled} correos programados en Resend y las agencias han vuelto a estado 'Pendiente'.`
      );
      await fetchProspects();
    } catch (e: any) {
      alert("Error al cancelar programados: " + e.message);
    } finally {
      setCancellingScheduled(false);
    }
  };

  const fetchSentEmails = async () => {
    setLoadingSent(true);
    try {
      const res = await fetch("/api/inmobiliarias/enviados");
      const data = await res.json();
      if (res.ok) {
        setSentEmails(data.items || []);
      }
    } catch (e) {
      console.error("Error consultando enviados:", e);
    } finally {
      setLoadingSent(false);
    }
  };

  const handleUnifyDuplicates = async () => {
    if (
      !confirm(
        "¿Unificar todas las filas con el mismo email en 1 único registro (juntando sus CPs y conservando su estado)? Esta acción eliminará las filas duplicadas."
      )
    ) {
      return;
    }
    setUnifyingDuplicates(true);
    try {
      const res = await fetch("/api/inmobiliarias/unificar", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al unificar");
      setEmailToast(
        data.deletedCount > 0
          ? `🧹 Listo: unificadas ${data.mergedGroups} agencias y eliminados ${data.deletedCount} registros duplicados.`
          : "🧹 No se encontraron duplicados por email para unificar."
      );
      await fetchProspects();
    } catch (e: any) {
      alert("Error al unificar duplicados: " + e.message);
    } finally {
      setUnifyingDuplicates(false);
    }
  };

  return (
    <section className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden shadow-lg">
      {/* Header */}
      <div
        onClick={() => setCollapsed(!collapsed)}
        className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-lg">🎯</span>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              Captación de Agencias (Prospección B2B)
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-white/10">
                {prospects.length}
              </span>
              {pendingCount > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  {pendingCount} pendientes
                </span>
              )}
            </h2>
            <p className="text-[11px] text-slate-400">
              Solicitudes desde /inmobiliarias y prospección por código postal con WhatsApp / Email en 1 clic
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
          <a
            href="/inmobiliarias"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold transition-colors"
          >
            Ver /inmobiliarias ↗
          </a>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="text-xs text-slate-400 hover:text-white px-2 py-1"
          >
            {collapsed ? "▼ Expandir" : "▲ Ocultar"}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="px-6 pb-6 pt-2 border-t border-white/10 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar agencia, ciudad o CP..."
                className="px-3 py-1.5 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-emerald-400 w-56"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 bg-slate-950 border border-white/10 rounded-lg text-xs text-slate-200 outline-none"
              >
                <option value="all">Todos los estados</option>
                <option value="pendiente">Pendientes</option>
                <option value="contactada">Contactadas</option>
                <option value="interesada">🔥 Interesadas</option>
                <option value="prueba_enviada">Prueba enviada</option>
                <option value="cliente">Clientes activos</option>
                <option value="descartada">Descartadas</option>
              </select>
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as TemplateKey)}
                title="Plantilla usada al pulsar WhatsApp o Email"
                className="px-3 py-1.5 bg-slate-950 border border-blue-400/30 rounded-lg text-xs text-blue-200 outline-none"
              >
                <option value="trojan">Plantilla: Tengo 1 lead en tu CP</option>
                <option value="cold">Plantilla: Primer contacto frío</option>
                <option value="interested_reply">🔥 Respuesta a Interesada (Reserva prueba)</option>
                <option value="followup">Plantilla: Último aviso exclusividad</option>
              </select>
              <select
                value={msgLang}
                onChange={(e) => setMsgLang(e.target.value as MsgLang)}
                title="Idioma del mensaje y del enlace a /inmobiliarias"
                className="px-3 py-1.5 bg-slate-950 border border-emerald-400/30 rounded-lg text-xs text-emerald-200 font-semibold outline-none"
              >
                <option value="ca">Idioma msg: Català (CA)</option>
                <option value="es">Idioma msg: Castellano (ES)</option>
                <option value="en">Idioma msg: English (EN)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !showCompose;
                  setShowCompose(next);
                  setShowAutoSearch(false);
                  setShowBulk(false);
                  setShowAdd(false);
                  if (next && !composeSubject && !composeBody) {
                    handlePrefillCompose();
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-xs font-bold text-indigo-300 border border-indigo-400/40 cursor-pointer"
              >
                ✉️ Enviar a Correo Nuevo
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAutoSearch(!showAutoSearch);
                  setShowCompose(false);
                  setShowBulk(false);
                  setShowAdd(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-xs font-bold text-blue-300 border border-blue-400/40 cursor-pointer"
              >
                🔍 Auto-Buscar Agencias
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBulk(!showBulk);
                  setShowCompose(false);
                  setShowAdd(false);
                  setShowAutoSearch(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-white/10 cursor-pointer"
              >
                📥 Importar lote
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAdd(!showAdd);
                  setShowCompose(false);
                  setShowBulk(false);
                  setShowAutoSearch(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer"
              >
                + Añadir agencia
              </button>
              <button
                type="button"
                disabled={unifyingDuplicates}
                onClick={handleUnifyDuplicates}
                title="Agrupar filas con el mismo email en 1 único registro con todos sus CPs"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-amber-300 border border-amber-400/30 cursor-pointer"
              >
                {unifyingDuplicates ? "⏳ Unificando..." : "🧹 Unificar duplicados"}
              </button>
            </div>
          </div>

          {emailToast && (
            <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-200 font-semibold">
              <span>{emailToast}</span>
              <button
                type="button"
                onClick={() => setEmailToast(null)}
                className="text-emerald-300 hover:text-white cursor-pointer px-1"
              >
                ✕
              </button>
            </div>
          )}

          {/* Redactar y Enviar a un Correo Nuevo */}
          {showCompose && (
            <form
              onSubmit={handleSendCustomEmail}
              className="bg-indigo-950/30 border border-indigo-400/30 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-indigo-200">
                    ✉️ Enviar correo desde info@calculatucasa.com (con Firma Corporativa)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Escribe cualquier dirección de correo. Las respuestas llegarán a info@thelusacia.com.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handlePrefillCompose()}
                  className="px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-indigo-200 text-[11px] font-semibold cursor-pointer"
                >
                  🔄 Cargar plantilla ({msgLang.toUpperCase()})
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="email"
                  required
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  placeholder="Para (Email destino) * ej. info@agencia.com"
                  className="px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-400"
                />
                <input
                  type="text"
                  value={composeAgency}
                  onChange={(e) => setComposeAgency(e.target.value)}
                  placeholder="Nombre inmobiliaria (opcional)"
                  className="px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-400"
                />
                <input
                  type="text"
                  value={composeZone}
                  onChange={(e) => setComposeZone(e.target.value)}
                  placeholder="Ciudad o CP (ej. Sabadell 08201)"
                  className="px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-400"
                />
              </div>

              <input
                type="text"
                required
                value={composeSubject}
                onChange={(e) => setComposeSubject(e.target.value)}
                placeholder="Asunto del correo *"
                className="w-full px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-400"
              />

              <textarea
                rows={5}
                required
                value={composeBody}
                onChange={(e) => setComposeBody(e.target.value)}
                placeholder="Escribe aquí el mensaje... (la firma corporativa con logo de CalculaTuCasa.com se añade automáticamente al pie)"
                className="w-full px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-400"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={composeSaveProspect}
                    onChange={(e) => setComposeSaveProspect(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  Guardar también esta inmobiliaria en la tabla de prospectos
                </label>

                <button
                  type="submit"
                  disabled={composeSending}
                  className="px-5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-colors"
                >
                  {composeSending
                    ? "⏳ Enviando correo..."
                    : "🚀 Enviar correo ahora"}
                </button>
              </div>

              {composeMsg && (
                <p className="text-xs text-slate-200 bg-slate-950/80 border border-white/10 rounded-lg px-3 py-2">
                  {composeMsg}
                </p>
              )}
            </form>
          )}

          {/* Auto-Buscador de Agencias (Flujo A integrado) */}
          {showAutoSearch && (
            <form
              onSubmit={handleAutoSearch}
              className="bg-blue-950/30 border border-blue-400/30 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-blue-200">
                    🤖 Buscador Automático de Inmobiliarias (Toda España · 52 Provincias)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Selecciona Provincia, Comarca/Zona, Municipio y Código Postal (`✅` ya buscados · `⭕` pendientes).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!autoManualMode && (
                    <>
                      <select
                        value={autoProvincia}
                        onChange={(e) => {
                          const prov = e.target.value;
                          setAutoProvincia(prov);
                          setAutoComarca("all");
                          const poolComarcas =
                            prov === "all"
                              ? COMARCAS_BARCELONA
                              : prov === "catalunya"
                              ? COMARCAS_BARCELONA.filter((c) =>
                                  PROVINCIAS_CATALUNYA.includes(c.provincia)
                                )
                              : COMARCAS_BARCELONA.filter((c) => c.provincia === prov);
                          const munis = poolComarcas.flatMap((c) => c.municipios);
                          if (munis.length > 0) {
                            const firstWithPending = munis.find((m) =>
                              m.cps.some((cp) => !isCpDone(cp))
                            );
                            handleSelectMunicipio((firstWithPending || munis[0]).nombre);
                          }
                        }}
                        className="px-2.5 py-1 bg-slate-950 border border-emerald-400/30 rounded-lg text-[11px] text-emerald-200 font-semibold outline-none"
                      >
                        <optgroup label="── CATALUNYA (4 PROVINCIAS) ──">
                          <option value="Barcelona">🏛️ Barcelona (08xxx)</option>
                          <option value="Girona">🏛️ Girona (17xxx)</option>
                          <option value="Tarragona">🏛️ Tarragona (43xxx)</option>
                          <option value="Lleida">🏛️ Lleida (25xxx)</option>
                          <option value="catalunya">🌍 Toda Catalunya (4 provincias)</option>
                        </optgroup>
                        <optgroup label="── RESTO DE ESPAÑA (48 PROVINCIAS) ──">
                          {PROVINCIAS_RESTO_ESPANA.map((p) => (
                            <option key={p} value={p}>
                              🏛️ {p}
                            </option>
                          ))}
                          <option value="all">🇪🇸 Toda España (52 provincias)</option>
                        </optgroup>
                      </select>

                      <select
                        value={autoComarca}
                        onChange={(e) => {
                          const cId = e.target.value;
                          setAutoComarca(cId);
                          const pool =
                            cId === "all"
                              ? comarcasFilteredByProv.flatMap((c) => c.municipios)
                              : comarcasFilteredByProv.find((c) => c.id === cId)?.municipios || [];
                          if (pool.length > 0) {
                            const firstWithPending = pool.find((m) =>
                              m.cps.some((cp) => !isCpDone(cp))
                            );
                            handleSelectMunicipio((firstWithPending || pool[0]).nombre);
                          }
                        }}
                        className="px-2.5 py-1 bg-slate-950 border border-blue-400/30 rounded-lg text-[11px] text-blue-200 outline-none"
                      >
                        <option value="all">
                          📍 Todas las comarcas ({comarcasFilteredByProv.length})
                        </option>
                        {comarcasFilteredByProv.map((c) => {
                          const doneMunis = c.municipios.filter((m) =>
                            m.cps.every((cp) => isCpDone(cp))
                          ).length;
                          return (
                            <option key={c.id} value={c.id}>
                              {c.nombre} ({doneMunis}/{c.municipios.length} completados)
                            </option>
                          );
                        })}
                      </select>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setAutoManualMode(!autoManualMode)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-[11px] text-slate-300 cursor-pointer"
                  >
                    {autoManualMode ? "📋 Volver a lista Catalunya" : "✍️ Otra ciudad manual"}
                  </button>
                </div>
              </div>

              {autoManualMode ? (
                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={autoCiudad}
                    onChange={(e) => setAutoCiudad(e.target.value)}
                    placeholder="Ciudad (ej. Madrid, Girona...)"
                    className="px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-blue-400"
                  />
                  <input
                    type="text"
                    value={autoCp}
                    onChange={(e) => setAutoCp(e.target.value)}
                    placeholder="Código Postal (opcional)"
                    className="px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-blue-400"
                  />
                  <button
                    type="submit"
                    disabled={autoSearching}
                    className="px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-colors"
                  >
                    {autoSearching
                      ? "⏳ Buscando webs y contactos (~6s)..."
                      : "🚀 Buscar y Guardar Agencias"}
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {/* Casilla 1: Selector de Municipio */}
                    <select
                      value={autoCiudad}
                      onChange={(e) => handleSelectMunicipio(e.target.value)}
                      className="px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-blue-400"
                    >
                      {(autoComarca === "all"
                        ? comarcasFilteredByProv
                        : comarcasFilteredByProv.filter((c) => c.id === autoComarca)
                      ).map((comarca) => (
                        <optgroup
                          key={comarca.id}
                          label={`── ${comarca.nombre.toUpperCase()} (${comarca.provincia}) ──`}
                        >
                          {comarca.municipios.map((m) => {
                            const searchedCps = m.cps.filter((cp) => isCpDone(cp)).length;
                            const totalAg = m.cps.reduce((acc, cp) => acc + (cpCounts[cp] || 0), 0);
                            const icon =
                              searchedCps === m.cps.length
                                ? "✅"
                                : searchedCps > 0
                                ? "🟡"
                                : "⭕";
                            return (
                              <option key={m.nombre} value={m.nombre}>
                                {icon} {m.nombre} ({searchedCps}/{m.cps.length} CPs
                                {totalAg > 0 ? ` · ${totalAg} ag.` : searchedCps > 0 ? " · 0 ag." : " · Pendiente"})
                              </option>
                            );
                          })}
                        </optgroup>
                      ))}
                    </select>

                    {/* Casilla 2: Selector de Código Postal del Municipio */}
                    <select
                      value={autoCp}
                      onChange={(e) => setAutoCp(e.target.value)}
                      className="px-3 py-2 bg-slate-950 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-blue-400 font-mono"
                    >
                      {(selectedMunicipioObj?.cps || []).map((cp) => {
                        const count = cpCounts[cp] || 0;
                        const done = isCpDone(cp);
                        return (
                          <option key={cp} value={cp}>
                            {done
                              ? `✅ ${cp} — Ya buscado (${count} agencias)`
                              : `⭕ ${cp} — Pendiente de buscar`}
                          </option>
                        );
                      })}
                      <option value="">
                        🌐 Buscar {autoCiudad} completo (sin filtrar CP)
                      </option>
                    </select>

                    <button
                      type="submit"
                      disabled={autoSearching}
                      className="px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      {autoSearching
                        ? "⏳ Buscando webs y contactos (~6s)..."
                        : `🚀 Buscar ${autoCiudad} ${autoCp}`}
                    </button>
                  </div>

                  {/* Botones de Rastreo Automático por Lote (Municipio completo o Comarca completa) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedMunicipioObj && selectedMunicipioObj.cps.length > 1 && (
                        <button
                          type="button"
                          disabled={autoSearching || batchRunning}
                          onClick={handleBatchMunicipio}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-400/40 text-emerald-200 font-bold text-xs cursor-pointer transition-colors"
                        >
                          ⚡ Auto-Rastrear todo {selectedMunicipioObj.nombre} ({selectedMunicipioObj.cps.filter((cp) => !isCpDone(cp)).length || selectedMunicipioObj.cps.length} CPs)
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={autoSearching || batchRunning}
                        onClick={handleBatchComarca}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-400/40 text-amber-200 font-bold text-xs cursor-pointer transition-colors"
                      >
                        🔥 Auto-Rastrear pendientes de{" "}
                        {autoComarca === "all"
                          ? autoProvincia === "all"
                            ? "Toda España"
                            : autoProvincia === "catalunya"
                            ? "Toda Catalunya"
                            : `Prov. ${autoProvincia}`
                          : comarcasFilteredByProv.find((c) => c.id === autoComarca)?.nombre}
                      </button>
                    </div>

                    {batchRunning && (
                      <button
                        type="button"
                        onClick={() => {
                          stopBatchRef.current = true;
                        }}
                        className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white font-bold text-xs cursor-pointer"
                      >
                        ⏹️ Detener / Pausar
                      </button>
                    )}
                  </div>

                  {/* Barra de progreso en vivo del rastreo automático */}
                  {batchRunning && batchStatus && (
                    <div className="bg-slate-950/90 border border-blue-400/40 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-blue-200 font-bold">
                          ⏳ Rastreando {batchStatus.current} de {batchStatus.total}:{" "}
                          <span className="text-white">{batchStatus.label}</span>
                        </span>
                        <span className="text-emerald-300 font-semibold">
                          +{batchStatus.inserted} nuevas agencias guardadas ({batchStatus.found} verificadas)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
                          style={{
                            width: `${Math.round((batchStatus.current / batchStatus.total) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Píldoras visuales de CPs del municipio seleccionado */}
                  {selectedMunicipioObj && selectedMunicipioObj.cps.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-slate-400 mr-1">
                        CPs de <strong className="text-white">{selectedMunicipioObj.nombre}</strong>:
                      </span>
                      {selectedMunicipioObj.cps.map((cp) => {
                        const count = cpCounts[cp] || 0;
                        const done = isCpDone(cp);
                        const active = autoCp === cp;
                        return (
                          <button
                            key={cp}
                            type="button"
                            onClick={() => setAutoCp(cp)}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition-all cursor-pointer border ${
                              active
                                ? "ring-2 ring-blue-400 "
                                : ""
                            }${
                              done
                                ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                                : "bg-slate-900 text-slate-400 border-white/10 hover:text-white"
                            }`}
                          >
                            {done ? `✅ ${cp} (${count})` : `⭕ ${cp}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
              {autoResultMsg && (
                <p className="text-xs text-slate-200 bg-slate-950/80 border border-white/10 rounded-lg px-3 py-2">
                  {autoResultMsg}
                </p>
              )}
            </form>
          )}

          {/* Form Añadir individual */}
          {showAdd && (
            <form
              onSubmit={handleAddSingle}
              className="bg-slate-950/70 border border-white/10 rounded-xl p-4 grid sm:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                value={nombreAgencia}
                onChange={(e) => setNombreAgencia(e.target.value)}
                placeholder="Nombre inmobiliaria *"
                className="px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white"
              />
              <input
                type="text"
                value={personaContacto}
                onChange={(e) => setPersonaContacto(e.target.value)}
                placeholder="Persona contacto"
                className="px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white"
              />
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Teléfono / WhatsApp"
                className="px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white"
              />
              <input
                type="text"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                placeholder="Ciudad"
                className="px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white"
              />
              <input
                type="text"
                value={codigoPostal}
                onChange={(e) => setCodigoPostal(e.target.value)}
                placeholder="Códigos postales (08201, 08202)"
                className="px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white"
              />
              <input
                type="text"
                value={web}
                onChange={(e) => setWeb(e.target.value)}
                placeholder="Web"
                className="px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Guardar prospecto
              </button>
            </form>
          )}

          {/* Importar lote */}
          {showBulk && (
            <div className="bg-slate-950/70 border border-white/10 rounded-xl p-4 space-y-2">
              <p className="text-xs text-slate-300 font-semibold">
                Pega una agencia por línea con formato: <code>Nombre;Teléfono;Email;Ciudad;CP</code>
              </p>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={"Fincas Sabadell;600111222;info@fincassabadell.com;Sabadell;08201\nInmo Terrassa;611222333;hola@inmoterrassa.es;Terrassa;08221"}
                className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white font-mono"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulk(false)}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  Importar líneas
                </button>
              </div>
            </div>
          )}

          {/* Barra de Selección Masiva y Programación de Envío (Estilo Gmail) */}
          <div className="bg-slate-950/80 border border-white/10 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={selectPendingWithEmail}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 cursor-pointer font-semibold"
              >
                ☑️ Seleccionar pendientes con email (
                {
                  filteredWithEmail.filter(
                    (p) => (p.estado || "pendiente") === "pendiente"
                  ).length
                }
                )
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !showScheduledList;
                  setShowScheduledList(next);
                  if (next) fetchScheduledEmails();
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/30 cursor-pointer font-semibold"
              >
                🕒 Ver / Cancelar Correos Programados
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !showSentList;
                  setShowSentList(next);
                  if (next) fetchSentEmails();
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 cursor-pointer font-semibold"
              >
                📧 Ver enviados
              </button>
              {selectedProspects.length > 0 && (
                <>
                  <span className="text-emerald-300 font-bold">
                    {selectedProspects.length} agencias seleccionadas
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds({})}
                    className="text-slate-400 hover:text-white underline text-[11px] cursor-pointer"
                  >
                    Limpiar selección
                  </button>
                </>
              )}
            </div>

            {selectedProspects.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowScheduleModal(!showScheduleModal);
                  setBulkEmailResult(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-400 hover:to-indigo-400 text-white font-bold text-xs shadow-lg shadow-blue-500/20 cursor-pointer"
              >
                🕒 Enviar / Programar Email en Masa ({selectedProspects.length})
              </button>
            )}
          </div>

          {/* Modal / Panel de Programación de Envío en Masa (Estilo Gmail) */}
          {showScheduleModal && selectedProspects.length > 0 && (
            <div className="bg-indigo-950/40 border border-indigo-400/40 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    🕒 Enviar o Programar envío a {selectedProspects.length} inmobiliarias
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Cada agencia recibirá el correo personalizado con su nombre y código postal en idioma{" "}
                    <strong className="text-emerald-300">{msgLang.toUpperCase()}</strong> y con tu Firma Corporativa.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="text-slate-400 hover:text-white text-sm px-2 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setScheduleMode("tomorrow_8")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    scheduleMode === "tomorrow_8"
                      ? "bg-indigo-500/25 border-indigo-400 text-white font-bold"
                      : "bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/30"
                  }`}
                >
                  <div>🌅 Mañana a las 08:00 AM</div>
                  <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                    Primera hora al abrir la oficina
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScheduleMode("tomorrow_10")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    scheduleMode === "tomorrow_10"
                      ? "bg-indigo-500/25 border-indigo-400 text-white font-bold"
                      : "bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/30"
                  }`}
                >
                  <div>☀️ Mañana a las 10:00 AM</div>
                  <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                    Horario comercial de mañana
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScheduleMode("afternoon_16")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    scheduleMode === "afternoon_16"
                      ? "bg-indigo-500/25 border-indigo-400 text-white font-bold"
                      : "bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/30"
                  }`}
                >
                  <div>🌆 A las 16:00 PM</div>
                  <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                    Apertura de turno de tarde
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScheduleMode("now")}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    scheduleMode === "now"
                      ? "bg-emerald-500/25 border-emerald-400 text-white font-bold"
                      : "bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/30"
                  }`}
                >
                  <div>🚀 Enviar ahora mismo</div>
                  <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                    Salida inmediata escalonada
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950/70 border border-white/10 rounded-xl p-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={scheduleMode === "custom"}
                      onChange={() => setScheduleMode("custom")}
                      className="accent-indigo-500"
                    />
                    <span className="font-semibold text-slate-200">
                      📅 Elegir otra fecha y hora:
                    </span>
                  </label>
                  <input
                    type="datetime-local"
                    value={customDateTime}
                    onChange={(e) => {
                      setScheduleMode("custom");
                      setCustomDateTime(e.target.value);
                    }}
                    className="px-2.5 py-1.5 bg-slate-900 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-400"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400 text-[11px]">
                    Espaciar envíos (anti-spam):
                  </span>
                  <select
                    value={staggerMinutes}
                    onChange={(e) => setStaggerMinutes(Number(e.target.value))}
                    className="px-2 py-1 bg-slate-900 border border-white/10 rounded-lg text-xs text-emerald-300 outline-none"
                  >
                    <option value={1}>1 min entre cada correo (Recomendado)</option>
                    <option value={2}>2 min entre cada correo</option>
                    <option value={0}>Sin espaciar (todos a la vez)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-slate-400">
                  💡 Los correos quedan programados en los servidores de <strong>Resend</strong>: puedes cerrar la web o apagar el ordenador y se enviarán solos a la hora elegida.
                </p>
                <button
                  type="button"
                  disabled={bulkEmailRunning}
                  onClick={handleBulkSendOrSchedule}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 cursor-pointer"
                >
                  {bulkEmailRunning
                    ? "⏳ Programando lote en Resend..."
                    : scheduleMode === "now"
                    ? `🚀 Confirmar envío ahora (${selectedProspects.length} correos)`
                    : `🕒 Confirmar programación (${selectedProspects.length} correos)`}
                </button>
              </div>
            </div>
          )}

          {bulkEmailResult && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-xl px-4 py-2.5">
              <span>{bulkEmailResult}</span>
              <button
                type="button"
                disabled={cancellingScheduled}
                onClick={handleCancelAllScheduled}
                className="px-3 py-1 rounded-lg bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
              >
                {cancellingScheduled
                  ? "⏳ Cancelando en Resend..."
                  : "🛑 Cancelar programación"}
              </button>
            </div>
          )}

          {/* Panel de Correos Programados en Resend (con cancelación individual o total) */}
          {showScheduledList && (
            <div className="bg-slate-950/90 border border-amber-400/30 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <h3 className="text-xs font-bold text-amber-300">
                    🕒 Correos Programados en Resend pendientes de envío ({scheduledEmails.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Puedes cancelar cualquier correo individual o cancelar todo el lote antes de que llegue la hora de envío.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={fetchScheduledEmails}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                  >
                    🔄 Actualizar
                  </button>
                  {scheduledEmails.length > 0 && (
                    <button
                      type="button"
                      disabled={cancellingScheduled}
                      onClick={handleCancelAllScheduled}
                      className="px-3 py-1 rounded-lg bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white font-bold text-[11px] cursor-pointer"
                    >
                      {cancellingScheduled
                        ? "⏳ Cancelando todos..."
                        : `🛑 Cancelar TODOS (${scheduledEmails.length})`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowScheduledList(false)}
                    className="text-slate-400 hover:text-white text-xs px-1.5 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {loadingScheduled ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  Consultando correos programados en Resend...
                </p>
              ) : scheduledEmails.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  No hay ningún correo programado pendiente de envío en este momento.
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-white/5 text-xs">
                  {scheduledEmails.map((item) => {
                    const recipient = Array.isArray(item.to) ? item.to[0] : item.to;
                    return (
                      <div
                        key={item.id}
                        className="py-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-bold text-white">{recipient}</span>
                          <span className="text-slate-400 ml-2">{item.subject}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[11px] text-amber-300 font-mono">
                            🕒 {item.scheduled_at ? new Date(item.scheduled_at).toLocaleString("es-ES") : "Programado"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCancelOneScheduled(item.id, recipient)}
                            className="px-2 py-0.5 rounded bg-red-500/20 hover:bg-red-500/30 border border-red-400/30 text-red-300 text-[11px] font-semibold cursor-pointer"
                          >
                            ❌ Cancelar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Panel de Correos Enviados recientemente (Resend) */}
          {showSentList && (
            <div className="bg-slate-950/90 border border-emerald-400/30 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <h3 className="text-xs font-bold text-emerald-300">
                    📧 Historial de Correos Enviados desde CalculaTuCasa.com ({sentEmails.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Últimos envíos registrados en Resend y su estado de entrega. Las respuestas entrantes llegan a info@thelusacia.com.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={fetchSentEmails}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                  >
                    🔄 Actualizar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSentList(false)}
                    className="text-slate-400 hover:text-white text-xs px-1.5 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {loadingSent ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  Consultando historial de envíos en Resend...
                </p>
              ) : sentEmails.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  No hay correos enviados registrados todavía.
                </p>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-white/5 text-xs">
                  {sentEmails.map((item) => {
                    const recipient = Array.isArray(item.to) ? item.to.join(", ") : item.to;
                    const ev = item.last_event || "sent";
                    const badgeCls =
                      ev === "delivered"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                        : ev === "bounced" || ev === "complained" || ev === "failed"
                        ? "bg-red-500/20 text-red-300 border-red-400/30"
                        : "bg-blue-500/20 text-blue-300 border-blue-400/30";
                    const evLabel =
                      ev === "delivered"
                        ? "✅ Entregado"
                        : ev === "bounced"
                        ? "❌ Rebotado"
                        : ev === "complained"
                        ? "⚠️ Marcado spam"
                        : ev === "delivery_delayed"
                        ? "⏳ Retrasado"
                        : "📤 Enviado";
                    return (
                      <div
                        key={item.id}
                        className="py-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-white">{recipient}</span>
                          <span className="text-slate-400 ml-2">{item.subject}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${badgeCls}`}
                          >
                            {evLabel}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {item.created_at
                              ? new Date(item.created_at).toLocaleString("es-ES")
                              : ""}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tabla */}
          {loading ? (
            <p className="text-xs text-slate-400 py-4 text-center">Cargando prospectos...</p>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No hay inmobiliarias en esta vista todavía.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px]">
                    <th className="py-2.5 pr-2 w-8">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        title="Seleccionar todas las de esta vista con email"
                        className="accent-indigo-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 pr-3">Agencia</th>
                    <th className="py-2.5 px-3">Zona / CP</th>
                    <th className="py-2.5 px-3">Contacto</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 pl-3 text-right">Acciones rápidas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((p) => {
                    const st = p.estado || "pendiente";
                    const meta = STATUS_META[st] || STATUS_META.pendiente;
                    const msg = buildMessage(template, msgLang, p);
                    const hasMobile = isMobilePhone(p.telefono);
                    const waHref =
                      p.telefono && hasMobile
                        ? `https://wa.me/${cleanWaPhone(p.telefono)}?text=${encodeURIComponent(msg.body)}`
                        : null;
                    const mailHref = p.email
                      ? `mailto:${p.email}?subject=${encodeURIComponent(msg.subject)}&body=${encodeURIComponent(msg.body)}`
                      : null;

                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-2 align-top">
                          <input
                            type="checkbox"
                            disabled={!p.email}
                            checked={!!selectedIds[p.id]}
                            onChange={(e) =>
                              setSelectedIds((prev) => ({
                                ...prev,
                                [p.id]: e.target.checked,
                              }))
                            }
                            title={
                              p.email
                                ? "Seleccionar para envío en masa"
                                : "Añade un email primero para seleccionarla"
                            }
                            className="accent-indigo-500 cursor-pointer disabled:opacity-20"
                          />
                        </td>
                        <td className="py-3 pr-3 align-top">
                          <div className="font-bold text-white">{p.nombre_agencia}</div>
                          {p.persona_contacto && (
                            <div className="text-[11px] text-slate-400">{p.persona_contacto}</div>
                          )}
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300">
                            {p.origen === "landing_inmobiliarias"
                              ? "🌐 Landing B2B"
                              : p.origen === "auto_buscador"
                              ? "🤖 Auto-Buscador"
                              : p.origen || "Manual"}
                          </span>
                          {p.notas && (
                            <p className="text-[11px] text-slate-400 mt-1 max-w-xs truncate" title={p.notas}>
                              {p.notas}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top text-slate-200">
                          <div>{p.ciudad || "—"}</div>
                          {editingCpId === p.id ? (
                            <div className="flex items-center gap-1 pt-0.5">
                              <input
                                type="text"
                                value={editingCpVal}
                                onChange={(e) => setEditingCpVal(e.target.value)}
                                placeholder="08201, 08202"
                                className="px-2 py-0.5 bg-slate-950 border border-emerald-400/40 rounded text-[11px] text-white outline-none w-28 font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRowCp(p.id)}
                                className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] cursor-pointer"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCpId(null)}
                                className="text-[10px] text-slate-400 hover:text-white px-1 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <div className="text-[11px] text-emerald-300 font-mono flex items-center gap-1">
                              <span>{p.codigo_postal ? `CP: ${p.codigo_postal}` : "Sin CP"}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCpId(p.id);
                                  setEditingCpVal(p.codigo_postal || "");
                                }}
                                title="Editar códigos postales"
                                className="text-[10px] text-slate-500 hover:text-white cursor-pointer"
                              >
                                ✏️
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top text-slate-300 space-y-0.5">
                          {p.telefono && (
                            <div>
                              {hasMobile ? "📱" : "☎️"} {p.telefono}
                              {!hasMobile && (
                                <span className="ml-1 text-[10px] text-slate-500">(fijo)</span>
                              )}
                            </div>
                          )}
                          {editingEmailId === p.id ? (
                            <div className="flex items-center gap-1 pt-0.5">
                              <input
                                type="email"
                                value={editingEmailVal}
                                onChange={(e) => setEditingEmailVal(e.target.value)}
                                placeholder="info@agencia.com"
                                className="px-2 py-1 bg-slate-950 border border-blue-400/40 rounded text-[11px] text-white outline-none w-40"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRowEmail(p.id)}
                                className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] cursor-pointer"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingEmailId(null)}
                                className="text-[10px] text-slate-400 hover:text-white px-1 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ) : p.email ? (
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                              <span>✉️ {p.email}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingEmailId(p.id);
                                  setEditingEmailVal(p.email || "");
                                }}
                                title="Editar email"
                                className="text-[10px] text-slate-500 hover:text-white cursor-pointer"
                              >
                                ✏️
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEmailId(p.id);
                                setEditingEmailVal("");
                              }}
                              className="text-[11px] text-blue-400 hover:underline cursor-pointer block"
                            >
                              + Añadir email
                            </button>
                          )}
                          {p.web && (
                            <a
                              href={p.web.startsWith("http") ? p.web : `https://${p.web}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-blue-400 hover:underline block"
                            >
                              {p.web}
                            </a>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <select
                            value={st}
                            onChange={(e) =>
                              handleStatusChange(
                                p.id,
                                e.target.value as NonNullable<ProspectItem["estado"]>
                              )
                            }
                            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold outline-none cursor-pointer ${meta.cls}`}
                          >
                            <option value="pendiente">Pendiente</option>
                            <option value="contactada">Contactada</option>
                            <option value="interesada">🔥 Interesada</option>
                            <option value="prueba_enviada">Prueba enviada</option>
                            <option value="cliente">Cliente activo</option>
                            <option value="descartada">Descartada</option>
                          </select>
                        </td>
                        <td className="py-3 pl-3 align-top">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  if (st === "pendiente") {
                                    handleStatusChange(p.id, "contactada");
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 font-semibold"
                              >
                                💬 WhatsApp
                              </a>
                            )}
                            {p.email && (
                              <>
                                <button
                                  type="button"
                                  disabled={sendingEmailId === p.id}
                                  onClick={() =>
                                    handleSendDirectEmail(p, msg.subject, msg.body)
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 disabled:opacity-50 border border-blue-400/30 text-blue-300 font-semibold cursor-pointer"
                                >
                                  {sendingEmailId === p.id
                                    ? "⏳ Enviando..."
                                    : sentEmailIds[p.id]
                                    ? "✅ Email enviado"
                                    : "✉️ Enviar Email"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openComposerForProspect(p)}
                                  title="Abrir redactor con la respuesta para inmobiliaria interesada"
                                  className="px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/30 text-indigo-300 font-semibold cursor-pointer"
                                >
                                  📝 Responder
                                </button>
                              </>
                            )}
                            {st !== "cliente" && (
                              <button
                                type="button"
                                onClick={() => handleConvertToAgency(p)}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-300 font-semibold cursor-pointer"
                              >
                                ✅ Activar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id, p.nombre_agencia)}
                              className="px-2 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                              title="Eliminar"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
