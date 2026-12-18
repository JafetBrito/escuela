# Auditoría para abrir el código (AGPL-3.0)

Fecha: 2026-12-18. Alcance: repositorio `oliver-escuela` (rama `main`).

## Resultado en una línea

El **código** casi está listo; lo que frena es el **contenido** (licencias de modelos/libros),
el **historial de git** (621 MiB, con archivos de terceros) y una decisión sobre la base de datos.

## Hecho en esta pasada

| Tema | Qué se hizo |
|---|---|
| README | Reemplazada la plantilla de Vite por un README real |
| `CONTRIBUTING.md`, `SECURITY.md` | Creados |
| `public/proyecto/world-of-claudecraft-main` | Salió del índice de git (3.427 archivos) y se ignora; **sigue en tu disco**. No lo usa ninguna pantalla |
| Correo personal en `VrCueva.jsx` | Quitado; el panel de dev usa solo `role === 'admin'` |

## Limpio (sin acción)

- **Secretos:** no hay `service_role`, claves privadas, tokens de GitHub/AWS/OpenAI ni SMTP en archivos versionados ni en nombres del historial. Lo único con forma de clave es la `anon key` de Supabase (pública por diseño).
- **`.env` real:** ignorado y nunca estuvo en el historial.
- **Dependencias directas:** todas MIT, Apache-2.0, BSD o equivalentes, compatibles con AGPL.
- **Llaves `.key` de prueba** (`license.key`, `licenses/`): sistema antiguo; el secreto de firma es un *mock* con el nombre «do-not-use-in-prod». Inofensivas, pero conviene borrarlas cuando se retire ese flujo.

## Pendiente: necesita una decisión tuya

1. **Historial de git.** `public/proyecto/` (con íconos CraftPix de pago, no redistribuibles) sigue dentro de los commits viejos. Si el repo se hace público tal cual, cualquiera los baja. **Recomendado:** publicar un repositorio nuevo con historial limpio (o reescribir con `git filter-repo`) y dejar el actual privado como respaldo.
2. **Base de datos por defecto.** `src/services/supabase/client.js` usa tu Supabase de producción si falta `.env`. Un clon público sin configurar escribiría en la base real. El despliegue en Hostinger depende de ese respaldo, así que cambiarlo requiere arreglar antes cómo se inyectan las variables allí. Mientras tanto, todo depende de que las políticas **RLS** estén completas: **Revisión de RLS hecha** (2026-12-18): ver [`RLS-REVISION.md`](RLS-REVISION.md) y `supabase/migration_086.sql` (pendiente de correr).
3. **Procedencia de los modelos 3D** (`public/MODELOS 3D/`): solo `MAPA MUNDO` trae licencia (Kenney, CC0). `AVATARES`, `MASCOTAS`, `NPC`, `OBJETOS`, `SALON DE CLASES` y `VR` no tienen nada. Si son tuyos o generados con IA, basta una línea que lo diga; si los descargaste, hay que ubicar su licencia o sacarlos.
4. **Libros** (`public/epub/`): 3 epubs. Confirmar que son obra tuya o de dominio público.
5. **Videos y fotos de cursos** (`public/course-videos`, `public/course-images`): tienen README propio; confirmar que las imágenes de terceros tienen licencia redistribuible.
6. **Logros con tu correo** (`src/data/achievementsRegistry.js:406`, logro secreto «Amigo de Oliver»). Es un correo personal en un repo público; decide si lo dejas o lo cambias por otro criterio.
7. **Marca.** AGPL cubre el código, no el nombre. Si quieres evitar que alguien publique algo llamado «Oliver Academy», se reserva el nombre/logo aparte en el README.
8. ~~`LICENSE`~~ **Hecho:** texto oficial de la AGPL-3.0 (gnu.org) y `"license": "AGPL-3.0-only"` en `package.json`.

## Hash02 (para cuando se integre)

El estudio de video vive en la carpeta `VIRTUALCAT` (repo privado `JafetBrito/gatocam`). Sus propias notas ya marcan puntos de licencia a resolver **antes** de abrirlo:

- Voces **Piper**: `sharvard` es CC BY 3.0 (exige atribución) y `daniela` CC BY-SA 4.0.
- **Kokoro** es Apache-2.0. **eSpeak NG** es GPL-3, compatible con AGPL pero debe citarse.
- Catálogo de ~450 avatares CC0 y las fotos de «Oliver»: confirmar su procedencia.
- Los identificadores internos con nombre `gatocam` se conservan a propósito (enlaces de OBS, actualizaciones del APK).
