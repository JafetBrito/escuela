// Cursos de la web → game/assets/courses/<id>.json, con cada clase ya convertida
// al texto con formato (BBCode) que muestra Godot.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { coursesFromSql } from './courses-from-sql.mjs'

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decode = (s) => s.replace(/&(#x?[0-9a-fA-F]+|\w+);/g, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(parseInt(e[1] === 'x' ? e.slice(2) : e.slice(1), e[1] === 'x' ? 16 : 10)) : ENTITIES[e] ?? m)
const esc = (s) => s.replace(/\[/g, '[lb]')
const WRAP = {
  h1: ['\n[font_size=28][b]', '[/b][/font_size]\n'], h2: ['\n[font_size=24][color=#fdba74][b]', '[/b][/color][/font_size]\n'],
  h3: ['\n[font_size=20][b]', '[/b][/font_size]\n'], h4: ['\n[b]', '[/b]\n'], p: ['', '\n\n'], ul: ['', '\n'], ol: ['', '\n'],
  strong: ['[b]', '[/b]'], b: ['[b]', '[/b]'], em: ['[i]', '[/i]'], i: ['[i]', '[/i]'], div: ['', '\n'],
}

export function toBlocks(html, site) {
  const blocks = []
  let text = ''
  let pre = false
  let skip = null
  let table = null // { rows: [[celdas]], cell }
  const lists = []
  const links = []
  const push = (s) => { if (table) { if (table.cell !== null) table.cell += s } else text += s }
  const flush = () => {
    const clean = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    if (clean) blocks.push({ t: 'text', v: clean })
    text = ''
  }
  for (const m of (html ?? '').matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+|<)/g)) {
    const [, closing, rawTag, attrs, plain] = m
    if (skip) {
      if (closing && rawTag.toLowerCase() === skip) skip = null
      continue
    }
    if (plain !== undefined) {
      const s = decode(plain)
      push(esc(pre ? s : s.replace(/\s+/g, ' ')))
      continue
    }
    if (!rawTag) continue
    const tag = rawTag.toLowerCase()
    const attr = (name) => attrs.match(new RegExp(`\\b${name}=(["'])(.*?)\\1`))?.[2]
    if (['svg', 'video', 'iframe', 'script', 'style'].includes(tag)) {
      if (!closing) {
        push('\n[i][color=#94a3b8](Aquí hay un diagrama o video: ábrelo en la web)[/color][/i]\n')
        if (!attrs.trim().endsWith('/')) skip = tag
      }
    } else if (tag === 'br') push('\n')
    else if (tag === 'pre') {
      pre = !closing
      push(closing ? '[/code][/bgcolor]\n' : '\n[bgcolor=#05080f][code]')
    } else if (tag === 'code') { if (!pre) push(closing ? '[/code][/color]' : '[color=#86efac][code]') }
    else if (tag === 'img') {
      const src = attr('src') ?? ''
      if (src.startsWith('/') && existsSync(`public${decodeURI(src)}`) && !src.endsWith('.svg')) {
        flush()
        blocks.push({ t: 'img', v: `res://../public${decodeURI(src)}` })
      }
    } else if (tag === 'a' || tag === 'link') {
      if (closing) push(links.pop() ? '[/url]' : '')
      else {
        const href = attr('href') ?? attr('to') ?? ''
        const url = /^https?:/.test(href) ? href : href.startsWith('/') ? site + href : ''
        links.push(Boolean(url))
        if (url) push(`[url=${url.replace(/[[\]]/g, '')}]`)
      }
    } else if (tag === 'ul' || tag === 'ol') {
      if (closing) lists.pop()
      else lists.push(tag === 'ol' ? 1 : null)
      push('\n')
    } else if (tag === 'li') {
      if (closing) push('\n')
      else {
        const top = lists.length - 1
        push(`${'    '.repeat(Math.max(0, top))}${lists[top] ? `${lists[top]++}. ` : '• '}`)
      }
    } else if (tag === 'table') {
      if (!closing) table = { rows: [], cell: null }
      else if (table) {
        const t = table
        table = null
        const n = Math.max(0, ...t.rows.map((r) => r.length))
        if (n) {
          const cells = t.rows.flatMap((r) => Array.from({ length: n }, (_, i) => `[cell padding=6,4,6,4]${r[i] ?? ''}[/cell]`))
          push(`\n[table=${n}]${cells.join('')}[/table]\n`)
        }
      }
    } else if (table && tag === 'tr') { if (!closing) table.rows.push([]) }
    else if (table && (tag === 'td' || tag === 'th')) {
      if (!closing) table.cell = tag === 'th' ? '[b]' : ''
      else {
        table.rows.at(-1)?.push(table.cell + (tag === 'th' ? '[/b]' : ''))
        table.cell = null
      }
    } else if (WRAP[tag]) push(WRAP[tag][closing ? 1 : 0])
  }
  flush()
  return blocks
}

// Los cursos antiguos escriben la clase en Markdown, casi siempre en "description".
export function markdown(source) {
  return (source ?? '').split('```').map((part, i) => {
    if (i % 2) return `[bgcolor=#05080f][code]${esc(part.replace(/^\w*\n/, ''))}[/code][/bgcolor]`
    return esc(part)
      .replace(/^#{1,6} +(.+)$/gm, '[b]$1[/b]')
      .replace(/\*\*(.+?)\*\*/g, '[b]$1[/b]')
      .replace(/`([^`\n]+)`/g, '[color=#86efac][code]$1[/code][/color]')
      .replace(/^( *)[-*] +/gm, '$1• ')
  }).join('').trim()
}

const WEB_ONLY = { terminalSim: 'la consola interactiva', phishingGame: 'el juego de phishing', hanziPractice: 'la práctica de caracteres', embedHtml: 'una actividad interactiva', audioSrc: 'el audio', trackContent: 'la ruta a elegir', vrRoute: 'un mundo 3D' }

export function exportCourses(site, catalog) {
  mkdirSync('game/assets/courses', { recursive: true })
  const index = []
  for (const c of coursesFromSql()) {
    const meta = catalog.find((m) => m.id === c.id)
    if (!meta || !c.modules?.length) continue
    const lessons = [...c.modules].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((m) => ({
      id: m.id,
      title: m.title,
      description: markdown(m.description),
      blocks: /<[a-z]/i.test(m.content ?? '') ? toBlocks(m.content, site) : m.content ? [{ t: 'text', v: markdown(m.content) }] : [],
      quiz: m.quiz?.options?.length ? m.quiz : null,
      video: m.videoId ? `https://www.youtube.com/watch?v=${m.videoId}` : m.videoSrc ? `${site}/learn/${c.id}/clase/${m.id}` : null,
      exercises: (m.exercises ?? []).map((e) => e.prompt).filter(Boolean),
      links: (m.resources ?? []).filter((r) => r.url).map((r) => ({ label: r.label ?? r.title ?? r.url, url: r.url.startsWith('/') ? site + r.url : r.url })),
      web: Object.entries(WEB_ONLY).find(([k]) => m[k])?.[1] ?? null,
      url: `${site}/learn/${c.id}/clase/${m.id}`,
    }))
    writeFileSync(`game/assets/courses/${c.id}.json`, JSON.stringify(lessons))
    index.push({ id: c.id, title: meta.title, description: meta.description ?? '', icon: meta.icon, category: meta.category, lessons: lessons.length })
  }
  return index
}
