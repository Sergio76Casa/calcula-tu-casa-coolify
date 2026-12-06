# Plan de Lanzamiento: ManyChat, Facebook Ads y Captación de Leads

Este documento es una guía operativa y técnica paso a paso para poner en marcha el sistema de captación automatizada de leads inmobiliarios a través de **Facebook/Instagram Ads** e **integración con ManyChat**.

---

## 🏗️ 1. Arquitectura del Flujo de Conversión

El sistema combina el tráfico pagado de anuncios con la inmediatez de un bot de chat automatizado en Instagram y WhatsApp, interactuando directamente con nuestra API de valoración:

```mermaid
sequenceDiagram
    actor Usuario
    participant Ads as Meta Ads
    participant MC as ManyChat Bot
    participant API as API Next.js
    participant PB as PocketBase
    participant TG as Telegram Alert

    Usuario->>Ads: Clic en Anuncio ("VALORAR")
    Ads->>MC: Abre Instagram DM / WA
    MC->>Usuario: Pide Dirección, m² y Estado
    Usuario->>MC: Facilita los Datos
    MC->>API: HTTP POST a /api/valorar
    API->>PB: Guarda Propiedad/Valoración
    API-->>MC: Devuelve precio_sugerido y propiedad_id
    MC->>Usuario: Muestra precio_sugerido y pide Teléfono/Email
    Usuario->>MC: Facilita Teléfono/Email
    MC->>API: HTTP POST a /api/lead
    API->>PB: Guarda Registro Lead
    API->>TG: Envía Alerta Telegram
    API-->>MC: Devuelve leadId
    MC->>Usuario: Envía enlace de descarga del PDF (/informe?leadId=ID)
```

---

## ⚙️ 2. Configuración en ManyChat (Paso a Paso)

### Paso A: Creación de Variables Personalizadas (User Fields)
En ManyChat, ve a **Settings > Custom Fields** y crea los siguientes campos de usuario:
* `direccion_completa` (Text)
* `m2_construidos` (Number)
* `estado_conservacion` (Text) — *Opciones sugeridas: nuevo, bueno, a_reformar*
* `propiedad_id` (Text)
* `precio_sugerido` (Number)
* `nombre_completo` (Text)
* `telefono_contacto` (Text)
* `email_contacto` (Text)
* `lead_id` (Text)

---

### Paso B: Creación del Flujo de Conversación
1. **Trigger Inicial**:
   - Clic en anuncio de Instagram (JSON Payload o Keyword "VALORAR").
2. **Preguntas Iniciales (User Inputs)**:
   - *"¡Hola! 🏡 Para calcular el valor exacto de tu vivienda en 10 segundos, introduce la **dirección completa** (ej: Calle Gran Vía 28, Madrid):"* 👉 Guardar en `direccion_completa`.
   - *"¿Cuántos **metros cuadrados útiles/construidos** tiene la vivienda?"* 👉 Guardar en `m2_construidos`.
   - *"¿Cuál es su **estado de conservación**?"*
     - Botón: 🏢 *Obra Nueva/Reformado* 👉 Asignar valor `nuevo` a `estado_conservacion`.
     - Botón: 👍 *Buen Estado* 👉 Asignar valor `bueno` a `estado_conservacion`.
     - Botón: 🔨 *A Reformar* 👉 Asignar valor `a_reformar` a `estado_conservacion`.

3. **Llamada HTTP a la API (External Request)**:
   - Añade una acción **External Request** con los siguientes datos:
     - **Request Type**: `POST`
     - **Request URL**: `https://calculatucasa.com/api/valorar`
     - **Headers**:
       - `Content-Type: application/json`
     - **Body (JSON)**:
       ```json
       {
         "propiedad": {
           "direccion_completa": "{{direccion_completa}}",
           "m2_construidos": {{m2_construidos}},
           "estado_conservacion": "{{estado_conservacion}}"
         },
         "lang": "es"
       }
       ```
     - **Response Mapping (JSON Path)**:
       - `$.precio_sugerido` 👉 Asignar a `precio_sugerido`
       - `$.propiedad_id` 👉 Asignar a `propiedad_id`

4. **Entrega de la Tasación y Captura Final**:
   - Mensaje: *"¡Tus datos han sido procesados por nuestra IA! 📊 El valor estimado es de **{{precio_sugerido}} €**."*
   - *"Para enviarte tu **Informe PDF de valoración completo de 4 páginas**, introduce tu **nombre completo**:"* 👉 Guardar en `nombre_completo`.
   - *"Introduce tu **número de teléfono** (móvil) para validar tu acceso:"* 👉 Guardar en `telefono_contacto`.
   - *"Opcional: Si quieres recibir el informe también por email, introduce tu dirección de correo:"* 👉 Guardar en `email_contacto`.

5. **Llamada HTTP para Guardar Lead**:
   - Añade otra acción **External Request**:
     - **Request Type**: `POST`
     - **Request URL**: `https://calculatucasa.com/api/lead`
     - **Headers**:
       - `Content-Type: application/json`
     - **Body (JSON)**:
       ```json
       {
         "propiedad_id": "{{propiedad_id}}",
         "nombre": "{{nombre_completo}}",
         "telefono": "{{telefono_contacto}}",
         "email": "{{email_contacto}}",
         "lang": "es",
         "utm_source": "instagram_ads"
       }
       ```
     - **Response Mapping**:
       - `$.lead.id` 👉 Asignar a `lead_id`

6. **Entrega del Enlace del PDF**:
   - Mensaje: *"¡Perfecto! 📄 Aquí tienes tu informe completo personalizado listo para descargar:"*
   - Botón: **Descargar PDF** 🔗 Enlace: `https://calculatucasa.com/informe?leadId={{lead_id}}`

---

## 📈 3. Configuración de Meta Ads (Facebook/Instagram)

Para conseguir el menor coste por lead, utilizaremos campañas optimizadas en **Meta Ads Manager**:

### Campaña Tipo 1: Conversión Directa a Chat (Recomendado para Instagram DM)
* **Objetivo de Campaña**: Interacción (Engagement).
* **Destino**: Aplicaciones de mensajería (Instagram DMs).
* **Públicos**: Segmentación geográfica local (radio de 5-10 km alrededor de tus zonas de captación: Sabadell, Terrassa, etc.).
* **Creativo**: Vídeo vertical (Reel) dinámico mostrando:
  1. Gancho local (*"Si vives en Sabadell, tienes que saber esto..."*)
  2. Demostración de tasación rápida en el chat.
  3. Llamada a la acción clara (*"Comenta la palabra VALORAR y mi bot de IA te dará el valor de tu casa al instante."*)
* **Plantilla de Mensaje**: Configura la respuesta automática inicial en Meta para que mande el código que ManyChat interceptará para iniciar el flujo.

### Campaña Tipo 2: Tráfico Web optimizado para Evento "Lead" (Meta Pixel)
* **Objetivo de Campaña**: Clientes potenciales (Leads).
* **Destino**: Sitio Web (`https://calculatucasa.com`).
* **Optimización de Conversión**: Optimizar para el evento estándar `Lead` (que nuestra web dispara cuando un usuario introduce sus datos de contacto en el Step 4).
* **Creativo**: Imagen o vídeo mostrando el informe PDF físico de 4 páginas con un titular descriptivo: *"Tasación IA gratuita e instantánea. Recibe tu informe en 30 segundos."*

---

## 📝 4. Lista de Verificación para el Lanzamiento

- [ ] **Configuración en PocketBase**: Comprobar que existen las inmobiliarias mock configuradas (Don Piso Sabadell en `08205` y Finques Centre Terrassa en `08220`).
- [ ] **Variables de Entorno**: Comprobar que `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID` están definidos en `.env.local` para recibir alertas en tiempo real de los leads entrantes.
- [ ] **Test API Webhook (/api/valorar)**: Realizar una llamada de prueba simulando ManyChat para verificar que responde en menos de 2 segundos.
- [ ] **Test API Lead (/api/lead)**: Verificar que los registros se crean correctamente en PocketBase y disparan la notificación de Telegram.
- [ ] **Revisión de Pixel Helper**: Instalar la extensión "Meta Pixel Helper" y verificar que al completar el embudo en la web se dispara el evento `Lead`.
- [ ] **Flujo de WhatsApp Alternativo**: Validar que el botón de WhatsApp en el Step 4 de la web abre la app con el mensaje de pre-rellenado correcto.
- [ ] **Prueba de Descarga de Informe (/informe)**: Probar que al pinchar en el enlace generado en el chat de ManyChat se descargue correctamente el PDF de 4 páginas con los datos de tasación.
