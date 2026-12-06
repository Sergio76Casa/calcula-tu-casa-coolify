# Mapa del Sistema y Estado del Código

Este documento sirve como inventario del estado del código y mapa arquitectónico de **CalculaTuCasa.com & LeadInmo AI**.

> [!IMPORTANT]
> **REGLA DE ORO DEL PROYECTO (ESTRICTA):**
> Ningún archivo o bloque de código creado o modificado en este proyecto puede superar las **300 líneas de código**. Todos los componentes y APIs deben ser modulares, manteniéndose siempre por debajo de este límite a rajatabla.

---

## 🗺 Diagrama de Flujo y Componentes

El siguiente diagrama muestra el flujo interactivo de datos entre el usuario (Web/ManyChat), las APIs de Next.js, PocketBase y las alertas de Telegram:

```mermaid
graph TD
    %% Regla del Proyecto
    subgraph Reglas ["Reglas del Proyecto"]
        Rule300["⚠️ Regla de Oro: Máx 300 líneas por archivo (Estricto)"]
    end

    %% Canales de Tráfico
    subgraph Tráfico
        Ads[Meta Ads: FB & IG] -->|Clic en Anuncio| Web[Landing: CalculaTuCasa.com]
        Ads -->|Mensaje Directo| MC_Engine[ManyChat Automation]
    end

    %% Procesamiento en Backend
    subgraph backend [Servicios de Backend & API]
        Web -->|1. Introduce Dirección y Datos| API_Val[API Next.js: /api/valorar]
        MC_Engine -->|1. Envía datos por Chat| API_Val
        
        API_Val -->|Consulta de Valoración| Gemini[Google Gemini 2.5 Flash]
        API_Val -->|Extrae Código Postal| CP_Extract[Extractor CP / Nominatim Geocoding]
        
        API_Val -->|2. Guarda Tasación| PB[(PocketBase DB)]
        
        Web -->|3. Registro de Contacto| API_Lead[API Next.js: /api/lead]
        MC_Engine -->|3. Captura Contacto| API_Lead
        
        %% Lógica de Enrutamiento Relacional
        API_Lead -->|4. Busca CP en Zonas| PB_Zonas[Tabla: zonas_inmobiliarias]
        PB_Zonas -->|Obtiene ID de Inmobiliaria| PB_Inmo[Tabla: inmobiliarias]
        PB_Inmo -->|Retorna Datos Completos Inmobiliaria| Route_Logic[Lógica de Enrutamiento]
    end

    %% Notificaciones Duales
    subgraph Salidas e Integraciones
        Route_Logic -->|Alerta Administrador| Telegram_Admin[Telegram Admin: Nuevo lead asignado]
        Route_Logic -->|Notificación Comercial| Email_Agencia[Email/Aviso Agencia: Lead en su zona]
        API_Lead -->|Descarga Reporte| PDF[Generador PDF: jsPDF]
    end

    classDef tech fill:#1e293b,stroke:#3b82f6,stroke-width:2px,color:#fff;
    classDef external fill:#0f172a,stroke:#10b981,stroke-width:2px,color:#fff;
    classDef alert fill:#2d1b4e,stroke:#8b5cf6,stroke-width:2px,color:#fff;
    classDef rule fill:#7f1d1d,stroke:#ef4444,stroke-width:2px,color:#fff;
    
    class Web,API_Val,API_Lead,PB,CP_Extract,Route_Logic tech;
    class MC_Engine,Gemini,PB_Zonas,PB_Inmo external;
    class Telegram_Admin,Email_Agencia,PDF alert;
    class Rule300 rule;
```

---

## 📂 Catálogo de Archivos y Cambios

A continuación se detalla el listado de archivos del proyecto modificados o creados para la automatización, junto con su conteo aproximado de líneas y los cambios aplicados.

### 1. Panel de Administración y Directorio
* #### [MODIFY] [AdminDashboard.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/admin/AdminDashboard.tsx)
  * **Líneas:** 232
  * **Función:** Panel de control principal de administración.
  * **Cambios realizados:** Integrado el componente `<AgenciesAdmin />` y el componente `<NamesAdmin />` en la estructura colapsable. También se incorporó el enlace directo y seguro a `/roadmap` en la cabecera.

* #### [NEW] [NamesAdmin.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/admin/NamesAdmin.tsx)
  * **Líneas:** 105
  * **Función:** Administración de nombres que aparecen en las notificaciones flotantes.
  * **Cambios realizados:** Creado como panel independiente con formulario para insertar nuevos nombres y visualización responsiva en formato "tags/badges" con botones de eliminación.

* #### [NEW] [AgenciesAdmin.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/admin/AgenciesAdmin.tsx)
  * **Líneas:** 275
  * **Función:** Gestión CRUD de inmobiliarias y asignación geográfica de códigos postales.
  * **Cambios realizados:** Creado desde cero con pestañas independientes para directorio de inmobiliarias y enlace de zonas de captación CP. Ahora es una sección colapsable por defecto.

* #### [MODIFY] [LeadsTable.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/admin/LeadsTable.tsx)
  * **Líneas:** 260
  * **Función:** Listado y buscador de leads en tiempo real con descarga de reportes PDF y exportador CSV.
  * **Cambios realizados:** Se implementó la columna **Envío** (con badge de estado, agencia asignada y día/hora del envío) y se rediseñó el contenedor a responsivo utilizando `overflow-x-auto` y un ancho de tabla mínimo de `940px` para asegurar la legibilidad en móviles. Se actualizaron las cabeceras y filas del exportador CSV.

---

### 2. Endpoints e Integraciones de API
* #### [NEW] [route.ts (Names API)](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/api/names/route.ts)
  * **Líneas:** 25
  * **Función:** Suministro de listados de nombres dinámicos de prueba social.
  * **Cambios realizados:** Retorna la lista de nombres desde la colección `social_proof_names` en PocketBase con fallback estático integrado ante errores de conexión.

* #### [MODIFY] [route.ts (Lead API)](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/api/lead/route.ts)
  * **Líneas:** ~185
  * **Función:** Registro de leads y confirmaciones de venta.
  * **Cambios realizados:** Implementación de enrutamiento automático mediante consulta relacional en PocketBase. Enriquecimiento mediante Nominatim geocoding inverso. Envío de alertas automatizadas a Telegram incluyendo detalles del lead y la inmobiliaria asignada con enlace rápido de WhatsApp.

* #### [MODIFY] [route.ts (Valuation API)](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/api/valorar/route.ts)
  * **Líneas:** ~210
  * **Función:** Generación de valoraciones a través de IA (Gemini).
  * **Cambios realizados:** Integración de un resolvedor de dirección en Nominatim cuando no se especifica el código postal en la petición (por ejemplo, peticiones directas de ManyChat), garantizando que las tasaciones se guarden con direcciones enriquecidas y válidas para su posterior enrutamiento.

---

### 3. Frontend y Analíticas (Meta Pixel)
* #### [NEW] [MetaPixel.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/MetaPixel.tsx)
  * **Líneas:** ~50
  * **Función:** Carga condicional y tracking de eventos para Meta Pixel.
  * **Cambios realizados:** Inicialización segura basada en cliente. Detección automática de cambios de ruta para disparar `PageView`. Exportación de la función helper `trackPixelEvent` para conversiones personalizadas.

* #### [MODIFY] [layout.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/layout.tsx)
  * **Líneas:** 29
  * **Función:** Estructura HTML común del sitio.
  * **Cambios realizados:** Importación de `<MetaPixel />` envuelto en un bloque `<Suspense fallback={null}>` para evitar problemas de de-optimización estática en producción.

* #### [MODIFY] [HomeClient.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/HomeClient.tsx)
  * **Líneas:** ~137
  * **Función:** Controlador principal de la landing multi-pasos.
  * **Cambios realizados:** Importación y llamada de `trackPixelEvent` para reportar el evento `IniciarValoracion` cuando el usuario ingresa su dirección (Paso 1 a 2) y el evento `Lead` cuando completa su contacto en el formulario (Paso 4). Además, se pasa la dirección ingresada reactivamente a la prueba social.

* #### [MODIFY] [SocialProofToast.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/SocialProofToast.tsx)
  * **Líneas:** 247
  * **Función:** Notificaciones flotantes de prueba social.
  * **Cambios realizados:** Se implementó una consulta asíncrona a la API `/api/names` para recuperar nombres de la base de datos de manera dinámica. Se rediseñó la selección de poblaciones para segmentar por geolocalización de IP (con pools regionales específicos de Valencia, Madrid, Barcelona, Sevilla, Málaga, Alicante y Zaragoza) y aplicar una regla del 75% local y 25% nacional.

---

### 4. Entorno de Roadmap e Integración con ManyChat
* #### [NEW] [page.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/roadmap/page.tsx)
  * **Líneas:** ~80
  * **Función:** Vista principal de control y planeación segura `/roadmap`.
  * **Cambios realizados:** Configurado con login de administrador y carga del simulador financiero, guías técnicas de ManyChat y tracker de avance.

* #### [NEW] [ProfitabilitySimulator.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/roadmap/ProfitabilitySimulator.tsx)
  * **Líneas:** ~150
  * **Función:** Simulador financiero e interactivo de ROI.

* #### [NEW] [ProgressTracker.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/roadmap/ProgressTracker.tsx)
  * **Líneas:** ~220
  * **Función:** Listado interactivo de tareas diarias con almacenamiento en LocalStorage.

* #### [NEW] [CopyGenerator.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/roadmap/CopyGenerator.tsx)
  * **Líneas:** ~250
  * **Función:** Generador interactivo de guiones de vídeo y copys de anuncios listos para copiar.

* #### [NEW] [SetupGuides.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/roadmap/SetupGuides.tsx)
  * **Líneas:** 108
  * **Función:** Pestañas informativas para la configuración de ManyChat y Pixel.

---

## 📈 Verificación de Restricción de Líneas

| Archivo | Conteo de Líneas | Estado (< 300) |
| :--- | :--- | :--- |
| `app/admin/AdminDashboard.tsx` | 232 | ✅ Cumplido |
| `app/admin/AgenciesAdmin.tsx` | 275 | ✅ Cumplido |
| `app/admin/NamesAdmin.tsx` | 105 | ✅ Cumplido |
| `app/admin/LeadsTable.tsx` | 260 | ✅ Cumplido |
| `app/api/names/route.ts` | 25 | ✅ Cumplido |
| `app/api/lead/route.ts` | ~185 | ✅ Cumplido |
| `app/api/valorar/route.ts` | ~210 | ✅ Cumplido |
| `app/layout.tsx` | 29 | ✅ Cumplido |
| `app/HomeClient.tsx` | ~137 | ✅ Cumplido |
| `src/components/MetaPixel.tsx` | ~50 | ✅ Cumplido |
| `src/components/SocialProofToast.tsx` | 247 | ✅ Cumplido |
| `app/admin/BannersAdmin.tsx` | 154 | ✅ Cumplido |
| `app/admin/BannerForm.tsx` | 234 | ✅ Cumplido |
| `app/roadmap/page.tsx` | ~80 | ✅ Cumplido |
| `src/components/roadmap/ProfitabilitySimulator.tsx` | ~150 | ✅ Cumplido |
| `src/components/roadmap/ProgressTracker.tsx` | ~220 | ✅ Cumplido |
| `src/components/roadmap/CopyGenerator.tsx` | ~250 | ✅ Cumplido |
| `src/components/roadmap/SetupGuides.tsx` | 108 | ✅ Cumplido |
