// Exporta el campus de la web a Godot ejecutando el MISMO código que lo dibuja
// (src/components/vr/campus): así el mapa se edita en un solo sitio.
// Uso, desde la raíz del repo:  node game/tools/export-campus.mjs
// Genera game/assets/campus.glb (geometría) y campus.json (letreros, zonas, inicio).
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'

// Vite resuelve los import sin extensión que usa la app.
const vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const load = (f) => vite.ssrLoadModule(`/src/components/vr/campus/${f}`)
const kit = await load('campusKit.js')
const world = await load('campusWorld.js')
const { hash } = await vite.ssrLoadModule('/src/components/vr/lookdev/plazaWorld.js')

const data = JSON.parse(readFileSync('src/data/campusLayout.json', 'utf8'))
world.setTerrainMode(data.terrain, data)

// ── Escritor de glTF: una malla por geometría distinta, muchos nodos que la comparten ──
const gltf = {
  asset: { version: '2.0', generator: 'oliver export-campus' },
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
    array.forEach((v, i) => { acc.min[i % 3] = Math.min(acc.min[i % 3], v); acc.max[i % 3] = Math.max(acc.max[i % 3], v) })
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
function node(name, geo, mat, t = {}) {
  if (!geo) return
  gltf.nodes.push({ name: `${name}_${gltf.nodes.length}`, mesh: mesh(geo, mat), ...t })
  gltf.scenes[0].nodes.push(gltf.nodes.length - 1)
}
const placed = (it, scale = 1) => {
  const a = ((it.rot || 0) * Math.PI) / 180 / 2
  return { translation: [it.x, world.itemY(it), it.z], rotation: [0, Math.sin(a), 0, Math.cos(a)], scale: [scale, scale, scale] }
}

// ── Suelo, caminos y pavimentos. "col_" = colisión (Godot la oculta) ──
node('terreno', world.buildTerrain(), 'solid')
node('col_terreno', world.buildGroundProxy(), 'solid')
for (const it of data.items) {
  if (it.type === 'path' && it.pts?.length > 1) node('camino', world.pathGeo(it.pts, it.w || 4, it.mat), 'solid')
  else if (it.type === 'pave') node('pavimento', world.paveGeo(it), 'solid')
}

// ── Piezas ──
const signs = []
for (const it of data.items) {
  if (!kit.CATALOG[it.type] || ['path', 'pave', 'npc', 'zone'].includes(it.type)) continue
  const tree = it.type === 'tree'
  const piece = kit.pieceFor(tree ? { ...it, x: 0, z: 0, rot: 0, id: 0, s: 1, seed: 1 + Math.floor(hash(it.x * 3.1, it.z * 1.7) * 3) } : it)
  if (!piece) continue
  const t = placed(it, kit.CATALOG[it.type].instanced ? it.s || 1 : 1)
  for (const part of ['solid', 'floors', 'roof']) node(it.type, piece[part], 'solid', t)
  node(`${it.type}_vidrio`, piece.glass, 'glass', t)
  node(`${it.type}_luz`, piece.emissive, 'glow', t)
  for (const part of ['collide', 'floors', 'ramps']) node(`col_${it.type}`, piece[part], 'solid', t)
  const c = Math.cos((it.rot || 0) * Math.PI / 180), s = Math.sin((it.rot || 0) * Math.PI / 180)
  for (const g of piece.signs ?? []) {
    signs.push({ text: g.text, x: it.x + g.x * c + g.z * s, y: world.itemY(it) + g.y + g.h / 2, z: it.z - g.x * s + g.z * c, ry: (g.ry || 0) + (it.rot || 0) * Math.PI / 180, w: g.w, h: g.h })
  }
}

// ── Guardar ──
gltf.buffers = [{ byteLength: offset }]
const text = JSON.stringify(gltf)
const json = Buffer.from(text + ' '.repeat((4 - (Buffer.byteLength(text) % 4)) % 4))
const bin = Buffer.concat(chunks)
const head = (...n) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b }
writeFileSync('game/assets/campus.glb', Buffer.concat([
  head(0x46546c67, 2, 28 + json.length + bin.length),
  head(json.length, 0x4e4f534a), json,
  head(bin.length, 0x004e4942), bin,
]))
const zones = data.items.filter((i) => i.type === 'zone').map((i) => ({ name: i.name, x: i.x, z: i.z, r: i.r }))
// ── Personajes: mismo reparto que la web (VRPage, ringNpcs): el i-ésimo va al i-ésimo punto ──
const reg = await vite.ssrLoadModule('/src/data/vrNpcRegistry.js')
const { MASCOTS } = await vite.ssrLoadModule('/src/data/mascotRegistry.js')
const seen = new Set()
const cast = [reg.OLIVER_NPC, reg.EINSTEIN_NPC, reg.JAFET_NPC, reg.SHOPKEEPER_NPC, ...reg.VR_NPCS]
  .filter((n) => !seen.has(n.id) && seen.add(n.id))
const npcs = data.items.filter((i) => i.type === 'npc').flatMap((it, i) => {
  const who = cast[i]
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
writeFileSync('game/assets/campus.json', JSON.stringify({ spawn: data.spawn, signs, zones, npcs }))
console.log(`campus.glb ${((28 + json.length + bin.length) / 1e6).toFixed(1)} MB · ${gltf.nodes.length} objetos · ${gltf.meshes.length} mallas · ${signs.length} letreros · ${zones.length} zonas · ${npcs.length} personajes`)
await vite.close()
