// Oliver Academy de escritorio: la misma app web dentro de una ventana nativa.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::menu::{Menu, MenuItem, Submenu};

fn main() {
    tauri::Builder::default()
        .menu(|app| {
            // Aquí irá Hash02 (creador de cursos y video).
            let soon = MenuItem::with_id(app, "hash02", "Hash02: próximamente", false, None::<&str>)?;
            let studio = Submenu::with_items(app, "Estudio", true, &[&soon])?;
            Menu::with_items(app, &[&studio])
        })
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar Oliver Academy");
}
