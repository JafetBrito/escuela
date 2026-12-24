// Godot no lee EXT_meshopt_compression ni KHR_mesh_quantization (los modelos
// optimizados para la web las usan): esto reescribe un .glb sin ninguna.
// Uso (desde la raíz): node game/tools/glb-for-godot.mjs entrada.glb salida.glb
import { readFileSync, writeFileSync } from 'node:fs'
import { MeshoptDecoder } from '../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'

const [src, dst] = process.argv.slice(2)
const glb = readFileSync(src)
const jsonLen = glb.readUInt32LE(12)
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString())
const bin = glb.subarray(20 + jsonLen + 8)
await MeshoptDecoder.ready

const chunks = []
let offset = 0
const push = (data) => {
  const at = offset
  const pad = (4 - (data.length % 4)) % 4
  chunks.push(data, new Uint8Array(pad))
  offset += data.length + pad
  return at
}
const decoded = []
for (const view of json.bufferViews) {
  const ext = view.extensions?.EXT_meshopt_compression
  let data
  if (ext) {
    data = new Uint8Array(ext.count * ext.byteStride)
    const from = bin.subarray(ext.byteOffset ?? 0, (ext.byteOffset ?? 0) + ext.byteLength)
    MeshoptDecoder.decodeGltfBuffer(data, ext.count, ext.byteStride, from, ext.mode, ext.filter)
    delete view.extensions
  } else {
    data = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)
  }
  decoded.push(data)
  view.buffer = 0
  view.byteOffset = push(data)
  view.byteLength = data.length
}

// Cuantización: posiciones, normales, tangentes y UV pasan a float32.
const TYPES = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535] }
const SIZE = { VEC2: 2, VEC3: 3, VEC4: 4 }
const ids = new Set(json.meshes.flatMap((m) => m.primitives.flatMap((p) =>
  Object.entries(p.attributes).filter(([k]) => /^(POSITION|NORMAL|TANGENT|TEXCOORD)/.test(k)).map(([, i]) => i))))
for (const i of ids) {
  const acc = json.accessors[i]
  if (acc.componentType === 5126) continue
  const [Type, max] = TYPES[acc.componentType]
  const n = SIZE[acc.type]
  const view = json.bufferViews[acc.bufferView]
  const stride = view.byteStride ?? n * Type.BYTES_PER_ELEMENT
  const raw = Uint8Array.from(decoded[acc.bufferView]).buffer
  const out = new Float32Array(acc.count * n)
  for (let v = 0; v < acc.count; v++) {
    const el = new Type(raw, (acc.byteOffset ?? 0) + v * stride, n)
    for (let c = 0; c < n; c++) out[v * n + c] = acc.normalized ? Math.max(el[c] / max, -1) : el[c]
  }
  const bytes = new Uint8Array(out.buffer)
  json.bufferViews.push({ buffer: 0, byteOffset: push(bytes), byteLength: bytes.length })
  Object.assign(acc, { bufferView: json.bufferViews.length - 1, byteOffset: 0, componentType: 5126, normalized: false })
  if (acc.min) {
    const pick = (f) => Array.from({ length: n }, (_, c) => out.reduce((a, x, k) => (k % n === c ? f(a, x) : a), out[c]))
    acc.min = pick(Math.min)
    acc.max = pick(Math.max)
  }
}
json.buffers = [{ byteLength: offset }]
for (const k of ['extensionsUsed', 'extensionsRequired']) {
  json[k] = json[k]?.filter((e) => e !== 'EXT_meshopt_compression' && e !== 'KHR_mesh_quantization')
}

const text = JSON.stringify(json)
const jsonBuf = Buffer.from(text + ' '.repeat((4 - (Buffer.byteLength(text) % 4)) % 4))
const binBuf = Buffer.concat(chunks)
const head = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b }
const file = Buffer.alloc(12)
file.writeUInt32LE(0x46546c67, 0); file.writeUInt32LE(2, 4)
file.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binBuf.length, 8)
writeFileSync(dst, Buffer.concat([file, head(jsonBuf.length, 0x4e4f534a), jsonBuf, head(binBuf.length, 0x004e4942), binBuf]))
