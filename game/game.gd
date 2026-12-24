# Estado global (autoload "Game"): mapa actual, partida guardada, misiones y mods.
extends Node

signal changed
signal toast(text: String)

const MAPS := {
	"campus": ["🎓", "Campus Universitario"],
	"hospital": ["🏥", "Hospital Escuela El Sagrado Corazón"],
	"santuario": ["⛩️", "Santuario de los Caminos"],
	"caverna": ["🕯️", "La Caverna de Platón"],
	"oficinas": ["🏢", "Oficinas Oliver Academy"],
	"plaza": ["⛲", "Plaza de la fuente"],
	"course": ["🐾", "Circuito de pruebas"],
}

# Objetivo de cada misión (uno): talk = hablar con esos · talks = hablar con N
# distintos · zones = visitar esos lugares · explore = descubrir N · course = circuito.
# Se entrega volviendo a quien la dio.
const MISSIONS := [
	{"id": "bienvenida", "giver": "Jafet", "title": "Bienvenido al campus", "xp": 50,
		"text": "Preséntate con Albert Einstein: está al otro lado del camino.", "talk": ["Albert Einstein"]},
	{"id": "entrenamiento", "giver": "Albert Einstein", "title": "Física felina", "xp": 200,
		"text": "Demuestra la gravedad: completa el Circuito de pruebas (Mapa → Circuito).", "course": true},
	{"id": "recado", "giver": "Mercader Korin", "title": "El recado del mercader", "xp": 80,
		"text": "Pásate por el Café del Patio y por la Librería.", "zones": ["Café del Patio", "Librería"]},
	{"id": "explorar", "giver": "Maestro de Misiones", "title": "Gran recorrido", "xp": 120,
		"text": "Descubre 10 lugares del campus.", "explore": 10},
	{"id": "presentaciones", "giver": "Director Académico", "title": "Hacer comunidad", "xp": 100,
		"text": "Habla con 5 personajes distintos.", "talks": 5},
	{"id": "rio", "giver": "Explorador", "title": "La orilla del río", "xp": 80,
		"text": "Encuentra el Río Charles, al sur.", "zones": ["Río Charles"]},
	{"id": "academias", "giver": "Bibliotecaria", "title": "Las tres academias", "xp": 150,
		"text": "Visita las academias de IA, Linux y Filosofía.", "zones": ["Academia de IA", "Academia de Linux", "Academia de Filosofía"]},
]

var map_id := "campus"
var save_path := "user://save.json"
var save := {"xp": 0, "missions": {}, "zones": [], "best": 0.0, "settings": {}}
var mods := {}


func _ready() -> void:
	reset_mods()
	map_id = arg("map", "campus")
	if not MAPS.has(map_id):
		map_id = "campus"
	if arg("selftest", "") != "" or arg("shot", "") != "" or arg("smoke", "") != "":
		save_path = "user://save_test.json"  # fotos y pruebas no tocan tu partida
		return
	if not FileAccess.file_exists(save_path):
		return
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(save_path))
	if parsed is Dictionary:
		save.merge(parsed, true)


# Argumentos tras "--": --clave=valor (para pruebas y para el programa de escritorio).
func arg(key: String, fallback: String) -> String:
	for a in OS.get_cmdline_user_args():
		if a == "--" + key:
			return "1"
		if a.begins_with("--%s=" % key):
			return a.trim_prefix("--%s=" % key)
	return fallback


func write() -> void:
	var f := FileAccess.open(save_path, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(save))
	changed.emit()


func setting(key: String, fallback: Variant) -> Variant:
	return save.settings.get(key, fallback)


func set_setting(key: String, value: Variant) -> void:
	save.settings[key] = value
	write()


func reset_mods() -> void:
	mods = {"fly": false, "noclip": false, "double": false, "info": false, "wire": false,
		"speed": 1.0, "jump": 1.0, "gravity": 1.0, "size": 1.0, "time": 1.0, "sun": -38.0}
	Engine.time_scale = 1.0
	changed.emit()


func goto(id: String) -> void:
	map_id = id
	get_tree().reload_current_scene.call_deferred()


# ── Experiencia y misiones ──
func level() -> int:
	return 1 + int(save.xp) / 200


func add_xp(amount: int) -> void:
	var before := level()
	save.xp = int(save.xp) + amount
	if level() > before:
		toast.emit("⭐ ¡Nivel %d!" % level())


func state(id: String) -> String:
	return save.missions.get(id, {}).get("state", "")


func goal(m: Dictionary) -> int:
	if m.has("talk"):
		return m.talk.size()
	if m.has("zones"):
		return m.zones.size()
	return int(m.get("talks", m.get("explore", 1)))


func got(id: String) -> int:
	return save.missions.get(id, {}).get("got", []).size()


# kind: "talk" (con quién), "zone" (dónde) o "course".
func event(kind: String, what: String) -> void:
	for m in MISSIONS:
		if state(m.id) != "active":
			continue
		var counts: bool = (kind == "talk" and (m.has("talks") or what in m.get("talk", []))) \
			or (kind == "zone" and (m.has("explore") or what in m.get("zones", []))) \
			or (kind == "course" and m.has("course"))
		if not counts:
			continue
		var list: Array = save.missions[m.id].got
		if what in list:
			continue
		list.append(what)
		if list.size() >= goal(m):
			save.missions[m.id].state = "ready"
			toast.emit("✅ %s: vuelve con %s" % [m.title, m.giver])
		else:
			toast.emit("📜 %s: %d/%d" % [m.title, list.size(), goal(m)])
	write()


func discover(zone: String) -> void:
	if not zone in save.zones:
		save.zones.append(zone)
		add_xp(10)
		toast.emit("📍 Descubriste %s  (+10 XP)" % zone)
	event("zone", zone)


# Al hablar: entrega lo terminado y ofrece lo nuevo. "" = solo charla.
func talk(npc: String) -> String:
	event("talk", npc)
	for m in MISSIONS:
		if m.giver != npc:
			continue
		match state(m.id):
			"ready":
				save.missions[m.id].state = "done"
				add_xp(m.xp)
				write()
				return "¡Muy bien hecho! Completaste «%s».  +%d XP" % [m.title, m.xp]
			"":
				save.missions[m.id] = {"state": "active", "got": []}
				write()
				toast.emit("📜 Nueva misión: %s" % m.title)
				return "Tengo una misión para ti. %s" % m.text
			"active":
				return "¿Cómo vas con «%s»? %s" % [m.title, m.text]
	return ""


# Señal sobre la cabeza del personaje.
func marker(npc: String) -> String:
	var mark := ""
	for m in MISSIONS:
		if m.giver == npc:
			if state(m.id) == "ready":
				return "?"
			if state(m.id) == "":
				mark = "!"
	return mark
