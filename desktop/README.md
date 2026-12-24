# Oliver Academy de escritorio (alpha 0.1)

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

## Antes del instalador (0.2)
`npm run build` empaqueta todo `dist/`. Falta excluir `dist/proyecto` (no
redistribuible) y los videos pesados. Entrar con Google puede no funcionar en
una ventana embebida.
