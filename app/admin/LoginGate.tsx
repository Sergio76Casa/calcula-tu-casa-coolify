"use client";

import { useState } from "react";
import { pbClient } from "@/lib/pocketbase-client";
import { T, type Lang } from "@/lib/translations";

interface LoginGateProps {
  lang?: Lang;
}

export default function LoginGate({ lang = "es" }: LoginGateProps) {
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error,        setError]        = useState("");
  const [loading,      setLoading]      = useState(false);

  const t = T(lang).admin.login;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    // Limpiar cualquier token previo/caducado en authStore antes de autenticar,
    // para que el SDK no envíe un header Authorization inválido en authWithPassword.
    pbClient.authStore.clear();
    try {
      try {
        await pbClient.collection("_superusers").authWithPassword(email.trim(), password);
      } catch (firstErr: any) {
        // Solo intentamos fallback a `admins` (PB < 0.23) si el endpoint _superusers devolvió 404
        if (firstErr?.status === 404) {
          await pbClient.admins.authWithPassword(email.trim(), password);
        } else {
          throw firstErr;
        }
      }
    } catch (err: any) {
      const status = err?.status;
      if (!status || status === 0) {
        setError(`Error de conexión con PocketBase (${pbClient.baseUrl}). Revisa NEXT_PUBLIC_POCKETBASE_URL o CORS.`);
      } else {
        setError(t.error);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-500/10 border border-blue-400/20 rounded-2xl mb-4">
            <span className="text-2xl">🔐</span>
          </div>
          <h1 className="text-2xl font-black text-white">{t.title}</h1>
          <p className="text-slate-500 text-sm mt-1">{t.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit}
          className="bg-slate-900 border border-white/10 rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-sm text-slate-400 mb-1.5">{t.email}</label>
            <input
              type="email" value={email} required autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-white/10 focus:border-blue-400 rounded-xl text-white outline-none transition-colors placeholder-slate-600"
              placeholder="admin@tudominio.com"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-400 mb-1.5">{t.password}</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password} required autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 bg-slate-800 border border-white/10 focus:border-blue-400 rounded-xl text-white outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 transition-colors"
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-emerald-500 hover:from-blue-400 hover:to-emerald-400 disabled:opacity-50 text-white font-bold rounded-xl transition-all duration-200">
            {loading ? t.loading : t.button}
          </button>
        </form>

      </div>
    </div>
  );
}
