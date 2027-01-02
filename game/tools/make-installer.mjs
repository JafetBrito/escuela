// Arma el instalador (.exe en Windows, .deb en Linux): exporta el juego y lo empaqueta con la app.
//   node game/tools/export-web.mjs      (antes, si cambió algo en la web)
//   node game/tools/make-installer.mjs  (--pack out.pck: solo el paquete, sin plantillas)
// Necesita las plantillas de exportación de Godot 4.8 (ver desktop/README.md).
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const linux = process.platform === 'linux'
const preset = linux ? 'Linux' : 'Windows'
const godot = process.env.GODOT_BIN ?? `${process.env.USERPROFILE}/Tools/Godot/Godot_v4.8-stable_win64_console.exe`
const pack = process.argv[2] === '--pack' ? resolve(process.argv[3]) : null
const copies = 'game/assets/public'
const run = (cmd, args, options) => execFileSync(cmd, args, { stdio: 'inherit', ...options })

// Lo que el juego lee de ../public viaja dentro del paquete.
rmSync(copies, { recursive: true, force: true })
const wanted = new Set(['MODELOS 3D/MAPA MUNDO']) // plaza.gd compone los nombres
for (const file of globSync(['game/*.gd', 'game/assets/**/*.json'])) {
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/res:\/\/\.\.\/public\/([^"]+?\.(?:glb|jpe?g|png))/g)) wanted.add(path)
}
try {
  for (const path of wanted) cpSync(`public/${path}`, `${copies}/${path}`, { recursive: true })
  // "keep": Godot empaqueta estos archivos tal cual, que es como el juego los lee.
  for (const file of globSync('game/assets/**/*.{glb,jpg,jpeg,png}')) writeFileSync(`${file}.import`, '[remap]\n\nimporter="keep"\n')
  run(godot, ['--headless', '--path', 'game', '--import']) // en una copia recién clonada no hay caché
  if (pack) run(godot, ['--headless', '--path', 'game', '--export-pack', preset, pack])
  else {
    mkdirSync('desktop/installer', { recursive: true })
    const exe = resolve(`desktop/installer/OliverGame${linux ? '' : '.exe'}`)
    rmSync(exe, { force: true })
    run(godot, ['--headless', '--path', 'game', '--export-release', preset, exe])
    if (!existsSync(exe)) throw new Error('Godot no exportó el juego (¿faltan las plantillas?)')
    run('npx', ['--yes', '@tauri-apps/cli@2.13.1', 'build', '--config', `src-tauri/tauri.installer${linux ? '.deb' : ''}.conf.json`, ...(linux ? ['--bundles', 'deb'] : [])], { cwd: 'desktop', shell: true })
    console.log(`Instalador en desktop/src-tauri/target/release/bundle/${linux ? 'deb' : 'nsis'}`)
  }
} finally {
  rmSync(copies, { recursive: true, force: true })
}
