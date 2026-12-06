# Plan de Despliegue Local (Docker) y en la Nube (Coolify)

Este plan detalla los pasos para poder ejecutar la aplicación **CalculaTuCasa.com** localmente (tanto con Node.js directo como usando Docker/la ballena) y cómo desplegarla en la nube utilizando **Coolify**.

## User Review Required

> [!IMPORTANT]
> - Para que las variables públicas de Next.js (como `NEXT_PUBLIC_POCKETBASE_URL`) funcionen en el cliente en producción, deben estar disponibles **en el momento de la construcción (build time)**. Esto significa que debemos pasarlas como argumentos de construcción (`ARG` / `build args`) tanto en el Dockerfile local como en la configuración de Coolify.
> - Necesitamos confirmar si prefieres desplegar en Coolify utilizando **Nixpacks** (detección automática de Coolify) o a través del **Dockerfile** que crearemos. Recomendamos usar el Dockerfile ya que garantiza un comportamiento idéntico entre local y producción.

---

## Proposed Changes

### Configuración de Next.js
Para optimizar el tamaño de la imagen Docker y permitir el despliegue standalone, modificaremos la configuración de Next.js.

#### [MODIFY] [next.config.js](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/next.config.js)
Añadiremos `output: 'standalone'` en el objeto `nextConfig`.

---

### Archivos de Docker para Entorno Local
Crearemos los archivos necesarios para construir y ejecutar la aplicación usando Docker localmente ("el programita de la ballena").

#### [NEW] [Dockerfile](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/Dockerfile)
Archivo Docker multi-stage optimizado para Next.js que soporta el modo standalone.

#### [NEW] [docker-compose.yml](file:///c:/Users/USER/Desktop/Proyectos%20Antigravity/ValorExacto/docker-compose.yml)
Archivo para levantar el contenedor localmente con un solo comando, mapeando el puerto 3000 y cargando las variables de entorno.

---

## Pasos para Ejecutar Localmente

### Opción 1: Ejecutar con Node.js directamente (Recomendado para desarrollo rápido)
1. Abre una terminal en la carpeta del proyecto.
2. Ejecuta `npm install` (si no lo has hecho ya).
3. Ejecuta `npm run dev` para iniciar el servidor de desarrollo.
4. Entra a `http://localhost:3000` en tu navegador.

### Opción 2: Ejecutar con Docker ("La ballena")
1. Asegúrate de tener Docker Desktop abierto.
2. En la terminal del proyecto, ejecuta:
   ```bash
   docker-compose up --build
   ```
3. La aplicación se compilará y estará disponible en `http://localhost:3000`.

---

## Pasos para Desplegar en Coolify

Dado que tienes Coolify configurado en tu servidor en la nube, puedes desplegar el proyecto siguiendo estos pasos:

1. **Crear un nuevo recurso en Coolify**:
   - Selecciona **New Resource** > **Project** > **Private Repository (GitHub)** o **Public Repository**.
   - Conecta el repositorio: `https://github.com/Sergio76Casa/calcula-tu-casa`.
2. **Configuración de la construcción**:
   - **Build Pack**: Selecciona **Dockerfile** (Coolify detectará automáticamente el archivo `Dockerfile` que vamos a crear).
3. **Configurar las Variables de Entorno (Environment Variables)** en Coolify:
   - Añade las siguientes variables en la sección de Variables de Coolify:
     - `POCKETBASE_URL=https://pb.calculatucasa.com`
     - `NEXT_PUBLIC_POCKETBASE_URL=https://pb.calculatucasa.com`
     - `POCKETBASE_ADMIN_EMAIL=info@thelusacia.com`
     - `POCKETBASE_ADMIN_PASSWORD=sergio123R.L`
     - `GEMINI_API_KEY=AIzaSyAI5tmmUCke1n_DVYz-efvRwc7gqJ8rfb8`
4. **IMPORTANTE: Configurar Build Arguments**:
   - Dado que Next.js necesita `NEXT_PUBLIC_POCKETBASE_URL` durante el `npm run build`, debes asegurarte de que esta variable esté marcada en Coolify como **Build Variable** (o añadirla en la sección de argumentos de construcción si Coolify lo solicita).
5. **Guardar y Desplegar (Deploy)**.

---

## Verification Plan

### Manual Verification
- Ejecutar `npm run build` localmente para asegurar que no hay errores de TypeScript o compilación de Next.js.
- Levantar el contenedor localmente con `docker-compose up --build` y verificar que el frontend carga, realiza valoraciones correctamente (llamando a la API de Gemini) y conecta con PocketBase.
