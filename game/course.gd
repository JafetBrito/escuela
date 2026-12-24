# Circuito de pruebas para gatos: vallas, huecos, túnel para agacharse,
# escalones, viga, plataforma móvil, barra giratoria, cajas y trampolín.
# Prueba automática de la física y las misiones:
#   godot --headless --path game -- --map=course --selftest
extends "res://world.gd"

const WOOD := Color("#b07d4b")
const STONE := Color("#8d99ae")
const ORANGE := Color("#f97316")
const PAD_AT := Vector3(0, 1.6, -112.5)

var mover: AnimatableBody3D
var spinner: AnimatableBody3D
var clock := -1.0  # -1: sin empezar
var finished := false
var checkpoints := [Vector3(0, 0.1, 0), Vector3(0, 0.1, -38.5), Vector3(0, 1.7, -61), Vector3(0, 1.7, -88)]


func build() -> void:
	Game.who = "oliver"
	Game.stay = true
	spawn = checkpoints[0]
	kill_y = -3.0
	radius = 2000.0
	_water()
	_floor(4, -6)
	_sign("Circuito para gatos\nEspacio salta · C agacha · Shift corre", Vector3(0, 2.2, -4))

	_floor(-6, -18)  # vallas
	for h in [[-9.0, 0.45], [-12.0, 0.65], [-15.0, 0.85]]:
		box(Vector3(6, h[1], 0.25), Vector3(0, h[1] / 2.0, h[0]), ORANGE)
	_sign("Salta las vallas", Vector3(0, 2.2, -7))

	_floor(-18, -22)  # huecos: 1.5, 2.2 y 3.6 m (el último, corriendo)
	_floor(-23.5, -27)
	_floor(-29.2, -33)
	_floor(-36.6, -42)
	_sign("Salta los huecos\nel último, corriendo", Vector3(0, 2.2, -20))

	_floor(-42, -52)  # túnel: solo cabe agachado
	for x in [-2.0, 2.0]:
		box(Vector3(2.0, 2.2, 6), Vector3(x, 1.1, -47), STONE)
	box(Vector3(2.0, 1.5, 6), Vector3(0, 0.65 + 0.75, -47), STONE)
	_sign("Agáchate con C", Vector3(0, 2.8, -43))

	for i in 8:  # escalones
		var h := 0.2 * (i + 1)
		box(Vector3(6, h, 0.6), Vector3(0, h / 2.0, -52.3 - 0.6 * i), WOOD)
	_floor(-56.8, -64, 1.6)
	_sign("Sube sin saltar", Vector3(0, 3.6, -57))

	box(Vector3(0.55, 0.3, 8), Vector3(0, 1.45, -68), ORANGE)  # viga
	_floor(-72, -76, 1.6)
	_sign("Equilibrio", Vector3(0, 3.6, -65))

	mover = _moving(Vector3(3, 0.4, 3), Vector3(0, 1.4, -77.6), Color("#22c55e"))
	_floor(-86, -90, 1.6)
	_sign("Plataforma móvil", Vector3(0, 3.6, -73))

	_floor(-90, -102, 1.6)  # barra giratoria
	cylinder(0.25, 0.9, STONE, Vector3(0, 2.05, -96))
	round_solid(0.3, Vector3(0, 1.6, -96))
	spinner = _moving(Vector3(5.6, 0.25, 0.25), Vector3(0, 2.0, -96), Color("#ef4444"))
	_sign("Salta la barra", Vector3(0, 3.6, -91))

	_floor(-102, -114, 1.6)  # cajas y trampolín
	for i in 9:
		_crate(Vector3(-1.2 + 0.9 * (i % 3), 1.95 + 0.6 * (i / 3), -106))
	box(Vector3(1.6, 0.12, 1.6), PAD_AT + Vector3(0, 0.0, 0), Color("#a855f7"), false)
	_sign("Empuja las cajas\ny usa el trampolín", Vector3(0, 3.8, -103))

	_floor(-115, -124, 5.0)  # meta
	for x in [-2.6, 2.6]:
		box(Vector3(0.2, 2.4, 0.2), Vector3(x, 6.2, -118), STONE)
	box(Vector3(5.4, 0.6, 0.1), Vector3(0, 7.3, -118), ORANGE, false)
	_sign("🏁 META", Vector3(0, 8.0, -118))


func _floor(z0: float, z1: float, top := 0.0) -> void:
	box(Vector3(6, 0.6, z0 - z1), Vector3(0, top - 0.3, (z0 + z1) / 2.0), Color("#5f8a45") if top == 0.0 else WOOD)


func _sign(text: String, pos: Vector3) -> void:
	label(text, pos, 56)


func _water() -> void:
	var water := PlaneMesh.new()
	water.size = Vector2(400, 400)
	water.material = mat(Color(0.12, 0.52, 0.7, 0.9), 0.1)
	var mi := MeshInstance3D.new()
	mi.mesh = water
	mi.position = Vector3(0, -2.5, -60)
	add_child(mi)


func _moving(size: Vector3, pos: Vector3, color: Color) -> AnimatableBody3D:
	var body := AnimatableBody3D.new()
	var c := CollisionShape3D.new()
	var s := BoxShape3D.new()
	s.size = size
	c.shape = s
	body.add_child(c)
	box(size, Vector3.ZERO, color, false, body)
	body.position = pos
	add_child(body)
	return body


func _crate(pos: Vector3) -> void:
	var body := RigidBody3D.new()
	body.mass = 1.0
	var c := CollisionShape3D.new()
	var s := BoxShape3D.new()
	s.size = Vector3.ONE * 0.6
	c.shape = s
	body.add_child(c)
	box(s.size, Vector3.ZERO, Color("#d97706"), false, body)
	body.position = pos
	add_child(body)


func _physics_process(delta: float) -> void:
	var t := physics_step / 60.0
	mover.position.z = -81.0 + cos(t * 0.8) * 3.4
	spinner.rotation.y = t * 1.6
	super(delta)
	var p := player.position
	if player.is_on_floor() and p.distance_to(PAD_AT) < 1.0:
		player.velocity.y = 12.0
		player.position.y += 0.1
		player.floor_snap_length = 0.0
	elif player.velocity.y <= 0.0:
		player.floor_snap_length = 0.3
	for cp: Vector3 in checkpoints:
		if player.is_on_floor() and p.z <= cp.z and p.y >= cp.y - 0.3 and cp.z < checkpoint.z:
			checkpoint = cp
			hud.notify("🚩 Punto de control")

	if p.z > -4.0:
		clock = -1.0
		finished = false
		hud.timer.text = ""
	elif clock < 0.0 and not finished:
		clock = 0.0
	if clock >= 0.0:
		clock += delta
		hud.timer.text = "⏱ %.1f s" % clock
		if p.z < -117.0 and p.y > 4.8 and player.is_on_floor():
			_finish()


func _finish() -> void:
	finished = true
	var best: float = Game.save.best
	var record := best == 0.0 or clock < best
	if record:
		Game.save.best = clock
	hud.timer.text = "🏁 %.1f s  ·  mejor %.1f s" % [clock, Game.save.best]
	hud.notify("🏆 ¡Nuevo récord!" if record else "🏁 ¡Circuito completado!")
	clock = -1.0
	Game.event("course", "circuito")
	Game.write()


func _ready() -> void:
	super()
	if Game.arg("selftest", "") != "":
		_selftest()


# ── Prueba automática: un "bot" pulsa las teclas y se comprueba el resultado ──
var failures := 0


func _check(name: String, ok: bool) -> void:
	print("  %s %s  (y=%.2f z=%.2f)" % ["OK  " if ok else "FALLA", name, player.position.y, player.position.z])
	if not ok:
		failures += 1


func _run(seconds: float, input: Dictionary) -> void:
	bot = input
	for i in int(seconds * 60):
		await get_tree().physics_frame


func _put(at: Vector3) -> void:
	teleport(at)
	yaw = 0.0
	await _run(0.5, {"move": Vector2.ZERO})


func _selftest() -> void:
	var forward := Vector2(0, -1)
	print("Prueba del circuito")
	await _put(Vector3(0, 0.2, -7.8))
	await _run(1.0, {"move": forward})
	_check("la valla detiene al caminar", player.position.z > -9.0)
	await _put(Vector3(0, 0.2, -7.8))
	await _run(0.1, {"move": forward, "jump": true})
	await _run(1.0, {"move": forward})
	_check("saltando pasa la valla", player.position.z < -9.3)

	await _put(Vector3(0, 0.2, -42.5))
	await _run(2.0, {"move": forward})
	_check("de pie no entra en el túnel", player.position.z > -44.0)
	await _run(2.5, {"move": forward, "crouch": true})
	_check("agachado sí entra", player.position.z < -46.0)
	await _run(0.5, {})
	_check("no se levanta bajo el techo", crouched)
	await _run(3.5, {"move": forward, "crouch": true})
	_check("cruza el túnel", player.position.z < -50.3)
	await _run(0.3, {"move": Vector2.ZERO})
	_check("al salir se levanta", not crouched)

	await _put(Vector3(0, 0.2, -50.5))
	await _run(2.5, {"move": forward})
	_check("sube los escalones sin saltar", player.position.y > 1.4)

	checkpoint = checkpoints[0]
	player.position = Vector3(0, 1.0, -22.7)  # sobre el primer hueco
	await _run(2.0, {"move": Vector2.ZERO})
	_check("al caer vuelve al punto de control", player.position.y > -0.5 and player.position.z > -40.0)

	await _put(PAD_AT + Vector3(0, 0.5, 1.6))
	await _run(1.6, {"move": forward})
	await _run(0.8, {"move": Vector2.ZERO})
	_check("el trampolín llega a la meta", player.position.y > 4.8 and player.position.z < -115.0)

	print("Prueba de misiones")
	Game.save.missions = {}
	Game.talk("Jafet")
	_check("Jafet entrega la misión", Game.state("bienvenida") == "active")
	Game.talk("Albert Einstein")
	_check("hablar con Einstein la cumple", Game.state("bienvenida") == "ready")
	_check("Jafet muestra «?»", Game.marker("Jafet") == "?")
	var xp: int = Game.save.xp
	Game.talk("Jafet")
	_check("al volver da la recompensa", Game.state("bienvenida") == "done" and Game.save.xp == xp + 50)

	print("Prueba de Jafet y Oliver")
	await _put(Vector3(0, 0.2, 2))
	Game.stay = false
	reset_buddy()
	var before: Vector3 = rigs["jafet"].position
	await _run(1.5, {"move": forward})
	await _run(0.5, {"move": Vector2.ZERO})
	var gap: float = rigs["jafet"].position.distance_to(player.position)
	_check("Jafet sigue a Oliver (a %.1f m)" % gap, gap < 2.5 and rigs["jafet"].position.distance_to(before) > 2.0)
	switch_character()
	_check("cambiar a Jafet", Game.who == "jafet" and shape.height > 1.5)
	switch_character()
	await _put(Vector3(0, 0.2, -47))
	await _run(0.3, {"crouch": true})
	switch_character()
	_check("en el túnel no cabe Jafet", Game.who == "oliver")

	print("Prueba de tienda, equipo y recompensa")
	Game.save.coins = 5000
	_check("comprar la linterna", Game.buy("linterna") and int(Game.save.coins) == 2000)
	_check("no se compra dos veces", not Game.buy("linterna"))
	Game.equip("gorra_estudiante")
	_check("equipar la gorra", "gorra_estudiante" in Game.save.equipped)
	_check("el teléfono pide clase Hacker", Game.why_not("telefono_viejo") != "")
	Game.save.daily = {"last": "", "streak": 0}
	_check("recompensa del día 1", Game.claim_daily().get("coins") == 500.0 and int(Game.save.coins) == 2500)
	_check("solo una vez al día", Game.claim_daily().is_empty())

	print("Prueba del duelo")
	Game.who = "jafet"
	Game.energy = 100.0
	Game.hp = 100.0
	var duel = load("res://duel.gd").new({"name": "Bug", "icon": "🐛", "hp": 10.0, "level": 1, "mob": true})
	_check("usar habilidad saca una pregunta", duel.use(Game.skills()[0]) and duel.question.has("text"))
	duel.answer(int(duel.question.correct))
	_check("acertar gana y da monedas", duel.phase == "won" and int(Game.save.coins) > 2500)
	duel = load("res://duel.gd").new({"name": "Jefe", "icon": "🐉", "hp": 999.0, "level": 9})
	Game.hp = 1.0
	duel.rest()
	_check("sin vida se pierde y se recupera la mitad", duel.phase == "lost" and Game.hp >= 50.0)
	var missing: Array = []
	for c in Game.data.classes.values() + Game.data.oliverClasses.values():
		missing.append_array(c.skills.filter(func(id): return not Game.data.skills.has(id)))
	_check("todas las habilidades de clase existen %s" % str(missing), missing.is_empty())

	print("Resultado: %s" % ("TODO OK" if failures == 0 else "%d FALLAS" % failures))
	get_tree().quit(1 if failures else 0)
