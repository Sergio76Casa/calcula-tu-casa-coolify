# Plan de Implementación: Inmobiliarias Mock y Columnas de Envío en Leads

Este plan detalla los pasos para agregar dos inmobiliarias mock en la base de datos de PocketBase y actualizar la interfaz del administrador para mostrar el estado de envío de los leads, la inmobiliaria asignada, y el día/hora del envío.

## User Review Required

> [!IMPORTANT]
> **Regla de Oro de las 300 Líneas:**
> Todos los archivos modificados o creados se mantendrán estrictamente por debajo del límite de 300 líneas de código para garantizar la mantenibilidad y modularidad.

## Proposed Changes

### 1. Inyección de Datos Mock en PocketBase
Crearemos y ejecutaremos un script para registrar dos inmobiliarias colaboradoras y sus zonas asignadas:
* **Don Piso Sabadell** asignada al CP `08205`.
* **Finques Centre Terrassa** asignada al CP `08220`.

#### [NEW] [create_mock_agencies.js](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/scratch/create_mock_agencies.js)
Script en Node.js que realiza la autenticación de administrador en PocketBase e inserta los registros mock en las colecciones `inmobiliarias` y `zonas_inmobiliarias`.

---

### 2. Frontend de Administración
Actualizaremos el panel de administración para asociar dinámicamente cada lead a su inmobiliaria según el código postal, y mostrar esta información.

#### [MODIFY] [AdminDashboard.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/admin/AdminDashboard.tsx)
* Obtener la lista completa de `zonas_inmobiliarias` con la relación expandida de `inmobiliaria_id`.
* Mapear cada lead con su agencia correspondiente comparando el CP de la dirección con las zonas asignadas.
* Agregar las propiedades `assigned_agency` y `sent_status` al objeto plano de cada lead.
* Líneas actuales: 208. Líneas estimadas después del cambio: ~228.

#### [MODIFY] [LeadsTable.tsx](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/app/admin/LeadsTable.tsx)
* Agregar los atributos `assigned_agency` y `sent_status` a la interfaz `LeadRow`.
* Añadir la columna "Envío" en la tabla para mostrar un Badge de estado ("Enviado" o "No enviado"), el nombre de la inmobiliaria asignada y el día/hora de la asignación.
* Ajustar el layout de la tabla (`colgroup` y `table-fixed`) para acomodar la nueva columna.
* Modificar el `colSpan` de la fila de "Sin resultados" a 12.
* Actualizar el exportador CSV para incluir las nuevas columnas ("Estado Envío", "Agencia Asignada", "Fecha Envío").
* Líneas actuales: 234. Líneas estimadas después del cambio: ~260.

---

## Verification Plan

### Automated/Manual Verification
1. **Ejecución del Script:** Correr `node scratch/create_mock_agencies.js` para crear los registros y verificar en la consola que se completó con éxito.
2. **Validación Visual en Panel:** 
   - Abrir el panel de `/admin` en local (`http://localhost:3000/admin`).
   - Comprobar que en la sección **Gestión de Inmobiliarias y Zonas de Captación** aparezcan las dos inmobiliarias ("Don Piso Sabadell" y "Finques Centre Terrassa") y sus zonas correspondientes asignadas en sus respectivas pestañas.
   - Comprobar que los leads registrados en CPs `08205` y `08220` muestren correctamente el badge verde "Enviado", la agencia correspondiente y la fecha/hora.
   - Comprobar que los leads en otros CPs muestren "No enviado".
3. **Descarga de CSV:** Probar la descarga de CSV y verificar que las columnas nuevas aparezcan con la información correcta.
4. **Build Local:** Ejecutar `npm run build` o `docker compose up --build -d` para verificar que compila sin errores.
