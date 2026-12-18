-- ════════════════════════════════════════════════════════════════════════
-- Auditoría de RLS contra la base REAL (solo lectura, no cambia nada).
-- Pega en el SQL Editor de Supabase y dale Run. Cada bloque devuelve una tabla:
-- lo esperado es que los bloques 1–4 salgan VACÍOS (o solo con lo que justifiques).
-- Sirve para comprobar que lo que hay en producción coincide con supabase/*.sql
-- (cualquier cambio hecho a mano desde el panel no está en el repositorio).
-- ════════════════════════════════════════════════════════════════════════

-- 1. Tablas de public SIN RLS  → esperado: vacío
select 'sin RLS' as problema, c.relname as tabla
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
order by 2;

-- 2. Políticas de ESCRITURA abiertas (using/check = true) → esperado: vacío
select 'escritura abierta' as problema, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  and (trim(coalesce(qual, '')) = 'true' or trim(coalesce(with_check, '')) = 'true')
order by tablename;

-- 3. Funciones SECURITY DEFINER que un ANÓNIMO puede ejecutar
--    Esperado tras migration_086: solo is_admin, is_teacher, my_director_academy,
--    validate_recruiter_pass (y funciones de trigger, que no se pueden llamar por RPC).
select 'definer ejecutable por anon' as problema, p.proname as funcion, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
where p.pronamespace = 'public'::regnamespace
  and p.prosecdef
  and p.prorettype <> 'trigger'::regtype
  and has_function_privilege('anon', p.oid, 'execute')
order by 2;

-- 4. Vistas de public (se saltan RLS si no son security_invoker) → revisa que cada una sea intencional
select 'vista' as aviso, c.relname as vista,
       coalesce((select option_value from pg_options_to_table(c.reloptions) where option_name = 'security_invoker'), 'false') as security_invoker,
       has_table_privilege('anon', c.oid, 'select') as anon_puede_leer
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
order by 2;

-- 5. Tablas legibles por anónimo (grant + alguna política que lo permita) → revísalo a ojo
select 'anon puede leer' as aviso, tablename, policyname, qual
from pg_policies
where schemaname = 'public' and cmd in ('SELECT', 'ALL')
  and (roles = '{public}' or roles @> '{anon}')
  and trim(coalesce(qual, '')) <> ''
  and qual !~* 'auth\.uid\(\)'      -- las que dependen de auth.uid() no dejan pasar a anon
order by tablename;

-- 6. Buckets de Storage públicos → task-submissions debería pasar a privado (ver docs/RLS-REVISION.md)
select 'bucket publico' as aviso, id, public, file_size_limit, allowed_mime_types
from storage.buckets
order by id;

-- 7. Recuento de políticas por tabla (compáralo con docs/RLS-REVISION.md)
select tablename, count(*) as politicas, string_agg(distinct cmd, ',') as comandos
from pg_policies where schemaname = 'public'
group by 1 order by 1;

-- 8. Triggers de protección de columnas (deben existir tras migration_086)
select event_object_table as tabla, trigger_name
from information_schema.triggers
where trigger_schema = 'public' and trigger_name like 'protect\_%'
order by 1;
