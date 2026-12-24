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

## Mundo 3D (Godot)

Menú **Jugar**. Los mapas se generan antes (una vez, y cada vez que cambie un
mapa de la web):

    node game/tools/export-web.mjs

Necesita [Godot 4.8](https://godotengine.org) en
`%USERPROFILE%\Tools\Godot\` o la variable `GODOT_BIN` con la ruta del `.exe`.
El juego está en `../game/`; también se abre con `godot --path game`.

Juegas con tu avatar y Oliver te sigue. Teclas: WASD, Espacio, Shift, C
(agacharse), E (hablar o retar), Tab (cambiar a Oliver), Q (que espere o te
siga), 1-4 (habilidades), F (linterna), M (mapa), J (misiones), B (mochila),
P (personaje), K (tienda), G (recompensa diaria), L (academia), H (ocultar
interfaz), Esc (menú) y F1 (mods de desarrollador, solo en depuración).

**Escuelas** (L): las mismas que la web, con sus cursos, clases, preguntas y
progreso. En el campus, a la puerta de cada academia, **E** entra a su escuela.
El contenido sale de las migraciones de `supabase/`, así que no hace falta
iniciar sesión; lo que solo exista en tu base de datos no aparece.

El mismo comando de exportación pasa al juego las clases, habilidades, tienda,
preguntas, cursos y novedades de `src/data/`. Cursos, biblioteca, tareas o
foro se abren en el navegador. La partida del juego es local: todavía no se
sincroniza con la cuenta de la web.

Pruebas (terminan solas y dicen `TODO OK`):

    godot --headless --path game -- --map=course --selftest
    godot --headless --path game -s res://tools/smoke.gd -- --smoke

## Antes del instalador
`npm run build` empaqueta todo `dist/`. Falta excluir `dist/proyecto` (no
redistribuible) y los videos pesados. Entrar con Google puede no funcionar en
una ventana embebida.
