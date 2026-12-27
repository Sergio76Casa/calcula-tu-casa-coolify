import { NextResponse } from "next/server";
import { pbCreate, pbUpdate, pbList } from "@/lib/pocketbase";
import { cleanPhone, sendTelegramAlert } from "@/lib/telegram";
import { legacyUrgencyFromCampaign, formatCampaign } from "@/lib/campaign";
import {
  getDeliveryMode, extractOrLookupPostalCode, pickAllowed, situacionLines,
  SITUACION_OCUPADA, SITUACION_ANUNCIADA, SITUACION_MOTIVO,
} from "@/lib/leadHelpers";


async function handleRoutingAndNotification(
  lead: any,
  propiedadId: string,
  isHotLead = false,
  urgencia?: string,
  estadoVenta?: string
) {
  try {
    const props = await pbList("propiedades", `id = '${propiedadId}'`);
    if (props.length === 0) return;
    const propiedad = props[0];

    let valoracion: any = null;
    try {
      const vals = await pbList("valoraciones", `propiedad_id = '${propiedadId}'`);
      if (vals.length > 0) valoracion = vals[vals.length - 1];
    } catch {
      // silencioso
    }

    const cp = await extractOrLookupPostalCode(propiedad.direccion_completa);

    let agency: any = null;
    if (cp) {
      const zones = await pbList("zonas_inmobiliarias", `codigo_postal = '${cp}'`);
      if (zones.length > 0) {
        const zone = zones[0];
        const agencies = await pbList("inmobiliarias", `id = '${zone.inmobiliaria_id}'`);
        if (agencies.length > 0 && agencies[0].estado) {
          agency = agencies[0];
        }
      }
    }

    const deliveryMode = await getDeliveryMode();
    // La urgencia SOLO sale de venta_urgencia (nunca de utm_campaign).
    const urg: string = urgencia || lead.venta_urgencia || "";
    const campaignText = formatCampaign(lead, true);
    const contactPhone = lead.telefono_final || lead.telefono;

    let leadDetails = "";
    if (isHotLead) {
      leadDetails += `🔥 *¡LEAD INTERESADO EN VENDER!* (Hot Lead)\n\n`;
      leadDetails += `👤 *Datos del Propietario:*\n`;
      leadDetails += `• *Nombre:* ${lead.nombre}\n`;
      leadDetails += `• *Teléfono:* ${contactPhone}\n`;
      if (lead.email) leadDetails += `• *Email:* ${lead.email}\n`;
      leadDetails += `\n📋 *Detalles de Venta:*\n`;
      leadDetails += `• *Urgencia:* ${urgencia || "No especificada"}\n`;
      leadDetails += `• *Estado del inmueble:* ${estadoVenta || "No especificado"}\n`;
      for (const s of situacionLines(lead)) {
        leadDetails += `• *${s.label}:* ${s.value}\n`;
      }
    } else {
      leadDetails += `🔔 *Nuevo Lead Registrado*\n\n`;
      leadDetails += `👤 *Datos del Propietario:*\n`;
      leadDetails += `• *Nombre:* ${lead.nombre}\n`;
      leadDetails += `• *Teléfono:* ${contactPhone}\n`;
      if (lead.email) leadDetails += `• *Email:* ${lead.email}\n`;
    }

    const tipoLabel = propiedad.tipo_propiedad || "Vivienda";
    const habLabel = propiedad.habitaciones ? `${propiedad.habitaciones} hab.` : "No indicado";
    const ascLabel = propiedad.ascensor === true ? "Sí" : propiedad.ascensor === false ? "No" : "No indicado";
    const jarLabel = propiedad.jardin === true ? "Sí" : propiedad.jardin === false ? "No" : "No indicado";
    const garTitle = propiedad.tipo_propiedad === "piso" ? "Plaza de parking" : "Garaje";
    const garLabel = propiedad.garaje === true ? "Sí" : propiedad.garaje === false ? "No" : "No indicado";
    const certLabel = propiedad.certificado_energetico
      ? propiedad.certificado_energetico === "pending"
        ? "Pendiente"
        : propiedad.certificado_energetico.toUpperCase()
      : "No indicado";
    const precioLabel = valoracion?.precio_sugerido
      ? `${Number(valoracion.precio_sugerido).toLocaleString("es-ES")} €`
      : "No disponible";

    leadDetails += `\n📍 *Propiedad:*\n`;
    leadDetails += `• *Dirección:* ${propiedad.direccion_completa}\n`;
    leadDetails += `• *Código Postal:* ${cp || "No detectado"}\n`;
    leadDetails += `• *Tipo:* ${tipoLabel} | *Superficie:* ${propiedad.m2_construidos} m²\n`;
    leadDetails += `• *Habitaciones:* ${habLabel} | *Estado:* ${propiedad.estado_conservacion}\n`;
    leadDetails += `• *Ascensor:* ${ascLabel} | *Jardín/Terraza:* ${jarLabel}\n`;
    leadDetails += `• *${garTitle}:* ${garLabel}\n`;
    leadDetails += `• *Cert. Energético:* ${certLabel}\n`;
    leadDetails += `• *Valoración IA:* ${precioLabel}\n`;
    if (campaignText) {
      leadDetails += `\n📣 *Campaña:* \`${campaignText}\`\n`;
    }

    if (!agency) {
      await sendTelegramAlert(
        `${leadDetails}\n⚠️ *Sin agencia asignada para el CP ${cp || "desconocido"}.*`
      );
      return;
    }

    const waLines = [
      `Hola ${agency.nombre}, tenemos un nuevo propietario interesado en tu zona (${cp}).`,
      ``,
      `👤 *Datos del Propietario:*`,
      `- Nombre: ${lead.nombre}`,
      `- Teléfono: ${contactPhone}`,
      lead.email ? `- Email: ${lead.email}` : null,
      urg ? `- Urgencia/Intención: ${urg}` : null,
      estadoVenta ? `- Situación venta: ${estadoVenta}` : null,
      ...situacionLines(lead).map((s) => `- ${s.label}: ${s.value}`),
      ``,
      `🏠 *Datos de la Vivienda:*`,
      `- Dirección: ${propiedad.direccion_completa}`,
      `- Tipo: ${tipoLabel}`,
      `- Superficie: ${propiedad.m2_construidos} m²`,
      `- Habitaciones: ${habLabel}`,
      `- Estado: ${propiedad.estado_conservacion}`,
      `- Ascensor: ${ascLabel}`,
      `- Jardín/Terraza: ${jarLabel}`,
      `- ${garTitle}: ${garLabel}`,
      `- Cert. Energético: ${certLabel}`,
      `- Valoración estimada IA: ${precioLabel}`,
      campaignText ? `` : null,
      campaignText ? `📣 Campaña: ${campaignText}` : null,
    ].filter((line) => line !== null);

    const waText = waLines.join("\n");
    const waLink = `https://wa.me/${cleanPhone(agency.telefono)}?text=${encodeURIComponent(waText)}`;

    // Modo Automático y la agencia tiene Telegram Chat ID configurado
    if (deliveryMode === "auto" && agency.telegram_chat_id) {
      const agencySent = await sendTelegramAlert(
        `🏠 *Nuevo Propietario en tu Zona (${cp}) — CalculaTuCasa.com*\n\n` +
        `👤 *Nombre:* ${lead.nombre}\n` +
        `📞 *Teléfono:* ${contactPhone}\n` +
        (lead.email ? `✉️ *Email:* ${lead.email}\n` : "") +
        `\n📋 *Ficha del Inmueble:*\n` +
        `• *Dirección:* ${propiedad.direccion_completa}\n` +
        `• *Tipo:* ${tipoLabel} | *Superficie:* ${propiedad.m2_construidos} m²\n` +
        `• *Habitaciones:* ${habLabel} | *Estado:* ${propiedad.estado_conservacion}\n` +
        `• *Ascensor:* ${ascLabel} | *Jardín/Terraza:* ${jarLabel}\n` +
        `• *${garTitle}:* ${garLabel}\n` +
        `• *Cert. Energético:* ${certLabel}\n` +
        `• *Valoración IA:* ${precioLabel}` +
        (urg ? `\n🔥 *Urgencia:* ${urg}` : "") +
        (estadoVenta ? `\n📌 *Situación:* ${estadoVenta}` : "") +
        situacionLines(lead).map((s) => `\n📌 *${s.label}:* ${s.value}`).join("") +
        (campaignText ? `\n📣 *Campaña:* \`${campaignText}\`` : ""),
        agency.telegram_chat_id.trim()
      );

      if (agencySent) {
        await sendTelegramAlert(
          `✅ *Lead enviado automáticamente a ${agency.nombre}* (CP ${cp})\n\n` +
          `👤 ${lead.nombre} (${contactPhone})\n📍 ${propiedad.direccion_completa}`
        );
        return;
      }
    }

    // Modo Manual (o Automático sin Telegram Chat ID en la agencia)
    let adminMsg = leadDetails;
    if (deliveryMode === "auto" && !agency.telegram_chat_id) {
      adminMsg += `\n⚠️ *Modo Automático activo*, pero *${agency.nombre}* no tiene *Telegram Chat ID* configurado.\n`;
    }
    adminMsg += `\n🏢 *Agencia Asignada (CP ${cp}):*\n`;
    adminMsg += `• *Nombre:* ${agency.nombre}\n`;
    adminMsg += `• *Teléfono:* ${agency.telefono}\n`;
    adminMsg += `• *Email:* ${agency.email}`;

    await sendTelegramAlert(adminMsg, undefined, [
      [{ text: `💬 Enviar lead por WhatsApp a ${agency.nombre}`, url: waLink }],
    ]);
  } catch (err) {
    console.error("[handleRoutingAndNotification Error]", err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      propiedad_id,
      nombre,
      telefono,
      email,
      test_variant,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      utm_term,
      lang,
      consentimiento,
      consentimiento_texto,
    } = body;
    const utm = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : null);

    if (consentimiento !== true) {
      return NextResponse.json(
        { error: "Es necesario aceptar la política de privacidad para continuar." },
        { status: 400 }
      );
    }

    // Si utm_campaign trae una urgencia heredada (enlaces antiguos de ManyChat), se copia a venta_urgencia.
    const legacyUrgency = legacyUrgencyFromCampaign(utm(utm_campaign));
    const extraUtms = { utm_medium: utm(utm_medium), utm_content: utm(utm_content), utm_term: utm(utm_term) };
    const leadData = {
      propiedad_id,
      nombre,
      telefono,
      email,
      test_variant,
      utm_source: utm(utm_source),
      utm_campaign: utm(utm_campaign),
      ...(legacyUrgency ? { venta_urgencia: legacyUrgency } : {}),
      lang,
      consentimiento: true,
      consentimiento_fecha: new Date().toISOString(),
      consentimiento_texto: typeof consentimiento_texto === "string" ? consentimiento_texto.slice(0, 600) : "",
      pdf_downloaded: false,
      quiere_vender: false,
    };

    // Si los campos utm_medium/content/term aún no existen en PocketBase, se reintenta sin ellos
    // para que el alta del lead NUNCA falle por desplegar el código antes de crear los campos.
    let data: any;
    try {
      data = await pbCreate("leads", { ...leadData, ...extraUtms });
    } catch (err) {
      console.warn("[api/lead] alta con UTMs extra falló, reintentando sin ellas:", err instanceof Error ? err.message : err);
      data = await pbCreate("leads", leadData);
    }

    handleRoutingAndNotification({ ...extraUtms, ...data }, propiedad_id).catch(console.error);

    return NextResponse.json({ success: true, lead: { id: data.id } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error interno";
    console.error("[api/lead/POST]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { leadId, action } = body;

    if (!leadId) {
      return NextResponse.json({ error: "Falta leadId" }, { status: 400 });
    }

    if (action === "download") {
      await pbUpdate("leads", leadId, { pdf_downloaded: true });
      return NextResponse.json({ success: true });
    }

    if (action === "sell") {
      const { urgencia, estado, telefono, ocupada, anunciada, motivo } = body;
      const updatedLead = await pbUpdate("leads", leadId, {
        quiere_vender: true,
        venta_urgencia: urgencia,
        venta_estado: estado,
        venta_ocupada: pickAllowed(ocupada, SITUACION_OCUPADA),
        venta_anunciada: pickAllowed(anunciada, SITUACION_ANUNCIADA),
        venta_motivo: pickAllowed(motivo, SITUACION_MOTIVO),
        telefono_final: telefono ? telefono.trim() : null,
      });

      handleRoutingAndNotification(updatedLead, updatedLead.propiedad_id, true, urgencia, estado).catch(console.error);

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error interno";
    console.error("[api/lead/PATCH]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
