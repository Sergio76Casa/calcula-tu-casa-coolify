"use client";

import { useState, useEffect, useCallback } from "react";
import { pbClient } from "@/lib/pocketbase-client";
import BannerForm from "./BannerForm";
import { T, type Lang } from "@/lib/translations";
import { consentT } from "@/lib/translations/consent";

export interface SocialBanner {
  id: string;
  location_name: string;
  postal_codes: string[];
  is_active: boolean;
}

interface BannersAdminProps {
  lang?: Lang;
}

export default function BannersAdmin({ lang = "es" }: BannersAdminProps) {
  const [banners,         setBanners]         = useState<SocialBanner[]>([]);
  const [loading,         setLoading]         = useState(false);
  const [error,           setError]           = useState<string | null>(null);
  const [editTarget,      setEditTarget]      = useState<SocialBanner | "new" | null>(null);
  const [collapsed,       setCollapsed]       = useState(true);
  const [globalEnabled,   setGlobalEnabled]   = useState(false);
  const [globalConfigId,  setGlobalConfigId]  = useState<string | null>(null);
  const [savingGlobal,    setSavingGlobal]    = useState(false);
  const [cookieEnabled,   setCookieEnabled]   = useState(false);
  const [cookieConfigId,  setCookieConfigId]  = useState<string | null>(null);
  const [savingCookie,    setSavingCookie]    = useState(false);

  const t = T(lang).admin.banners;
  const tc = consentT(lang).admin;

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, cfg, cookieCfg] = await Promise.all([
        pbClient.collection("social_proof_banners").getFullList({ sort: "location_name" }),
        pbClient.collection("app_config").getFirstListItem('key = "social_proof_enabled"').catch(() => null),
        pbClient.collection("app_config").getFirstListItem('key = "cookie_consent_enabled"').catch(() => null),
      ]);
      setCookieConfigId(cookieCfg ? cookieCfg.id : null);
      setCookieEnabled(cookieCfg ? cookieCfg.value === "true" : false);
      setBanners((data as unknown as SocialBanner[]) ?? []);
      if (cfg) {
        setGlobalConfigId(cfg.id);
        setGlobalEnabled(cfg.value === "true");
      } else {
        setGlobalConfigId(null);
        setGlobalEnabled(false);
      }
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  }, []);

  async function toggleGlobalSocialProof() {
    setSavingGlobal(true);
    const next = !globalEnabled;
    try {
      if (globalConfigId) {
        await pbClient.collection("app_config").update(globalConfigId, { value: next ? "true" : "false" });
      } else {
        const created = await pbClient.collection("app_config").create({
          key: "social_proof_enabled",
          value: next ? "true" : "false",
        });
        setGlobalConfigId(created.id);
      }
      setGlobalEnabled(next);
    } catch (err: any) {
      setError(err.message || "No se pudo actualizar el estado de Social Proof");
    }
    setSavingGlobal(false);
  }

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  // Interruptor del banner de cookies (mismo patrón que Social Proof; apagado por defecto)
  async function toggleCookieConsent() {
    setSavingCookie(true);
    const next = !cookieEnabled;
    try {
      if (cookieConfigId) {
        await pbClient.collection("app_config").update(cookieConfigId, { value: next ? "true" : "false" });
      } else {
        const created = await pbClient.collection("app_config").create({
          key: "cookie_consent_enabled",
          value: next ? "true" : "false",
        });
        setCookieConfigId(created.id);
      }
      setCookieEnabled(next);
    } catch (err: any) {
      setError(err.message || "No se pudo actualizar el banner de cookies");
    }
    setSavingCookie(false);
  }

  async function toggleActive(banner: SocialBanner) {
    await pbClient.collection("social_proof_banners").update(banner.id, { is_active: !banner.is_active });
    fetchBanners();
  }

  async function deleteBanner(id: string) {
    if (!confirm(t.deleteConfirm)) return;
    await pbClient.collection("social_proof_banners").delete(id);
    fetchBanners();
  }

  return (
    <section className="bg-slate-900 border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
        >
          <span className="text-[10px]">{collapsed ? "▶" : "▼"}</span>
          <span>{t.title.replace("{count}", String(banners.length))}</span>
        </button>
        <div className="flex items-center gap-3">
          <label
            className="flex items-center gap-2 cursor-pointer select-none px-2.5 py-1 rounded-xl bg-slate-950 border border-white/10 hover:border-white/20 transition-colors"
            title="Activar o bloquear las notificaciones flotantes de Social Proof en la web pública"
          >
            <input
              type="checkbox"
              checked={globalEnabled}
              disabled={savingGlobal}
              onChange={toggleGlobalSocialProof}
              className="h-3.5 w-3.5 accent-emerald-500 cursor-pointer"
            />
            <span className={`text-[11px] font-semibold ${globalEnabled ? "text-emerald-400" : "text-rose-400"}`}>
              {savingGlobal ? "Guardando..." : globalEnabled ? "Activo en web" : "Bloqueado en web"}
            </span>
          </label>
          <label
            className="flex items-center gap-2 cursor-pointer select-none px-2.5 py-1 rounded-xl bg-slate-950 border border-white/10 hover:border-white/20 transition-colors"
            title={tc.hint}
          >
            <input
              type="checkbox"
              checked={cookieEnabled}
              disabled={savingCookie}
              onChange={toggleCookieConsent}
              className="h-3.5 w-3.5 accent-emerald-500 cursor-pointer"
            />
            <span className={`text-[11px] font-semibold ${cookieEnabled ? "text-emerald-400" : "text-rose-400"}`}>
              {savingCookie ? tc.saving : `🍪 ${tc.label}: ${cookieEnabled ? tc.on : tc.off}`}
            </span>
          </label>
          <button
            onClick={() => setEditTarget("new")}
            className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors"
          >
            {t.newZone}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl mt-4">
          {error}
        </div>
      )}

      {!collapsed && (
        <div className="mt-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-slate-700 border-t-blue-400 rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {banners.length === 0 && (
                <p className="text-slate-500 text-sm text-center py-8">
                  {t.noBanners}
                </p>
              )}
              {banners.map(b => (
                <div
                  key={b.id}
                  className="flex items-center gap-4 bg-slate-950 border border-white/5 rounded-2xl px-4 py-3"
                >
                  <button
                    onClick={() => toggleActive(b)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                      b.is_active ? "bg-emerald-500" : "bg-slate-700"
                    }`}
                    aria-label={b.is_active ? t.inactive : t.active}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                        b.is_active ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{b.location_name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {Array.isArray(b.postal_codes) && b.postal_codes.length > 0
                        ? b.postal_codes.join(", ")
                        : "Sin códigos postales · Fallback genérico"}
                    </p>
                  </div>

                  <span
                    className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                      b.is_active
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-slate-700/50 text-slate-500"
                    }`}
                  >
                    {b.is_active ? t.active : t.inactive}
                  </span>

                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => setEditTarget(b)}
                      className="px-2 py-1 text-xs text-slate-400 hover:text-white border border-white/10 hover:border-white/30 rounded-lg transition-colors"
                    >
                      {t.edit}
                    </button>
                    <button
                      onClick={() => deleteBanner(b.id)}
                      className="px-2 py-1 text-xs text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 rounded-lg transition-colors"
                    >
                      {t.delete}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editTarget !== null && (
        <BannerForm
          banner={editTarget === "new" ? null : editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => { setEditTarget(null); fetchBanners(); }}
          lang={lang}
        />
      )}
    </section>
  );
}
