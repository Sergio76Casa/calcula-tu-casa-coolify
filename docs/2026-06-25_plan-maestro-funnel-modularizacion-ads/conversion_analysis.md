# Análisis del Funnel de Captación — Mejoras de Conversión

## Estado actual del funnel

```
Step 1: HeroSection        → Introduce dirección
Step 2: PropertyDetailsStep → Detalles de la propiedad  
Step 3: LoadingValuationStep → IA calculando (~5-8 seg)
Step 4: LeadCaptureStep    → Nombre + Teléfono + Email  ← PUNTO CRÍTICO
Step 5: ValuationDashboard → Resultado + descarga PDF
```

**El mayor riesgo de fuga está en el paso 4 (LeadCapture)**. El usuario ya invirtió ~2 minutos llenando el formulario de detalles + espera de la IA. Tiene el precio justo delante, borroso. Es el momento de mayor motivación pero también de mayor resistencia (privacidad).

---

## 🔴 IMPACTO ALTO — Cambios prioritarios

### 1. Hero: Añadir conteo real de valoraciones del día
**Problema**: El badge "Valoración IA gratuita e instantánea" es genérico.
**Mejora**: Reemplazar por un contador dinámico real desde PocketBase: *"47 valoraciones realizadas hoy · Actualizado en tiempo real"* con puntito verde pulsando. Genera urgencia y prueba social simultáneamente.
- **Fichero**: `HeroSection.tsx` + nuevo endpoint `GET /api/stats`

### 2. Hero: Reducir fricción del primer paso con "valoración exprés"
**Problema**: El usuario no sabe cuánto le va a costar en tiempo rellenar todo.
**Mejora**: Añadir bajo el botón una línea de tiempo visual del proceso con iconos: `📍 Dirección → 🏠 2 datos → ⏳ 30 seg → 🎯 Tu precio`. Le da certeza de que es rápido.
- **Fichero**: `HeroSection.tsx`

### 3. PropertyDetails: Barra de progreso con % y tiempo estimado
**Problema**: El indicador "Paso 2 de 4" es frío y no da urgencia.
**Mejora**: Añadir bajo la barra de progreso: *"Solo 2 minutos para conocer el valor de tu casa"* + mostrar cuántos campos faltan completar dinámicamente. Al rellenar cada campo, el texto cambia: *"¡Casi! Solo falta el certificado energético"*.
- **Fichero**: `PropertyDetailsStep.tsx`

### 4. LeadCapture: Mejorar el "gancho" del precio borroso
**Problema**: El precio aparece borroso pero el rango también aparece borroso. El usuario no siente suficiente FOMO.
**Mejoras**:
  - Mostrar el **número de dígitos** del precio en clara (ej: "Tu precio tiene 6 cifras: ●●●.●●● €")
  - Añadir un **ticker animado** que mueve números aleatorios alrededor del precio real antes de revelar
  - El rango de precios sí mostrarlo (mínimo y máximo) pero con el precio sugerido borroso. El usuario ve que hay 40.000€ de diferencia y quiere saber dónde está su propiedad exactamente.
- **Fichero**: `LeadCaptureStep.tsx`

### 5. LeadCapture: Eliminar el campo Email (o hacerlo opcional)
**Problema**: Tres campos obligatorios (nombre, teléfono, email) generan la mayor fricción. El email es el que más abandono genera por miedo a spam.
**Decisión recomendada**: Hacer el email **opcional** con microcopy: *"(opcional — para enviarte el PDF por correo)"*. El lead de calidad es el teléfono. El email se puede obtener más adelante por WhatsApp.
- **Fichero**: `LeadCaptureStep.tsx`, `app/api/lead/route.ts`

### 6. LeadCapture: Añadir prueba social contextual
**Problema**: No hay prueba social en el momento de mayor resistencia (step 4).
**Mejora**: Añadir sobre el formulario un mini-bloque de review:
> ★★★★★ *"En 30 segundos supe el precio de mi piso en Sabadell. ¡Exactamente lo que buscaba!"* — **María G., Barcelona**
- Rotar entre 3-4 testimonios con una animación sutil.
- **Fichero**: `LeadCaptureStep.tsx`

### 7. LeadCapture: Reemplazar el CTA genérico por uno con valor específico
**Problema**: El botón dice "Ver mi valoración completa →" que es genérico.
**Mejoras**:
  - CTA principal: `🔓 Desbloquear mi valoración ahora`
  - Sub-texto bajo el botón: *"Recibirás también el informe PDF completo con análisis del barrio"*
  - Badge junto al CTA: `📄 PDF incluido · 🏘️ Análisis del barrio · 📊 Rentabilidad`
- **Fichero**: `LeadCaptureStep.tsx`, `translations.ts`

---

## 🟡 IMPACTO MEDIO — Segunda ola de mejoras

### 8. Hero: Añadir testimonios/casos reales bajo el formulario
**Problema**: Bajo el form solo hay estadísticas. Falta humanización.
**Mejora**: 3 micro-testimonios en cards horizontales scrollables en mobile:
> 🏠 *"Valoré mi piso en Gràcia y en 30 segundos supe que podía pedir 20.000€ más"* — **David, Barcelona**

### 9. PropertyDetails: Auto-avanzar cuando el formulario esté completo
**Problema**: El usuario rellena todo y tiene que buscar el botón para continuar.
**Mejora**: Cuando todos los campos obligatorios estén completados, el botón "Ver mi valoración" hace un micro-bounce animado para llamar la atención. También añadir scroll suave automático hasta el botón.
- **Fichero**: `PropertyDetailsStep.tsx`

### 10. PropertyDetails: Indicador de "completado" por campo
**Problema**: No hay feedback positivo cuando el usuario selecciona una opción.
**Mejora**: Al seleccionar tipo/habitaciones/estado, mostrar una micro-animación de check ✓ verde que aparece y desaparece en 0.5s. Refuerzo positivo que mantiene la energía.
- **Fichero**: `PropertyDetailsStep.tsx`

### 11. LoadingStep: Hacer el tiempo de espera más entretenido
**Problema**: La espera es de ~5-8 seg y puede sentirse larga.
**Mejoras**:
  - Añadir mensajes que incluyan la dirección del usuario: *"Analizando el mercado en Calle Gran Vía..."*
  - Mostrar datos "en directo" mientras carga: *"Hemos encontrado 12 propiedades comparables en tu zona"*
  - Añadir una barra de "Datos encontrados" que sube: *Testigos de mercado: ████████░░ 8/10*
- **Fichero**: `LoadingValuationStep.tsx`, `translations.ts`

### 12. LeadCapture: Añadir contador de urgencia suave
**Problema**: No hay elemento de urgencia en el paso de captura.
**Mejora**: Añadir bajo el precio borroso: *"⏰ Tu valoración está reservada durante 10 minutos"* con un countdown de 10:00 que baja. Si llega a 0, el precio se "reinicia" (efecto visual, no funcional). Genera urgencia sin ser agresivo.
- **Fichero**: `LeadCaptureStep.tsx`

### 13. LeadCapture: Prefill del nombre si viene de WhatsApp/UTM
**Problema**: Si el usuario viene de una campaña donde ya conocemos su nombre, vuelve a pedírselo.
**Mejora**: Leer el parámetro UTM `utm_name` de la URL y pre-rellenar el campo nombre automáticamente. Si viene pre-rellenado, animarlo con un efecto "escrito a máquina" para que lo note.
- **Fichero**: `HomeClient.tsx`, `LeadCaptureStep.tsx`

### 14. Añadir Exit-Intent en paso 4
**Problema**: Si el usuario intenta volver al browser, pierde el precio para siempre.
**Mejora**: Al detectar movimiento del cursor hacia la barra del browser (desktop) o al pulsar "atrás" en mobile, mostrar un modal:
> *"¿Seguro que quieres salir? Tu valoración de [precio borroso] solo está disponible durante esta sesión"*
> [Quedarme y ver mi precio] [Salir]
- **Fichero**: Nuevo componente `ExitIntentModal.tsx`

---

## 🟢 IMPACTO MEDIO-BAJO — Pulido y detalles

### 15. AddressInput: Mejorar las sugerencias de Nominatim
**Problema**: Nominatim devuelve direcciones muy largas y con nombre completo del país al final.
**Mejora**: Truncar las sugerencias de Nominatim para mostrar solo *"Calle + Ciudad"* eliminando el país y comunidad autónoma. Mucho más legible y profesional.
- **Fichero**: `AddressInput.tsx`

### 16. AddressInput: Mapa como elemento de confianza, no solo decorativo
**Problema**: El mapa aparece después de seleccionar dirección, pero está muy abajo y se pierde.
**Mejora**: Mover el mapa para que aparezca integrado en la tarjeta del formulario, no debajo. Añadir un pin animado que "cae" sobre la dirección seleccionada. Genera confianza inmediata: *"El sistema sabe exactamente dónde está tu casa"*.

### 17. SocialProofToast: Añadir precio en el toast
**Problema**: El toast dice *"María de Barcelona acaba de valorar su propiedad"* — no hay datos del precio.
**Mejora**: Incluir un precio aproximado aleatorio del rango de la zona: *"María de Barcelona acaba de descubrir que su piso vale **285.000 €**"*. Mucho más impactante y aumenta el FOMO.
- **Fichero**: `SocialProofToast.tsx`

### 18. Mobile: Teclado numérico para m²
**Problema**: El campo de m² usa `inputMode="numeric"` (correcto) pero el botón de submit a veces queda oculto bajo el teclado en mobile.
**Mejora**: Añadir scroll automático al botón cuando el usuario pulsa en el input de m². Asegurarse de que el botón siempre es visible en el viewport.
- **Fichero**: `PropertyDetailsStep.tsx`

### 19. ValuationDashboard: Añadir compartir en WhatsApp/Redes
**Problema**: No hay opción de compartir el resultado, lo que bloquea la viralidad orgánica.
**Mejora**: Botón de compartir: *"Comparte tu valoración"* que genera un mensaje predefinido para WhatsApp:
> *"Acabo de descubrir que mi piso en [dirección] vale [precio]. ¿Y el tuyo? → calculatucasa.com"*
- **Fichero**: `ValuationDashboard.tsx`

### 20. Hero: Añadir sello de seguridad bajo el formulario
**Problema**: El texto de privacidad actual (`🔒 Tus datos están protegidos...`) está al fondo y se ignora.
**Mejora**: Reemplazar por 3 badges en línea: `🔒 SSL Seguro` · `🏦 Sin spam` · `🚫 No cedemos tus datos`. Más visual y legible que un párrafo de texto.
- **Fichero**: `HeroSection.tsx`

---

## Resumen: Ficheros a modificar

| Fichero | Cambios |
|---|---|
| `HeroSection.tsx` | Stats en tiempo real, timeline del proceso, testimonios, badges de seguridad |
| `PropertyDetailsStep.tsx` | Progreso dinámico, feedback por campo, auto-scroll al CTA |
| `LoadingValuationStep.tsx` | Mensajes contextuales con dirección, datos "en directo" |
| `LeadCaptureStep.tsx` | Email opcional, mejor gancho de precio, testimonios, urgencia, mejora CTA |
| `AddressInput.tsx` | Truncado de sugerencias Nominatim, mapa reposicionado |
| `SocialProofToast.tsx` | Incluir precio en el toast |
| `ValuationDashboard.tsx` | Botón de compartir WhatsApp |
| `HomeClient.tsx` | Prefill de nombre desde UTM |
| `translations.ts` | Actualizar strings nuevos |
| **[NEW]** `ExitIntentModal.tsx` | Modal de retención exit intent |
| **[NEW]** `app/api/stats/route.ts` | Endpoint para estadísticas en tiempo real |

---

> [!IMPORTANT]
> **Orden de implementación recomendado** (primero las de mayor impacto):
> 1. Email opcional en LeadCapture (#5)
> 2. Mejor gancho precio borroso + badges de valor (#4, #7)
> 3. Testimonios en LeadCapture (#6)
> 4. Countdown de urgencia (#12)
> 5. Stats en tiempo real en Hero (#1)
> 6. Exit Intent (#14)
> 7. Resto de mejoras de pulido

¿Apruebas este plan completo y procedemos a implementar **todo junto** con las mejoras del PDF/IA del plan anterior?
