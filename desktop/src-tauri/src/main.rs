// Oliver Academy de escritorio: la misma app web dentro de una ventana nativa,
// más las escenas 3D hechas en Godot (carpeta game/).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::process::Command;
use tauri::menu::{Menu, MenuItem, Submenu};

// ponytail: rutas de desarrollo (tu Godot y el repo). El instalador tendrá que
// traer el juego ya exportado y lanzar ese .exe.
fn play(map: &str) {
    let godot = std::env::var_os("GODOT_BIN").map(PathBuf::from).unwrap_or_else(|| {
        PathBuf::from(std::env::var_os("USERPROFILE").unwrap_or_default())
            .join("Tools/Godot/Godot_v4.8-stable_win64.exe")
    });
    let game = concat!(env!("CARGO_MANIFEST_DIR"), "/../../game");
    if let Err(e) = Command::new(&godot).args(["--path", game, "--", &format!("--map={map}")]).spawn() {
        eprintln!("No se pudo abrir Godot en {}: {e}", godot.display());
    }
}

fn main() {
    tauri::Builder::default()
        .menu(|app| {
            // Los demás lugares se visitan desde el mapa del propio juego.
            let campus = MenuItem::with_id(app, "campus", "Mundo 3D (alpha)", true, None::<&str>)?;
            let course = MenuItem::with_id(app, "course", "Circuito de pruebas", true, None::<&str>)?;
            let games = Submenu::with_items(app, "Jugar", true, &[&campus, &course])?;
            // Aquí irá Hash02 (creador de cursos y video).
            let soon = MenuItem::with_id(app, "hash02", "Hash02: próximamente", false, None::<&str>)?;
            let studio = Submenu::with_items(app, "Estudio", true, &[&soon])?;
            Menu::with_items(app, &[&games, &studio])
        })
        .on_menu_event(|_app, event| match event.id().as_ref() {
            id @ ("campus" | "course") => play(id),
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar Oliver Academy");
}
