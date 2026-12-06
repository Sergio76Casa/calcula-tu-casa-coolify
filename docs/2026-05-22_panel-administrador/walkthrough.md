# Resurrección del Panel de Administrador

¡Tu panel antiguo ha vuelto a la vida! Lo hemos rescatado de las cenizas del historial de versiones y le hemos "enseñado" a hablar el idioma de tu nueva base de datos PocketBase.

## Lo que hemos hecho

1. **Recuperación del Código Perdido**:
   - Rescatamos la carpeta entera de `/admin` con sus 8 archivos originales (incluyendo el famoso mapa de España y la tabla de leads interactiva).

2. **Migración del "Cerebro" (Supabase ➔ PocketBase)**:
   - Sustituimos todas las llamadas que el código hacía a Supabase y le instalamos el conector oficial de PocketBase para la web.
   - Ahora el **login con contraseña**, la carga de leads, el mapa de ubicaciones y el gestor de los mensajes flotantes (*Social Proof*) se conectan directamente a tu nuevo servidor (la IP de Coolify).

3. **Modificación de tu Base de Datos**:
   - Hemos añadido la colección `social_proof_banners` directamente al archivo `pb_schema.json` para que esté documentada, que es la tabla que guarda qué zonas (códigos postales) están activas.

## Cómo probarlo

1. Como ahora el panel de admin funciona desde tu web, simplemente entra en tu servidor habitual: `localhost:3000/admin` o en tu dominio real `calculatucasa.com/admin` (en cuanto se actualice el DNS).
2. Usa tus credenciales de administrador de PocketBase (email y contraseña) para iniciar sesión.
3. ¡Voilà! Deberías ver tus leads y el mapa cargando correctamente.

> [!TIP]
> Recuerda que los cambios en Coolify no surtirán efecto hasta que subas el código nuevo a GitHub (usando los comandos `git add .`, `git commit` y `git push`).
