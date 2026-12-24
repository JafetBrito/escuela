# Interfaz: marco de personaje, botones como en la web, diálogo, avisos y los
# paneles (menú, mapa, misiones, ajustes, controles y mods de desarrollador).
extends CanvasLayer

var world: Node3D
var profile: Label
var xp_bar: ProgressBar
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
	# marco de personaje
	var frame_box := PanelContainer.new()
	frame_box.position = Vector2(14, 14)
	frame_box.add_theme_stylebox_override("panel", _style(Color(0, 0, 0, 0.6)))
	add_child(frame_box)
	var col := VBoxContainer.new()
	frame_box.add_child(col)
	profile = _text(18, col)
	xp_bar = ProgressBar.new()
	xp_bar.custom_minimum_size = Vector2(230, 10)
	xp_bar.show_percentage = false
	xp_bar.max_value = 200
	xp_bar.add_theme_stylebox_override("background", _style(Color(1, 1, 1, 0.12), Color.TRANSPARENT, 0, 5))
	xp_bar.add_theme_stylebox_override("fill", _style(Color("#f97316"), Color.TRANSPARENT, 0, 5))
	col.add_child(xp_bar)
	tracker = _text(16)
	tracker.position = Vector2(18, 98)

	# columna de botones redondos, a la derecha (como en la web)
	side = VBoxContainer.new()
	side.anchor_left = 1.0
	side.anchor_right = 1.0
	side.offset_left = -74
	side.offset_top = 14
	side.add_theme_constant_override("separation", 8)
	add_child(side)
	var buttons := [["⚙️", "settings", "Ajustes"], ["👁️", "hide", "Ocultar interfaz (H)"], ["🗺️", "map", "Mapa (M)"],
		["📜", "missions", "Misiones (J)"], ["❔", "help", "Controles"]]
	if dev:
		buttons.append(["🛠️", "mods", "Mods de desarrollador (F1)"])
	for d in buttons:
		var b := _button(d[0], _side_pressed.bind(d[1]), side, 22)
		b.tooltip_text = d[2]
		b.custom_minimum_size = Vector2(52, 52)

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
	prompt.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM, Control.PRESET_MODE_MINSIZE, 80)
	prompt.grow_horizontal = Control.GROW_DIRECTION_BOTH
	prompt.grow_vertical = Control.GROW_DIRECTION_BEGIN
	info = _text(15)
	info.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT, Control.PRESET_MODE_MINSIZE, 14)
	info.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_build_dialog()
	_build_panel()
	Game.changed.connect(_refresh)
	Game.toast.connect(notify)
	_refresh()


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
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(620, 440)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col.add_child(scroll)
	list = VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 8)
	scroll.add_child(list)
	_button("Volver al juego  (Esc)", close, col)


func _refresh() -> void:
	profile.text = "🐱 Oliver  ·  Nivel %d  ·  %d XP" % [Game.level(), Game.save.xp]
	xp_bar.value = int(Game.save.xp) % 200
	var lines: Array[String] = []
	for m in Game.MISSIONS:
		match Game.state(m.id):
			"active":
				lines.append("📜 %s  %d/%d" % [m.title, Game.got(m.id), Game.goal(m)])
			"ready":
				lines.append("✅ %s → %s" % [m.title, m.giver])
	tracker.text = "\n".join(lines.slice(0, 4))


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


func blocking() -> bool:
	return shade.visible


func close() -> void:
	shade.visible = false
	current = ""


func _side_pressed(what: String) -> void:
	if what == "hide":
		_toggle_ui()
	elif current == what:
		close()
	else:
		open(what)


func _toggle_ui() -> void:
	hidden_ui = not hidden_ui
	for node in [tracker, zone_label, prompt, info, profile.get_parent().get_parent()]:
		node.visible = not hidden_ui
	for i in side.get_child_count():
		side.get_child(i).visible = not hidden_ui or i == 1


func _unhandled_input(event: InputEvent) -> void:
	if not (event is InputEventKey and event.pressed and not event.echo):
		return
	var handled := true
	match event.physical_keycode:
		KEY_ESCAPE:
			if shade.visible:
				close()
			elif dialog.visible:
				hush()
			else:
				open("menu")
		KEY_M:
			_side_pressed("map")
		KEY_J:
			_side_pressed("missions")
		KEY_H:
			_toggle_ui()
		KEY_F1:
			if dev:
				_side_pressed("mods")
		_:
			handled = false
	if handled:
		get_viewport().set_input_as_handled()


# ── Paneles ──
func open(what: String) -> void:
	current = what
	for child in list.get_children():
		child.queue_free()
	shade.visible = true
	hush()
	match what:
		"menu":
			_menu()
		"map":
			_map()
		"missions":
			_missions()
		"settings":
			_settings()
		"help":
			_help()
		"mods":
			_mods()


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


func _help() -> void:
	title.text = "❔ Controles"
	_line("WASD / flechas — caminar\nShift — correr\nEspacio — saltar\nC o Ctrl — agacharse\nE — hablar\nArrastrar el ratón — girar la cámara\nRueda — acercar o alejar\n\nM — mapa    J — misiones    H — ocultar interfaz\nF1 — mods    Esc — menú", 20)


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
	prompt.text = "E · hablar con %s" % world.npcs[world.near].info.name if world.near >= 0 and not dialog.visible and not shade.visible else ""
	var p: Vector3 = world.player.position
	info.text = "x %.1f  y %.1f  z %.1f\nvelocidad %.1f  ·  %s%s\nfps %d" % [p.x, p.y, p.z,
		world.player.velocity.length(), "en el suelo" if world.player.is_on_floor() else "en el aire",
		"  ·  agachado" if world.crouched else "", Engine.get_frames_per_second()] if Game.mods.info else ""
