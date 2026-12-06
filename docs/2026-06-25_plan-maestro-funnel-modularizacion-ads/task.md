# Checklist de Refactorización — Límite de 300 Líneas

- [x] **Fase 1: Modularización de `translations.ts`**
  - [x] Crear `src/lib/translations/funnel.ts` para las traducciones de los pasos 1 a 4 del embudo de captación.
  - [x] Crear `src/lib/translations/dashboard.ts` y sus archivos por idiomas para las traducciones de los resultados, sellModal e informe.
  - [x] Crear `src/lib/translations/admin.ts` y sus archivos por idiomas para el panel de administración.
  - [x] Crear `src/lib/translations/roadmap.ts` para la sección de roadmap.
  - [x] Crear `src/lib/translations/index.ts` para combinar los módulos y exportar el helper `T(lang)`.
  - [x] Sustituir el archivo original `src/lib/translations.ts` e importar la versión modularizada.
  - [x] Verificar tipos con `npx tsc --noEmit`.

- [x] **Fase 2: Modularización de `pdfPages.ts`**
  - [x] Crear `src/lib/pdf/pages/pdfCover.ts` para la Portada (Página 0).
  - [x] Crear `src/lib/pdf/pages/pdfValuation.ts` para la Valoración y datos (Página 1).
  - [x] Crear `src/lib/pdf/pages/pdfMarket.ts` para el Análisis de Mercado y testigos (Página 2).
  - [x] Crear `src/lib/pdf/pages/pdfNeighbourhood.ts` para la sección del Barrio y POIs (Página 3).
  - [x] Crear `src/lib/pdf/pages/pdfFinancial.ts` para la sección de Perspectiva Financiera (Página 4).
  - [x] Simplificar el archivo original `src/lib/pdf/pdfPages.ts` para actuar como enrutador y mantener compatibilidad de imports.
  - [x] Verificar tipos con `npx tsc --noEmit`.

- [x] **Fase 3: Formularios del Funnel (`PropertyDetailsStep.tsx` y `LeadCaptureStep.tsx`)**
  - [x] Crear `src/components/landing/FormControls.tsx` para extraer los controles y selectores compartidos.
  - [x] Simplificar `src/components/landing/PropertyDetailsStep.tsx` importando los controles y reduciéndolo de 329 a 231 líneas.
  - [x] Simplificar `src/components/landing/LeadCaptureStep.tsx` importando los controles y reduciéndolo de 318 a 241 líneas.
  - [x] Verificar tipos con `npx tsc --noEmit`.

- [x] **Fase 4: Consultas Gemini y Schemas (`geminiClients.ts`)**
  - [x] Crear `src/lib/valorar/schemas.ts` para declarar los esquemas JSON de respuesta de Gemini.
  - [x] Simplificar `src/lib/valorar/geminiClients.ts` importando los esquemas y reduciéndolo de 310 a 144 líneas.
  - [x] Verificar tipos con `npx tsc --noEmit`.

- [x] **Fase 5: Social Proof Toast (`SocialProofToast.tsx`)**
  - [x] Crear `src/lib/locations.ts` para extraer las bases de datos de municipios, nombres de pila fallbacks y rangos de precio por zonas.
  - [x] Simplificar `src/components/SocialProofToast.tsx` importando los datos y helpers geográficos, reduciéndolo de 307 a 188 líneas.
  - [x] Verificar tipos con `npx tsc --noEmit`.
