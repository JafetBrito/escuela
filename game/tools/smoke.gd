# Prueba de humo: viaja a todos los lugares y abre los paneles con las teclas.
#   godot --headless --path game -s res://tools/smoke.gd -- --smoke
extends SceneTree

var failures := 0


func _initialize() -> void:
	_run()


func _check(name: String, ok: bool) -> void:
	print("  %s %s" % ["OK  " if ok else "FALLA", name])
	failures += 0 if ok else 1


func _press(code: Key) -> void:
	for down in [true, false]:
		var e := InputEventKey.new()
		e.physical_keycode = code
		e.pressed = down
		Input.parse_input_event(e)
		await process_frame
		await process_frame


func _wait(frames: int) -> void:
	for i in frames:
		await physics_frame


func _schools(world: Node, game: Node) -> void:
	var hud: Node = world.hud
	var opened := 0
	for sc: Dictionary in game.data.schools:
		hud.school = sc
		hud.open("school")
		for c: Dictionary in hud._courses_of(sc):
			hud.course = c
			hud.lessons = JSON.parse_string(FileAccess.get_file_as_string("res://assets/courses/%s.json" % c.id))
			hud.open("course")
			for i in hud.lessons.size():
				hud._read(i)
				opened += 1
				await process_frame
	_check("se abren las %d clases de las %d escuelas" % [opened, game.data.schools.size()], opened > 500)
	var first: Dictionary = game.data.courses[0]
	game.save.courses = {}
	_check("completar una clase la guarda", game.complete_lesson(first.id, 0, first.lessons) and game.lessons_done(first.id).size() == 1)
	_check("no se cobra dos veces", not game.complete_lesson(first.id, 0, first.lessons))
	hud.go_to_building("Academia de Linux")
	await _wait(60)
	_check("llegas a la puerta de Linux (%s)" % world.here, world.here == "Academia de Linux")
	var buddy: Node3D = world.rigs[world.buddy()]
	_check("el acompañante pisa el suelo contigo", absf(buddy.position.y - world.player.position.y) < 0.2)
	var apart := Vector2(buddy.position.x - world.player.position.x, buddy.position.z - world.player.position.z).length()
	_check("y no encima de ti (a %.1f m)" % apart, apart > 0.7)
	await _press(KEY_E)
	_check("E entra a su escuela", hud.current == "school" and hud.school.name == "Linux")
	hud.close()
	for zone: String in hud.SCHOOL_ZONES:
		hud.go_to_building(zone)
		await _wait(45)
		_check("dentro de %s (y=%.1f)" % [zone, world.player.position.y], world.here == zone and world.player.is_on_floor())
		_check("y ves sus cursos", hud.current in ["school", "academy"])


func _classroom(world: Node, game: Node) -> void:
	var hud: Node = world.hud
	hud.close()
	_check("el profesor está junto a ti", world.npcs.size() == 1)
	world.teleport(world.npcs[0].at + Vector3(-1.6, 0.3, 0))
	await _wait(30)
	await _press(KEY_E)
	_check("E al profesor abre sus clases", hud.current == "vrclasses")
	for c: Dictionary in game.data.vrClasses:
		hud.vrclass = c
		for i in c.steps.size():
			hud.step = i
			hud._show_step()
			await process_frame
	game.save.courses = {}
	hud._finish_class()
	_check("terminar la clase la guarda", not game.save.courses.is_empty())


# Las órdenes de la app: por el puerto real, con clave buena y mala.
func _app_link(game: Node) -> void:
	game.goto("plaza")
	await _wait(60)
	game.listen_app("clave")
	for order in [["mala", "plaza"], ["clave", "salon"]]:
		var app := StreamPeerTCP.new()
		app.connect_to_host("127.0.0.1", game.app_inbox.get_local_port())
		for i in 60:
			await process_frame
			app.poll()
			if app.get_status() == StreamPeerTCP.STATUS_CONNECTED:
				break
		app.put_data(("%s\tsalon\t\t\n" % order[0]).to_utf8_buffer())
		await _wait(90)
		_check("orden de la app con clave %s: estás en %s" % [order[0], game.map_id], game.map_id == order[1])
	game.app_inbox.stop()


func _run() -> void:
	await process_frame
	var game := root.get_node("Game")
	change_scene_to_file("res://main.tscn")
	await _wait(10)
	for id: String in game.MAPS:
		game.goto(id)
		await _wait(90)
		var world := current_scene.get_child(current_scene.get_child_count() - 1)
		var p: Vector3 = world.player.position
		_check("%s: carga y Oliver pisa suelo (y=%.2f, %d personajes, %d zonas)" % [id, p.y, world.npcs.size(), world.zones.size()],
			game.map_id == id and world.player.is_on_floor())
		if id == "plaza":
			for who in ["hombre", "mujer"]:
				game.save.avatar = who
				world.refresh_looks()
				_check("%s con brazos y piernas corregidos" % who, not world.rigs.jafet.get_meta("pose").is_empty())
		for pair in [[KEY_M, "map"], [KEY_J, "missions"], [KEY_F1, "mods"], [KEY_ESCAPE, ""], [KEY_ESCAPE, "menu"], [KEY_ESCAPE, ""]]:
			await _press(pair[0])
			if world.hud.current != pair[1]:
				_check("tecla %s en %s" % [OS.get_keycode_string(pair[0]), id], false)
		for panel in ["settings", "help", "account", "character", "bags", "shop", "daily", "mascot", "achievements",
				"academy", "glossary", "news", "arena"]:
			world.hud.open(panel)
			await process_frame
			if world.hud.list.get_child_count() == 0:
				_check("panel %s vacío en %s" % [panel, id], false)
		if id == "campus":
			await _schools(world, game)
			world.hud.close()
			world.hud.courses_button.pressed.emit()
			await process_frame
			var rows: Array = world.hud.list.find_children("*", "Button", true, false).filter(func(b): return b.text == "Leer aquí")
			_check("el botón Cursos lista los %d cursos" % rows.size(), rows.size() == game.data.courses.size())
			var web: Array = world.hud.list.find_children("*", "Button", true, false).filter(func(b): return b.text == "🌐 Abrir curso")
			web[0].pressed.emit()
			_check("«Abrir curso» pide %s" % game.last_web, web.size() == game.data.courses.size() and game.last_web.begins_with("/learn/"))
		if id == "salon":
			await _classroom(world, game)
		world.hud.start_duel({"name": "Rival", "icon": "⚔️", "hp": 50.0, "level": 1})
		await process_frame
		world.hud.duel.use(game.skills()[0])
		world.hud._redraw()
		await process_frame
		await process_frame
		world.hud.close()
		await _press(KEY_TAB)
		_check("%s: Tab cambia a Oliver" % id, game.who != "jafet" or id == "course")
		await _press(KEY_1)
	await _app_link(game)
	print("Resultado: %s" % ("TODO OK" if failures == 0 else "%d FALLAS" % failures))
	quit(1 if failures else 0)
