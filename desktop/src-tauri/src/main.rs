// Oliver Academy de escritorio: la misma app web dentro de una ventana nativa,
// más las escenas 3D hechas en Godot (carpeta game/).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use std::process::{Command, Stdio};
use tauri::menu::{Menu, MenuItem, Submenu};
use tauri::{AppHandle, Manager, Url};

// El juego pide una página escribiendo "OLIVER_OPEN:/ruta". Solo cambia la ruta:
// nunca puede sacar la ventana de la web de Oliver Academy.
fn asked_page(mut current: Url, line: &str) -> Option<Url> {
    let path = line.trim_end().strip_prefix("OLIVER_OPEN:")?;
    if !path.starts_with('/') {
        return None;
    }
    current.set_path(path);
    current.set_query(None);
    current.set_fragment(None);
    Some(current)
}

fn show_page(app: &AppHandle, line: &str) {
    let Some(window) = app.get_webview_window("main") else { return };
    let Some(url) = window.url().ok().and_then(|current| asked_page(current, line)) else { return };
    let _ = window.navigate(url);
    let _ = window.unminimize();
    let _ = window.set_focus();
}

// ponytail: rutas de desarrollo (tu Godot y el repo). El instalador tendrá que
// traer el juego ya exportado y lanzar ese .exe.
fn play(app: AppHandle, map: &str) {
    let godot = std::env::var_os("GODOT_BIN").map(PathBuf::from).unwrap_or_else(|| {
        PathBuf::from(std::env::var_os("USERPROFILE").unwrap_or_default())
            .join("Tools/Godot/Godot_v4.8-stable_win64.exe")
    });
    let game = concat!(env!("CARGO_MANIFEST_DIR"), "/../../game");
    let mut command = Command::new(&godot);
    command.args(["--path", game, "--", &format!("--map={map}"), "--app"]).stdout(Stdio::piped());
    match command.spawn() {
        Ok(mut child) => {
            let Some(out) = child.stdout.take() else { return };
            std::thread::spawn(move || {
                for line in BufReader::new(out).split(b'\n').map_while(Result::ok) {
                    show_page(&app, &String::from_utf8_lossy(&line));
                }
                let _ = child.wait();
            });
        }
        Err(e) => eprintln!("No se pudo abrir Godot en {}: {e}", godot.display()),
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
        .on_menu_event(|app, event| match event.id().as_ref() {
            id @ ("campus" | "course") => play(app.clone(), id),
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar Oliver Academy");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn solo_cambia_la_ruta() {
        let now = Url::parse("http://localhost:5173/dashboard?x=1#y").unwrap();
        let page = |line| asked_page(now.clone(), line).map(|u| u.to_string());
        assert_eq!(page("OLIVER_OPEN:/learn/course-001\r").unwrap(), "http://localhost:5173/learn/course-001");
        assert_eq!(page("OLIVER_OPEN://otro.sitio/x").unwrap(), "http://localhost:5173//otro.sitio/x");
        assert_eq!(page("OLIVER_OPEN:https://otro.sitio"), None);
        assert_eq!(page("Godot Engine v4.8"), None);
    }
}
