# Estado global (autoload "Game"): mapa actual, partida guardada, misiones y mods.
extends Node

signal changed
signal toast(text: String)

const MAPS := {
	"campus": ["🎓", "Campus Universitario"],
	"salon": ["🧑‍🏫", "Salón de Clases"],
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

# Lo que ya traes en la mochila el primer día.
const STARTER := ["gorra_estudiante", "chaqueta_campus", "guantes_basicos", "tenis_campus",
	"garra_juguete", "gorro_tejido", "collar_cascabel", "mochila_mini"]

const XP_PER_LEVEL := 500
# La web manda códigos (sus textos se traducen solos).
const ZONE_CODES := {"ia": "Academia de IA", "filosofia": "Academia de Filosofía"}

var map_id := "campus"
var save_path := "user://save.json"
var save := {"xp": 0, "coins": 0, "missions": {}, "zones": [], "best": 0.0, "settings": {},
	"name": "Alumno", "avatar": "hombre", "class": "programmer", "mascot": 8, "skin": "default",
	"items": {}, "equipped": [], "daily": {"last": "", "streak": 0}, "kills": 0, "wins": 0, "loot": {}, "courses": {}, "mascots": [], "web": {}, "pending": {}}
var mods := {}
var data := {}  # datos de la web (game/assets/web.json)
var who := "jafet"  # a quién controlas: "jafet" o "oliver"
var stay := false  # el que no controlas, ¿se queda quieto?
var pending_zone := ""  # edificio al que ir cuando cargue el campus
var hp := 100.0
var energy := 100.0


func _ready() -> void:
	reset_mods()
	var web = JSON.parse_string(FileAccess.get_file_as_string("res://assets/web.json"))
	if web is Dictionary:
		data = web
	else:
		OS.alert("Faltan los datos de la web. Genéralos desde la raíz del proyecto con:\nnode game/tools/export-web.mjs", "Oliver Academy")
	for id in STARTER:
		save["items"][id] = 1
	map_id = arg("map", "campus")
	if not MAPS.has(map_id):
		map_id = "campus"
	pending_zone = ZONE_CODES.get(arg("zone", ""), "")
	var key := OS.get_environment("OLIVER_KEY")
	OS.unset_environment("OLIVER_KEY")
	if arg("app", "") != "" and key != "":
		listen_app(key)
	if testing():
		save_path = "user://save_test.json"  # fotos y pruebas no tocan tu partida
		return
	if not FileAccess.file_exists(save_path):
		return
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(save_path))
	if parsed is Dictionary:
		save.merge(parsed, true)


func testing() -> bool:
	return arg("selftest", "") != "" or arg("shot", "") != "" or arg("smoke", "") != ""


var last_web := ""


# Abre una página de la web: en la ventana de la app de escritorio si el juego
# salió de ahí; si se abrió suelto, en el navegador.
func open_web(path: String) -> void:
	last_web = path
	if testing():
		return
	Account.studied = true
	if arg("app", "") != "":
		print("OLIVER_OPEN:" + path)
		get_window().mode = Window.MODE_MINIMIZED
	else:
		OS.shell_open(str(data.site) + path)


func lesson_path(course_id: String, module_id: Variant) -> String:
	return "/learn/%s/clase/%s" % [course_id, _id_text(module_id)]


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
	return mini(99, 1 + int(save.xp) / XP_PER_LEVEL)  # como en la web


# El dinero de la web: 100 cobre = 1 plata, 100 plata = 1 oro.
func money(amount: Variant) -> String:
	var n := maxi(0, int(amount))
	var parts: Array[String] = []
	if n >= 10000:
		parts.append("%d🥇" % (n / 10000))
	if n >= 100:
		parts.append("%d🥈" % (n % 10000 / 100))
	parts.append("%d🥉" % (n % 100))
	return " ".join(parts)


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
				save.coins = int(save.coins) + m.xp * 10
				write()
				return "¡Muy bien hecho! Completaste «%s».  +%d XP  +%s" % [m.title, m.xp, money(m.xp * 10)]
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


# ── Tienda, mochila y equipo ──
func item_info(id: String) -> Dictionary:
	return data["items"].get(id, save.loot.get(id, {"name": id, "icon": "❔", "rarity": "common", "description": "", "kind": "loot"}))


func owns(id: String) -> bool:
	return save["items"].has(id)


func give(id: String, amount := 1) -> void:
	save["items"][id] = int(save["items"].get(id, 0)) + amount
	write()


func buy(id: String) -> bool:
	var item: Dictionary = data["items"][id]
	if owns(id) or int(save.coins) < int(item.price):
		return false
	save.coins = int(save.coins) - int(item.price)
	give(id)
	return true


# "" si se puede equipar; si no, por qué.
func why_not(id: String) -> String:
	var item: Dictionary = data["items"][id]
	if item.get("class") != null and item["class"] != save["class"]:
		return "Requiere la clase %s" % data.classes[item["class"]].name
	if level() < int(item.get("level", 1)):
		return "Requiere nivel %d" % int(item.level)
	return ""


# Poner o quitar. En cada ranura de cada personaje cabe una cosa.
func equip(id: String) -> void:
	if id in save.equipped:
		save.equipped.erase(id)
	elif why_not(id) == "":
		var item: Dictionary = data["items"][id]
		if item.has("slot"):
			for other in save.equipped.duplicate():
				var o: Dictionary = data["items"][other]
				if o.get("slot") == item.slot and o.get("owner") == item.owner:
					save.equipped.erase(other)
		save.equipped.append(id)
	write()


func mascot() -> Dictionary:
	for m in data.mascots:
		if int(m.id) == int(save.mascot):
			return m
	return data.mascots[0]


func mascot_unlocked(m: Dictionary) -> bool:
	if not m.sold or save.mascots.any(func(i): return int(i) == int(m.id)):
		return true
	for id in save["items"]:
		if int(data["items"].get(id, {}).get("mascot", -1)) == int(m.id):
			return true
	return false


func avatar() -> Dictionary:
	for a in data.avatars:
		if a.id == save.avatar:
			return a
	return data.avatars[0]


# ── Clases y habilidades ──
func oliver_class() -> Dictionary:
	for c in data.oliverClasses.values():
		if c.pairedWith == save["class"]:
			return c
	return data.oliverClasses["bug_hunter"]


func skills() -> Array:
	var list: Array = data.classes[save["class"]].skills if who == "jafet" else oliver_class().skills
	return list.filter(func(id): return data.skills.has(id)).slice(0, 4)


func max_hp() -> float:
	return 100.0 + 5.0 * (level() - 1)


# En desarrollo se lee de ../public; el instalador lleva copias en assets/public.
static func file(path: String) -> String:
	var packed := path.replace("res://../public/", "res://assets/public/")
	return packed if FileAccess.file_exists(packed) else path


func hero_name() -> String:
	return save.name if who == "jafet" else "Oliver"


# ── Cursos ──
func lessons_done(id: String) -> Array:
	return save.courses.get(id, [])


# Devuelve true la primera vez que se completa esa clase.
func complete_lesson(id: String, index: int, total: int) -> bool:
	var done := lessons_done(id).duplicate()
	if done.any(func(n): return int(n) == index):
		return false
	done.append(index)
	save.courses[id] = done
	save.coins = int(save.coins) + 50
	add_xp(20)
	toast.emit("📘 Clase completada  +20 XP  +50🥉")
	_queue_for_web(id, index)
	if done.size() >= total:
		save.coins = int(save.coins) + 500
		toast.emit("🎓 ¡Curso completado!  +5🥈")
	write()
	return true


# Apunta la clase para guardarla en tu cuenta de la web. Las del Salón no son
# cursos de la web.
func _queue_for_web(id: String, index: int) -> void:
	var path := "res://assets/courses/%s.json" % id
	if not FileAccess.file_exists(path):
		return
	var module := _id_text(JSON.parse_string(FileAccess.get_file_as_string(path))[index].id)
	var list: Array = save.pending.get(id, [])
	if not module in list:
		list.append(module)
	save.pending[id] = list
	Account.push_lessons.call_deferred()


# ── Recompensa diaria (como en la web: 7 días, la racha se rompe si faltas uno) ──
func _day(offset_days := 0) -> String:
	var local := Time.get_unix_time_from_datetime_dict(Time.get_datetime_dict_from_system())
	return Time.get_date_string_from_unix_time(int(local) + offset_days * 86400)


func daily_ready() -> bool:
	return save.daily.last != _day()


func next_streak() -> int:
	return int(save.daily.streak) + 1 if save.daily.last == _day(-1) else 1


func claim_daily() -> Dictionary:
	if not daily_ready():
		return {}
	var streak := next_streak()
	var reward: Dictionary = data.daily[(streak - 1) % data.daily.size()]
	save.daily = {"last": _day(), "streak": streak}
	save.coins = int(save.coins) + int(reward.coins)
	add_xp(int(reward.xp))
	write()
	return reward


# ── Logros (se calculan de tu partida) ──
func achievements() -> Array:
	var done: int = save.missions.values().filter(func(m): return m.state == "done").size()
	var lessons := 0
	var finished := 0
	for c in data.courses:
		var n := lessons_done(c.id).size()
		lessons += n
		finished += 1 if n >= c.lessons else 0
	return [
		["📘", "Primera clase", "Completa una clase.", lessons >= 1],
		["📚", "Estudioso", "Completa 25 clases.", lessons >= 25],
		["🎓", "Graduado", "Termina un curso entero.", finished >= 1],
		["💬", "Primeras palabras", "Completa tu primera misión.", done >= 1],
		["🧙", "Héroe del campus", "Completa todas las misiones.", done >= MISSIONS.size()],
		["📍", "Explorador", "Descubre 15 lugares.", save.zones.size() >= 15],
		["🗺️", "Cartógrafo", "Descubre 40 lugares.", save.zones.size() >= 40],
		["🐾", "Patas ágiles", "Completa el circuito.", float(save.best) > 0.0],
		["⚡", "Relámpago", "Completa el circuito en menos de 45 s.", float(save.best) > 0.0 and float(save.best) < 45.0],
		["🐛", "Cazabugs", "Vence 5 bugs de código.", int(save.kills) >= 5],
		["⚔️", "Duelista", "Gana 3 duelos en la arena.", int(save.wins) >= 3],
		["🛒", "De compras", "Compra algo en la tienda.", save["items"].keys().any(func(i): return data["items"].get(i, {}).has("price"))],
		["🔥", "Constante", "Racha de 7 días en la recompensa diaria.", int(save.daily.streak) >= 7],
		["⭐", "Veterano", "Llega al nivel 10.", level() >= 10],
	]


# ── Progreso de la web ──
func _map_of(value: Variant) -> Dictionary:
	return value if value is Dictionary else {}


func _list_of(value: Variant) -> Array:
	return value if value is Array else []


# "3.0" y 3 son el mismo id (JSON trae los números con decimales).
func _id_text(value: Variant) -> String:
	return str(int(value)) if value is float or value is int else str(value)


func _item_key(ref: Variant) -> String:
	var text := _id_text(ref)
	return data.entries.get(text, text)


# Primera vez con una cuenta: te quedas con lo mayor entre la web y el juego.
# Después: se suma lo que hayas ganado (o gastado) en la web desde la última vez,
# sin perder lo que ganaste jugando.
func import_web(snap: Dictionary, display_name: String, uid: String) -> String:
	var last: Dictionary = save.web
	var first: bool = last.get("uid", "") != uid
	var game := _map_of(snap.get("gameState"))
	var player := _map_of(game.get("player"))

	var nick = player.get("nickname")
	var chosen: String = nick if nick is String and nick != "" else display_name
	if chosen != "":
		save.name = chosen.left(18)
	if data.avatars.any(func(a): return a.id == player.get("avatarId")):
		save.avatar = player.avatarId
	if data.classes.has(str(player.get("class"))):
		save["class"] = str(player["class"])
	var mascot_id = snap.get("selectedMascotId")
	if mascot_id is float and data.mascots.any(func(m): return int(m.id) == int(mascot_id)):
		save.mascot = int(mascot_id)
	if snap.get("selectedSkinId") is String:
		save.skin = snap.selectedSkinId
	save.mascots = _list_of(snap.get("unlockedMascots"))

	var web_xp := int(snap.xp) if snap.get("xp") is float else 0
	var web_coins := int(snap.coins) if snap.get("coins") is float else 50000  # con lo que empieza la web
	if first:
		save.xp = maxi(int(save.xp), web_xp)
		save.coins = maxi(int(save.coins), web_coins)
	else:
		save.xp = int(save.xp) + maxi(0, web_xp - int(last.get("xp", 0)))
		save.coins = maxi(0, int(save.coins) + web_coins - int(last.get("coins", 0)))

	var bags := _map_of(snap.get("bags"))
	for ref in _list_of(snap.get("purchasedItems")) + _list_of(bags.get("player")) + _list_of(bags.get("oliver")):
		var item := _item_key(ref)
		if data["items"].has(item) and not owns(item):
			save["items"][item] = 1
	for found in _list_of(snap.get("collectionItems")):
		if found is Dictionary and found.has("id"):
			var item := str(found.id)
			if not data["items"].has(item):
				save.loot[item] = {"name": str(found.get("name", item)), "icon": str(found.get("icon", "❔")),
					"rarity": str(found.get("rarity", "common")), "description": str(found.get("description", "")), "kind": "loot"}
			if not owns(item):
				save["items"][item] = 1
	var worn := _map_of(snap.get("equippedItems"))
	for owner in ["player", "oliver"]:
		for ref in _map_of(worn.get(owner)).values():
			var item := _item_key(ref) if ref != null else ""
			if data["items"].has(item):
				if not owns(item):
					save["items"][item] = 1
				if not item in save.equipped:
					equip(item)

	var lessons := 0
	var progress := _map_of(snap.get("progress"))
	for course in data.courses:
		var finished := _list_of(_map_of(progress.get(course.id)).get("moduleProgress")) \
			.filter(func(m): return m is Dictionary and m.get("completed") == true) \
			.map(func(m): return _id_text(m.get("moduleId")))
		if finished.is_empty():
			continue
		var content = JSON.parse_string(FileAccess.get_file_as_string("res://assets/courses/%s.json" % course.id))
		var done := lessons_done(course.id).map(func(n): return int(n))
		for i in _list_of(content).size():
			if _id_text(content[i].id) in finished:
				lessons += 1
				if not i in done:
					done.append(i)
		save.courses[course.id] = done

	var daily := _map_of(snap.get("dailyRewards"))
	var claimed = daily.get("lastClaimDate")
	if claimed is String and claimed > str(save.daily.last):
		save.daily = {"last": claimed, "streak": int(daily.get("streak", 1))}

	save.web = {"uid": uid, "xp": web_xp, "coins": web_coins, "at": Time.get_datetime_string_from_system(false, true)}
	write()
	return "Listo: nivel %d, %s y %d clase(s) completada(s) en la web." % [level(), money(save.coins), lessons]


# ── Órdenes de la app de escritorio ──
# Si vuelves a entrar al campus con el juego abierto, la app lo pide por un puerto
# de este PC, con la clave que ella misma le dio al abrirlo.
var app_inbox: TCPServer
var app_key := ""


func listen_app(key: String) -> void:
	app_inbox = TCPServer.new()
	if app_inbox.listen(0, "127.0.0.1") != OK:
		app_inbox = null
		return
	app_key = key
	print("OLIVER_PORT:%d" % app_inbox.get_local_port())


func _process(_delta: float) -> void:
	if app_inbox != null and app_inbox.is_connection_available():
		_hear(app_inbox.take_connection())


func _hear(peer: StreamPeerTCP) -> void:
	var text := ""
	for i in 120:
		peer.poll()
		if peer.get_available_bytes() > 0:
			text += peer.get_utf8_string(peer.get_available_bytes())
		if "\n" in text or text.length() > 8000:
			break
		await get_tree().process_frame
	peer.disconnect_from_host()
	app_order(text.get_slice("\n", 0))


# "clave<tab>mapa<tab>zona<tab>pase"
func app_order(line: String) -> void:
	var parts := line.split("\t")
	if parts.size() != 4 or app_key == "" or parts[0] != app_key:
		return
	if parts[3] != "":  # pase nuevo: el anterior caduca en una hora
		if not Account.signed_in():
			Account.adopt(parts[3])
		elif Account.renew == "":
			Account.access = parts[3]
	if not MAPS.has(parts[1]):  # solo traía el pase
		return
	if parts[1] != map_id or parts[2] != "":
		pending_zone = ZONE_CODES.get(parts[2], "")
		goto(parts[1])
	var window := get_window()
	if window.mode == Window.MODE_MINIMIZED:
		window.mode = Window.MODE_WINDOWED
	window.grab_focus()
