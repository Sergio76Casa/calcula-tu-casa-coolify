# Restaurar y Adaptar el Panel de Administrador

El objetivo de este plan es resucitar el antiguo panel de administrador (`/admin`) que fue borrado en la migración a PocketBase, y reprogramarlo para que funcione conectándose a la nueva base de datos.

## User Review Required

> [!WARNING]  
> Al restaurar el panel de administrador, el código del cliente (el navegador) necesitará conectarse directamente a PocketBase. Por lo tanto, necesitaremos instalar la librería oficial de PocketBase (`npm install pocketbase`) para que el panel funcione igual que funcionaba antes con Supabase. ¿Estás de acuerdo con añadir esta librería?

## Open Questions

> [!IMPORTANT]  
> Para que el panel de administrador sepa dónde conectarse desde el navegador de los usuarios, necesitaremos añadir una nueva variable pública en tu archivo `.env.local`: `NEXT_PUBLIC_POCKETBASE_URL=https://pb.calculatucasa.com`. Esto será visible en el código de la web (lo cual es totalmente seguro y normal, igual que pasaba con Supabase). ¿Todo correcto con esto?

## Proposed Changes

### Dependencias y Configuración

#### [MODIFY] package.json
- Añadir la dependencia `pocketbase` para gestionar la autenticación y peticiones desde el cliente (el panel de administrador).

### Restauración del Código Borrado (Adaptado a PocketBase)

Restauraremos los archivos del commit `210cf5f...` y cambiaremos todas las referencias de `supabase` por `pocketbase`.

#### [NEW] app/admin/page.tsx
- Restaurar página principal del dashboard.

#### [NEW] app/admin/LoginGate.tsx
- Restaurar login. Cambiar `supabase.auth.signInWithPassword` por `pb.admins.authWithPassword(email, password)`.

#### [NEW] app/admin/AdminDashboard.tsx
- Restaurar dashboard general y peticiones de datos. Cambiar las consultas para que lean de la colección `leads` y `valoraciones` en PocketBase.

#### [NEW] app/admin/AdminMap.tsx
- Restaurar el mapa de España (Leaflet). Alimentarlo con las direcciones obtenidas de PocketBase.

#### [NEW] app/admin/LeadsTable.tsx
- Restaurar la tabla interactiva de leads.

#### [NEW] app/admin/MetricsRow.tsx
- Restaurar las tarjetas de métricas.

#### [NEW] app/admin/BannersAdmin.tsx y app/admin/BannerForm.tsx
- Restaurar el gestor de los mensajes de *Social Proof*.

## Verification Plan

### Manual Verification
1. Entrar en `localhost:3000/admin`.
2. Probar el inicio de sesión con las credenciales de administrador de PocketBase.
3. Verificar que el mapa de España se carga correctamente y muestra marcadores.
4. Confirmar que la tabla de *Leads* carga los datos creados recientemente en la nueva base de datos.
5. Hacer un commit final y hacer `git push` para actualizar Coolify.
