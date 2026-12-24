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
		for pair in [[KEY_M, "map"], [KEY_J, "missions"], [KEY_F1, "mods"], [KEY_ESCAPE, ""], [KEY_ESCAPE, "menu"], [KEY_ESCAPE, ""]]:
			await _press(pair[0])
			if world.hud.current != pair[1]:
				_check("tecla %s en %s" % [OS.get_keycode_string(pair[0]), id], false)
		for panel in ["settings", "help", "character", "bags", "shop", "daily", "mascot", "achievements",
				"academy", "courses", "glossary", "news", "arena"]:
			world.hud.open(panel)
			await process_frame
			if world.hud.list.get_child_count() == 0:
				_check("panel %s vacío en %s" % [panel, id], false)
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
	print("Resultado: %s" % ("TODO OK" if failures == 0 else "%d FALLAS" % failures))
	quit(1 if failures else 0)
