import { NextResponse } from "next/server";
import { pbUpdate } from "@/lib/pocketbase";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { prospectId, to, subject, text } = body;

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
            "Falta configurar RESEND_API_KEY en las variables de entorno de Coolify. Crea tu cuenta gratuita en resend.com y añade RESEND_API_KEY.",
        },
        { status: 500 }
      );
    }

    const from =
      process.env.EMAIL_FROM || "CalculaTuCasa.com <info@calculatucasa.com>";
    const replyTo = process.env.EMAIL_REPLY_TO || "info@thelusacia.com";

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to.trim()],
        reply_to: replyTo,
        subject,
        text,
      }),
    });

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
