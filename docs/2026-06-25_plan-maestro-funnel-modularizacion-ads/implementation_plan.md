# Plan de Modularización y Límite de 300 Líneas

Este plan detalla la reestructuración técnica de los archivos del proyecto que actualmente superan el límite estricto de **300 líneas de código**. Cada archivo será dividido en módulos más pequeños, mantenibles y de ámbito único para garantizar un código limpio y acotado.

## Resumen de Cambios Propuestos

### 1. Traducciones (`translations.ts`) [COMPLETADO]
* **Archivo original:** [translations.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations.ts) (1.228 líneas)
* **Acción:** Dividir el diccionario por sección/embudo en archivos individuales bajo la nueva carpeta `src/lib/translations/`.
* **Nuevos archivos creados (todos < 300 líneas):**
  - [funnel.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/funnel.ts) (283 líneas)
  - [dashboard.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/dashboard.ts) (11 líneas) junto con sus subarchivos [dashboard_es.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/dashboard_es.ts), [dashboard_ca.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/dashboard_ca.ts), [dashboard_en.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/dashboard_en.ts).
  - [admin.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/admin.ts) (11 líneas) junto con sus subarchivos [admin_es.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/admin_es.ts), [admin_ca.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/admin_ca.ts), [admin_en.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/admin_en.ts).
  - [roadmap.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/roadmap.ts) (214 líneas)
  - [index.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/translations/index.ts) (33 líneas)

---

### 2. Generador de Informes PDF (`pdfPages.ts`) [COMPLETADO]
* **Archivo original:** [pdfPages.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pdf/pdfPages.ts) (1.701 líneas)
* **Acción:** Dividir la generación de cada página del PDF de 4 páginas en funciones de dibujado independientes bajo una nueva carpeta `pages` de forma que todos los archivos tengan menos de 300 líneas.
* **Nuevos archivos creados (todos < 300 líneas):**
  - [pdfCover.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pdf/pages/pdfCover.ts) (142 líneas)
  - [pdfValuation.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pdf/pages/pdfValuation.ts) (283 líneas)
  - [pdfMarket.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pdf/pages/pdfMarket.ts) (275 líneas)
  - [pdfNeighbourhood.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pdf/pages/pdfNeighbourhood.ts) (236 líneas)
  - [pdfFinancial.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pdf/pages/pdfFinancial.ts) (279 líneas)
  - [pdfPages.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pdf/pdfPages.ts) (13 líneas) - Simplificado a un enrutador limpio.

---

### 3. Formularios del Funnel (`PropertyDetailsStep.tsx` [COMPLETADO] y `LeadCaptureStep.tsx` [COMPLETADO])
* **Archivos originales:** 
  - [PropertyDetailsStep.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/landing/PropertyDetailsStep.tsx) (329 líneas)
  - [LeadCaptureStep.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/landing/LeadCaptureStep.tsx) (318 líneas)
* **Acción:** Extraer subcomponentes de control e inputs a módulos independientes bajo `src/components/landing/`.
* **Nuevos archivos creados (todos < 300 líneas):**
  - [FormControls.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/landing/FormControls.tsx) (232 líneas) - Controles reutilizables de selección de energía, pastillas, switches, PriceTease y inputs de formulario.
  - [PropertyDetailsStep.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/landing/PropertyDetailsStep.tsx) (231 líneas) - Reducido e importando los componentes de control.
  - [LeadCaptureStep.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/landing/LeadCaptureStep.tsx) (241 líneas) - Reducido e importando los componentes de control.

---

### 4. Consultas Gemini y Schemas (`geminiClients.ts`) [COMPLETADO]
* **Archivo original:** [geminiClients.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/valorar/geminiClients.ts) (310 líneas)
* **Acción:** Extraer la definición detallada de schemas JSON estructurados que requiere Gemini a un archivo dedicado de configuraciones.
* **Nuevos archivos creados (todos < 300 líneas):**
  - [schemas.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/valorar/schemas.ts) (93 líneas) - Contiene las constantes `valuationSchema`, `barrioSchema` y `entornoFallbackSchema`.
  - [geminiClients.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/valorar/geminiClients.ts) (144 líneas) - Reducido importando los esquemas JSON de respuesta de Gemini.

---

### 5. Social Proof Toast (`SocialProofToast.tsx`) [COMPLETADO]
* **Archivo original:** [SocialProofToast.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/SocialProofToast.tsx) (307 líneas)
* **Acción:** Extraer la base de datos geográfica y de estimación a un archivo dedicado de configuraciones.
* **Nuevos archivos creados (todos < 300 líneas):**
  - [locations.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/locations.ts) (121 líneas) - Contiene los listados de municipios metropolitanos, regionales y nacionales, los nombres fallbacks de pila y los rangos de precio por zonas.
  - [SocialProofToast.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/SocialProofToast.tsx) (188 líneas) - Reducido importando los arrays y funciones de ayuda geográfica.

---

## Plan de Verificación

### Pruebas Automatizadas
- `npx tsc --noEmit` para verificar la correcta resolución de imports y tipos tras la modularización.
- `npm run build` para asegurar la compilación limpia en producción de Next.js.

### Verificación Manual
- Acceder al funnel, completar una valoración y comprobar que los toasts de prueba social siguen disparándose.
- Descargar el PDF completo y validar que todas las páginas se dibujan idénticas y sin solapamientos.
- Entrar al panel `/admin` y `/roadmap` y comprobar el cambio de idioma.
