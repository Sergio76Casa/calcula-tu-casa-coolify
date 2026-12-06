# Plan Maestro v3 — Revisión Final y Definitiva

> Segunda revisión crítica. Se añaden mejoras nuevas en rojo 🆕 y se refinan las anteriores.

---

## ═══════════════════════════════════════
## PARTE I — PDF PREMIUM (Revisado en profundidad)
## ═══════════════════════════════════════

El PDF actual (1 página) pasará a un **informe profesional de 4 páginas** que compite con los informes de tasación de agencias inmobiliarias premium.

---

### 🆕 Página 0 — Portada dedicada (nueva)

Una portada de impacto visual que hace que el usuario quiera leer el informe completo.

**Contenido**:
- Fondo oscuro premium con el logo grande centrado
- Título: **"INFORME DE VALORACIÓN INMOBILIARIA"**
- Dirección de la propiedad en tipografía grande y destacada
- Nombre del cliente personalizado: *"Preparado exclusivamente para: NOMBRE APELLIDO"*
- Fecha de emisión
- Número de informe único (ID de la valoración en PocketBase — da sensación de oficialidad)
- 🆕 **Sello circular de autenticidad**: *"Análisis certificado por CalculaTuCasa.com · Gemini AI Engine · [fecha]"*
- 🆕 **3 badges de metodología**: `📊 Datos reales del mercado` · `🤖 IA Gemini 2.5 Flash` · `🏠 +2.400 valoraciones`
- Nota de confidencialidad al pie: *"Este informe es confidencial y ha sido generado exclusivamente para el destinatario indicado"*

---

### Página 1 — Valoración (mejorada v3)

- Header compacto con logo + nº informe
- 🆕 **Tabla resumen de la propiedad** en 2 columnas (tipo, m², habitaciones, estado, ascensor/jardín, cert. energético) — hace el documento más escaneable
- Precio principal GRANDE en box emerald con glow
- Badge `~X €/m²` + Badge `% ajuste aplicado`
- 🆕 **Score de Inversión** como medidor circular junto al precio (1–10 con color semáforo)
- Barra de rango visual mínimo–sugerido–máximo
- 🆕 **Posición en el mercado local**: indicador visual que muestra si esta propiedad está en el cuartil bajo, medio o alto de la zona
  > *"Tu propiedad se sitúa en el 65% superior del mercado de tu zona"*
- Sección "Puntos Fuertes / A Mejorar" en 2 columnas con bullets ✓/✗ (de Gemini)

---

### Página 2 — Análisis de Mercado (nueva)

- Header sección "📊 Análisis de Mercado"
- 🆕 **Sección de Comparables** (Testigos de Mercado): tabla con las propiedades comparables usadas para calcular el precio:
  | Dirección | m² | Precio total | €/m² | Fuente |
  |---|---|---|---|---|
  | Calle X, nº Y | 85 m² | 285.000 € | 3.353 €/m² | Idealista |
  Esta sección es **clave para la credibilidad** — el usuario ve que el precio no es arbitrario
- 🆕 **Precio/m² comparativo**: gráfico de barras horizontal simple (jsPDF) mostrando:
  - Precio/m² zona (media): ████████ 3.200 €/m²
  - Tu propiedad:           ██████████ 3.450 €/m²
  - Precio/m² ciudad:       ███████ 2.950 €/m²
- Escala energética A–G con la letra del usuario resaltada
- Texto de impacto energético
- 🆕 **Tendencia de mercado 12 meses**: flecha ↑↓ con porcentaje y explicación de 2 líneas

---

### Página 3 — Tu Barrio (nueva)

- Header "📍 Tu barrio en detalle"
- Grid 4×2 de servicios con icono, nombre del POI más cercano y distancia en metros
- Box "Tipo de barrio" (texto IA) + puntuación servicios 1–10 visual
- 3 bullets de ventajas de ubicación (IA)
- Descripción del barrio (IA, 2–3 frases)
- 🆕 **Mapa de texto**: coordenadas lat/lon de la propiedad con código único de verificación
  *"Propiedad verificada en coordenadas 41.3851° N, 2.1734° E"*

---

### Página 4 — Perspectiva Financiera y Siguientes Pasos (nueva)

**Sección Inversora**:
- Precio de alquiler estimado en box destacado + rentabilidad bruta %
- 🆕 **Tres escenarios de inversión**:
  | Escenario | Alquiler mensual | Rentabilidad bruta | Ocupación |
  |---|---|---|---|
  | Conservador | X € | Y% | 85% |
  | Moderado | X+10% € | Y+1% | 92% |
  | Optimista | X+20% € | Y+2% | 98% |
- Tiempo estimado de venta en badge
- Recomendación precio de salida + margen de negociación (box destacado)

**Sección Costes de Compraventa**:
- 🆕 Tabla completa de costes para **comprador** y **vendedor** por separado:

  *Para el comprador:*
  | Concepto | % | Importe estimado |
  |---|---|---|
  | ITP (2ª mano) / IVA (nuevo) | 10% | X.XXX € |
  | Notaría | ~0,5% | XXX € |
  | Registro de la Propiedad | ~0,2% | XXX € |
  | Gestoría | ~0,3% | XXX € |
  | **Total costes** | **~11%** | **X.XXX €** |

  *Para el vendedor:*
  | Concepto | % | Importe estimado |
  |---|---|---|
  | Plusvalía municipal (estimada) | ~3% | XXX € |
  | Cancelación hipoteca (si aplica) | — | — |
  | Comisión agencia (si aplica) | 3–5% | X.XXX € |

- 🆕 **Calculadora de hipoteca simplificada**:
  Precio de compra: X €, con el 20% de entrada → cuota mensual estimada:
  | Plazo | Tipo ~3,5% | Cuota/mes |
  |---|---|---|
  | 20 años | 3,5% | X.XXX € |
  | 25 años | 3,5% | XXX € |
  | 30 años | 3,5% | XXX € |

- 🆕 **IBI estimado anual**: *"Impuesto sobre Bienes Inmuebles estimado: ~XXX €/año"*

**Siguientes Pasos** (call to action dentro del PDF):
- Box destacado: *"¿Quieres confirmar esta valoración con una visita presencial gratuita?"*
- 🆕 **QR Code** (generado con `qrcode` npm package) → enlace a WhatsApp o a la web
- Texto alternativo al QR: `wa.me/34602499146` o `calculatucasa.com`

**Footer final**:
- Número de página (4/4)
- Sello de autenticidad con ID del informe
- Disclaimer legal
- Logo pequeño + web

---

## ═══════════════════════════════════════
## PARTE II — CONVERSIÓN DEL FUNNEL (Revisado en profundidad)
## ═══════════════════════════════════════

---

### HERO (Step 1)

#### G1 · Stats en tiempo real desde PocketBase
Contador real del día: *"47 valoraciones realizadas hoy"* con puntito verde pulsando.
**Ficheros**: `HeroSection.tsx`, `app/api/stats/route.ts` [NEW]

#### G2 · Timeline visual del proceso
`📍 Dirección → 🏠 2 datos → ⏳ 30 seg → 🎯 Tu precio` bajo el CTA.

#### G3 · Badges de seguridad visuales
3 badges en línea: `🔒 SSL Seguro` · `🚫 Sin spam` · `📵 No cedemos datos`

#### 🆕 G4 · Logos de fuentes de datos (prueba de autoridad)
Bajo el formulario, una línea sutil: *"Datos de"* + logos en texto de: **Idealista · Fotocasa · Habitaclia · Registro de la Propiedad**. Aunque no tengamos integración directa, la IA sí los conoce y el usuario percibe rigor.

#### 🆕 G5 · Urgencia basada en tendencia del mercado
Texto dinámico bajo el badge principal que cambia por zona si la detectamos:
*"📈 El precio en Barcelona ha subido un +3,2% en los últimos 30 días. Conoce tu valoración actualizada."*
Si no hay datos de zona, mostrar genérico: *"El mercado español subió un +2,8% este trimestre."*

#### 🆕 G6 · Número de usuarios activos ahora
Bajo el formulario, en tiempo real (o simulado con jitter): *"👁 23 personas están valorando su propiedad ahora mismo"*. Genera sensación de comunidad activa.

---

### PROPERTY DETAILS (Step 2)

#### G7 · Progreso dinámico y motivacional
El texto bajo la barra cambia según campos completados:
- 0 campos: *"Solo 2 minutos para conocer el valor de tu casa"*
- 2 campos: *"¡Vas muy bien! Ya casi tienes tu valoración"*
- Todo: *"¡Perfecto! Estás listo para ver tu precio"*

#### G8 · Micro-animación de check por campo
Al seleccionar cualquier opción, aparece un ✓ verde animado (0.5s). Refuerzo positivo.

#### 🆕 G9 · Preview del precio estimado mientras rellena (psicología del anticipo)
A medida que el usuario selecciona m², habitaciones y estado, mostrar un rango orientativo animado que va refinándose: 
*"Con estos datos, tu propiedad podría valer entre **200.000** y **350.000 €**"*
Este rango es muy amplio pero genera anticipación y engancha al usuario emocionalmente antes de que la IA calcule el precio real. El rango se calcula localmente en el frontend con una fórmula simple (€/m² × m² con multiplicadores por estado).
**Efecto**: el usuario ya se ha "enamorado" de un número antes de llegar al step de carga.

#### 🆕 G10 · Formulario que avanza automáticamente al completar grupos
Cuando el usuario selecciona el tipo de propiedad, hacer scroll suave automático al siguiente campo. Elimina fricción de tener que buscar el siguiente input.

---

### LOADING STEP (Step 3)

#### G11 · Mensajes contextuales con la dirección y datos en vivo
- Usar la dirección real: *"Analizando el mercado en Gran Vía, Madrid..."*
- Mostrar datos que "van llegando": *"✓ Encontradas 12 propiedades comparables en tu zona"*
- Barra secundaria de *"Datos recopilados: ████████░░ 80%"*

#### 🆕 G12 · Mostrar el rango preliminar durante la carga
Mientras espera, mostrar el rango calculado localmente del step anterior (G9) con la nota:
*"Estimación preliminar: ~280.000 € · Refinando con IA..."*
Esto elimina la ansiedad de la espera porque el usuario ya tiene un número en mente.

---

### LEAD CAPTURE (Step 4) — El paso más crítico

#### G13 · Email opcional con microcopy claro
Campo email marcado como *"(opcional — para enviarte el PDF por correo)"*. El lead de calidad es el teléfono.

#### G14 · Gancho del precio mejorado — "6 cifras" + rango visible
- Mostrar número de dígitos: *"Tu valoración tiene 6 cifras: ●●●.●●● €"*
- El rango Mínimo–Máximo SÍ visible (sin blur) para crear más FOMO
- Solo el precio exacto está borroso

#### G15 · Testimonios rotatorios sobre el formulario
4 testimonios que rotan cada 4 segundos con estrellas y nombre real:
> ★★★★★ *"En 30 segundos supe que podía pedir 20.000€ más por mi piso"* — **David M., Barcelona**
> ★★★★★ *"La tasadora oficial confirmó el precio al céntimo"* — **Carmen R., Madrid**
> ★★★★★ *"Vendí en 3 semanas al precio que me recomendó CalculaTuCasa"* — **Jordi P., Sabadell**

#### G16 · CTA con lista de valor explícito
- Botón: `🔓 Desbloquear mi valoración ahora`
- 3 badges bajo el botón: `📄 PDF 4 páginas` · `🏘️ Análisis barrio` · `📈 Rentabilidad + hipoteca`

#### G17 · Countdown de urgencia suave
*"⏰ Tu valoración está reservada 10:00 minutos"* con cuenta atrás.

#### 🆕 G18 · WhatsApp como alternativa al formulario
Bajo los campos, añadir separador y botón secundario verde:
> *"¿Prefieres recibir el informe por WhatsApp?"*
> [📲 Enviarme el PDF por WhatsApp]

Al hacer clic, abre WhatsApp con mensaje pre-escrito:
*"Hola, acabo de valorar mi propiedad en [dirección] y me gustaría recibir el informe PDF completo. Mi nombre es ___"*

Esto captura leads que no quieren dar su email, con un número de teléfono real y activo. **Es la mejora de conversión de mayor impacto posible en mobile.**

#### 🆕 G19 · Vista previa del PDF bloqueada
Mostrar una imagen del PDF (primera página con marca de agua/blur) encima del formulario:
*"📄 Tu informe de 4 páginas está generado. Introduce tus datos para desbloquearlo."*
Ver físicamente el documento que van a recibir aumenta el valor percibido enormemente.

#### G20 · Prefill del nombre desde UTM
Si la URL incluye `?utm_name=María`, pre-rellenar el campo nombre con efecto "escrito a máquina".

---

### POST-CONVERSIÓN — ValuationDashboard (Step 5)

#### G21 · Botón compartir WhatsApp
*"Comparte tu valoración"* → mensaje viral predefinido para WhatsApp.

#### 🆕 G22 · Mejora del SellModal — Añadir valor percibido antes de pedir datos
El modal actual pide urgencia → estado → teléfono. Antes del step 1, añadir una pantalla de "gancho":
> *"Sabemos que tu propiedad vale X €. Nuestros agentes especializados en tu zona pueden ayudarte a vender al mejor precio."*
> *"¿Cuándo te gustaría vender?"* [continúa como ahora]
El cambio es pequeño pero transforma el modal de "pedir datos" a "ofrecer valor".

#### 🆕 G23 · Notificación push después del PDF (si el browser lo permite)
Al descargar el PDF, pedir permiso de notificaciones con el gancho:
*"¿Quieres recibir una alerta si el precio de tu zona cambia más de un 5%?"*
Esto crea un canal de re-engagement gratuito a largo plazo.

---

### EXIT INTENT

#### G24 · Exit Intent Modal
En desktop: detectar cursor hacia la barra del browser.
En mobile: detectar botón "atrás".
> *"¿Seguro que quieres salir?"*
> *"Tu valoración de ●●●.●●● € solo está disponible en esta sesión"*
> [Quedarme y ver mi precio] [Salir]
**Fichero**: `ExitIntentModal.tsx` [NEW]

---

### OTRAS MEJORAS

#### G25 · AddressInput — Sugerencias más limpias
Truncar Nominatim para mostrar solo *"Calle + Ciudad"*.

#### 🆕 G26 · SocialProofToast — Precio en el toast + variar el verbo
> *"María de Sabadell acaba de descubrir que su piso vale ~287.000 €"*
> *"Carlos de Madrid acaba de valorar su vivienda: ~423.000 €"*
Alternar entre 3 verbos para que no se repita igual.

---

## ═══════════════════════════════════════
## RESUMEN DE FICHEROS
## ═══════════════════════════════════════

| Fichero | Acción | Bloques |
|---|---|---|
| `app/api/valorar/route.ts` | MODIFY | A1, A2, B2, C, D |
| `app/api/entorno/route.ts` | **NEW** | B1 |
| `app/api/stats/route.ts` | **NEW** | G1 |
| `src/lib/generatePDF.ts` | MODIFY | Págs 0–4 |
| `src/lib/uiStrings.ts` | MODIFY | PDF strings |
| `src/lib/translations.ts` | MODIFY | G13, G16, G11 |
| `src/components/landing/LoadingValuationStep.tsx` | MODIFY | G11, G12, F |
| `src/components/landing/ValuationDashboard.tsx` | MODIFY | F1–F3, G21 |
| `src/components/landing/HeroSection.tsx` | MODIFY | G1–G6 |
| `src/components/landing/PropertyDetailsStep.tsx` | MODIFY | G7–G10 |
| `src/components/landing/LeadCaptureStep.tsx` | MODIFY | G13–G20 |
| `src/components/landing/SellModal.tsx` | MODIFY | G22 |
| `src/components/landing/AddressInput.tsx` | MODIFY | G25 |
| `src/components/SocialProofToast.tsx` | MODIFY | G26 |
| `app/HomeClient.tsx` | MODIFY | G20 |
| `app/informe/page.tsx` | MODIFY | PDF |
| `src/components/ExitIntentModal.tsx` | **NEW** | G24 |
| `package.json` | MODIFY | añadir `qrcode` para el QR del PDF |

---

## ═══════════════════════════════════════
## ORDEN DE IMPLEMENTACIÓN
## ═══════════════════════════════════════

```
FASE 1 — Backend e IA (sin tocar el frontend)
  ├── /api/entorno         (B1 — Overpass API)
  ├── /api/stats           (G1 — contador valoraciones)
  └── /api/valorar         (A1, A2, B2, C, D — nuevos campos Gemini)

FASE 2 — PDF Premium (4 páginas)
  ├── package.json         (añadir qrcode)
  ├── generatePDF.ts       (portada + págs 1-4 + QR)
  ├── uiStrings.ts         (strings nuevos)
  └── informe/page.tsx     (pasar datos nuevos al PDF)

FASE 3 — Dashboard y Loading
  ├── LoadingValuationStep (G11, G12)
  └── ValuationDashboard   (F1–F3, G21, G22)

FASE 4 — Funnel de Conversión (mayor impacto en leads)
  ├── SocialProofToast     (G26) ← Rápido, alto impacto
  ├── HeroSection          (G1–G6)
  ├── PropertyDetailsStep  (G7–G10)
  ├── LeadCaptureStep      (G13–G20) ← El más crítico
  ├── SellModal            (G22)
  ├── AddressInput         (G25)
  ├── ExitIntentModal.tsx  (G24) [NEW]
  ├── HomeClient.tsx       (G20)
  └── translations.ts
```

---

> [!IMPORTANT]
> **Las 3 mejoras de conversión de mayor impacto** (hacer primero si hay que priorizar):
> 1. **G18** — WhatsApp como alternativa al formulario (mobile)
> 2. **G19** — Vista previa del PDF borrosa visible en el Step 4
> 3. **G14** — Gancho del precio (mostrar n.º de cifras + rango visible sin blur)
