-- ════════════════════════════════════════════════════════════════════════
-- MIGRACIÓN 087 — Bucket `task-submissions` PRIVADO
-- ════════════════════════════════════════════════════════════════════════
-- Hasta ahora las entregas de los alumnos (incluidos niños) eran legibles por
-- cualquiera que tuviera el enlace. Desde esta migración solo pueden leerlas:
--   · el alumno dueño (primer segmento de la ruta = su auth.uid()),
--   · un administrador,
--   · quien asignó la tarea (segundo segmento = student_tasks.id).
-- Ruta: {student_id}/{task_id}/{archivo}   (imágenes: .../images/{archivo})
--
-- ORDEN: desplegar PRIMERO el front (usa createSignedUrl) y correr esto DESPUÉS.
-- Con el front viejo desplegado, las entregas ya subidas dejarían de verse.
-- Las filas antiguas de student_tasks.submission_url siguen guardando la URL
-- "pública": el front extrae la ruta y firma una URL nueva al mostrarla.
-- Es idempotente.

update storage.buckets set public = false where id = 'task-submissions';

-- ¿Asignó este usuario la tarea? (security definer: el profesor no tiene
-- SELECT directo sobre student_tasks.)
create or replace function public._is_task_assigner(p_task text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.student_tasks t
    where t.id::text = p_task and t.assigned_by = auth.uid()
  )
$$;
revoke execute on function public._is_task_assigner(text) from public, anon;
grant execute on function public._is_task_assigner(text) to authenticated;

drop policy if exists "task-submissions: public read" on storage.objects;
drop policy if exists "task-submissions: owner admin or assigner read" on storage.objects;
create policy "task-submissions: owner admin or assigner read" on storage.objects
  for select to authenticated using (
    bucket_id = 'task-submissions' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
      or public._is_task_assigner((storage.foldername(name))[2])
    )
  );

-- Verificación (debe dar public = false):
--   select id, public from storage.buckets where id = 'task-submissions';
