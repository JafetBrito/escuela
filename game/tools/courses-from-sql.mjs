// Reconstruye la tabla `courses` leyendo las migraciones de supabase/ en orden,
// sin base de datos ni sesión. Entiende solo lo que esas migraciones usan:
// insert ... values (...) [on conflict] y update ... set ... where id = '...'.
import { readdirSync, readFileSync } from 'node:fs'

// Separa en sentencias respetando '...' , $tag$...$tag$ y comentarios.
function statements(sql) {
  const out = []
  let cur = []
  let word = ''
  const flush = () => { if (word.trim()) cur.push({ t: 'code', v: word.trim() }); word = '' }
  for (let i = 0; i < sql.length;) {
    const c = sql[i]
    if (c === '-' && sql[i + 1] === '-') {
      i = sql.indexOf('\n', i)
      if (i < 0) break
    } else if (c === "'") {
      flush()
      let j = i + 1
      let s = ''
      for (; j < sql.length; j++) {
        if (sql[j] !== "'") s += sql[j]
        else if (sql[j + 1] === "'") { s += "'"; j++ } else break
      }
      cur.push({ t: 'str', v: s })
      i = j + 1
    } else if (c === '$' && /^\$\w*\$/.test(sql.slice(i, i + 40))) {
      flush()
      const tag = sql.slice(i).match(/^\$\w*\$/)[0]
      const end = sql.indexOf(tag, i + tag.length)
      cur.push({ t: 'str', v: sql.slice(i + tag.length, end) })
      i = end + tag.length
    } else if ('(),;='.includes(c)) {
      flush()
      if (c === ';') { if (cur.length) out.push(cur); cur = [] } else cur.push({ t: c, v: c })
      i++
    } else if (/\s/.test(c)) {
      flush()
      i++
    } else {
      word += c
      i++
    }
  }
  return out
}

// Valor de una expresión: literal, true/false/null o número. Lo demás (now(),
// jsonb_set...) se ignora, salvo `modules || '[...]'` (añadir clases).
function value(tokens, column, row) {
  const str = tokens.find((t) => t.t === 'str')
  const first = tokens[0]
  if (tokens.some((t) => t.t === '(')) return undefined
  if (first?.t === 'str') return column === 'modules' || column === 'translations' ? JSON.parse(first.v) : first.v
  if (str && first?.v.startsWith(column) && tokens.some((t) => t.v.includes('||'))) return [...(row[column] ?? []), ...JSON.parse(str.v)]
  if (/^(true|false)/.test(first?.v ?? '')) return first.v.startsWith('true')
  if (/^-?\d/.test(first?.v ?? '')) return parseFloat(first.v)
  return undefined
}

// Corta una lista por las comas del primer nivel.
function split(tokens) {
  const parts = [[]]
  let depth = 0
  for (const t of tokens) {
    if (t.t === '(') depth++
    if (t.t === ')') depth--
    if (t.t === ',' && depth === 0) parts.push([])
    else parts.at(-1).push(t)
  }
  return parts
}

function group(tokens, from) {
  let depth = 0
  for (let i = from; i < tokens.length; i++) {
    if (tokens[i].t === '(') depth++
    if (tokens[i].t === ')' && --depth === 0) return [tokens.slice(from + 1, i), i + 1]
  }
  return [[], tokens.length]
}

export function coursesFromSql(dir = 'supabase') {
  const courses = {}
  const files = readdirSync(dir).filter((f) => /^migration_\d+.*\.sql$/.test(f)).sort()
  for (const file of files) {
    for (const st of statements(readFileSync(`${dir}/${file}`, 'utf8'))) {
      const code = st.map((t) => (t.t === 'code' ? t.v.toLowerCase() : t.t)).join(' ')
      if (/^insert into (public\.)?courses \(/.test(code)) {
        const [cols, after] = group(st, st.findIndex((t) => t.t === '('))
        const names = split(cols).map((p) => p[0].v)
        let at = after
        while (at < st.length && st[at].t !== '(') at++
        while (at < st.length && st[at].t === '(') {
          const [vals, end] = group(st, at)
          const row = {}
          split(vals).forEach((p, i) => { row[names[i]] = value(p, names[i], {}) })
          courses[row.id] = { ...courses[row.id], ...row }
          at = st[end]?.t === ',' ? end + 1 : st.length
        }
      } else if (/^update (public\.)?courses set /.test(code)) {
        const where = st.findIndex((t) => t.t === 'code' && t.v.toLowerCase() === 'where')
        if (where < 0) continue
        const ids = st.slice(where).filter((t) => t.t === 'str').map((t) => t.v)
        const set = st.findIndex((t) => t.t === 'code' && t.v.toLowerCase() === 'set')
        for (const id of ids) {
          if (!courses[id]) continue
          for (const part of split(st.slice(set + 1, where))) {
            const column = part[0]?.v
            if (part[1]?.t !== '=' || column === 'translations') continue
            const v = value(part.slice(2), column, courses[id])
            if (v !== undefined) courses[id][column] = v
          }
        }
      }
    }
  }
  return Object.values(courses)
}
