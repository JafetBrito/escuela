// Oliver Academy de escritorio: la misma app web dentro de una ventana nativa,
// más las escenas 3D hechas en Godot (carpeta game/).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::hash_map::RandomState;
use std::hash::{BuildHasher, Hasher};
use std::io::{BufRead, BufReader, Write};
use std::net::TcpStream;
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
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

const MAPS: [&str; 7] = ["campus", "hospital", "santuario", "caverna", "oficinas", "salon", "course"];

// Un solo juego a la vez (dos se pisarían la partida). Si ya está abierto, se le
// pide por su puerto local que viaje y se ponga delante.
struct Running {
    child: Child,
    port: Arc<Mutex<Option<u16>>>,
    key: String,
}
static GAME: Mutex<Option<Running>> = Mutex::new(None);

// Windows solo deja ponerse delante a quien tiene permiso del programa activo.
#[cfg(windows)]
fn let_it_come_front(pid: u32) {
    #[link(name = "user32")]
    extern "system" {
        fn AllowSetForegroundWindow(pid: u32) -> i32;
    }
    unsafe { AllowSetForegroundWindow(pid) };
}
#[cfg(not(windows))]
fn let_it_come_front(_pid: u32) {}

fn order(key: &str, map: &str, zone: Option<&str>, token: Option<&str>) -> String {
    // Sin tabuladores ni saltos dentro de los campos: son los separadores.
    let clean = |text: Option<&str>| text.unwrap_or("").replace(['\t', '\n', '\r'], "");
    format!("{key}\t{map}\t{}\t{}\n", clean(zone), clean(token))
}

impl Running {
    fn send(&self, map: &str, zone: Option<&str>, token: Option<&str>) -> Result<(), String> {
        let port = self.port.lock().map_err(|e| e.to_string())?.ok_or("El juego todavía se está abriendo.")?;
        let_it_come_front(self.child.id());
        TcpStream::connect(("127.0.0.1", port))
            .and_then(|mut stream| stream.write_all(order(&self.key, map, zone, token).as_bytes()))
            .map_err(|e| format!("El juego no responde: {e}"))
    }
}

// Instalada, la app trae el juego exportado. En desarrollo se lanza con tu Godot
// y la carpeta game/ del repo (GODOT_BIN fuerza este modo).
fn game_command(app: &AppHandle) -> Command {
    let chosen = std::env::var_os("GODOT_BIN").map(PathBuf::from);
    if chosen.is_none() {
        let bundled = app.path().resource_dir().ok().map(|dir| dir.join("game").join(if cfg!(windows) { "OliverGame.exe" } else { "OliverGame" }));
        if let Some(exe) = bundled.filter(|exe| exe.is_file()) {
            let mut command = Command::new(exe);
            command.arg("--");
            return command;
        }
    }
    let godot = chosen.unwrap_or_else(|| {
        if !cfg!(windows) {
            return "godot".into(); // en Linux se busca en el PATH
        }
        PathBuf::from(std::env::var_os("USERPROFILE").unwrap_or_default())
            .join("Tools/Godot/Godot_v4.8-stable_win64.exe")
    });
    let mut command = Command::new(godot);
    command.args(["--path", concat!(env!("CARGO_MANIFEST_DIR"), "/../../game"), "--"]);
    command
}

fn start(app: AppHandle, map: &str, zone: Option<&str>, token: Option<&str>) -> Result<(), String> {
    if !MAPS.contains(&map) {
        return Err("Ese lugar no existe en el juego.".into());
    }
    let mut running = GAME.lock().map_err(|e| e.to_string())?;
    if let Some(game) = running.as_mut() {
        if matches!(game.child.try_wait(), Ok(None)) {
            return game.send(map, zone, token);
        }
    }
    let mut command = game_command(&app);
    command.args([&format!("--map={map}"), "--app"]);
    if let Some(zone) = zone {
        command.arg(format!("--zone={zone}"));
    }
    // Solo quien sabe esta clave puede darle órdenes al juego.
    let key = format!("{:016x}", RandomState::new().build_hasher().finish());
    command.env("OLIVER_KEY", &key);
    // El pase de tu sesión va por el entorno: los argumentos los ve cualquier programa.
    command.env_remove("OLIVER_TOKEN").stdout(Stdio::piped());
    if let Some(token) = token {
        command.env("OLIVER_TOKEN", token);
    }
    let mut child = command.spawn().map_err(|e| format!("No se pudo abrir el juego ({}): {e}", command.get_program().to_string_lossy()))?;
    let port = Arc::new(Mutex::new(None));
    let found = port.clone();
    if let Some(out) = child.stdout.take() {
        std::thread::spawn(move || {
            for line in BufReader::new(out).split(b'\n').map_while(Result::ok) {
                let line = String::from_utf8_lossy(&line);
                if let Some(number) = line.trim_end().strip_prefix("OLIVER_PORT:") {
                    if let Ok(mut port) = found.lock() {
                        *port = number.parse().ok();
                    }
                }
                show_page(&app, &line);
            }
        });
    }
    *running = Some(Running { child, port, key });
    Ok(())
}

// Lo llama la web cuando entras al campus desde la app.
#[tauri::command]
fn play(app: AppHandle, map: String, zone: Option<String>, token: Option<String>) -> Result<(), String> {
    start(app, &map, zone.as_deref(), token.as_deref())
}

// La web renovó tu sesión: se le pasa el pase nuevo al juego, si está abierto.
#[tauri::command]
fn renew(token: String) -> Result<(), String> {
    let mut running = GAME.lock().map_err(|e| e.to_string())?;
    if let Some(game) = running.as_mut() {
        if matches!(game.child.try_wait(), Ok(None)) {
            return game.send("", None, Some(&token));
        }
    }
    Ok(())
}

// El menú lleva la web al campus, y ella abre el juego con tu sesión.
fn open_campus(app: &AppHandle) {
    show_page(app, "OLIVER_OPEN:/vr/campus");
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![play, renew])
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
            "campus" => open_campus(app),
            "course" => {
                if let Err(e) = start(app.clone(), "course", None, None) {
                    eprintln!("{e}");
                }
            }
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

    #[test]
    fn la_orden_no_admite_separadores_colados() {
        assert_eq!(order("k", "campus", Some("ia\tx"), None), "k\tcampus\tiax\t\n");
    }
}
