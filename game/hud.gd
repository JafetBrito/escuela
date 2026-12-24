# Interfaz: tarjeta de personaje, botones como en la web, habilidades, diálogo,
# avisos y los paneles básicos. Los demás paneles están en menus.gd.
extends CanvasLayer

var world: Node3D
var card: PanelContainer
var profile: Label
var courses_button: Button
var chat_box: PanelContainer
var chat_log: Label
var chat_state: Label
var chat_input: LineEdit
var hide_button: Button
var hp_bar: ProgressBar
var energy_bar: ProgressBar
var xp_bar: ProgressBar
var hotbar: HBoxContainer
var slots: Array[Button] = []
var pair_button: Button
var stay_button: Button
var mute_button: Button
var tracker: Label
var zone_label: Label
var prompt: Label
var toasts: VBoxContainer
var info: Label
var timer: Label
var dialog: PanelContainer
var speaker: Label
var speech: Label
var side: VBoxContainer
var shade: ColorRect
var title: Label
var list: VBoxContainer
var scroll: ScrollContainer
var current := ""
var hidden_ui := false
var bookmark := Vector3.INF
# ponytail: los mods salen en compilaciones de depuración; un instalador
# "release" los oculta solo.
var dev := OS.is_debug_build()


func _style(bg: Color, border := Color(1, 1, 1, 0.12), pad := 14, round_px := 14) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(2)
	s.set_corner_radius_all(round_px)
	s.set_content_margin_all(pad)
	return s


func _text(size := 18, parent: Node = self) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	l.add_theme_constant_override("outline_size", 6)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(l)
	return l


func _button(text: String, action: Callable, parent: Node, size := 18) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE  # que Espacio siga siendo saltar
	b.add_theme_font_size_override("font_size", size)
	b.add_theme_stylebox_override("normal", _style(Color(0.09, 0.13, 0.22, 0.95), Color(1, 1, 1, 0.1), 10, 10))
	b.add_theme_stylebox_override("hover", _style(Color(0.16, 0.22, 0.35, 1.0), Color("#f97316"), 10, 10))
	b.add_theme_stylebox_override("pressed", _style(Color(0.25, 0.16, 0.08, 1.0), Color("#f97316"), 10, 10))
	b.pressed.connect(action)
	parent.add_child(b)
	return b


func _ready() -> void:
	# tarjeta del personaje (se pulsa para abrir la ficha, como en la web)
	card = PanelContainer.new()
	card.position = Vector2(14, 14)
	card.add_theme_stylebox_override("panel", _style(Color(0, 0, 0, 0.62)))
	card.gui_input.connect(func(e):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			open("character"))
	add_child(card)
	var col := VBoxContainer.new()
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	card.add_child(col)
	profile = _text(17, col)
	hp_bar = _bar(Color("#22c55e"), col)
	energy_bar = _bar(Color("#3b82f6"), col)
	xp_bar = _bar(Color("#f97316"), col)
	xp_bar.max_value = Game.XP_PER_LEVEL
	courses_button = _button("📚  Ver cursos  (L)", open.bind("academy"), self, 20)
	courses_button.position = Vector2(14, 140)
	courses_button.custom_minimum_size = Vector2(276, 48)
	tracker = _text(16)
	tracker.position = Vector2(18, 200)

	# columna de botones, a la derecha (como en la web)
	side = VBoxContainer.new()
	side.anchor_left = 1.0
	side.anchor_right = 1.0
	side.offset_left = -170
	side.offset_top = 10
	side.add_theme_constant_override("separation", 5)
	add_child(side)
	var buttons := [["👤", "account", "Mi cuenta", ""], ["🗺️", "map", "Mapa", "M"], ["📜", "missions", "Misiones", "J"],
		["🏫", "academy", "Escuelas", "L"], ["🎒", "bags", "Mochila", "B"], ["🛒", "shop", "Tienda", "K"], ["🐾", "mascot", "Mascota", ""],
		["🎁", "daily", "Premio diario", "G"], ["⚔️", "arena", "Arena", ""], ["⚙️", "settings", "Ajustes", ""], ["🔊", "mute", "Voz", ""],
		["👁️", "hide", "Ocultar", "H"]]
	if dev:
		buttons.append(["🛠️", "mods", "Mods", "F1"])
	for d in buttons:
		var b := _button("%s  %s" % [d[0], d[2]], _side_pressed.bind(d[1]), side, 15)
		b.tooltip_text = d[2] if d[3] == "" else "%s (%s)" % [d[2], d[3]]
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.custom_minimum_size = Vector2(156, 40)
		if d[1] == "mute":
			mute_button = b
		elif d[1] == "hide":
			hide_button = b

	# habilidades, cambio de personaje y "quédate / sígueme"
	hotbar = HBoxContainer.new()
	hotbar.add_theme_constant_override("separation", 8)
	hotbar.anchor_left = 0.5
	hotbar.anchor_right = 0.5
	hotbar.anchor_top = 1.0
	hotbar.anchor_bottom = 1.0
	hotbar.offset_bottom = -14
	hotbar.grow_horizontal = Control.GROW_DIRECTION_BOTH
	hotbar.grow_vertical = Control.GROW_DIRECTION_BEGIN
	add_child(hotbar)
	for i in 4:
		var b := _button("", func(): world.cast(i), hotbar, 20)
		b.custom_minimum_size = Vector2(64, 60)
		slots.append(b)
	pair_button = _button("", func(): world.switch_character(), hotbar, 17)
	stay_button = _button("", func(): world.toggle_stay(), hotbar, 17)

	zone_label = _text(30)
	zone_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP, Control.PRESET_MODE_MINSIZE, 70)
	zone_label.grow_horizontal = Control.GROW_DIRECTION_BOTH
	timer = _text(28)
	timer.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP, Control.PRESET_MODE_MINSIZE, 24)
	timer.grow_horizontal = Control.GROW_DIRECTION_BOTH
	toasts = VBoxContainer.new()
	toasts.anchor_left = 0.5
	toasts.anchor_right = 0.5
	toasts.offset_top = 120
	toasts.grow_horizontal = Control.GROW_DIRECTION_BOTH
	add_child(toasts)
	prompt = _text(24)
	prompt.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM, Control.PRESET_MODE_MINSIZE, 92)
	prompt.grow_horizontal = Control.GROW_DIRECTION_BOTH
	prompt.grow_vertical = Control.GROW_DIRECTION_BEGIN
	info = _text(15)
	info.set_anchors_and_offsets_preset(Control.PRESET_CENTER_LEFT, Control.PRESET_MODE_MINSIZE, 14)  # abajo va el chat
	_build_chat()
	_build_dialog()
	_build_panel()
	Game.changed.connect(_refresh)
	Game.toast.connect(notify)
	_refresh()


func _bar(color: Color, parent: Node) -> ProgressBar:
	var bar := ProgressBar.new()
	bar.custom_minimum_size = Vector2(250, 9)
	bar.show_percentage = false
	bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar.add_theme_stylebox_override("background", _style(Color(1, 1, 1, 0.12), Color.TRANSPARENT, 0, 5))
	bar.add_theme_stylebox_override("fill", _style(color, Color.TRANSPARENT, 0, 5))
	parent.add_child(bar)
	return bar


func _build_dialog() -> void:
	dialog = PanelContainer.new()
	dialog.add_theme_stylebox_override("panel", _style(Color(0.06, 0.09, 0.16, 0.95), Color("#f97316"), 20))
	dialog.anchor_left = 0.18
	dialog.anchor_right = 0.82
	dialog.anchor_top = 1.0
	dialog.anchor_bottom = 1.0
	dialog.offset_bottom = -30
	dialog.grow_vertical = Control.GROW_DIRECTION_BEGIN
	var col := VBoxContainer.new()
	dialog.add_child(col)
	speaker = _text(24, col)
	speech = _text(20, col)
	speech.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_text(14, col).text = "E: seguir   ·   Esc: cerrar"
	dialog.visible = false
	add_child(dialog)


func _build_panel() -> void:
	shade = ColorRect.new()
	shade.color = Color(0, 0, 0, 0.55)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.visible = false
	add_child(shade)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.add_child(center)
	var box := PanelContainer.new()
	box.add_theme_stylebox_override("panel", _style(Color(0.06, 0.09, 0.16, 0.98), Color("#f97316"), 22, 18))
	center.add_child(box)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 12)
	box.add_child(col)
	title = _text(28, col)
	scroll = ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(620, 440)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col.add_child(scroll)
	list = VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 8)
	scroll.add_child(list)
	_button("Volver al juego  (Esc)", close, col)


func _refresh() -> void:
	var cls: Dictionary = Game.data.classes[Game.save["class"]] if Game.who == "jafet" else Game.oliver_class()
	profile.text = "%s %s  ·  Nivel %d\n%s  ·  %s" % [cls.icon, Game.hero_name(), Game.level(), cls.name, Game.money(Game.save.coins)]
	xp_bar.value = int(Game.save.xp) % Game.XP_PER_LEVEL
	var lines: Array[String] = []
	for m in Game.MISSIONS:
		match Game.state(m.id):
			"active":
				lines.append("📜 %s  %d/%d" % [m.title, Game.got(m.id), Game.goal(m)])
			"ready":
				lines.append("✅ %s → %s" % [m.title, m.giver])
	tracker.text = "\n".join(lines.slice(0, 4))
	var list_of := Game.skills()
	for i in 4:
		slots[i].visible = i < list_of.size()
		if slots[i].visible:
			var skill: Dictionary = Game.data.skills[list_of[i]]
			slots[i].tooltip_text = "%s (%d) — %d de energía" % [skill.name, i + 1, skill.cost]
	pair_button.text = ("🐱 Ser Oliver" if Game.who == "jafet" else "🧑 Ser " + Game.save.name) + "  [Tab]"
	stay_button.text = ("🚶 Que me siga" if Game.stay else "✋ Que espere") + "  [Q]"


func notify(text: String) -> void:
	var l := _text(22, toasts)
	l.text = text
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var t := l.create_tween()
	t.tween_interval(2.6)
	t.tween_property(l, "modulate:a", 0.0, 0.6)
	t.tween_callback(l.queue_free)


func say(who: String, color: Color, text: String) -> void:
	speaker.text = who
	speaker.modulate = color.lightened(0.4)
	speech.text = text
	dialog.visible = true


func hush() -> void:
	dialog.visible = false
	world.talking = -1


# Con un panel abierto o escribiendo en el chat, el personaje no se mueve.
func blocking() -> bool:
	return shade.visible or chat_input.has_focus()


# ── Chat y quién está ──
func _build_chat() -> void:
	chat_box = PanelContainer.new()
	chat_box.add_theme_stylebox_override("panel", _style(Color(0, 0, 0, 0.55)))
	chat_box.anchor_top = 1.0
	chat_box.anchor_bottom = 1.0
	chat_box.offset_left = 14
	chat_box.offset_bottom = -14
	chat_box.grow_vertical = Control.GROW_DIRECTION_BEGIN
	add_child(chat_box)
	var col := VBoxContainer.new()
	chat_box.add_child(col)
	chat_state = _text(14, col)
	chat_log = _text(14, col)
	chat_log.custom_minimum_size.x = 330
	chat_log.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_log.max_lines_visible = 12
	chat_input = LineEdit.new()
	chat_input.placeholder_text = "Enter para escribir"
	chat_input.max_length = 300
	chat_input.text_submitted.connect(func(t):
		Online.say(t)
		chat_input.clear()
		chat_input.release_focus())
	chat_input.gui_input.connect(func(e):
		if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
			chat_input.release_focus()
			chat_input.accept_event())
	col.add_child(chat_input)
	Online.changed.connect(_refresh_chat)
	_refresh_chat()


func _refresh_chat() -> void:
	chat_box.visible = Online.wanted() and not hidden_ui
	chat_state.text = "🟢 En línea · %d contigo aquí" % Online.players.size() if Online.live() else "⚪ Conectando…"
	chat_log.text = "\n".join(Online.messages.slice(-6).map(func(m): return "%s: %s" % ["Tú" if m.mine else m.name, m.text]))


func close() -> void:
	shade.visible = false
	current = ""


func _side_pressed(what: String) -> void:
	if what == "hide":
		_toggle_ui()
	elif what == "mute":
		world.muted = not world.muted
		mute_button.text = "🔇  Sin voz" if world.muted else "🔊  Voz"
		if world.muted and DisplayServer.has_feature(DisplayServer.FEATURE_TEXT_TO_SPEECH):
			DisplayServer.tts_stop()
	elif current == what:
		close()
	else:
		open(what)


func _toggle_ui() -> void:
	hidden_ui = not hidden_ui
	for node in [tracker, zone_label, prompt, info, card, courses_button, hotbar]:
		node.visible = not hidden_ui
	_refresh_chat()
	for i in side.get_child_count():
		side.get_child(i).visible = not hidden_ui or side.get_child(i) == hide_button


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		chat_input.release_focus()
	if not (event is InputEventKey and event.pressed and not event.echo):
		return
	var keys := {KEY_M: "map", KEY_J: "missions", KEY_B: "bags", KEY_P: "character",
		KEY_G: "daily", KEY_K: "shop", KEY_L: "academy"}
	if dev:
		keys[KEY_F1] = "mods"
	var code: Key = event.physical_keycode
	if code == KEY_ESCAPE:
		if shade.visible:
			close()
		elif dialog.visible:
			hush()
		else:
			open("menu")
	elif code in [KEY_ENTER, KEY_KP_ENTER] and chat_box.visible and not shade.visible:
		chat_input.grab_focus()
	elif code == KEY_H:
		_toggle_ui()
	elif keys.has(code):
		_side_pressed(keys[code])
	else:
		return
	get_viewport().set_input_as_handled()


# ── Paneles ──  (cada panel es una función "_nombre")
func open(what: String) -> void:
	current = what
	for child in list.get_children():
		child.queue_free()
	shade.visible = true
	hush()
	# las clases se leen mejor en grande
	scroll.custom_minimum_size = Vector2(900, 500) if what in ["lesson", "academy", "school", "course"] else Vector2(620, 440)
	scroll.scroll_vertical = 0
	call("_" + what)


func _line(text: String, size := 18, color := Color.WHITE) -> Label:
	var l := _text(size, list)
	l.text = text
	l.modulate = color
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


func _check(text: String, on: bool, action: Callable) -> void:
	var c := CheckButton.new()
	c.text = text
	c.button_pressed = on
	c.focus_mode = Control.FOCUS_NONE
	c.toggled.connect(action)
	list.add_child(c)


func _slider(text: String, low: float, high: float, step: float, value: float, action: Callable) -> void:
	var row := HBoxContainer.new()
	list.add_child(row)
	var l := _text(17, row)
	l.text = "%s: %s" % [text, snappedf(value, step)]
	l.custom_minimum_size.x = 250
	var s := HSlider.new()
	s.min_value = low
	s.max_value = high
	s.step = step
	s.value = value
	s.focus_mode = Control.FOCUS_NONE
	s.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	s.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	s.value_changed.connect(func(v):
		l.text = "%s: %s" % [text, snappedf(v, step)]
		action.call(v))
	row.add_child(s)


func _menu() -> void:
	title.text = "Oliver Academy"
	_button("▶  Continuar", close, list)
	_button("🗺️  Mapa: viajar a otro lugar", open.bind("map"), list)
	_button("📜  Misiones", open.bind("missions"), list)
	_button("👤  Cuenta de la web", open.bind("account"), list)
	_button("🧑  Personaje", open.bind("character"), list)
	_button("🎒  Mochila", open.bind("bags"), list)
	_button("🐾  Mascota", open.bind("mascot"), list)
	_button("🛒  Tienda", open.bind("shop"), list)
	_button("🎁  Recompensa diaria", open.bind("daily"), list)
	_button("🏆  Logros", open.bind("achievements"), list)
	_button("🏫  Escuelas y cursos", open.bind("academy"), list)
	_button("⚙️  Ajustes", open.bind("settings"), list)
	_button("❔  Controles", open.bind("help"), list)
	if dev:
		_button("🛠️  Mods de desarrollador", open.bind("mods"), list)
	_button("🚪  Salir del juego", func(): get_tree().quit(), list)


func _map() -> void:
	title.text = "🗺️ ¿A dónde vamos?"
	for id in Game.MAPS:
		var d: Array = Game.MAPS[id]
		var mark := "   ← estás aquí" if id == Game.map_id else ""
		_button("%s  %s%s" % [d[0], d[1], mark], _travel.bind(id), list, 20)


func _travel(id: String) -> void:
	close()
	notify("Viajando…")
	Game.goto(id)


func _missions() -> void:
	title.text = "📜 Misiones"
	for m in Game.MISSIONS:
		var st := Game.state(m.id)
		var head: String = {"": "❗ Disponible con %s" % m.giver, "active": "📜 En curso  %d/%d" % [Game.got(m.id), Game.goal(m)],
			"ready": "✅ Entrégala a %s" % m.giver, "done": "🏆 Completada"}[st]
		_line("%s  ·  +%d XP" % [m.title, m.xp], 20, Color("#fdba74"))
		_line("%s\n%s" % [m.text if st != "" else "Habla con el personaje para conocerla.", head], 16, Color(1, 1, 1, 0.75 if st != "done" else 0.45))


func _settings() -> void:
	title.text = "⚙️ Ajustes"
	_slider("Sensibilidad del ratón", 0.3, 3.0, 0.1, Game.setting("sensitivity", 1.0), func(v): Game.set_setting("sensitivity", v))
	_slider("Campo de visión", 50, 100, 1, Game.setting("fov", 65.0), func(v):
		Game.set_setting("fov", v)
		world.cam.fov = v)
	var mode := DisplayServer.window_get_mode()
	_check("Pantalla completa", mode == DisplayServer.WINDOW_MODE_FULLSCREEN, func(on):
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if on else DisplayServer.WINDOW_MODE_WINDOWED))
	_check("Ciclo de día y noche (según tu reloj)", Game.setting("daycycle", false), func(v): Game.set_setting("daycycle", v))
	_check("Jugar en línea (los demás ven tu nombre, tu avatar y dónde estás)", Game.setting("online", true), func(v):
		Game.set_setting("online", v)
		_refresh_chat())


func _help() -> void:
	title.text = "❔ Controles"
	_line("WASD / flechas — caminar\nShift — correr\nEspacio — saltar\nC o Ctrl — agacharse\nE — hablar o retar a un bug\nTab — cambiar entre tú y Oliver\nQ — que el otro espere o te siga\n1 a 4 — habilidades    F — linterna\nArrastrar el ratón — girar la cámara\nRueda — acercar o alejar\n\nM — mapa    J — misiones    B — mochila\nP — personaje    K — tienda    G — recompensa diaria\nL — escuelas    H — ocultar interfaz\nEnter — escribir en el chat (con sesión)\nF1 — mods    Esc — menú", 20)


func _mod(key: String, value: Variant) -> void:
	Game.mods[key] = value
	Engine.time_scale = Game.mods.time
	world.sun_light.rotation_degrees.x = Game.mods.sun
	get_viewport().debug_draw = Viewport.DEBUG_DRAW_WIREFRAME if Game.mods.wire else Viewport.DEBUG_DRAW_DISABLED


func _mods() -> void:
	title.text = "🛠️ Mods de desarrollador"
	_line("Movimiento", 20, Color("#fdba74"))
	_check("Volar (Espacio sube, C baja)", Game.mods.fly, func(v): _mod("fly", v))
	_check("Atravesar paredes", Game.mods.noclip, func(v): _mod("noclip", v))
	_check("Doble salto", Game.mods.double, func(v): _mod("double", v))
	_slider("Velocidad ×", 0.25, 8.0, 0.25, Game.mods.speed, func(v): _mod("speed", v))
	_slider("Altura de salto ×", 0.5, 10.0, 0.5, Game.mods.jump, func(v): _mod("jump", v))
	_slider("Gravedad ×", 0.1, 2.0, 0.1, Game.mods.gravity, func(v): _mod("gravity", v))
	_slider("Tamaño de Oliver ×", 0.25, 6.0, 0.25, Game.mods.size, func(v): _mod("size", v))
	_line("Mundo", 20, Color("#fdba74"))
	_slider("Velocidad del tiempo ×", 0.1, 3.0, 0.1, Game.mods.time, func(v): _mod("time", v))
	_slider("Altura del sol", -90, -2, 1, Game.mods.sun, func(v): _mod("sun", v))
	_check("Ver mallas (wireframe)", Game.mods.wire, func(v): _mod("wire", v))
	_check("Datos en pantalla (posición, fps)", Game.mods.info, func(v): _mod("info", v))
	_line("Posición", 20, Color("#fdba74"))
	_button("📌 Guardar este punto", func():
		bookmark = world.player.position
		notify("Punto guardado"), list)
	_button("↩️ Volver al punto guardado", func():
		if bookmark != Vector3.INF:
			world.teleport(bookmark)
			close(), list)
	_button("🏁 Volver al inicio del mapa", func():
		world.teleport(world.spawn)
		close(), list)
	_line("Inventario", 20, Color("#fdba74"))
	_button("🪙 +1🥇 de oro", func():
		Game.save.coins = int(Game.save.coins) + 10000
		Game.write(), list)
	_button("🎒 Dame todos los objetos", func():
		for id in Game.data["items"]:
			if not Game.owns(id):
				Game.save["items"][id] = 1
		Game.write()
		notify("Mochila llena"), list)
	_line("Misiones", 20, Color("#fdba74"))
	_button("✅ Completar las misiones activas", func():
		for m in Game.MISSIONS:
			if Game.state(m.id) == "active":
				Game.save.missions[m.id].state = "ready"
		Game.write()
		notify("Listas para entregar"), list)
	_button("🗑️ Borrar misiones, XP y lugares", func():
		Game.save.missions = {}
		Game.save.zones = []
		Game.save.xp = 0
		Game.save.coins = 0
		Game.write()
		notify("Progreso borrado"), list)
	_button("♻️ Restablecer mods", func():
		Game.reset_mods()
		_mod("speed", 1.0)
		open("mods"), list)
	if not world.npcs.is_empty() or not world.zones.is_empty():
		_line("Teletransporte", 20, Color("#fdba74"))
		for npc in world.npcs:
			_button("👤 " + npc.info.name, func():
				world.teleport(npc.at + Vector3(0, 0.5, 2.0))
				close(), list, 16)
		for z in world.zones:
			_button("📍 " + z.name, func():
				world.teleport(Vector3(z.x, z.y + (25.0 if Game.mods.fly else 2.0), z.z))
				close(), list, 16)


func _process(_delta: float) -> void:
	if world.player == null:
		return
	zone_label.text = world.here
	var hint := ""
	if world.near >= 0:
		hint = "E · hablar con %s" % world.npcs[world.near].info.name
	elif world.near_mob >= 0:
		hint = "E · retar al %s" % world.mobs[world.near_mob].name
	prompt.text = hint if not dialog.visible and not shade.visible else ""
	hotbar.visible = not hidden_ui and not dialog.visible and not shade.visible
	hp_bar.max_value = Game.max_hp()
	hp_bar.value = Game.hp
	energy_bar.value = Game.energy
	var skills := Game.skills()
	for i in skills.size():
		var cd: float = world.cooldowns.get(skills[i], 0.0)
		var skill: Dictionary = Game.data.skills[skills[i]]
		slots[i].text = "%s\n%s" % [skill.icon, "%.0f s" % ceilf(cd) if cd > 0.0 else str(i + 1)]
		slots[i].modulate.a = 0.45 if cd > 0.0 or Game.energy < skill.cost else 1.0
	var p: Vector3 = world.player.position
	info.text = "x %.1f  y %.1f  z %.1f\nvelocidad %.1f  ·  %s%s\nfps %d" % [p.x, p.y, p.z,
		world.player.velocity.length(), "en el suelo" if world.player.is_on_floor() else "en el aire",
		"  ·  agachado" if world.crouched else "", Engine.get_frames_per_second()] if Game.mods.info else ""
