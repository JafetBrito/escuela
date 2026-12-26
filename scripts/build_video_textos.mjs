// Genera supabase/migration_089.sql: añade a los videos propios el texto del audio
// (y el refuerzo si la clase no tenía texto) desde video_textos.json, sin tocar nada más.
// Uso: node scripts/build_video_textos.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const cursos = JSON.parse(readFileSync('scripts/video_textos.json', 'utf8'))
const q = (v) => `'${v.replace(/'/g, "''")}'`
const filas = Object.entries(cursos).flatMap(([curso, modulos]) => Object.entries(modulos).map(([id, m]) => {
  assert.ok(m.audio.length, `sin audio: ${curso} ${id}`)
  const audio = m.audio.map((linea) => `<p>${linea}</p>`).join('\n')
  return `(${q(curso)}, ${q(id)}, ${q(audio)}, ${q(m.refuerzo ?? '')})`
}))
const ids = Object.keys(cursos).map(q).join(', ')

writeFileSync('supabase/migration_089.sql', `-- Migración 089 — texto del audio de los videos (${filas.length} clases).
-- Generado por scripts/build_video_textos.mjs. Idempotente.
with textos(curso, modulo, audio, refuerzo) as (values
${filas.join(',\n')}
)
update public.courses c set updated_at = now(), modules = (
  select jsonb_agg(
    case when t.audio is null then x.m
    else x.m || jsonb_build_object('transcript', t.audio)
      || case when t.refuerzo <> '' and coalesce(x.m->>'content', '') = '' then jsonb_build_object('content', t.refuerzo) else '{}'::jsonb end
    end order by x.n)
  from jsonb_array_elements(c.modules) with ordinality as x(m, n)
  left join textos t on t.curso = c.id and t.modulo = x.m->>'id'
)
where c.id in (${ids});

select c.id, count(*) filter (where m ? 'transcript') as con_texto_del_audio, count(*) as lecciones
from public.courses c, jsonb_array_elements(c.modules) m where c.id in (${ids}) group by c.id;
`)
console.log('ok', filas.length, 'clases')
