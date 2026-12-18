-- ════════════════════════════════════════════════════════════════════════
-- MIGRACIÓN 086 — endurecimiento de RLS (revisión previa a abrir el código)
-- Informe completo: docs/RLS-REVISION.md
--
-- Es idempotente y COMPATIBLE HACIA ATRÁS: puedes correrla ahora mismo, con el
-- front actual desplegado, y nada se rompe. El "PASO 2" del final (quitar la
-- política vieja de profesores) se corre DESPUÉS de desplegar el front nuevo.
--
-- Qué cierra:
--   1. search_profiles devolvía el CORREO de cualquier usuario a cualquier
--      cuenta logueada (y buscaba por correo) → ahora solo nombre, mín. 3 letras.
--   2. Cualquiera con la anon key podía leer perfiles de profesores completos
--      (correo, fecha de nacimiento, snapshot) → política solo "authenticated"
--      + vista teacher_directory con columnas públicas.
--   3. Un alumno podía reescribir en sus propias filas: voice_enabled, academy_id,
--      nota/feedback/recompensas de sus tareas y el monto de sus notificaciones.
--   4. send_daily_gift (en desuso) creaba monedas de la nada y escribía en el
--      snapshot de otro usuario → se elimina.
--   5. Los cursos de IA de alumnos (aún sin aprobar) eran legibles por todos.
--   6. Las RPC para usuarios eran ejecutables por anónimos (default de Supabase).
-- ════════════════════════════════════════════════════════════════════════

-- ─── 1. search_profiles: sin correos, sin búsqueda por correo ──────────────
create or replace function public.search_profiles(query text)
returns table (id uuid, display_name text, email text)
language sql
security definer
stable
set search_path = public
as $$
  -- email sale siempre NULL (se conserva la columna para no romper el front)
  select p.id, p.display_name, null::text
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and length(trim(query)) >= 3
    and p.display_name ilike '%' || replace(replace(trim(query), '%', '\%'), '_', '\_') || '%'
  order by p.display_name
  limit 10
$$;

-- ─── 4. send_daily_gift: función heredada, ya reemplazada por gift_send ────
drop function if exists public.send_daily_gift(text);

-- ─── 2. Perfiles de profesores: vista con columnas públicas ────────────────
create or replace view public.teacher_directory as
  select id, display_name, avatar_url, teacher_bio, academy_id
  from public.profiles
  where role = 'teacher';

revoke all on public.teacher_directory from public, anon;
grant select on public.teacher_directory to authenticated;

-- La política vieja dejaba leer TODAS las columnas del profesor a cualquiera
-- (incluido anónimo). Se limita a cuentas logueadas; el PASO 2 la quita.
drop policy if exists "profiles: anyone can view teacher profiles" on public.profiles;
create policy "profiles: anyone can view teacher profiles" on public.profiles
  for select to authenticated using (role = 'teacher');

-- ─── 3a. profiles: columnas que solo el admin puede cambiar ────────────────
-- Antes: role, age_profile, account_status. Ahora también voice_enabled y
-- academy_id (este último lo puede mover un director solo hacia/desde SU
-- academia, vía assign_teacher_to_academy). auth.uid() is not null deja pasar
-- al SQL Editor / service_role, que antes veían sus cambios revertidos.
create or replace function public.protect_admin_only_columns()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.age_profile := old.age_profile;
    new.account_status := old.account_status;
    new.voice_enabled := old.voice_enabled;
    if new.academy_id is distinct from old.academy_id
       and not (
         public.my_director_academy() is not null
         and (new.academy_id = public.my_director_academy()
              or (new.academy_id is null
                  and old.academy_id = public.my_director_academy()))
       )
    then
      new.academy_id := old.academy_id;
    end if;
  end if;
  return new;
end;
$$;

-- ─── 3b. student_tasks: el alumno solo puede entregar ──────────────────────
-- Función de INVOKER a propósito: current_user = 'authenticated' solo cuando
-- el UPDATE llega directo desde la API; dentro de las RPC (teacher_grade_task,
-- etc.) current_user es el dueño y no se toca nada.
create or replace function public.protect_student_task_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'authenticated'
     and auth.uid() = old.student_id
     and not public.is_admin() then
    new.student_id   := old.student_id;
    new.title        := old.title;
    new.description  := old.description;
    new.subject      := old.subject;
    new.due_date     := old.due_date;
    new.type         := old.type;
    new.assigned_by  := old.assigned_by;
    new.grade        := old.grade;
    new.grade_max    := old.grade_max;
    new.feedback     := old.feedback;
    new.xp_reward    := old.xp_reward;
    new.gold_reward  := old.gold_reward;
    new.created_at   := old.created_at;
    -- ya calificada: no se puede reabrir ni reemplazar la entrega
    if old.status = 'revisada' then
      new.status              := old.status;
      new.submission_url      := old.submission_url;
      new.submission_filename := old.submission_filename;
    elsif new.status not in ('pendiente', 'entregada') then
      new.status := old.status;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_student_task_columns_trigger on public.student_tasks;
create trigger protect_student_task_columns_trigger
  before update on public.student_tasks
  for each row execute function public.protect_student_task_columns();

-- ─── 3c. student_notifications: el alumno solo marca leída / reclama ───────
-- Solo cambian read_at y reward_claimed_at (y esta última solo de NULL a valor:
-- ya no se puede "des-reclamar" para cobrar dos veces).
create or replace function public.protect_student_notification_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'authenticated'
     and auth.uid() = old.student_id
     and not public.is_admin() then
    new := jsonb_populate_record(
      old,
      (to_jsonb(old) - 'read_at' - 'reward_claimed_at')
      || jsonb_build_object(
           'read_at', new.read_at,
           'reward_claimed_at', coalesce(old.reward_claimed_at, new.reward_claimed_at)
         )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists protect_student_notification_columns_trigger on public.student_notifications;
create trigger protect_student_notification_columns_trigger
  before update on public.student_notifications
  for each row execute function public.protect_student_notification_columns();

-- ─── 5. Cursos de IA de alumnos: privados hasta que se aprueben ────────────
drop policy if exists "courses: everyone reads" on public.courses;
create policy "courses: everyone reads" on public.courses
  for select using (
    auth.uid() is not null
    and (
      ai_generated = false
      or created_by = auth.uid()
      or review_status = 'approved'
      or public.is_admin()
    )
  );

-- ─── 6. RPC de usuario: solo cuentas logueadas, no anónimos ────────────────
-- (is_admin, is_teacher, my_director_academy y validate_recruiter_pass se
-- dejan como están: las usan las políticas o son públicas a propósito.)
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname = any (array[
        'search_profiles', 'adjust_hospital_security', 'claim_level28_race',
        'equip_item', 'gift_respond', 'gift_send', 'friend_remove',
        'friend_request_respond', 'friend_request_send', 'friends_overview',
        'invite_complete', 'invite_respond', 'invite_send',
        'request_course_review', 'teacher_assign_task',
        'teacher_create_live_class', 'teacher_grade_task', 'teacher_notify_live',
        'teacher_roster', 'teacher_tasks', 'assign_teacher_to_academy',
        'get_approved_course_authors'
      ])
  loop
    execute format('revoke execute on function %s from public, anon', r.sig);
    execute format('grant execute on function %s to authenticated', r.sig);
  end loop;
end $$;

-- ════════════════════════════════════════════════════════════════════════
-- PASO 2 — correr SOLO DESPUÉS de desplegar el front que lee `teacher_directory`
-- (useTeacherStore.fetchPublicTeacherProfile y CourseRoadmapPage). Quita la
-- política que deja a cualquier alumno leer correo/fecha de nacimiento/snapshot
-- de los profesores.
--
--   drop policy if exists "profiles: anyone can view teacher profiles" on public.profiles;
-- ════════════════════════════════════════════════════════════════════════
