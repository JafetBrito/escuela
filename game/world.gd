# Base de todos los mundos: cielo, Oliver (andar, correr, saltar, agacharse,
# volar), cámara, personajes, zonas e interfaz. Cada mapa implementa build().
extends Node3D

const HUD := preload("res://hud.gd")
const GRAVITY := 16.0
const JUMP := 6.0
const STEP := 0.22  # altura que se sube sin saltar
const STAND := 0.9
const CROUCH := 0.5
const REACH := 3.5

var radius := 600.0
var walk_speed := 3.2
var run_speed := 6.5
var kill_y := -30.0
var spawn := Vector3.ZERO
var checkpoint := Vector3.ZERO

var player: CharacterBody3D
var shape: CapsuleShape3D
var col: CollisionShape3D
var cat: Node3D
var arm: SpringArm3D
var cam: Camera3D
var hud: CanvasLayer
var environment: Environment
var sun_light: DirectionalLight3D

var yaw := 0.0
var pitch := -0.32
var crouched := false
var coyote := 0.0
var jump_buffer := 0.0
var air_jumps := 0
var jump_was := false
var walk_time := 0.0
var time := 0.0
var physics_step := 0
var frame := 0
var bot := {}  # entradas simuladas (fotos y pruebas)

var cache := {}
var npcs: Array = []
var zones: Array = []  # {name, x, z, r}
var near := -1
var talking := -1
var here := ""


func _ready() -> void:
	RenderingServer.set_debug_generate_wireframes(true)
	_sky_and_light()
	build()
	_player()
	hud = HUD.new()
	hud.world = self
	add_child(hud)
	var at := Game.arg("pos", "")
	if at != "":
		var p := at.split(",")
		spawn = Vector3(float(p[0]), spawn.y + 1.0, float(p[1]))
		player.position = spawn
		checkpoint = spawn
	_follow()


func build() -> void:
	pass


func _sky_and_light() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#3b6fd4")
	sky_mat.sky_horizon_color = Color("#f6c9a0")
	sky_mat.ground_horizon_color = Color("#f6c9a0")
	sky_mat.ground_bottom_color = Color("#2c3a4f")
	environment = Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.sky = Sky.new()
	environment.sky.sky_material = sky_mat
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.4
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 0.85
	environment.fog_enabled = true
	environment.fog_light_color = Color("#e8c3a8")
	environment.fog_density = 0.0025
	var we := WorldEnvironment.new()
	we.environment = environment
	add_child(we)
	sun_light = DirectionalLight3D.new()
	sun_light.rotation_degrees = Vector3(-38, 35, 0)
	sun_light.light_color = Color("#ffe2bd")
	sun_light.light_energy = 0.75
	sun_light.shadow_enabled = true
	sun_light.directional_shadow_max_distance = 90.0
	add_child(sun_light)


# ── Piezas ──
func mat(color: Color, roughness := 0.9) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = roughness
	if color.a < 1.0:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	return m


func box(size: Vector3, pos: Vector3, color: Color, solid := true, parent: Node3D = self) -> Node3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh.material = mat(color)
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	var node: Node3D = mi
	if solid:
		node = StaticBody3D.new()
		var c := CollisionShape3D.new()
		var s := BoxShape3D.new()
		s.size = size
		c.shape = s
		node.add_child(c)
		node.add_child(mi)
	node.position = pos
	parent.add_child(node)
	return node


func cylinder(r: float, height: float, color: Color, pos: Vector3, roughness := 0.9) -> void:
	var mesh := CylinderMesh.new()
	mesh.top_radius = r
	mesh.bottom_radius = r
	mesh.height = height
	mesh.radial_segments = 48
	mesh.material = mat(color, roughness)
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	add_child(mi)


func solid_shape(s: Shape3D, pos: Vector3) -> void:
	var body := StaticBody3D.new()
	var c := CollisionShape3D.new()
	c.shape = s
	body.add_child(c)
	body.position = pos
	add_child(body)


func round_solid(r: float, pos: Vector3) -> void:
	var s := CylinderShape3D.new()
	s.radius = r
	s.height = 2.0
	solid_shape(s, pos + Vector3(0, 1.0, 0))


func label(text: String, pos: Vector3, size := 48, color := Color.WHITE, parent: Node3D = self) -> Label3D:
	var l := Label3D.new()
	l.text = text
	l.font_size = size
	l.outline_size = 14
	l.pixel_size = 0.006
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.modulate = color
	l.position = pos
	parent.add_child(l)
	return l


# Carga un .glb una sola vez y devuelve copias.
func model(path: String, lit := false) -> Node3D:
	if not cache.has(path):
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		if doc.append_from_file(ProjectSettings.globalize_path(path), state) != OK:
			push_error("No se pudo cargar " + path)
			cache[path] = Node3D.new()
		else:
			cache[path] = doc.generate_scene(state)
			if lit:
				for mi in cache[path].find_children("*", "MeshInstance3D", true, false):
					for s in mi.mesh.get_surface_count():
						var m = mi.mesh.surface_get_material(s)
						if m is BaseMaterial3D:
							m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
							m.roughness = 1.0
							m.metallic = 0.0
							# Los verdes de Kenney son menta: se llevan a verde hoja.
							if m.albedo_color.g > m.albedo_color.r * 1.3:
								m.albedo_color *= Color(0.85, 0.75, 0.4)
	return cache[path].duplicate()


func _exit_tree() -> void:
	for n in cache.values():
		n.free()


func _bounds(root: Node3D) -> AABB:
	var total := AABB()
	var first := true
	for mi: MeshInstance3D in root.find_children("*", "MeshInstance3D", true, false):
		var xf := mi.transform
		var p := mi.get_parent()
		while p != root:
			xf = p.transform * xf
			p = p.get_parent()
		var b := xf * mi.get_aabb()
		total = b if first else total.merge(b)
		first = false
	return total


# ── Personajes ──
func add_npc(info: Dictionary) -> void:
	var npc := Node3D.new()
	npc.position = Vector3(info.x, info.y, info.z)
	var m := model(info.model)
	var b := _bounds(m)
	var k: float = info.height / maxf(b.size.y, 0.001)
	m.scale *= k
	var center := b.get_center()
	m.position = Vector3(-center.x, -b.position.y, -center.z) * k
	if info.tint != "#ffffff":
		var tint := mat(Color(info.tint))
		for mi: MeshInstance3D in m.find_children("*", "MeshInstance3D", true, false):
			mi.material_override = tint
	var body := Node3D.new()  # lo que respira y gira; el cartel no
	body.add_child(m)
	npc.add_child(body)
	label(info.name, Vector3(0, info.height + 0.4, 0), 48, Color(info.color).lightened(0.4), npc)
	var mark := label("", Vector3(0, info.height + 0.95, 0), 128, Color("#ffd24a"), npc)
	add_child(npc)
	npcs.append({"root": npc, "node": body, "mark": mark, "at": npc.position, "info": info, "line": 0})


# El mapa dice a veces y=0 donde hay escalones: cada uno se apoya en el suelo
# real. Se hace cuando las colisiones ya existen (segundo paso de física).
func _ground_npcs() -> void:
	var space := get_world_3d().direct_space_state
	for npc: Dictionary in npcs:
		var at: Vector3 = npc.at
		var ray := PhysicsRayQueryParameters3D.create(at + Vector3(0, 3.0, 0), at + Vector3(0, -2.0, 0))
		ray.exclude = [player.get_rid()]
		var hit := space.intersect_ray(ray)
		if hit:
			npc.at = hit.position
			npc.root.position = hit.position
		round_solid(0.45, npc.at)


func talk() -> void:
	if near < 0:
		return
	var npc: Dictionary = npcs[near]
	talking = near
	var text := Game.talk(npc.info.name)
	if text == "":
		text = npc.info.lines[npc.line % npc.info.lines.size()]
		npc.line += 1
	hud.say(npc.info.name, Color(npc.info.color), text)


# ── Oliver y cámara ──
func _player() -> void:
	player = CharacterBody3D.new()
	player.floor_snap_length = 0.3
	col = CollisionShape3D.new()
	shape = CapsuleShape3D.new()
	shape.radius = 0.25
	col.shape = shape
	player.add_child(col)
	_set_height(STAND)
	cat = Node3D.new()
	var m := model("res://assets/oliver.glb")
	m.scale = Vector3.ONE * 1.8
	cat.add_child(m)
	cat.rotation.y = PI
	player.add_child(cat)
	player.position = spawn
	checkpoint = spawn
	add_child(player)
	arm = SpringArm3D.new()
	arm.margin = 0.2
	arm.add_excluded_object(player.get_rid())
	add_child(arm)
	yaw = float(Game.arg("yaw", str(yaw)))
	pitch = float(Game.arg("pitch", str(pitch)))
	arm.spring_length = float(Game.arg("dist", "4.5"))
	cam = Camera3D.new()
	cam.fov = Game.setting("fov", 65.0)
	arm.add_child(cam)


func _set_height(h: float) -> void:
	shape.height = h
	col.position.y = h / 2.0


func teleport(to: Vector3) -> void:
	player.position = to
	player.velocity = Vector3.ZERO
	checkpoint = to


func _follow() -> void:
	arm.position = player.position + Vector3(0, 0.6 if crouched else 1.2, 0)
	arm.rotation = Vector3(pitch, yaw, 0)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask != 0:
		var s: float = Game.setting("sensitivity", 1.0)
		yaw -= event.relative.x * 0.005 * s
		pitch = clampf(pitch - event.relative.y * 0.004 * s, -1.3, 0.4)
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			arm.spring_length = maxf(1.5, arm.spring_length - 0.5)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			arm.spring_length = minf(30.0 if OS.is_debug_build() else 10.0, arm.spring_length + 0.5)
	elif event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode == KEY_E:
			talk()


func _key(keys: Array) -> bool:
	return keys.any(func(k): return Input.is_physical_key_pressed(k))


func _axis(minus: Array, plus: Array) -> float:
	return float(_key(plus)) - float(_key(minus))


func _physics_process(delta: float) -> void:
	physics_step += 1
	if physics_step == 2:
		_ground_npcs()
	var mods: Dictionary = Game.mods
	var free: bool = not hud.blocking()
	var input := Vector2.ZERO
	var want_jump := false
	var want_crouch := false
	var running := false
	if free:
		input = Vector2(_axis([KEY_A, KEY_LEFT], [KEY_D, KEY_RIGHT]), _axis([KEY_W, KEY_UP], [KEY_S, KEY_DOWN]))
		want_jump = _key([KEY_SPACE])
		want_crouch = _key([KEY_C, KEY_CTRL])
		running = _key([KEY_SHIFT])
	if not bot.is_empty():
		input = bot.get("move", Vector2.ZERO)
		want_jump = bot.get("jump", false)
		want_crouch = bot.get("crouch", false)
		running = bot.get("run", false)

	var flying: bool = mods.fly or mods.noclip
	col.disabled = mods.noclip
	arm.collision_mask = 0 if mods.noclip else 1
	cat.scale = Vector3.ONE * mods.size

	# Agacharse: la cápsula se encoge; solo se levanta si hay espacio encima.
	if want_crouch and not flying and not crouched:
		crouched = true
		_set_height(CROUCH)
	elif crouched and (flying or not want_crouch):
		if flying or not player.test_move(player.global_transform, Vector3(0, STAND - CROUCH, 0)):
			crouched = false
			_set_height(STAND)
	if crouched:
		cat.scale.y *= 0.6

	var dir := Vector3(input.x, 0, input.y).rotated(Vector3.UP, yaw).limit_length()
	var speed: float = (run_speed if running else walk_speed) * mods.speed * (0.45 if crouched else 1.0)
	player.velocity.x = dir.x * speed
	player.velocity.z = dir.z * speed

	var pressed := want_jump and not jump_was
	jump_was = want_jump
	if flying:
		player.velocity.y = (float(want_jump) - float(want_crouch)) * speed
	else:
		# margen de "coyote" y salto adelantado: saltar se siente justo
		coyote = 0.12 if player.is_on_floor() else coyote - delta
		jump_buffer = 0.12 if pressed else jump_buffer - delta
		if player.is_on_floor():
			air_jumps = 1 if mods.double else 0
		else:
			player.velocity.y -= GRAVITY * mods.gravity * delta
		var power: float = JUMP * sqrt(mods.jump)
		if jump_buffer > 0.0 and coyote > 0.0 and not crouched:
			player.velocity.y = power
			jump_buffer = 0.0
			coyote = 0.0
		elif pressed and air_jumps > 0 and coyote <= 0.0:
			player.velocity.y = power
			air_jumps -= 1

	if mods.noclip:
		player.position += player.velocity * delta
	else:
		_step_up(dir, delta)
		player.move_and_slide()
		for i in player.get_slide_collision_count():
			var hit := player.get_slide_collision(i)
			if hit.get_collider() is RigidBody3D:
				hit.get_collider().apply_central_impulse(-hit.get_normal() * 0.35)

	var flat := Vector2(player.position.x, player.position.z).limit_length(radius)
	player.position = Vector3(flat.x, player.position.y, flat.y)
	if player.position.y < kill_y:
		teleport(checkpoint)
		hud.notify("💦 ¡Ups! De vuelta al último punto")

	# El modelo no trae animaciones: el paso se simula con rebote y balanceo.
	if dir != Vector3.ZERO:
		walk_time += delta * speed * 3.0
		cat.rotation.y = lerp_angle(cat.rotation.y, atan2(dir.x, dir.z), 12.0 * delta)
		cat.position.y = absf(sin(walk_time)) * (0.03 if crouched else 0.08)
		cat.rotation.z = sin(walk_time) * 0.05
	else:
		cat.position.y = move_toward(cat.position.y, 0.0, delta)
		cat.rotation.z = move_toward(cat.rotation.z, 0.0, delta)
	_follow()


# Sube escalones bajos sin saltar.
func _step_up(dir: Vector3, delta: float) -> void:
	if dir == Vector3.ZERO or not player.is_on_floor():
		return
	var motion := Vector3(player.velocity.x, 0, player.velocity.z) * delta * 2.0
	if not player.test_move(player.global_transform, motion):
		return
	var up := player.global_transform.translated(Vector3(0, STEP, 0))
	if not player.test_move(player.global_transform, Vector3(0, STEP, 0)) and not player.test_move(up, motion):
		player.global_position.y += STEP


func _process(delta: float) -> void:
	time += delta
	near = -1
	var closest := REACH
	for i in npcs.size():
		var npc: Dictionary = npcs[i]
		var to: Vector3 = player.position - npc.at
		var d := to.length()
		npc.node.position.y = sin(time * 2.0 + i) * 0.03 + 0.03
		npc.node.rotation.y = lerp_angle(npc.node.rotation.y, atan2(to.x, to.z) if d < 9.0 else 0.0, 4.0 * delta)
		npc.mark.text = Game.marker(npc.info.name)
		if d < closest:
			closest = d
			near = i
	if talking >= 0 and near != talking:
		hud.hush()

	var zone := ""
	var best := INF
	for z in zones:
		if z.r < best and Vector2(player.position.x - z.x, player.position.z - z.z).length() < z.r:
			best = z.r
			zone = z.name
	if zone != here:
		here = zone
		if zone != "":
			Game.discover(zone)
	_shot()


# --shot=foto.png [--walk=0 --talk --panel=mods --frames=100]
func _shot() -> void:
	var path := Game.arg("shot", "")
	if path == "":
		return
	frame += 1
	bot = {"move": Vector2(-0.6, -1)} if frame < 50 and Game.arg("walk", "1") == "1" else {"move": Vector2.ZERO}
	if frame == 80:
		if Game.arg("talk", "") != "":
			talk()
		if Game.arg("panel", "") != "":
			hud.open(Game.arg("panel", ""))
	if frame == int(Game.arg("frames", "100")):
		get_viewport().get_texture().get_image().save_png(path)
		print("foto lista, Oliver en ", player.position, " fps=", Engine.get_frames_per_second())
		get_tree().quit()
