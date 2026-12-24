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

**Para abrirla:** doble clic en `Abrir Oliver Academy.bat` (raíz del repo).

### Entrar al campus desde la app

Dentro de la app, los accesos al 3D de la web (Campus, Salón, academias…) abren
el **juego** con la sesión que ya tienes: la app le pasa solo el pase temporal
(una hora), nunca tu contraseña. En el navegador todo sigue igual. Las rutas
están en `src/components/appShell/gameRoute.js` (la carpeta no puede llamarse `desktop`:
Vite ignora los cambios en cualquier carpeta con ese nombre).

### Juego y web en la misma app

Los cursos completos (video, comentarios y todo lo demás) son los de la web, en
la ventana de la app. Si el juego se abre desde **Jugar**, «🌐 Abrir curso»
muestra ahí la página y minimiza el juego; suelto, se abre en el navegador. Al
volver al juego, si iniciaste sesión, trae tu avance. Hay que iniciar sesión una
vez en cada lado (app y juego).

    cargo test   # en desktop/src-tauri: el puente solo cambia la ruta

### En línea: jugadores y chat

Con sesión iniciada ves a quien esté en el mismo lugar (con su Oliver) y hay
chat abajo a la izquierda (**Enter** para escribir). El chat es el global de la
web («Clase Online»), así que se habla entre la web y el juego. Los jugadores
usan un canal de Supabase Realtime propio del juego (`game:<lugar>`): el campus
de la web es de un solo jugador y no comparte coordenadas.

Solo para cuentas de adulto aprobadas (ni niños ni abuelos, como el 3D de la
web). Se apaga en Ajustes → «Jugar en línea».

    godot --headless --path game -s res://tools/test_online.gd -- --smoke

### Cursos y salón

El botón **📚 Ver cursos** (tecla L) lista todos los cursos por escuela, con tu
avance. «Leer aquí» muestra el texto y la pregunta de cada clase sin salir del
juego. Al entrar a un edificio del campus se abren los de esa escuela (Esc para
quedarte a mirarlo). El **Salón de Clases** es el de la web (`/vr/salon`): habla
con el profesor (E) para tomar sus clases paso a paso. Usa el modelo directamente
de `public/`.

### Tu cuenta de la web (botón 👤)

Entra con correo y contraseña o con Google y **trae** tu nivel, monedas,
mochila, equipo, mascota y clases completadas. Lo único que guarda en la web son
las clases que completas en el juego (ni XP ni monedas): las deja en
`user_metadata.game_lessons` y la web las suma a tu progreso al entrar o al
volver a la ventana (`src/services/persistence/gameLessons.js`). No se escriben
en el progreso directamente porque la web abierta lo pisaría. La contraseña no se guarda; el token de renovación queda cifrado en el
PC si dejas marcado «Mantener la sesión».

Para que Google funcione hay que añadir una vez, en Supabase → Authentication →
URL Configuration → Redirect URLs:

    http://127.0.0.1:54545/callback

Se prueba sin red, contra un servidor falso:

    godot --headless --path game -s res://tools/test_account.gd -- --smoke

El mismo comando de exportación pasa al juego las clases, habilidades, tienda,
preguntas, cursos y novedades de `src/data/`. Cursos, biblioteca, tareas o
foro se abren en el navegador. Las monedas y objetos que ganas en el juego se quedan en tu PC.

Pruebas (terminan solas y dicen `TODO OK`):

    godot --headless --path game -- --map=course --selftest
    godot --headless --path game -s res://tools/smoke.gd -- --smoke

## Antes del instalador
`npm run build` empaqueta todo `dist/`. Falta excluir `dist/proyecto` (no
redistribuible) y los videos pesados. Entrar con Google puede no funcionar en
una ventana embebida.

## Instalador para Windows

La app instalada abre la web publicada (`build.frontendDist` en
`tauri.conf.json`) y trae el juego exportado; no necesita Godot ni el repo.
Hoy apunta a `https://escuela-theta.vercel.app` (se despliega sola desde `main`);
si se cambia la dirección, hay que repartir un instalador nuevo.

    node game/tools/export-web.mjs       # si cambió algo de la web
    node game/tools/make-installer.mjs   # deja el instalador en src-tauri/target/release/bundle/nsis/

Antes, una sola vez: las plantillas de exportación de Godot 4.8
(`windows_release_x86_64.exe` en `%APPDATA%\Godot\export_templates\4.8.stable\`).
La primera vez también se bajan la CLI de Tauri (npm) y NSIS. El instalador no va
firmado, así que Windows SmartScreen avisará al abrirlo.

