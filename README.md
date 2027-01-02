# Oliver Academy

Plataforma educativa abierta: cursos con lecciones, preguntas y videos, mundos 3D/2D para
explorar, juegos que enseñan, clases en vivo y una mascota que acompaña al alumno.

> **Filosofía:** el conocimiento debe estar al alcance de todos. Oliver Academy es software
> libre; vive de donaciones y financiación de quienes comparten esa idea, no de cobrar
> por aprender.

Hecha por **Jafet Brito**. Sitio: <https://jafetbrito.online>

## Qué incluye

- **Cursos** con mapa de lecciones, lectura en voz alta (TTS), recursos, tareas y exámenes.
- **Idiomas de la interfaz:** español, inglés y francés (`src/i18n`).
- **Academias:** Idiomas, IA, Ciberseguridad, Linux, entre otras.
- **Mundos:** VR/3D en el navegador (`/vr/*`), mundo 2D para móvil, mapa del mundo.
- **Juegos educativos:** ajedrez en línea, carreras con preguntas (`/carrera`), juego de phishing y más.
- **Para tutores y administradores:** panel de admin, tareas, proyectos y clases en vivo.
- **Cuentas y progreso** con Supabase (Postgres + Auth + Realtime).

## Instalar en Debian o Kali (alpha)

```bash
wget -O oliver-academy_amd64.deb https://github.com/JafetBrito/escuela/releases/latest/download/oliver-academy_amd64.deb
sudo apt update
sudo apt install ./oliver-academy_amd64.deb
```

Detalles y solución de problemas en [`desktop/LINUX.md`](desktop/LINUX.md).

## Cómo correrla

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env     # en Windows: copy .env.example .env
npm run dev              # http://localhost:5173
```

**Importante:** crea siempre tu propio proyecto en [Supabase](https://supabase.com) y pon
`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env`; luego corre el SQL de la carpeta
`supabase/` (`schema.sql`, después las migraciones en orden; `run_all.sql` las junta).
Hoy, si no defines esas variables, el código usa como respaldo la base del sitio oficial
(ver `src/services/supabase/client.js`): **no desarrolles contra ella**.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila para producción (`dist/`) |
| `npm run lint` | Revisa el código |
| `npm run i18n:audit` | Busca textos sin traducir |
| `npm run video:studio` | Estudio de videos con Remotion |

## Estructura

```
src/components   pantallas y juegos (vr/, racing/, learning/, admin/ ...)
src/data         cursos, registros y contenido
src/stores       estado global (Zustand)
src/i18n         traducciones
supabase/        esquema, migraciones y funciones
public/          imágenes, modelos 3D y videos de los cursos
```

## Hoja de ruta

1. Preparar el código para abrirlo (licencias de contenido, limpieza). **En curso**, ver
   [`docs/AUDITORIA-OPEN-SOURCE.md`](docs/AUDITORIA-OPEN-SOURCE.md).
2. Creador de cursos con IA para tutores, con el estudio de video **Hash02** integrado.
3. Aplicación de escritorio (Windows y Linux) y Android.
4. Motor de juegos y lenguaje de programación (Rust) para los cursos de programación.

Es una dirección, no una promesa de fechas.

## Contribuir

Lee [`CONTRIBUTING.md`](CONTRIBUTING.md). Las vulnerabilidades se reportan según
[`SECURITY.md`](SECURITY.md).

## Licencia

Código bajo **GNU AGPL v3** (ver `LICENSE`): puedes usarlo, estudiarlo y mejorarlo; si lo
ofreces como servicio en la red, debes publicar tus cambios con la misma licencia.

El contenido de los cursos y los recursos de terceros (modelos, imágenes, libros) tienen
sus propias licencias; consulta `docs/AUDITORIA-OPEN-SOURCE.md` y los archivos
`LICENSE`/`CREDITS` de cada carpeta de `public/`.
