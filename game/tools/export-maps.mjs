// Exporta los mapas de la web a Godot ejecutando el MISMO código que los dibuja
// (src/components/vr/campus): así cada mapa se edita en un solo sitio.
// Uso, desde la raíz del repo:  node game/tools/export-maps.mjs [campus hospital ...]
// Genera game/assets/maps/<id>.glb (geometría) y <id>.json (letreros, zonas, personajes, luces).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'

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

// ── Escritor de glTF: una malla por geometría distinta, muchos nodos que la comparten ──
function glbWriter() {
  const gltf = {
    asset: { version: '2.0', generator: 'oliver export-maps' },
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
  const spawn = data.spawn ?? [0, 0]
  const info = {
    spawn, spawnY: world.heightAt(...spawn),
    terrain: data.terrain ?? 'river', ambient: data.ambient ?? 0, sunAz: data.sunAz ?? null, preset: data.preset ?? null,
    signs, lights, npcs: castFor(data),
    zones: items('zone').map((i) => ({ name: i.name, x: i.x, z: i.z, r: i.r, dark: i.dark ?? 0, y: world.heightAt(i.x, i.z) })),
    portals: items('portal').map((i) => ({ x: i.x, y: world.itemY(i), z: i.z })),
  }
  const size = out.save(`game/assets/maps/${id}.glb`)
  writeFileSync(`game/assets/maps/${id}.json`, JSON.stringify(info))
  console.log(`${id}: ${(size / 1e6).toFixed(1)} MB · ${out.gltf.nodes.length} objetos · ${signs.length} letreros · ${info.npcs.length} personajes · ${lights.length} luces`)
}

mkdirSync('game/assets/maps', { recursive: true })
const wanted = process.argv.slice(2)
for (const id of wanted.length ? wanted : MAPS) exportMap(id)
await vite.close()
