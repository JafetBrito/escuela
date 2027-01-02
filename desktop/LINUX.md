# Oliver Academy en Debian y Kali (alpha)

Para equipos de 64 bits (amd64). No hay versión ARM todavía.

## Instalar

    wget -O oliver-academy_amd64.deb https://github.com/JafetBrito/escuela/releases/latest/download/oliver-academy_amd64.deb
    sudo apt update
    sudo apt install ./oliver-academy_amd64.deb

Se abre desde el menú de aplicaciones o escribiendo `oliver-academy`.
Para actualizar se repiten los mismos comandos; para quitarlo,
`sudo apt remove oliver-academy`.

## Qué trae

- La escuela completa dentro de una ventana nativa hecha en Rust (Tauri). Necesita internet.
- El mundo 3D hecho en Godot, en el menú **Jugar**.

## Si algo falla

- **Ventana en blanco** (pasa en algunas máquinas virtuales):
  `WEBKIT_DISABLE_DMABUF_RENDERER=1 oliver-academy`
- **Entrar:** usa correo y contraseña; el botón de Google puede no funcionar dentro de la app.
- **3D lento o que no abre:** en una máquina virtual activa la aceleración 3D.

Los errores se reportan en <https://github.com/JafetBrito/escuela/issues>.
Para verlos, abre la app desde una terminal y copia lo que salga.
