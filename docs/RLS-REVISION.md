# Revisión de RLS, tabla por tabla

Fecha: 2026-12-18. Parte de la [auditoría para abrir el código](AUDITORIA-OPEN-SOURCE.md).
Una vez público el repositorio, el esquema y las políticas serán visibles para todos: la
seguridad real es **RLS + funciones `SECURITY DEFINER`**, no "que nadie sepa cómo está hecho".

## Cómo se hizo (y qué NO prueba)

- Se reconstruyó el estado final de las **56 tablas** y **40 funciones** leyendo `schema.sql`,
  las 85 migraciones y `supabase/migrations/` en orden (creaciones, `drop policy`, `alter table`).
- Se leyeron a mano las políticas que dejan escribir y los cuerpos de las funciones `SECURITY DEFINER`.
- La corrección (`supabase/migration_086.sql`) se probó con **32 comprobaciones** en un Postgres
  de pruebas (PGlite) con `auth.uid()` simulado.
- **No** se atacó tu Supabase real. Esto es análisis del repo: si algo se cambió desde el panel
  de Supabase, no aparece aquí. Corre `supabase/audit_rls_live.sql` para comprobarlo.

## Lo que se encontró

### Arreglado en `migration_086.sql`

| # | Gravedad | Hallazgo | Cierre |
|---|---|---|---|
| 1 | **Alta** | `search_profiles` devolvía el **correo** de cualquier usuario y buscaba por correo. Cualquier cuenta logueada podía recorrer correos (también de niños) con consultas de una letra. | Solo nombre, mínimo 3 letras, máximo 10 resultados, `email` siempre `NULL` |
| 2 | **Alta** | `profiles: anyone can view teacher profiles` (`using role='teacher'`, sin `TO`) dejaba que **un anónimo con la anon key pública** leyera de cada profesor: correo, fecha de nacimiento, `snapshot` y `license`. | Política solo `authenticated` + vista `teacher_directory` con 5 columnas públicas. El PASO 2 quita la política |
| 3 | Media | El alumno podía reescribir `voice_enabled` (puerta de la voz en vivo) y `academy_id` (meterse en la lista de otra academia). | Se amplía el trigger `protect_admin_only_columns` |
| 4 | Media | `student_tasks`: el alumno podía escribir `grade`, `feedback`, `xp_reward`, `gold_reward`, `assigned_by`, `student_id` de su tarea, y reabrir una ya calificada. | Trigger: solo puede entregar |
| 5 | Media | `student_notifications`: el alumno podía cambiar `xp_reward`/`gold_reward` y poner `reward_claimed_at` en `NULL` para reclamar otra vez. | Trigger: solo `read_at` y reclamar (de `NULL` a valor) |
| 6 | Media | `send_daily_gift` (ya sin uso en el front) **creaba monedas de la nada** y escribía en el `snapshot` de otro usuario; sin `search_path` fijo. | Se elimina |
| 7 | Media | `courses: everyone reads` dejaba leer a cualquiera los cursos de IA de alumnos **aún sin aprobar**. | Visibles solo para su autor, admin o una vez aprobados |
| 8 | Baja | Las RPC de usuario eran ejecutables por anónimos (privilegio por defecto de Supabase). Casi todas validan `auth.uid()` (la excepción, `get_approved_course_authors`, solo devuelve nombres de autores ya aprobados), así que no filtraban datos; es superficie innecesaria. | `revoke ... from public, anon` en 22 funciones |

Efecto colateral bueno: el trigger de perfiles ya no revierte cambios hechos desde el SQL Editor
(`auth.uid()` nulo), que antes se deshacían sin aviso.

La migración también corrigió un fallo mío que la prueba atrapó: la primera versión dejaba a
un director mover a un profesor a *cualquier* academia; ahora solo puede asignarlo a la suya o liberarlo.

### Pendiente — necesita decisión o rediseño

| Gravedad | Tema | Detalle |
|---|---|---|
| **Alta si hay certificados** | **XP, oro y progreso los decide el navegador** | Todo vive en `profiles.snapshot`, editable por su dueño con una llamada directa a la API. Hoy solo afecta a quien se hace trampa. Importa si algo debe ser creíble ante terceros: **graduaciones**, notas de examen (`student_exam_attempts`, `student_graduations`) y `public_profiles` (nivel, nota media, "reclutadores"). El banco de preguntas con respuestas es legible por todos, así que ni siquiera hace falta tocar la API. **Solución:** RPC `submit_exam_attempt` que califique en el servidor y banco de respuestas visible solo para admin. Es un cambio de front y de modelo, no un parche de SQL. |
| Media | `task-submissions` es un bucket **público** | Las entregas de los alumnos (incluidos niños) se sirven por URL pública con `getPublicUrl`. Quien tenga el enlace ve el archivo. **Solución:** bucket privado + `createSignedUrl` en el front. ✅ **Hecho en `migration_087.sql`** (front: `src/services/supabase/signedUrls.js`; desplegar el front antes de correr la migración). |
| Media | `public_profiles.is_public` nace en `true` | Cada perfil, también de menores, aparece en la web pública (nombre, nivel, nota media). **Decidir:** que sea opt-in (`default false`). |
| Media | Niños en `search_profiles` | Cualquier cuenta logueada puede buscar por nombre a cualquier otra, incluidas las de perfil niño. **Decidir:** excluir `age_profile` de niños del buscador o exigir ser amigos. |
| Baja | Partidas en línea (`chess_*`, `trivia_*`, `hospital_*`) | Un participante puede editar cualquier columna de la partida (resultado, reloj). Sin recompensa ligada, solo hace trampa dentro de ese juego. |
| Baja | Canales Realtime (`racing:<código>`, etc.) | Los canales de broadcast no exigen sesión: quien conozca el código entra. |
| Baja | Claves en texto plano | `ai_credentials` (claves de IA de cada alumno) y, si se usan, las credenciales SMTP de `email_settings`. Mover a Supabase Vault o a una Edge Function. |
| Baja | `online_chat_messages`, `class-resources` | Cualquier cuenta borra mensajes de más de 1 día; cualquier profesor borra cualquier recurso de clase. |
| Baja | `profiles: insert own` | El `check` no fija `role`. Hoy no se explota porque `handle_new_user` crea la fila antes; se puede blindar con `role='student'`. |
| — | `client.js` | Sin `.env`, un clon se conecta a tu Supabase de producción (ver auditoría general, punto 2). |

## Orden para aplicar `migration_086.sql`

1. Corre `supabase/migration_086.sql` en el SQL Editor. Es compatible con el front actual.
2. Despliega el front (ya lee `teacher_directory`; si la vista aún no existe, cae a la tabla vieja).
3. Corre el **PASO 2** (el `drop policy` comentado al final del archivo).
4. Corre `supabase/audit_rls_live.sql` y revisa que los bloques 1–4 salgan vacíos o justificados.
5. Prueba a mano con una cuenta de alumno: entregar una tarea, reclamar una recompensa, buscar a un amigo por nombre, abrir la página pública de un profesor.

## Estado por tabla

Leyenda de políticas: `S` select, `I` insert, `U` update, `D` delete, `A` all; el número es
cuántas hay. Archivo = dónde nació la tabla.

| Tabla | Origen | Políticas | Veredicto | Notas |
|---|---|---|---|---|
| `courses` | m024 | A I S U | **ARREGLADO 086** | Los cursos de IA de alumnos sin aprobar los leía cualquier cuenta. |
| `profiles` | schema | I S4 U2 | **ARREGLADO 086** | Trigger protegía role/age_profile/account_status; faltaban voice_enabled y academy_id. Perfiles de profesores legibles por anónimos con correo, fecha de nacimiento y snapshot. |
| `student_notifications` | m004 | D I8 S U | **ARREGLADO 086** | El alumno podía cambiar el monto de su recompensa y quitar `reward_claimed_at` para cobrar dos veces. |
| `student_tasks` | m003 | A S U | **ARREGLADO 086** | El alumno podía escribir nota, feedback, recompensas y dueño de su propia tarea. |
| `course_exams` | m015 | A S | **PENDIENTE (diseño)** | Lectura para toda cuenta logueada: el banco incluye las respuestas correctas. |
| `student_exam_attempts` | m015 | I S | **PENDIENTE (diseño)** | El alumno inserta su propio intento con `score`/`passed` a mano. La nota la calcula el navegador. |
| `student_graduations` | m015 | I S | **PENDIENTE (diseño)** | El alumno se inserta su propia graduación sin comprobar que aprobó. |
| `public_profiles` | m073 | D I S2 U | **DECIDIR** | `is_public` nace en `true`: todo perfil (también de niños) sale en la web pública. Sin correo. |
| `ai_credentials` | schema | A | **NOTA** | Solo el dueño, pero las claves BYOK están en texto plano en la base. |
| `email_settings` | m050 | A | **NOTA** | Solo admin; si guarda credenciales SMTP, las lee el navegador del admin. |
| `entity_progress` | m002 | A | **NOTA** | Estado de juego editable por su dueño (inventario/progreso). |
| `player_items` | m002 | A | **NOTA** | Inventario editable por su dueño: cantidades a gusto. |
| `user_missions` | 20260710_missions | A | **NOTA** | Estado de misiones editable por su dueño. |
| `chess_games` | m016 | I S U | **BAJO** | Cualquier participante puede editar cualquier columna (resultado, reloj). Sin recompensa ligada. |
| `chess_invites` | m016 | I S U | **BAJO** | Participantes editan cualquier columna. |
| `hospital_invites` | m036 | I S U | **BAJO** | Participantes editan cualquier columna. |
| `hospital_matches` | m036 | I S U | **BAJO** | Participantes editan cualquier columna; `adjust_hospital_security` acepta un delta arbitrario. |
| `online_chat_messages` | m009 | D I S | **BAJO** | Cualquier cuenta puede borrar mensajes de más de 1 día (limpieza abierta). |
| `student_projects` | m010 | A | **BAJO** | El dueño puede cambiar `assigned_by`/`student_id` de su proyecto. |
| `trivia_invites` | m026 | I S U | **BAJO** | Participantes editan cualquier columna. |
| `trivia_matches` | m026 | I S U | **BAJO** | Participantes editan cualquier columna (puntaje). |
| `academies` | m067 | A S | **OK** | Lectura pública, escritura solo admin. |
| `ai_gateway_settings` | m052 | A | **OK** | Solo admin. |
| `course_comments` | schema | D I S | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `email_campaigns` | m050 | A | **OK** | Solo admin. |
| `email_templates` | m050 | A | **OK** | Solo admin. |
| `forum_posts` | m043 | D I S | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `forum_replies` | m070 | D I S | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `friend_invites` | m074 | — | **OK** | Sin políticas = denegado; solo vía RPC. |
| `friendships` | m074 | — | **OK** | Sin políticas = denegado; solo vía RPC (migration_074). |
| `gift_log` | m043 | S | **OK** | Solo lectura del propio registro. |
| `gifts` | m074 | — | **OK** | Sin políticas = denegado; solo vía RPC. |
| `highlights` | m061 | D I S U | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `item_templates` | m084 | A S | **OK** | Lectura pública, escritura solo admin. |
| `item_types` | m002 | S | **OK** | Lectura pública, escritura solo admin. |
| `lesson_reflections` | m048 | I S3 | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `level28_race` | schema | S | **OK** | Solo lectura; se reclama por RPC. |
| `live_class_chat` | m014 | D2 I S | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `live_class_pings` | m009 | I2 S2 | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `live_class_questions` | m006 | D2 I S U2 | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `live_classes` | m006 | A D S U | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `mascot_memories` | schema | A | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `missions` | 20260710_missions | A S | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `npc_speech_log` | m062 | I S | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `phone_messages` | m037 | I S U | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `platform_settings` | m003 | A S | **OK** | Solo admin. |
| `player_equipment` | m002 | A | **OK** | Dueño; `equip_item` valida que posea el objeto. |
| `podcasts` | m018 | A S | **OK** | Solo admin. |
| `racing_content` | m085 | A S | **OK** | Lectura pública, escritura solo admin. |
| `recruiter_passes` | m033 | D I S | **OK** | Solo admin; validación por RPC `validate_recruiter_pass`. |
| `roadmaps` | m064 | A S | **OK** | Solo admin. |
| `school_announcements` | m003 | A S | **OK** | Solo admin. |
| `task_questions` | m011 | I S U | **OK** | Filas propias o de participantes (`auth.uid()`). |
| `trivia_questions` | m026 | A S | **OK** | Solo admin. |
| `tutorials` | m063 | A S | **OK** | Solo admin. |
| `user_mascots` | m001 | D I S U | **OK** | Filas propias o de participantes (`auth.uid()`). |

Las 35 tablas marcadas **OK** son de tres tipos: contenido de lectura pública con escritura solo
de admin, filas propias del usuario (`auth.uid() = user_id`) o filas de participantes en una
invitación o partida. Las tres sin ninguna política (`friendships`, `gifts`, `friend_invites`)
están **denegadas a propósito** y solo se alcanzan por RPC.
