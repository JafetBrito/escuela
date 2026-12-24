// Pasa la web al juego ejecutando el MISMO código y datos: así cada mapa, objeto
// o habilidad se edita en un solo sitio.
// Uso, desde la raíz del repo:  node game/tools/export-web.mjs [datos campus hospital ...]
// Genera game/assets/web.json (personaje, tienda, clases...), game/assets/models/
// y game/assets/maps/<id>.glb + <id>.json.
import { execFileSync } from 'node:child_process'
import { mkdirSync, openSync, readSync, closeSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { exportCourses } from './export-courses.mjs'

const MAPS = ['campus', 'hospital', 'santuario', 'caverna', 'oficinas']

// Vite resuelve los import sin extensión que usa la app.
const vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const load = (f) => vite.ssrLoadModule(`/src/${f}`)
const kit = await load('components/vr/campus/campusKit.js')
const world = await load('components/vr/campus/campusWorld.js')
const { hash } = await load('components/vr/lookdev/plazaWorld.js')
const reg = await load('data/vrNpcRegistry.js')
const { MASCOTS } = await load('data/mascotRegistry.js')
const rad = (d) => ((d || 0) * Math.PI) / 180

// ── Datos de la web: personaje, mascotas, clases, tienda, cursos... ──
// Godot no lee los .glb comprimidos para web: esos se reescriben sin compresión.
function modelFor(path) {
  if (path.endsWith('orange_cat.glb')) return 'res://assets/oliver.glb'
  const src = `public${path}`
  const fd = openSync(src, 'r')
  const head = Buffer.alloc(65536)
  readSync(fd, head, 0, head.length, 0)
  closeSync(fd)
  if (!/EXT_meshopt_compression|KHR_mesh_quantization/.test(head.toString('latin1'))) return `res://../${src}`
  const name = path.split('/').pop()
  execFileSync(process.execPath, ['game/tools/glb-for-godot.mjs', src, `game/assets/models/${name}`])
  return `res://assets/models/${name}`
}

const plain = (html) => (html ?? '').replace(/<\/(p|h\d|li|ul|ol)>/g, '\n').replace(/<li>/g, '• ').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim()

function supabaseConfig() {
  const source = readFileSync('src/services/supabase/client.js', 'utf8')
  return { url: source.match(/https:\/\/[a-z0-9]{10,}\.supabase\.co/)[0], key: source.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/)[0] }
}

async function exportData() {
  mkdirSync('game/assets/models', { recursive: true })
  const d = (f) => load(`data/${f}`)
  const game = await load('stores/useGameStore.js')
  const shop = await d('shopRegistry.js')
  const gear = await d('equipmentRegistry.js')
  const skins = await d('skinsRegistry.js')
  const skills = (await d('skillRegistry.js')).SKILL_REGISTRY
  const news = await d('patchNotesRegistry.js')
  const courses = (await d('courses.json')).default
  const site = (await load('config/project.js')).PROJECT.siteUrl
  const { MAIN_CATEGORIES, SCHOOL_ICONS } = await d('categoryTaxonomy.js')
  const index = exportCourses(site, courses)
  // Escuelas como en la web: cada subcategoría junta una o varias categorías.
  const schools = MAIN_CATEGORIES.flatMap((area) => area.subcategories.map((s) => ({ name: s.name, icon: SCHOOL_ICONS[s.name] ?? area.icon, area: area.title, categories: s.schoolCategories })))
    .filter((s) => index.some((c) => s.categories.includes(c.category)))
  const rest = [...new Set(index.map((c) => c.category))].filter((k) => !schools.some((s) => s.categories.includes(k)))
  if (rest.length) schools.push({ name: 'Más cursos', icon: '🧭', area: 'Otros', categories: rest })
  const pick = (obj, f) => Object.fromEntries(Object.values(obj).map((v) => [v.id, f(v)]))

  const items = {}
  for (const g of gear.EQUIPMENT_REGISTRY) {
    items[g.id] = { name: g.name, icon: g.icon, rarity: 'common', description: g.description, kind: 'equipment', slot: g.slot, owner: g.owner, class: g.requiredClass, level: g.requiredLevel, stats: g.stats }
  }
  // Las llaves de curso se venden con dinero real: no van en el juego.
  for (const s of shop.SHOP_ITEMS.filter((s) => s.price)) {
    const kind = s.mascotId ? 'mascot' : s.category === 'prompts' ? 'prompt' : s.category === 'objetos' || s.kind ? 'object' : 'cosmetic'
    const stats = Array.isArray(s.stats) ? s.stats : s.stats ? [s.stats] : []
    items[s.id] = { name: s.name, icon: s.icon, rarity: s.rarity, description: s.description, kind, price: s.price, mascot: s.mascotId, stats, promptText: s.promptText }
  }

  const sold = new Set(shop.SHOP_ITEMS.map((s) => s.mascotId).filter(Boolean))
  const data = {
    site,
    // La llave anónima es pública (va en la web); quien protege los datos son las políticas RLS.
    supabase: supabaseConfig(),
    // La web guarda los objetos por número ("entry"): se traducen a su nombre.
    entries: Object.fromEntries(Object.entries(JSON.parse(readFileSync('src/data/itemDb/ids.json', 'utf8'))).map(([k, e]) => [e, k])),
    avatars: [
      ...game.PLAYER_AVATARS.map((a) => ({ id: a.id, icon: a.icon, name: a.label, model: modelFor(a.modelPath), rot: a.modelRotationY ?? 0, tint: a.color })),
      { id: 'profesor', icon: '🧙', name: 'Jafet (profesor)', model: modelFor('/MODELOS 3D/NPC/mage_elder.glb'), rot: 0, tint: '#818cf8' },
    ],
    mascots: MASCOTS.filter((m) => m.modelPath).map((m) => ({ id: m.id, name: m.name, model: modelFor(m.modelPath), rot: m.modelRotationY ?? 0, sold: sold.has(m.id) })),
    skins: skins.SKINS.map((s) => ({ id: s.id, name: s.name, color: s.color })),
    classes: pick(game.PLAYER_CLASSES, (c) => ({ name: c.name, icon: c.icon, color: c.color, role: c.role, resource: c.resourceType, armor: c.armor, description: c.description, stats: c.stats, baseStats: c.baseStats, skills: c.startSkills })),
    oliverClasses: pick(game.OLIVER_CLASSES, (c) => ({ name: c.name, icon: c.icon, pairedWith: c.pairedWith, description: c.description, skills: c.startSkills })),
    skills: pick(skills, (s) => ({ name: s.name, icon: s.icon, cooldown: s.cooldownMs / 1000, cost: s.energyCost, description: s.description, color: s.vfxColor })),
    rarity: shop.ITEM_RARITY,
    items,
    daily: (await d('dailyRewardsRegistry.js')).DAILY_CYCLE,
    questions: (await d('battleQuestions.js')).BATTLE_QUESTIONS,
    mobs: (await d('mobRegistry.js')).MOB_TYPES,
    glossary: (await d('glossaryRegistry.js')).GLOSSARY.map((g) => ({ term: g.term, icon: g.icon, category: g.category, summary: g.summary, text: plain(g.content) })),
    courses: index,
    schools,
    vrClasses: Object.values((await d('vrClassRegistry.js')).VR_CLASSES).map((c) => ({ id: c.id, title: c.title, teacher: c.teacherName, minutes: c.durationMinutes, steps: c.steps })),
    news: [...news.PATCH_NOTES, ...news.PATCH_NOTES_ARCHIVE].slice(0, 6).map((n) => ({ version: n.version, date: n.date, title: n.title, emoji: n.emoji, changes: n.changes.map((c) => ({ icon: c.icon, text: c.text })) })),
  }
  writeFileSync('game/assets/web.json', JSON.stringify(data))
  console.log(`datos: ${data.mascots.length} mascotas · ${Object.keys(data.classes).length} clases · ${Object.keys(items).length} objetos · ${data.courses.length} cursos (${index.reduce((a, c) => a + c.lessons, 0)} clases) en ${schools.length} escuelas · ${data.questions.length} preguntas · ${data.glossary.length} entradas`)
}

// ── Escritor de glTF: una malla por geometría distinta, muchos nodos que la comparten ──
function glbWriter() {
  const gltf = {
    asset: { version: '2.0', generator: 'oliver export-web' },
    extensionsUsed: ['KHR_materials_unlit'],
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [],
    materials: [
      { name: 'solid', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.95 } },
      { name: 'glass', alphaMode: 'BLEND', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 0.55], metallicFactor: 0.1, roughnessFactor: 0.15 } },
      { name: 'glow', pbrMetallicRoughness: { metallicFactor: 0 }, extensions: { KHR_materials_unlit: {} } },
    ],
  }
  const MAT = { solid: 0, glass: 1, glow: 2 }
  const chunks = []
  let offset = 0
  function accessor(array, withBounds) {
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
    gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length })
    chunks.push(bytes)
    offset += bytes.length
    const acc = { bufferView: gltf.bufferViews.length - 1, componentType: 5126, count: array.length / 3, type: 'VEC3' }
    if (withBounds) {
      acc.min = [Infinity, Infinity, Infinity]
      acc.max = [-Infinity, -Infinity, -Infinity]
      for (let i = 0; i < array.length; i++) {
        acc.min[i % 3] = Math.min(acc.min[i % 3], array[i])
        acc.max[i % 3] = Math.max(acc.max[i % 3], array[i])
      }
    }
    gltf.accessors.push(acc)
    return gltf.accessors.length - 1
  }
  const meshes = new Map()
  function mesh(geo, mat) {
    const key = `${geo.uuid}|${mat}`
    if (meshes.has(key)) return meshes.get(key)
    const g = geo.index ? geo.toNonIndexed() : geo
    const pos = new Float32Array(g.attributes.position.array)
    // Normales por cara: el mismo aspecto facetado que flatShading en la web.
    const nor = new Float32Array(pos.length)
    for (let i = 0; i < pos.length; i += 9) {
      const u = [0, 1, 2].map((c) => pos[i + 3 + c] - pos[i + c])
      const v = [0, 1, 2].map((c) => pos[i + 6 + c] - pos[i + c])
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const len = Math.hypot(...n) || 1
      for (let k = 0; k < 9; k++) nor[i + k] = n[k % 3] / len
    }
    const attributes = { POSITION: accessor(pos, true), NORMAL: accessor(nor) }
    if (g.attributes.color) attributes.COLOR_0 = accessor(new Float32Array(g.attributes.color.array))
    gltf.meshes.push({ primitives: [{ attributes, material: MAT[mat] }] })
    meshes.set(key, gltf.meshes.length - 1)
    return gltf.meshes.length - 1
  }
  return {
    gltf,
    node(name, geo, mat, t = {}) {
      if (!geo || !geo.attributes.position?.count) return
      gltf.nodes.push({ name: `${name}_${gltf.nodes.length}`, mesh: mesh(geo, mat), ...t })
      gltf.scenes[0].nodes.push(gltf.nodes.length - 1)
    },
    save(path) {
      gltf.buffers = [{ byteLength: offset }]
      const text = JSON.stringify(gltf)
      const json = Buffer.from(text + ' '.repeat((4 - (Buffer.byteLength(text) % 4)) % 4))
      const bin = Buffer.concat(chunks)
      const head = (...n) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b }
      const file = Buffer.concat([
        head(0x46546c67, 2, 28 + json.length + bin.length),
        head(json.length, 0x4e4f534a), json,
        head(bin.length, 0x004e4942), bin,
      ])
      writeFileSync(path, file)
      return file.length
    },
  }
}

// ── Personajes: mismo reparto que la web (VRPage, ringNpcs) ──
function castFor(data) {
  const seen = new Set()
  const known = [reg.OLIVER_NPC, reg.EINSTEIN_NPC, reg.JAFET_NPC, reg.SHOPKEEPER_NPC, ...reg.VR_NPCS]
    .filter((n) => !seen.has(n.id) && seen.add(n.id))
  const points = data.items.filter((i) => i.type === 'npc')
  const named = points.some((i) => i.who)
  return points.flatMap((it, i) => {
    const who = named ? known.find((n) => n.id === it.who) : known[i]
    if (!who || who.id === 'oliver') return [] // tú ya eres Oliver
    const path = MASCOTS.find((m) => m.id === who.mascotId)?.modelPath
    const cat = !path || path.endsWith('orange_cat.glb') // sin modelo propio, la web también pone un gato
    return [{
      name: who.name, color: who.color ?? who.bubbleColor ?? '#fde68a', lines: who.lines ?? [who.dialogue],
      x: it.x, y: world.itemY(it), z: it.z,
      model: cat ? 'res://assets/oliver.glb' : `res://../public${path}`,
      height: cat ? 0.9 : 1.8,
      tint: path ? '#ffffff' : '#8fb4ff',
    }]
  })
}

function exportMap(id) {
  const data = JSON.parse(readFileSync(`src/data/${id}Layout.json`, 'utf8'))
  kit.clearPieceCache()
  world.setTerrainMode(data.terrain, data)
  const out = glbWriter()

  // Suelo, caminos y pavimentos. "col_" = colisión (Godot la oculta).
  out.node('terreno', world.buildTerrain(), 'solid')
  out.node('col_terreno', world.buildGroundProxy(), 'solid')
  for (const it of data.items) {
    if (it.type === 'path' && it.pts?.length > 1) out.node('camino', world.pathGeo(it.pts, it.w || 4, it.mat), 'solid')
    else if (it.type === 'pave') out.node('pavimento', world.paveGeo(it), 'solid')
  }

  const signs = [], lights = []
  for (const it of data.items) {
    if (!kit.CATALOG[it.type] || ['path', 'pave', 'npc', 'zone', 'glb'].includes(it.type)) continue
    const tree = it.type === 'tree'
    const piece = kit.pieceFor(tree ? { ...it, x: 0, z: 0, rot: 0, id: 0, s: 1, seed: 1 + Math.floor(hash(it.x * 3.1, it.z * 1.7) * 3) } : it)
    if (!piece) continue
    const a = rad(it.rot) / 2
    const s = kit.CATALOG[it.type].instanced ? it.s || 1 : 1
    const t = { translation: [it.x, world.itemY(it), it.z], rotation: [0, Math.sin(a), 0, Math.cos(a)], scale: [s, s, s] }
    for (const part of ['solid', 'floors', 'roof']) out.node(it.type, piece[part], 'solid', t)
    out.node(`${it.type}_vidrio`, piece.glass, 'glass', t)
    out.node(`${it.type}_luz`, piece.emissive, 'glow', t)
    for (const part of ['collide', 'floors', 'ramps']) out.node(`col_${it.type}`, piece[part], 'solid', t)
    const c = Math.cos(rad(it.rot)), n = Math.sin(rad(it.rot)), y0 = world.itemY(it)
    for (const g of piece.signs ?? []) {
      signs.push({ text: g.text, x: it.x + g.x * c + g.z * n, y: y0 + g.y + g.h / 2, z: it.z - g.x * n + g.z * c, ry: (g.ry || 0) + rad(it.rot), w: g.w, h: g.h })
    }
    for (const [x, y, z] of piece.lights ?? []) lights.push([it.x + x * c + z * n, y0 + y, it.z - x * n + z * c])
  }

  const items = (type) => data.items.filter((i) => i.type === type)
  // Edificios amueblados: para poder entrar por su puerta.
  const buildings = items('building').map((i) => ({ name: i.sign ?? '', x: i.x, y: world.itemY(i), z: i.z, rot: rad(i.rot), d: i.d ?? kit.BUILDING_DEFAULTS?.d ?? 14 }))
  const spawn = data.spawn ?? [0, 0]
  const info = {
    spawn, spawnY: world.heightAt(...spawn),
    terrain: data.terrain ?? 'river', ambient: data.ambient ?? 0, sunAz: data.sunAz ?? null, preset: data.preset ?? null,
    signs, lights, npcs: castFor(data), buildings,
    zones: items('zone').map((i) => ({ name: i.name, x: i.x, z: i.z, r: i.r, dark: i.dark ?? 0, y: world.heightAt(i.x, i.z) })),
    portals: items('portal').map((i) => ({ x: i.x, y: world.itemY(i), z: i.z })),
  }
  const size = out.save(`game/assets/maps/${id}.glb`)
  writeFileSync(`game/assets/maps/${id}.json`, JSON.stringify(info))
  console.log(`${id}: ${(size / 1e6).toFixed(1)} MB · ${out.gltf.nodes.length} objetos · ${signs.length} letreros · ${info.npcs.length} personajes · ${lights.length} luces`)
}

mkdirSync('game/assets/maps', { recursive: true })
const wanted = process.argv.slice(2)
for (const id of wanted.length ? wanted : ['datos', ...MAPS]) {
  if (id === 'datos') await exportData()
  else exportMap(id)
}
await vite.close()
