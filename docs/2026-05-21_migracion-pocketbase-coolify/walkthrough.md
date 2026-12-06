# Walkthrough de Migración a PocketBase y Despliegue en Coolify

¡La migración del proyecto **CalculaTuCasa.com** a **PocketBase** se ha completado con absoluto éxito! Toda la dependencia de Supabase ha sido eliminada del código local y la aplicación compila perfectamente.

---

## Cambios Realizados

1. **Eliminación Total de Supabase:**
   - Desinstalada la dependencia `@supabase/supabase-js` de `package.json`.
   - Eliminados los archivos clientes obsoletos `src/lib/supabase.ts` y `src/lib/supabaseServer.ts`.
   - Eliminada la carpeta local `supabase/` que contenía las Edge Functions de Deno y configuraciones de CLI obsoletas.
   - Eliminada la carpeta `app/admin/` de Next.js. Toda la administración pasa ahora a ser gestionada de manera nativa y visual a través del espectacular panel autogenerado de PocketBase en `/_/`.

2. **Utilidad de Conexión a PocketBase (`src/lib/pocketbase.ts`):**
   - Creada una utilidad nativa, rápida y ligera de 90 líneas que interactúa con PocketBase a través de su API REST utilizando `fetch`.
   - **Cero dependencias NPM:** No requiere instalar librerías externas de PocketBase, manteniendo la portabilidad.
   - Soporta autenticación de administrador automática si se configuran variables de entorno seguras en el servidor, o peticiones anónimas si se dejan las API Rules públicas.

3. **Migración de Endpoints del Servidor (API Routes):**
   - **`/api/valorar` (`app/api/valorar/route.ts`):** Adaptado para insertar el registro de propiedad y valoración en las colecciones de PocketBase. Retorna la valoración estructurada.
   - **`/api/lead` (`app/api/lead/route.ts`):** Rediseñado para insertar leads en PocketBase sin necesidad de pasar un ID de cliente. Devuelve el ID alfanumérico de 15 caracteres autogenerado de PocketBase. También gestiona la actualización parcial para descargas de PDF (`download`) e intenciones de venta (`sell`).
   - **`/api/banners` (`app/api/banners/route.ts`):** Nuevo endpoint creado para consultar banners activos desde PocketBase y retornarlos de forma segura al cliente.

4. **Migración de Componentes de Frontend:**
   - **`SocialProofToast.tsx`:** Ahora consume los banners activos de forma segura desde la API interna `/api/banners`.
   - **`LeadCaptureStep.tsx`:** Modificado para llamar a `/api/lead` (POST), recibir el ID de 15 caracteres autogenerado de PocketBase y propagarlo limpiamente.
   - **`ValuationDashboard.tsx` & `SellModal.tsx`:** Actualizados para actualizar descargas y ventas a través de peticiones PATCH a `/api/lead` usando el nuevo formato de ID de PocketBase.

---

## Resultados de la Compilación

Hemos ejecutado una compilación de producción en local (`npm run build`) para verificar la integridad del código:
- **Estado:** Exitoso (exit code: 0)
- **TypeScript & Linter:** 0 errores y 0 advertencias.
- **Rutas creadas:**
  - `○ /` (Página estática principal)
  - `λ /api/banners` (Ruta dinámica de servidor)
  - `λ /api/lead` (Ruta dinámica de servidor)
  - `λ /api/valorar` (Ruta dinámica de servidor)

---

## Cómo Probar en Coolify

Para que todo funcione de punta a punta, sigue estos sencillos pasos:

### Paso 1: Configurar PocketBase en Coolify
1. En tu panel de Coolify, haz clic en **New Resource** -> **Service** -> **PocketBase** para desplegar una instancia en 1 clic.
2. Una vez desplegado, entra al panel web de tu PocketBase (en la dirección `https://tu-pb.sslip.io/_/`).
3. Crea una cuenta de administrador y crea las 4 colecciones detalladas en el plan con sus correspondientes campos:
   - `propiedades` (campos de texto/número/booleano).
   - `leads` (vinculado a propiedad_id).
   - `valoraciones`.
   - `social_proof_banners`.
4. En cada colección, ve a **API Rules** (candado arriba a la derecha) y asegúrate de dejar las reglas públicas (vacías) para que Next.js pueda escribir y leer según sea necesario.

### Paso 2: Subir el código a tu nuevo Repositorio
Como ya tienes conectado el remote a `Sergio76Casa/calcula-tu-casa-coolify`, simplemente sube los cambios ejecutando desde tu consola:
```bash
git add .
git commit -m "feat: migración completa a PocketBase y limpieza de Supabase"
git push origin main
```
*(Coolify detectará la subida y compilará la nueva versión automáticamente).*

### Paso 3: Configurar las variables en la App de Next.js en Coolify
En el panel de tu aplicación Next.js en Coolify, ve a **Environment Variables** y añade:
- `POCKETBASE_URL`: La URL de tu PocketBase (ej. `http://pocketbase:8090` si están en la misma red de Docker, o su URL externa `https://tu-pb.sslip.io`).
- `GEMINI_API_KEY`: Tu clave de la API de Google Gemini.
