import { NextResponse } from "next/server";
import { pbList, pbUpdate } from "@/lib/pocketbase";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchAllScheduledFromResend(apiKey: string) {
  const scheduled: any[] = [];
  let afterCursor: string | null = null;

  // Paginar hasta 5 páginas de 100 para cubrir lotes grandes
  for (let page = 0; page < 5; page++) {
    const url = new URL("https://api.resend.com/emails");
    url.searchParams.set("limit", "100");
    if (afterCursor) url.searchParams.set("after", afterCursor);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    if (!res.ok) break;
    const data = await res.json();
    const list: any[] = data?.data || [];
    if (list.length === 0) break;

    for (const item of list) {
      if (item.last_event === "scheduled") {
        scheduled.push(item);
      }
    }

    if (!data.has_more) break;
    afterCursor = list[list.length - 1]?.id || null;
    if (!afterCursor) break;
    await sleep(550);
  }

  return scheduled;
}

async function cancelResendEmailWithRetry(apiKey: string, emailId: string): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://api.resend.com/emails/${emailId}/cancel`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (res.ok) return true;
    if (res.status === 429) {
      await sleep(1100);
      continue;
    }
    return false;
  }
  return false;
}

export async function GET() {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Falta RESEND_API_KEY" }, { status: 500 });
    }
    const scheduled = await fetchAllScheduledFromResend(apiKey);
    return NextResponse.json({
      success: true,
      count: scheduled.length,
      items: scheduled,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Error al consultar correos programados" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Falta RESEND_API_KEY" }, { status: 500 });
    }

    const body = await req.json();
    const { action, emailId, toEmail } = body;

    if (action === "cancel_one" && emailId) {
      const ok = await cancelResendEmailWithRetry(apiKey, emailId);
      if (!ok) {
        return NextResponse.json(
          { error: "No se pudo cancelar el correo en Resend (puede que ya haya salido)." },
          { status: 400 }
        );
      }

      if (toEmail) {
        const matches = await pbList(
          "prospectos_inmobiliarias",
          `email = '${String(toEmail).replace(/'/g, "")}'`
        ).catch(() => []);
        for (const m of matches) {
          if (m.estado === "contactada") {
            await pbUpdate("prospectos_inmobiliarias", m.id, { estado: "pendiente" }).catch(() => {});
          }
        }
      }

      return NextResponse.json({ success: true, cancelled: 1 });
    }

    if (action === "cancel_all") {
      const scheduled = await fetchAllScheduledFromResend(apiKey);
      let cancelled = 0;
      const revertedEmails = new Set<string>();

      for (const item of scheduled) {
        const ok = await cancelResendEmailWithRetry(apiKey, item.id);
        if (ok) {
          cancelled++;
          const recipient = Array.isArray(item.to) ? item.to[0] : item.to;
          if (recipient) revertedEmails.add(String(recipient).toLowerCase().trim());
        }
        // Respetar el límite de 2 peticiones/seg de Resend
        await sleep(550);
      }

      // Revertir en PocketBase de "contactada" a "pendiente" las agencias cuyos correos se cancelaron
      if (revertedEmails.size > 0) {
        const allProspects = await pbList("prospectos_inmobiliarias").catch(() => []);
        for (const p of allProspects) {
          const em = String(p.email || "").toLowerCase().trim();
          if (em && revertedEmails.has(em) && p.estado === "contactada") {
            await pbUpdate("prospectos_inmobiliarias", p.id, { estado: "pendiente" }).catch(() => {});
          }
        }
      }

      return NextResponse.json({
        success: true,
        totalFound: scheduled.length,
        cancelled,
      });
    }

    return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Error al cancelar correos programados" },
      { status: 500 }
    );
  }
}
