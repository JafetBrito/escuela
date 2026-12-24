# Los menús de la web dentro del juego: personaje, mochila, mascota, tienda,
# recompensa diaria, logros, academia y duelos.
extends "res://hud.gd"

const Duel := preload("res://duel.gd")
const ORANGE := Color("#fdba74")
const DIM := Color(1, 1, 1, 0.7)

var duel  # duelo en curso (duel.gd)
var clock := 0.0
var clock_label: Label
var shop_tab := "cosmetic"


# Vuelve a pintar el panel actual (tras comprar, equipar, etc.).
func _redraw() -> void:
	open.call_deferred(current)


func _head(text: String) -> void:
	_line(text, 20, ORANGE)


# Fila: texto a la izquierda y botón a la derecha.
func _row(text: String, action_text: String, action: Callable, enabled := true, color := Color.WHITE) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	list.add_child(row)
	var l := _text(16, row)
	l.text = text
	l.modulate = color
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if action_text == "":
		return
	var b := _button(action_text, action, row, 16)
	b.disabled = not enabled
	b.custom_minimum_size.x = 140
	b.size_flags_vertical = Control.SIZE_SHRINK_CENTER


func _tabs(options: Array, selected: String, action: Callable) -> void:
	var row := HFlowContainer.new()
	list.add_child(row)
	for o in options:
		var b := _button(o[1], action.bind(o[0]), row, 16)
		if o[0] == selected:
			b.add_theme_stylebox_override("normal", _style(Color(0.35, 0.2, 0.06), Color("#f97316"), 10, 10))


func _rarity(item: Dictionary) -> Color:
	return Color(Game.data.rarity.get(item.rarity, {}).get("color", "#ffffff")).lightened(0.25)


func _stats(item: Dictionary) -> String:
	var stats = item.get("stats", {})
	if stats is Dictionary:
		return "  ".join(stats.keys().map(func(k): return "+%d %s" % [stats[k], k]))
	return "  ".join(stats.map(func(st): return "%s %s" % [st.value, st.label]))


# ── Cuenta de la web ──
func _account() -> void:
	title.text = "👤 Tu cuenta de la web"
	if not Account.changed.is_connected(_account_changed):
		Account.changed.connect(_account_changed)
	if Account.message != "":
		_line(Account.message, 18, ORANGE)
	if Account.signed_in():
		_line("Sesión iniciada: %s" % str(Account.user.get("email", "")))
		if Account.renew == "":
			_line("Es la sesión de la app de escritorio.", 15, DIM)
		if Game.save.web.has("at"):
			_line("Última carga: %s" % Game.save.web.at, 15, DIM)
		_button("🔄  Traer mi progreso ahora", Account.sync, list).disabled = Account.busy
		_button("🚪  Cerrar sesión en el juego", Account.sign_out, list)
	else:
		var email := _field("Correo", false)
		var password := _field("Contraseña", true)
		var enter := func():
			var secret := password.text
			password.clear()
			Account.sign_in(email.text, secret)
		password.text_submitted.connect(func(_t): enter.call())
		_button("Entrar y traer mi progreso", enter, list, 19).disabled = Account.busy
		_button("G  Continuar con Google", Account.google, list).disabled = Account.busy
		_check("Mantener la sesión en este PC", Game.setting("remember", true), func(on): Game.set_setting("remember", on))
	_line("El juego trae tu nivel, monedas, mochila, equipo, mascota y clases completadas. En la web solo guarda las clases que completes aquí y los mensajes que escribas en el chat. En línea, los demás ven tu nombre, tu avatar y dónde estás (se apaga en Ajustes). La contraseña no se guarda.", 15, DIM)


func _account_changed() -> void:
	if current == "account":
		_redraw()


func _field(hint: String, secret: bool) -> LineEdit:
	var edit := LineEdit.new()
	edit.placeholder_text = hint
	edit.secret = secret
	edit.custom_minimum_size.y = 40
	list.add_child(edit)
	return edit


# ── Ficha del personaje ──
func _character() -> void:
	title.text = "🧑 Personaje"
	var row := HBoxContainer.new()
	list.add_child(row)
	_text(17, row).text = "Nombre:"
	var edit := LineEdit.new()
	edit.text = Game.save.name
	edit.max_length = 18
	edit.custom_minimum_size.x = 260
	edit.text_changed.connect(func(t: String):
		if t.strip_edges() != "":
			Game.save.name = t.strip_edges()
			Game.write())
	edit.text_submitted.connect(func(_t): edit.release_focus())
	row.add_child(edit)
	_line("Nivel %d  ·  %d XP  ·  ❤️ %d  ·  %s" % [Game.level(), Game.save.xp, Game.max_hp(), Game.money(Game.save.coins)])
	_head("Tu avatar")
	_tabs(Game.data.avatars.map(func(a): return [a.id, "%s %s" % [a.icon, a.name]]), Game.save.avatar, _pick.bind("avatar"))
	_head("Tu clase (cambia también la de Oliver)")
	_tabs(Game.data.classes.keys().map(func(id): return [id, "%s %s" % [Game.data.classes[id].icon, Game.data.classes[id].name]]), Game.save["class"], _pick.bind("class"))
	var c: Dictionary = Game.data.classes[Game.save["class"]]
	_line("%s  ·  %s  ·  Armadura: %s\n%s" % [c.name, c.role, c.armor, c.description], 16, DIM)
	_line("  ".join(c.baseStats.keys().map(func(k): return "%s %d" % [k.to_upper(), c.baseStats[k]])), 16)
	_head("Equipo puesto")
	var any := false
	for id in Game.save.equipped:
		var item := Game.item_info(id)
		any = true
		_row("%s %s  (%s)  %s" % [item.icon, item.name, "Oliver" if item.get("owner", "oliver") == "oliver" else Game.save.name, _stats(item)], "Quitar", _equip.bind(id), true, _rarity(item))
	if not any:
		_line("Nada todavía. Ponte cosas desde la mochila.", 16, DIM)
	_head("Habilidades")
	for pair in [[Game.save.name, c.skills], ["Oliver (%s)" % Game.oliver_class().name, Game.oliver_class().skills]]:
		_line(pair[0], 17)
		for id in pair[1]:
			if Game.data.skills.has(id):
				var k: Dictionary = Game.data.skills[id]
				_line("   %s %s — %s  (⚡%d)" % [k.icon, k.name, k.description, k.cost], 15, DIM)


func _pick(value: Variant, key: String) -> void:
	Game.save[key] = value
	Game.write()
	_redraw()


# ── Mascota ──
func _mascot() -> void:
	title.text = "🐾 Tu mascota"
	_head("Quién te acompaña")
	for m in Game.data.mascots:
		var mine := int(m.id) == int(Game.save.mascot)
		var open_it := Game.mascot_unlocked(m)
		_row("%s%s" % [m.name, "" if open_it else "   🔒 se compra en la tienda"], "Elegida ✓" if mine else "Elegir" if open_it else "Ir a la tienda",
			_pick.bind(int(m.id), "mascot") if open_it else open.bind("shop"), not mine)
	_head("Color")
	_tabs(Game.data.skins.map(func(k): return [k.id, k.name]), Game.save.skin, _pick.bind("skin"))


# ── Mochila ──
func _bags() -> void:
	title.text = "🎒 Mochila"
	_line("Tienes " + Game.money(Game.save.coins), 18, ORANGE)
	for id in Game.save["items"]:
		var item := Game.item_info(id)
		var count := int(Game.save["items"][id])
		var text := "%s %s%s\n%s %s" % [item.icon, item.name, "  ×%d" % count if count > 1 else "", item.description, _stats(item)]
		var on: bool = id in Game.save.equipped
		match item.kind:
			"equipment", "cosmetic":
				var why := Game.why_not(id)
				_row(text + ("\n" + why if why != "" else ""), "Quitar" if on else "Equipar", _equip.bind(id), why == "" or on, _rarity(item))
			"object":
				_row(text, "Usar", _use.bind(id), true, _rarity(item))
			"prompt":
				_row(text, "Copiar prompt", func():
					DisplayServer.clipboard_set(item.promptText)
					notify("Prompt copiado: pégalo en tu IA"), true, _rarity(item))
			"mascot":
				_row(text, "Ver mascotas", open.bind("mascot"), true, _rarity(item))
			_:
				_row(text, "", Callable(), true, _rarity(item))


func _equip(id: String) -> void:
	Game.equip(id)
	_redraw()


func _use(id: String) -> void:
	close()
	match id:
		"linterna":
			world.toggle_flashlight()
		"camara":
			await get_tree().process_frame
			await get_tree().process_frame
			world.take_photo()
		"libro":
			OS.shell_open(Game.data.site + "/biblioteca")
		_:
			notify("%s: por ahora solo funciona en la web" % Game.item_info(id).name)


# ── Tienda (monedas del juego) ──
func _shop() -> void:
	title.text = "🛒 Tienda de Korin"
	_line("Tienes %s. Se gana con clases, misiones, bugs, duelos y la recompensa diaria." % Game.money(Game.save.coins), 17, ORANGE)
	_tabs([["cosmetic", "✨ Cosméticos"], ["mascot", "🐾 Mascotas"], ["object", "🧰 Objetos"], ["prompt", "📝 Prompts"]], shop_tab, func(t):
		shop_tab = t
		_redraw())
	for id in Game.data["items"]:
		var item: Dictionary = Game.data["items"][id]
		if item.kind != shop_tab or not item.has("price"):
			continue
		var owned := Game.owns(id)
		_row("%s %s\n%s %s" % [item.icon, item.name, item.description, _stats(item)], "En tu mochila" if owned else Game.money(item.price),
			func():
				if Game.buy(id):
					notify("Compraste %s %s" % [item.icon, item.name])
				_redraw(), not owned and int(Game.save.coins) >= int(item.price), _rarity(item))


# ── Recompensa diaria ──
func _daily() -> void:
	title.text = "🎁 Recompensa diaria"
	var waiting := Game.daily_ready()
	var streak := Game.next_streak() if waiting else int(Game.save.daily.streak)
	_line("Racha: %d día(s). Si faltas un día, vuelve a empezar." % streak, 17, ORANGE)
	for i in Game.data.daily.size():
		var r: Dictionary = Game.data.daily[i]
		var today: bool = i == (streak - 1) % Game.data.daily.size()
		var taken: bool = i < (streak - 1) % Game.data.daily.size() or (today and not waiting)
		_row("%s %s — %s  +%d XP\n%s" % [r.icon, r.label, Game.money(r.coins), r.xp, r.desc], "Reclamar" if today and waiting else "✓" if taken else "",
			func():
				var got := Game.claim_daily()
				if not got.is_empty():
					notify("🎁 +%s  +%d XP" % [Game.money(got.coins), got.xp])
				_redraw(), today and waiting, Color.WHITE if today else DIM)


# ── Logros ──
func _achievements() -> void:
	title.text = "🏆 Logros"
	for a in Game.achievements():
		_line("%s %s%s\n%s" % [a[0], a[1], "  ✓" if a[3] else "", a[2]], 17, Color.WHITE if a[3] else Color(1, 1, 1, 0.4))


# ── Academia: lo que vive en la web se abre en el navegador ──
func _web(path: String) -> void:
	Game.open_web(path)


# Qué escuela hay en cada edificio del campus ("" = todas).
const SCHOOL_ZONES := {
	"Academia de Programación": "Ciencias de la Computación", "Academia de IA": "Inteligencia Artificial",
	"Academia de Ciberseguridad": "Ciberseguridad", "Academia de Linux": "Linux", "Academia de Filosofía": "Filosofía",
	"Academia de Idiomas": "Lenguas y Lingüística", "Ingeniería": "Ingeniería", "Centro de Ciencias": "Biología",
	"Museo de Ciencias": "Matemáticas", "Biblioteca Central": "",
}

var school := {}
var course := {}
var lessons: Array = []
var lesson := 0


# "-" si aquí no hay escuela; si no, su nombre ("" = todas).
func school_here() -> String:
	return SCHOOL_ZONES.get(world.here, "-") if Game.map_id == "campus" else "-"


func enter_school() -> void:
	var wanted := school_here()
	for sc in Game.data.schools:
		if sc.name == wanted:
			school = sc
			open("school")
			return
	open("academy")


func _courses_of(sc: Dictionary) -> Array:
	return Game.data.courses.filter(func(c): return c.category in sc.categories)


func _progress(courses: Array) -> String:
	var done := 0
	var total := 0
	for c in courses:
		done += Game.lessons_done(c.id).size()
		total += int(c.lessons)
	return "%d/%d clases" % [done, total]


# Todos los cursos a la vista, escuela por escuela.
func _academy() -> void:
	title.text = "📚 Cursos (%d)" % Game.data.courses.size()
	var listed := {}
	for sc in Game.data.schools:
		var courses := _courses_of(sc).filter(func(c): return not listed.has(c.id))
		if courses.is_empty():
			continue
		_head("%s %s  ·  %s" % [sc.icon, sc.name, _progress(courses)])
		for c in courses:
			listed[c.id] = true
			_course_row(c, sc)
	_head("Verlas en 3D")
	_button("🧑‍🏫  Entrar al Salón de Clases (con profesor)", _travel.bind("salon"), list, 19)
	for zone in SCHOOL_ZONES:
		_button("🚪  Entrar: " + zone, go_to_building.bind(zone), list, 17)
	_head("Además")
	_button("📖  Glosario (%d)" % Game.data.glossary.size(), open.bind("glossary"), list)
	_button("📰  Novedades", open.bind("news"), list)
	_head("En la web (con tu cuenta)")
	var row := HFlowContainer.new()
	list.add_child(row)
	for d in [["🏠 Mi panel", "/dashboard"], ["📝 Mis tareas", "/mis-tareas"], ["🏫 Mis clases", "/mis-clases"], ["📕 Biblioteca", "/biblioteca"],
			["📬 Buzón", "/buzon"], ["👥 Amigos", "/amigos"], ["💬 Foro", "/foro"], ["🎮 Juegos", "/games"], ["📅 Horario", "/horario"],
			["🧪 Exámenes", "/examenes"], ["🎙️ Podcasts", "/podcasts"], ["✍️ Blog", "/blog"]]:
		_button(d[0], _web.bind(d[1]), row, 16)


func _school() -> void:
	title.text = "%s %s" % [school.icon, school.name]
	_button("← Escuelas", open.bind("academy"), list, 16)
	for zone in SCHOOL_ZONES:
		if SCHOOL_ZONES[zone] == school.name and school_here() != school.name:
			_button("🚪 Entrar a su edificio: " + zone, go_to_building.bind(zone), list, 16)
	for c in _courses_of(school):
		_course_row(c, school)


func _course_row(c: Dictionary, sc: Dictionary) -> void:
	_row("%s %s\n%s\n%s" % [c.icon, c.title, c.description, _progress([c])], "🌐 Abrir curso", Game.open_web.bind("/learn/" + c.id))
	var row := list.get_child(list.get_child_count() - 1)
	var quick := _button("Leer aquí", func():
		school = sc
		course = c
		lessons = JSON.parse_string(FileAccess.get_file_as_string("res://assets/courses/%s.json" % c.id))
		open("course"), row, 15)
	quick.size_flags_vertical = Control.SIZE_SHRINK_CENTER


# Al entrar a un edificio: sus cursos (Esc para quedarte a mirarlo).
func show_school(zone: String) -> void:
	for i in 3:  # que el mundo sepa ya dónde estás
		await get_tree().process_frame
	for sc in Game.data.schools:
		if sc.name == SCHOOL_ZONES.get(zone):
			school = sc
			open("school")
			return
	open("academy")


func _course() -> void:
	title.text = "%s %s" % [course.icon, course.title]
	_button("← %s" % school.name, open.bind("school"), list, 16)
	_button("🌐  Abrir como en la web (video, comentarios y todo)", Game.open_web.bind("/learn/" + course.id), list, 19)
	var done: Array = Game.lessons_done(course.id).map(func(n): return int(n))
	var next := range(lessons.size()).filter(func(i): return not i in done)
	if not next.is_empty():
		_button("▶  Continuar en la clase %d" % (next[0] + 1), _read.bind(next[0]), list, 19)
	for i in lessons.size():
		_row("%s  %d. %s" % ["✓" if i in done else "○", i + 1, lessons[i].title], "Leer", _read.bind(i), true, Color("#86efac") if i in done else Color.WHITE)


func _read(index: int) -> void:
	lesson = index
	open("lesson")


func _rich(bbcode: String) -> void:
	var r := RichTextLabel.new()
	r.bbcode_enabled = true
	r.fit_content = true
	r.selection_enabled = true
	r.mouse_filter = Control.MOUSE_FILTER_PASS
	r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for font in ["normal", "bold", "italics", "mono"]:
		r.add_theme_font_size_override(font + "_font_size", 17)
	r.meta_clicked.connect(func(url): OS.shell_open(str(url)))
	r.text = bbcode
	list.add_child(r)


func _picture(path: String) -> void:
	var image := Image.load_from_file(ProjectSettings.globalize_path(path))
	if image == null:
		return
	var rect := TextureRect.new()
	rect.texture = ImageTexture.create_from_image(image)
	var width := minf(560.0, image.get_width())
	rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
	rect.custom_minimum_size = Vector2(width, width * image.get_height() / image.get_width())
	rect.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	list.add_child(rect)


func _lesson() -> void:
	var l: Dictionary = lessons[lesson]
	title.text = "Clase %d de %d" % [lesson + 1, lessons.size()]
	_button("← %s" % course.title, open.bind("course"), list, 16)
	_line(l.title, 26, ORANGE)
	_button("🌐  Ver esta clase como en la web", Game.open_web.bind(Game.lesson_path(course.id, l.id)), list, 19)
	if l.description != "":
		_rich(l.description)
	if l.video != null:
		_button("▶  Ver el video", func(): OS.shell_open(l.video), list)
	for block in l.blocks:
		if block.t == "img":
			_picture(block.v)
		else:
			_rich(block.v)
	if l.web != null:
		_line("Esta clase tiene %s: míralo con el botón de arriba." % l.web, 16, DIM)
	if not l.exercises.is_empty():
		_head("Ejercicios")
		for text in l.exercises:
			_line("• " + text, 16)
	if not l.links.is_empty():
		_head("Recursos")
		for link in l.links:
			_button("🔗  " + link.label, func(): OS.shell_open(link.url), list, 15)
	if l.quiz != null:
		_quiz(l.quiz)
	else:
		_button("✓  Marcar como vista", func(): Game.complete_lesson(course.id, lesson, lessons.size()), list)
	var nav := HBoxContainer.new()
	list.add_child(nav)
	if lesson > 0:
		_button("◀  Anterior", _read.bind(lesson - 1), nav)
	if lesson < lessons.size() - 1:
		_button("Siguiente  ▶", _read.bind(lesson + 1), nav)


func _quiz(quiz: Dictionary) -> void:
	_head("Pregunta de la clase")
	_line(quiz.question, 18)
	var buttons: Array[Button] = []
	var result: Label
	for i in quiz.options.size():
		var b := Button.new()
		b.text = quiz.options[i]
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.focus_mode = Control.FOCUS_NONE
		list.add_child(b)
		buttons.append(b)
	result = _line("", 17)
	for i in buttons.size():
		buttons[i].pressed.connect(func():
			if i == int(quiz.correctIndex):
				for other in buttons:
					other.disabled = true
				result.text = "✅ ¡Correcto!"
				Game.complete_lesson(course.id, lesson, lessons.size())
			else:
				buttons[i].disabled = true
				result.text = "❌ Casi. Vuelve a intentarlo.")


func go_to_building(zone: String) -> void:
	close()
	if Game.map_id == "campus":
		world.go_inside(zone)
		show_school(zone)
	else:
		Game.pending_zone = zone
		Game.goto("campus")


# El mapa del juego, más la puerta de cada escuela.
func _map() -> void:
	super()
	_head("Entrar a una escuela del campus")
	for zone in SCHOOL_ZONES:
		_button("🏫  " + zone, go_to_building.bind(zone), list, 17)


var entry := {}


func _glossary() -> void:
	title.text = "📖 Glosario"
	_button("← Escuelas", open.bind("academy"), list, 16)
	for g in Game.data.glossary:
		_row("%s %s — %s" % [g.icon, g.term, g.summary], "Leer", func():
			entry = g
			open("entry"))


func _entry() -> void:
	title.text = "%s %s" % [entry.icon, entry.term]
	_button("← Glosario", open.bind("glossary"), list, 16)
	_line(entry.text, 17)


func _news() -> void:
	title.text = "📰 Novedades"
	_button("← Escuelas", open.bind("academy"), list, 16)
	for n in Game.data.news:
		_head("%s v%s — %s  (%s)" % [n.emoji, n.version, n.title, n.date])
		for c in n.changes:
			_line("%s %s" % [c.icon, c.text], 15, DIM)


# ── Arena y duelos ──
func _arena() -> void:
	title.text = "⚔️ Arena"
	_line("Duelos de preguntas: aciertas y tu habilidad pega. Elige rival.", 17, DIM)
	for foe in [["📚", "Novato", 60, 1], ["🧠", "Sabelotodo", 100, 5], ["🐉", "Gran Maestro", 160, 10]]:
		_row("%s %s  ·  Nv.%d  ·  %d de vida" % [foe[0], foe[1], foe[3], foe[2]], "Retar",
			start_duel.bind({"name": foe[1], "icon": foe[0], "color": "#a855f7", "hp": float(foe[2]), "level": foe[3]}))


func start_duel(foe: Dictionary) -> void:
	duel = Duel.new(foe)
	open("duel")


func _duel() -> void:
	var foe: Dictionary = duel.enemy
	title.text = "%s %s  ·  Nv.%d" % [foe.icon, foe.name, foe.level]
	_line("Rival: ❤️ %d / %d" % [duel.enemy_hp, foe.hp], 19, Color("#fca5a5"))
	_line("%s: ❤️ %d / %d   ⚡ %d" % [Game.hero_name(), Game.hp, Game.max_hp(), Game.energy], 19, Color("#86efac"))
	for text in duel.log:
		_line(text, 15, DIM)
	match duel.phase:
		"turn":
			_head("Elige una habilidad")
			for id in Game.skills():
				var k: Dictionary = Game.data.skills[id]
				_row("%s %s  (⚡%d)" % [k.icon, k.name, k.cost], "Usar", func():
					if duel.use(id):
						clock = 10.0
					_redraw(), Game.energy >= k.cost)
			_row("😮‍💨 Descansar (+30 ⚡)", "Descansar", func():
				duel.rest()
				_redraw())
		"asking":
			clock_label = _line("⏱ %d" % ceilf(clock), 22, ORANGE)
			_line(duel.question.text, 19)
			for i in 4:
				var b := _button("%s)  %s" % ["ABCD"[i], duel.question.options[i]], func():
					duel.answer(i)
					_redraw(), list, 17)
				b.alignment = HORIZONTAL_ALIGNMENT_LEFT
				b.disabled = i in duel.removed
		"won":
			_head("🏆 ¡Victoria!  " + duel.reward)
			if foe.get("mob", false):
				world.remove_mob(foe)
		"lost":
			_head("💔 Derrota. Recuperas la mitad de tu vida; vuelve cuando quieras.")


func close() -> void:
	if current == "duel" and duel.phase in ["turn", "asking"]:
		notify("🏃 Huiste del duelo")
	super()


func _process(delta: float) -> void:
	super(delta)
	if current == "duel" and duel.phase == "asking":
		clock -= delta
		if is_instance_valid(clock_label):
			clock_label.text = "⏱ %d" % ceilf(clock)
		if clock <= 0.0:
			duel.answer(-1)
			_redraw()
	if school_here() != "-" and world.near < 0 and world.near_mob < 0 and not shade.visible and not dialog.visible:
		prompt.text = "E · ver los cursos de esta escuela"
	_sky(delta)


# Ciclo de día y noche opcional, según la hora de tu PC.
var sky_wait := 0.0


func _sky(delta: float) -> void:
	sky_wait -= delta
	if sky_wait > 0.0 or not Game.setting("daycycle", false):
		return
	sky_wait = 5.0
	var t := Time.get_time_dict_from_system()
	var sun := sin((t.hour + t.minute / 60.0 - 6.0) / 24.0 * TAU)  # 1 a mediodía, -1 a medianoche
	world.sun_light.rotation_degrees.x = -maxf(8.0, sun * 65.0)
	world.environment.background_energy_multiplier = clampf(0.55 + sun, 0.12, 1.0)
	world.sun_light.light_energy = clampf(0.35 + sun, 0.08, 0.8)


# ── Clases del Salón (paso a paso, con el profesor) ──
var vrclass := {}
var step := 0


func _vrclasses() -> void:
	title.text = "🧑‍🏫 Clases con el profesor"
	for c in Game.data.vrClasses:
		_row("%s\n%s · %d min" % [c.title, c.teacher, int(c.minutes)], "Empezar", func():
			vrclass = c
			step = 0
			_show_step())


func _show_step() -> void:
	open("vrstep")
	var s: Dictionary = vrclass.steps[step]
	if s.type == "dialogue":
		world.speak(s.text)
	if "board" in world:
		world.board.text = "%s\n%d / %d" % [vrclass.title, step + 1, vrclass.steps.size()]


func _vrstep() -> void:
	var s: Dictionary = vrclass.steps[step]
	title.text = "%s  ·  %d/%d" % [vrclass.title, step + 1, vrclass.steps.size()]
	var last: bool = step == vrclass.steps.size() - 1
	match s.type:
		"reflection":
			_head("💭 Piénsalo un momento")
			_line(s.prompt, 20)
		"video":
			_line(s.get("caption", "Video de la clase"), 19)
			_button("▶  Ver el video", func(): OS.shell_open(s.url), list)
		_:
			_line(vrclass.teacher + ":", 17, ORANGE)
			_line(s.text, 20)
	_button("✓  Terminar la clase" if last else "Siguiente  ▶", func():
		if last:
			_finish_class()
		else:
			step += 1
			_show_step(), list, 19)


func _finish_class() -> void:
	close()
	var id: String = "vr-" + vrclass.id
	if Game.complete_lesson(id, 0, 1):
		notify("🧑‍🏫 Clase con el profesor terminada")
