// Oliver Academy de escritorio: la misma app web dentro de una ventana nativa,
// más las escenas 3D hechas en Godot (carpeta game/).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::process::Command;
use tauri::menu::{Menu, MenuItem, Submenu};

// ponytail: rutas de desarrollo (tu Godot y el repo). El instalador tendrá que
// traer la plaza ya exportada y lanzar ese .exe.
fn open_plaza() {
    let godot = std::env::var_os("GODOT_BIN").map(PathBuf::from).unwrap_or_else(|| {
        PathBuf::from(std::env::var_os("USERPROFILE").unwrap_or_default())
            .join("Tools/Godot/Godot_v4.8-stable_win64.exe")
    });
    let game = concat!(env!("CARGO_MANIFEST_DIR"), "/../../game");
    if let Err(e) = Command::new(&godot).args(["--path", game]).spawn() {
        eprintln!("No se pudo abrir Godot en {}: {e}", godot.display());
    }
}

fn main() {
    tauri::Builder::default()
        .menu(|app| {
            let plaza = MenuItem::with_id(app, "plaza", "Plaza 3D (alpha)", true, None::<&str>)?;
            let play = Submenu::with_items(app, "Jugar", true, &[&plaza])?;
            // Aquí irá Hash02 (creador de cursos y video).
            let soon = MenuItem::with_id(app, "hash02", "Hash02: próximamente", false, None::<&str>)?;
            let studio = Submenu::with_items(app, "Estudio", true, &[&soon])?;
            Menu::with_items(app, &[&play, &studio])
        })
        .on_menu_event(|_app, event| {
            if event.id() == "plaza" {
                open_plaza();
            }
        })
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar Oliver Academy");
}
