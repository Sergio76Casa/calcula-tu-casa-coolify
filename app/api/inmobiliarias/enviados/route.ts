import { NextResponse } from "next/server";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET() {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Falta RESEND_API_KEY" }, { status: 500 });
    }

    const items: any[] = [];
    let afterCursor: string | null = null;

    for (let page = 0; page < 2; page++) {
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
        if (item.last_event !== "scheduled") {
          items.push(item);
        }
      }

      if (!data.has_more) break;
      afterCursor = list[list.length - 1]?.id || null;
      if (!afterCursor) break;
      await sleep(550);
    }

    return NextResponse.json({
      success: true,
      count: items.length,
      items,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Error al consultar correos enviados" },
      { status: 500 }
    );
  }
}
