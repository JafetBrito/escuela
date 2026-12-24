# Oliver Academy de escritorio (alpha 0.2)

La app web dentro de una ventana nativa, con [Tauri](https://tauri.app) (Rust).
Necesita internet: cuentas, cursos y progreso vienen de Supabase.

## Requisitos (Windows)
- Node y [Rust](https://rustup.rs)
- Visual Studio Build Tools 2022: compilador C++ x64 y Windows 11 SDK
- WebView2 (ya viene en Windows 11)

## Correr
    npm install          # en la raíz del repo
    cd desktop
    npm install
    npm run dev

La primera compilación tarda varios minutos.

## Escenas 3D (Godot)
Menú **Jugar**. El campus se genera antes (una vez, y cada vez que cambie el mapa),
desde la raíz del repo:

    node game/tools/export-campus.mjs

Necesita [Godot 4.8](https://godotengine.org) en
`%USERPROFILE%\Tools\Godot\` o la variable `GODOT_BIN` con la ruta del `.exe`.
Las escenas están en `../game/`; también se abre con `godot --path game`.

## Antes del instalador
`npm run build` empaqueta todo `dist/`. Falta excluir `dist/proyecto` (no
redistribuible) y los videos pesados. Entrar con Google puede no funcionar en
una ventana embebida.
