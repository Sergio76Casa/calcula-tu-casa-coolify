# Plan de Implementación: Migración Completa de Supabase a PocketBase

Este plan detalla los cambios para eliminar por completo la dependencia de Supabase (tanto cliente como servidor) y migrar la base de datos a **PocketBase**.

Para mantener el proyecto lo más ligero, portátil y fácil de desplegar posible, **no instalaremos ningún paquete NPM de PocketBase**. En su lugar, utilizaremos llamadas HTTP estándar con el método nativo `fetch` de JavaScript desde las API Routes de Next.js. Esto garantiza el cumplimiento de la regla de oro (<300 líneas por archivo) y evita cualquier dependencia externa pesada.

---

## User Review Required

> [!IMPORTANT]
> **Variables de Entorno para PocketBase:**
> Deberás configurar las siguientes variables en el panel de **Coolify**:
> 1. `POCKETBASE_URL`: La URL pública o interna de tu instancia de PocketBase (ej. `http://pocketbase:8090` o `https://pb.tudominio.com`).
> 2. `POCKETBASE_ADMIN_EMAIL` (Opcional): El correo del administrador de PocketBase si quieres asegurar las colecciones con reglas privadas y autenticarte desde el servidor de Next.js.
> 3. `POCKETBASE_ADMIN_PASSWORD` (Opcional): La contraseña del administrador de PocketBase.

> [!TIP]
> **El Panel de Administración Nativo de PocketBase:**
> PocketBase incluye por defecto un panel de control web espectacular y súper completo (en la ruta `/_/` de tu instancia de PocketBase). Permite visualizar leads, exportar a CSV, filtrar, y buscar con un rendimiento brutal. 
> 
> **Recomendamos eliminar la carpeta local `/app/admin` de Next.js**. Esto reducirá el tamaño del código, evitará tener que mantener un panel propio, y eliminará el 100% del código de login/sesiones cliente de Supabase.

---

## Mapeo de Tablas a Colecciones de PocketBase

Deberás crear las siguientes colecciones en tu panel de PocketBase con estos campos exactos:

### 1. Colección `propiedades`
- `direccion_completa` (Texto / Plain Text)
- `m2_construidos` (Número / Number)
- `estado_conservacion` (Texto)
- `tipo_propiedad` (Texto)
- `habitaciones` (Número)
- `ascensor` (Booleano / Bool)
- `jardin` (Booleano)
- `certificado_energetico` (Texto)

### 2. Colección `leads`
- `propiedad_id` (Texto o Relación a `propiedades`)
- `nombre` (Texto)
- `telefono` (Texto)
- `email` (Texto)
- `test_variant` (Texto)
- `utm_source` (Texto)
- `utm_campaign` (Texto)
- `lang` (Texto)
- `pdf_downloaded` (Booleano)
- `quiere_vender` (Booleano)
- `venta_urgencia` (Texto)
- `venta_estado` (Texto)
- `telefono_final` (Texto)

### 3. Colección `valoraciones`
- `propiedad_id` (Texto o Relación a `propiedades`)
- `precio_sugerido` (Número)
- `rango_minimo` (Número)
- `rango_maximo` (Número)
- `argumentario_venta` (Texto / Editor de texto enriquecido)

### 4. Colección `social_proof_banners`
- `location_name` (Texto)
- `postal_codes` (Texto o JSON - ej: `["08001", "08002"]`)
- `is_active` (Booleano)

> [!NOTE]
> **Reglas de Acceso (API Rules) en PocketBase:**
> Para simplificar al máximo el código sin requerir tokens de administración constantemente, puedes ir a la pestaña **API Rules** de cada colección en PocketBase y dejar los candados abiertos (vacíos) para:
> * `Create` en `propiedades`, `leads` y `valoraciones` (permite que Next.js inserte registros).
> * `Update` en `leads` (permite a Next.js marcar el PDF descargado o registrar la venta).
> * `List/View` en `social_proof_banners` (permite a Next.js cargar los banners activos para el toast).

---

## Proposed Changes

### 1. Limpieza de Dependencias de Supabase
- **Eliminar** `src/lib/supabase.ts` (cliente de Supabase).
- **Eliminar** `src/lib/supabaseServer.ts` (cliente de servidor).
- [DELETE] La carpeta [admin](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/admin) completa (opcional y recomendado para delegar al panel nativo de PocketBase).
- **Modificar** `package.json` para quitar la dependencia `@supabase/supabase-js`.

### 2. Nueva Utilidad de Conexión a PocketBase

#### [NEW] [pocketbase.ts](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/lib/pocketbase.ts)
Crear una utilidad ultraligera que expone funciones asíncronas para interactuar con la API REST de PocketBase usando `fetch`:
- `pbCreate(collection, data)`: Inserción de un registro.
- `pbUpdate(collection, id, data)`: Actualización parcial de un registro.
- `pbList(collection, params)`: Consulta de registros (por ejemplo, banners activos).
- Maneja opcionalmente la autenticación de administrador si se definen `POCKETBASE_ADMIN_EMAIL` y `POCKETBASE_ADMIN_PASSWORD`.

### 3. Modificación de Rutas de la API de Next.js

#### [MODIFY] [route.ts (valorar)](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/api/valorar/route.ts)
Reemplazar el cliente `supabaseServer` por las llamadas `pbCreate` para insertar las propiedades y valoraciones calculadas por Gemini.

#### [MODIFY] [route.ts (lead)](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/api/lead/route.ts)
Reemplazar `supabaseServer` por `pbCreate` (POST para crear lead) y `pbUpdate` (PATCH para actualizar descarga de PDF o datos de venta).
*Nota:* Dejaremos que PocketBase autogenere el ID de 15 caracteres y lo devolveremos al cliente para mantener la coherencia.

#### [NEW] [route.ts (banners)](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/api/banners/route.ts)
Crear una nueva API Route simple para consultar los banners activos en PocketBase. Esto evita que el cliente llame directamente a PocketBase y oculta la URL real de la base de datos.

### 4. Modificación de Componentes Frontend

#### [MODIFY] [SocialProofToast.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/SocialProofToast.tsx)
Modificar la función `fetchActiveBanners` para hacer una petición `fetch` local a `/api/banners` en lugar de llamar directamente a Supabase.

#### [MODIFY] [LeadCaptureStep.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/src/components/landing/LeadCaptureStep.tsx)
Modificar `handleSubmit` para eliminar `crypto.randomUUID()` del cliente, enviar los datos del formulario a `/api/lead`, y capturar el ID de 15 caracteres devuelto por PocketBase para pasarlo al callback `onFinish`.

---

## Plan de Verificación

### Automated Tests
- Ejecutar `npm run build` para comprobar que toda la aplicación compila perfectamente y no quedan rastros o tipos rotos de Supabase.

### Manual Verification
1. Configurar una instancia rápida de PocketBase en Coolify o localmente (`pocketbase serve`).
2. Configurar las variables `POCKETBASE_URL` en Next.js.
3. Probar el flujo de la aplicación de punta a punta: valoración, captación, descarga de PDF y solicitud de venta, verificando que los registros aparezcan al instante en la interfaz interactiva de PocketBase.
