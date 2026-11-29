import { NextResponse } from "next/server";
import { pbUpdate } from "@/lib/pocketbase";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function linkifyHtml(escapedText: string): string {
  return escapedText.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" style="color:#0284c7;text-decoration:underline;font-weight:600;">$1</a>'
  );
}

function buildCorporateHtml(text: string, lang: string = "es"): string {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;line-height:1.6;color:#1e293b;font-size:15px;">${linkifyHtml(
          escapeHtml(p)
        ).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");

  const roleText =
    lang === "ca"
      ? "Departament d'Agències Col·laboradores · Captació de Propietaris amb IA"
      : lang === "en"
      ? "Partner Agencies Department · AI Homeowner Acquisition"
      : "Departamento de Agencias Colaboradoras · Captación de Propietarios con IA";

  const badgeText =
    lang === "ca"
      ? "Exclusivitat per Codi Postal · Entrega per Telegram i WhatsApp"
      : lang === "en"
      ? "Postal Code Exclusivity · Instant Telegram & WhatsApp Delivery"
      : "Exclusividad por Código Postal · Entrega por Telegram y WhatsApp";

  const unsubText =
    lang === "ca"
      ? "Si no desitges rebre més comunicacions comercials, respon a aquest correu indicant \"Baja\"."
      : lang === "en"
      ? "If you prefer not to receive further commercial communications, reply to this email with \"Unsubscribe\"."
      : "Si no deseas recibir más comunicaciones comerciales, responde a este correo indicando \"Baja\".";

  const agencyUrl = `https://calculatucasa.com/inmobiliarias?lang=${lang}`;

  return `<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="utf-8"/></head>
<body style="margin:0;padding:20px;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;">
    ${paragraphs}

    <!-- Firma Corporativa -->
    <table cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;padding-top:18px;border-top:2px solid #e2e8f0;width:100%;max-width:520px;">
      <tr>
        <td valign="top" style="width:48px;padding-right:14px;">
          <div style="width:44px;height:44px;border-radius:10px;background:linear-gradient(135deg,#10b981,#0284c7);background-color:#0284c7;color:#ffffff;font-weight:900;font-size:22px;line-height:44px;text-align:center;font-family:Arial,sans-serif;">
            C
          </div>
        </td>
        <td valign="top" style="font-size:13px;line-height:1.5;color:#334155;">
          <div style="font-size:15px;font-weight:800;color:#0f172a;letter-spacing:-0.2px;">
            CalculaTuCasa.com
          </div>
          <div style="color:#0f766e;font-weight:600;font-size:12.5px;">
            ${roleText}
          </div>
          <div style="color:#64748b;font-size:12px;margin-top:2px;">
            ${badgeText}
          </div>
          <div style="margin-top:8px;font-size:12.5px;">
            🌐 <a href="${agencyUrl}" style="color:#0284c7;text-decoration:none;font-weight:600;">calculatucasa.com/inmobiliarias</a>
            &nbsp;·&nbsp;
            ✉️ <a href="mailto:info@calculatucasa.com" style="color:#334155;text-decoration:none;">info@calculatucasa.com</a>
          </div>
        </td>
      </tr>
    </table>

    <p style="margin-top:18px;font-size:11px;color:#94a3b8;line-height:1.4;">
      Lobador LLC · 2105 Vista Oeste St NW, Suite E-1351, Albuquerque, NM 87120 · <a href="https://calculatucasa.com/privacidad" style="color:#94a3b8;text-decoration:underline;">Privacidad</a><br/>
      ${unsubText}
    </p>
  </div>
</body>
</html>`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { prospectId, to, subject, text, lang = "es", scheduledAt } = body;

    if (!to || !subject || !text) {
      return NextResponse.json(
        { error: "Faltan destinatario (to), asunto (subject) o mensaje (text)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Falta configurar RESEND_API_KEY en las variables de entorno de Coolify.",
        },
        { status: 500 }
      );
    }

    const from =
      process.env.EMAIL_FROM || "CalculaTuCasa.com <info@calculatucasa.com>";
    const replyTo = process.env.EMAIL_REPLY_TO || "info@thelusacia.com";
    const html = buildCorporateHtml(text, lang);

    const payload: Record<string, any> = {
      from,
      to: [to.trim()],
      reply_to: replyTo,
      subject,
      text,
      html,
    };
    if (scheduledAt && typeof scheduledAt === "string" && scheduledAt.trim()) {
      payload.scheduled_at = scheduledAt.trim();
    }

    let res: Response | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1100));
        continue;
      }
      break;
    }

    if (!res) {
      return NextResponse.json({ error: "No hubo respuesta de Resend" }, { status: 500 });
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            data?.message ||
            data?.error ||
            `Error de Resend (${res.status}) al enviar el correo.`,
        },
        { status: res.status }
      );
    }

    if (prospectId) {
      await pbUpdate("prospectos_inmobiliarias", prospectId, {
        estado: "contactada",
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, id: data.id });
  } catch (err: any) {
    console.error("[POST /api/inmobiliarias/enviar-email Error]", err);
    return NextResponse.json(
      { error: err.message || "Error interno al enviar el email" },
      { status: 500 }
    );
  }
}
