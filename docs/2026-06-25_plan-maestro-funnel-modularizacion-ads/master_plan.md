# Plan Maestro de Mejoras — ValorExacto / CalculaTuCasa

---

## BLOQUE A — Mejoras de IA y Precio

### A1 · Prompt enriquecido a Gemini
Inyectar fecha actual + contexto de mercado español 2025/2026 (tipos de interés, demanda por CC.AA.). Pedir razonamiento paso a paso (chain-of-thought) antes del JSON para mejorar la precisión.

### A2 · Nuevos campos en la respuesta de Gemini
```typescript
precio_por_m2_zona:          number   // €/m² calculado para la zona
ajuste_aplicado_pct:         number   // % ajuste sobre precio base
puntos_fuertes:              string[] // 3 bullets positivos de la vivienda
puntos_a_mejorar:            string[] // 2-3 bullets negativos
recomendacion_precio_salida: string   // "Precio de salida: X€. Margen negociación: Y%"
precio_alquiler_estimado:    number   // Renta mensual de mercado en €
rentabilidad_bruta_pct:      number   // (alquiler×12 / precio_sugerido) × 100
tiempo_venta_estimado_dias:  number   // Días medios para vender en esa zona
tendencia_mercado_12m:       number   // % subida/bajada esperada en 12 meses
```
Ampliar `maxOutputTokens` de 1.000 a 2.000.

**Fichero**: `app/api/valorar/route.ts`

---

## BLOQUE B — Datos del Entorno (Overpass API, sin coste)

### B1 · Nuevo endpoint `/api/entorno`
Recibe `{ lat, lon }` y consulta Overpass API (OpenStreetMap, gratuita) en radio 1.000 m. Devuelve POIs categorizados con nombre y distancia en metros.

| Categoría | Emoji | Filtro OSM |
|---|---|---|
| Colegios | 🏫 | `amenity=school`, `amenity=kindergarten` |
| Supermercados | 🛒 | `shop=supermarket`, `shop=convenience` |
| Farmacia | 💊 | `amenity=pharmacy` |
| Transporte | 🚇 | `railway=station`, `highway=bus_stop` |
| Parques | 🌳 | `leisure=park` |
| Restaurantes | 🍽️ | `amenity=restaurant`, `amenity=cafe` |
| Gasolineras | ⛽ | `amenity=fuel` |
| Salud | 🏥 | `amenity=hospital`, `amenity=clinic` |

### B2 · Guardado en PocketBase
Los POIs se guardan en campo `entorno_json` en tabla `propiedades`. Se calculan 1 vez y se reutilizan en cada descarga del PDF.

**Ficheros**: `app/api/entorno/route.ts` [NEW], `app/api/valorar/route.ts`

---

## BLOQUE C — Análisis de Barrio con Gemini (2ª llamada ligera)

Segunda llamada a Gemini (~400 tokens) con la dirección + resumen de POIs. Genera:
```typescript
tipo_barrio:          string   // "Barrio residencial familiar con buena conectividad"
puntuacion_servicios: number   // 1–10 basado en POIs encontrados
descripcion:          string   // 2-3 frases sobre el entorno
ventajas_ubicacion:   string[] // 3 puntos clave de la ubicación
```

**Fichero**: `app/api/valorar/route.ts`

---

## BLOQUE D — Score de Inversión Visual (1–10)

Calculado en servidor combinando: estado conservación, certificado energético, servicios cercanos, rentabilidad y tendencia de mercado.

- 🔴 1–4: Perfil especulativo
- 🟡 5–7: Inversión estándar
- 🟢 8–10: Alta rentabilidad

Se muestra en el dashboard web y en la página 3 del PDF.

**Fichero**: `app/api/valorar/route.ts`, `ValuationDashboard.tsx`, `generatePDF.ts`

---

## BLOQUE E — PDF Premium de 3 Páginas

### Página 1 — Valoración (mejorada)
- Header logo + fecha
- Precio principal GRANDE + rango visual
- **NUEVO**: Badge precio/m² zona + % ajuste aplicado
- **NUEVO**: Score de inversión circular (badge junto al precio)
- **NUEVO**: Sección "Puntos Fuertes / A Mejorar" en 2 columnas con bullets ✓/✗
- Escala energética A–G
- Argumentario de venta extendido (5–7 frases)

### Página 2 — Tu Barrio (nueva)
- Header "📍 Tu barrio en detalle"
- Grid 4×2 de servicios: icono + nombre más cercano + distancia
- Box "Tipo de barrio" con puntuación visual 1–10
- 3 bullets de ventajas de ubicación
- Análisis de barrio (texto IA)

### Página 3 — Perspectiva Financiera (nueva)
- Precio de alquiler estimado + rentabilidad bruta en box destacado
- Tendencia de mercado 12 meses con flecha ↑↓ y %
- Tiempo estimado de venta en badge
- Tabla costes de compraventa (ITP ~10%, Notaría ~0,5%, Registro ~0,2%, Gestoría ~0,3%)
- Recomendación precio de salida + margen de negociación
- Score de inversión + footer

**Fichero**: `src/lib/generatePDF.ts`

---

## BLOQUE F — Dashboard Web Enriquecido

### F1 · Nueva sección "Tu barrio" en ValuationDashboard
Grid visual glassmorphism con las 8 categorías, POI más cercano y distancia. Skeleton loading mientras carga.

### F2 · Nuevos badges en tarjeta de precio
`~X €/m²` · `Alquiler est. X €/mes` · `Rentab. X%`

### F3 · Indicador de tendencia de mercado
Flecha ↑↓ con % y texto junto al precio sugerido.

**Fichero**: `ValuationDashboard.tsx`, `LoadingValuationStep.tsx`

---

## BLOQUE G — Mejoras de Conversión del Funnel

### G1 · SocialProofToast — Añadir precio en el toast ✅ CONFIRMADO
> Antes: *"María de Sabadell acaba de valorar su propiedad"*
> Después: *"María de Sabadell acaba de descubrir que su piso vale ~287.000 €"*
El precio es aleatorio dentro de rangos realistas por zona.
**Fichero**: `SocialProofToast.tsx`

### G2 · Hero — Stats en tiempo real desde PocketBase
Reemplazar "+2.400 valoraciones" estático por contador real del día con puntito verde pulsando.
**Ficheros**: `HeroSection.tsx`, `app/api/stats/route.ts` [NEW]

### G3 · Hero — Timeline visual del proceso
Bajo el botón CTA: `📍 Dirección → 🏠 2 datos → ⏳ 30 seg → 🎯 Tu precio`
Elimina la incertidumbre del usuario antes de empezar.
**Fichero**: `HeroSection.tsx`

### G4 · Hero — Badges de seguridad visuales
Reemplazar texto de privacidad por 3 badges en línea: `🔒 SSL Seguro` · `🚫 Sin spam` · `📵 No cedemos tus datos`
**Fichero**: `HeroSection.tsx`

### G5 · PropertyDetails — Progreso dinámico y motivacional
Texto bajo la barra que cambia según campos completados:
- Al inicio: *"Solo 2 minutos para conocer el valor de tu casa"*
- A medias: *"¡Vas muy bien! Solo faltan 2 campos"*
- Al final: *"¡Perfecto! Ya podemos calcular tu valoración"*
**Fichero**: `PropertyDetailsStep.tsx`

### G6 · PropertyDetails — Micro-animación de check por campo
Al seleccionar tipo/habitaciones/estado, aparece un ✓ verde animado (0.5s). Refuerzo positivo.
**Fichero**: `PropertyDetailsStep.tsx`

### G7 · LoadingStep — Mensajes contextuales con la dirección
Personalizar los mensajes con la dirección real: *"Analizando el mercado en Gran Vía..."*
Añadir dato en directo: *"Hemos encontrado 12 propiedades comparables en tu zona"*
**Fichero**: `LoadingValuationStep.tsx`, `translations.ts`

### G8 · LeadCapture — Email opcional
Hacer el email opcional con microcopy: *"(opcional — te enviaremos el PDF por correo)"*
El lead de calidad es el teléfono. El email es el mayor bloqueador por miedo a spam.
**Ficheros**: `LeadCaptureStep.tsx`, `translations.ts`

### G9 · LeadCapture — Gancho del precio mejorado
- Mostrar claramente cuántos dígitos tiene el precio: *"Tu valoración tiene 6 cifras: ●●●.●●● €"*
- El rango Mínimo–Máximo SÍ se muestra (sin blur), solo el precio exacto está borroso
- Esto crea más FOMO: el usuario ve que hay una diferencia de 40.000€ y quiere saber dónde está él
**Fichero**: `LeadCaptureStep.tsx`

### G10 · LeadCapture — Testimonios rotatorios en el paso crítico
Mini-testimonios sobre el formulario que rotan cada 4 segundos:
> ★★★★★ *"En 30 segundos supe el precio exacto de mi piso en Gràcia"* — **David M., Barcelona**
> ★★★★★ *"Pedí 15.000€ más gracias a la valoración. ¡Funcionó!"* — **Carmen R., Madrid**
**Fichero**: `LeadCaptureStep.tsx`

### G11 · LeadCapture — CTA con lista de valor incluido
- CTA: `🔓 Desbloquear mi valoración ahora`
- Sub-texto: *"Recibirás el informe PDF con análisis del barrio, rentabilidad y costes"*
- 3 badges bajo el botón: `📄 PDF Premium` · `🏘️ Análisis barrio` · `📈 Rentabilidad`
**Fichero**: `LeadCaptureStep.tsx`, `translations.ts`

### G12 · LeadCapture — Countdown de urgencia suave
*"⏰ Tu valoración está reservada durante 10:00 minutos"* con cuenta atrás.
Si llega a 0, efecto visual de "refresco" del precio (puramente visual, no funcional).
**Fichero**: `LeadCaptureStep.tsx`

### G13 · LeadCapture — Prefill nombre desde parámetros UTM
Si la URL incluye `?utm_name=María`, pre-rellenar el campo nombre con efecto "escrito a máquina".
**Ficheros**: `HomeClient.tsx`, `LeadCaptureStep.tsx`

### G14 · Exit Intent Modal
En desktop: detectar cursor hacia la barra del navegador.
En mobile: detectar botón "atrás".
Modal:
> *"¿Seguro que quieres salir?"*
> *"Tu valoración de ●●●.●●● € solo está disponible en esta sesión"*
> [Quedarme y ver mi precio] [Salir]
**Fichero**: `ExitIntentModal.tsx` [NEW]

### G15 · AddressInput — Sugerencias de Nominatim más limpias
Truncar las sugerencias largas para mostrar solo *"Calle + Ciudad"* eliminando país y CC.AA.
**Fichero**: `AddressInput.tsx`

### G16 · ValuationDashboard — Botón compartir WhatsApp
Compartir resultado viral: *"Acabo de descubrir que mi piso en [dirección] vale [precio]. ¿Y el tuyo? → calculatucasa.com"*
**Fichero**: `ValuationDashboard.tsx`

---

## Ficheros a crear / modificar

| Fichero | Acción | Bloques |
|---|---|---|
| `app/api/valorar/route.ts` | MODIFY | A1, A2, B2, C |
| `app/api/entorno/route.ts` | **NEW** | B1 |
| `app/api/stats/route.ts` | **NEW** | G2 |
| `src/lib/generatePDF.ts` | MODIFY | E |
| `src/lib/uiStrings.ts` | MODIFY | E |
| `src/lib/translations.ts` | MODIFY | G7, G8, G11 |
| `src/components/landing/LoadingValuationStep.tsx` | MODIFY | F, G7 |
| `src/components/landing/ValuationDashboard.tsx` | MODIFY | F1, F2, F3, G16 |
| `src/components/landing/HeroSection.tsx` | MODIFY | G2, G3, G4 |
| `src/components/landing/PropertyDetailsStep.tsx` | MODIFY | G5, G6 |
| `src/components/landing/LeadCaptureStep.tsx` | MODIFY | G8–G13 |
| `src/components/landing/AddressInput.tsx` | MODIFY | G15 |
| `src/components/SocialProofToast.tsx` | MODIFY | G1 |
| `app/HomeClient.tsx` | MODIFY | G13 |
| `app/informe/page.tsx` | MODIFY | E |
| `src/components/ExitIntentModal.tsx` | **NEW** | G14 |

---

## Orden de Implementación

```
Fase 1 — Backend IA + Entorno
  → /api/entorno  (B1)
  → /api/valorar  (A1, A2, B2, C, D)
  → /api/stats    (G2)

Fase 2 — PDF Premium
  → generatePDF.ts (E)
  → uiStrings.ts
  → informe/page.tsx

Fase 3 — Dashboard Web
  → LoadingValuationStep (F, G7)
  → ValuationDashboard   (F1, F2, F3, G16)

Fase 4 — Funnel de Conversión
  → SocialProofToast     (G1)
  → HeroSection          (G2, G3, G4)
  → PropertyDetailsStep  (G5, G6)
  → LeadCaptureStep      (G8–G13)
  → AddressInput         (G15)
  → ExitIntentModal      (G14)
  → HomeClient           (G13)
  → translations.ts
```
