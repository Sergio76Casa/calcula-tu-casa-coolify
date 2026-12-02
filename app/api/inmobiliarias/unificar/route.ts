import { NextResponse } from "next/server";
import { pbDelete, pbListAll, pbUpdate } from "@/lib/pocketbase";

const STATUS_PRIORITY: Record<string, number> = {
  cliente: 6,
  prueba_enviada: 5,
  interesada: 4,
  descartada: 3,
  contactada: 2,
  pendiente: 1,
};

export async function POST() {
  try {
    const all = await pbListAll("prospectos_inmobiliarias");
    const groups = new Map<string, any[]>();

    for (const rec of all) {
      const email = String(rec.email || "").trim().toLowerCase();
      if (!email) continue;
      const list = groups.get(email) || [];
      list.push(rec);
      groups.set(email, list);
    }

    let mergedGroups = 0;
    let deletedCount = 0;

    for (const [, records] of groups) {
      if (records.length <= 1) continue;

      // Ordenar por prioridad de estado descendente y luego por datos más completos
      const sorted = [...records].sort((a, b) => {
        const pa = STATUS_PRIORITY[a.estado || "pendiente"] || 0;
        const pb = STATUS_PRIORITY[b.estado || "pendiente"] || 0;
        if (pb !== pa) return pb - pa;
        const scoreA = (a.telefono ? 1 : 0) + (a.web ? 1 : 0) + (a.persona_contacto ? 1 : 0);
        const scoreB = (b.telefono ? 1 : 0) + (b.web ? 1 : 0) + (b.persona_contacto ? 1 : 0);
        return scoreB - scoreA;
      });

      const primary = sorted[0];
      const duplicates = sorted.slice(1);

      // Juntar todos los CPs sin duplicados
      const cpSet = new Set<string>();
      for (const r of sorted) {
        const parts = String(r.codigo_postal || "")
          .split(/[,;\s]+/)
          .map((c) => c.trim())
          .filter(Boolean);
        for (const p of parts) cpSet.add(p);
      }
      const mergedCp = Array.from(cpSet).sort().join(", ");

      // Rellenar campos vacíos en el registro principal con info de duplicados
      const patch: Record<string, any> = {
        codigo_postal: mergedCp,
        estado: primary.estado || "pendiente",
      };
      if (!primary.telefono) {
        const withPhone = duplicates.find((d) => d.telefono);
        if (withPhone) patch.telefono = withPhone.telefono;
      }
      if (!primary.web) {
        const withWeb = duplicates.find((d) => d.web);
        if (withWeb) patch.web = withWeb.web;
      }
      if (!primary.persona_contacto) {
        const withContact = duplicates.find((d) => d.persona_contacto);
        if (withContact) patch.persona_contacto = withContact.persona_contacto;
      }
      if (!primary.ciudad) {
        const withCity = duplicates.find((d) => d.ciudad);
        if (withCity) patch.ciudad = withCity.ciudad;
      }

      await pbUpdate("prospectos_inmobiliarias", primary.id, patch);

      for (const dup of duplicates) {
        await pbDelete("prospectos_inmobiliarias", dup.id);
        deletedCount++;
      }

      mergedGroups++;
    }

    return NextResponse.json({
      success: true,
      mergedGroups,
      deletedCount,
    });
  } catch (err: any) {
    console.error("[POST /api/inmobiliarias/unificar Error]", err);
    return NextResponse.json(
      { error: err.message || "Error al unificar duplicados" },
      { status: 500 }
    );
  }
}
