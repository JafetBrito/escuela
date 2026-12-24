# Plaza de Oliver Academy (alpha 0.2): todo se arma por código, sin escenas.
# Controles: WASD/flechas, Shift corre, Espacio salta, arrastrar el ratón gira,
# rueda acerca, Esc sale.
# Prueba sin manos: godot --path game -- --shot=C:/ruta/foto.png
extends Node3D

# ponytail: la naturaleza (Kenney, CC0) se lee de ../public para no duplicarla;
# al exportar un instalador habrá que copiarla dentro de game/.
const NATURE := "res://../public/MODELOS 3D/MAPA MUNDO/"
var radius := 17.0  # borde caminable
var walk_speed := 3.2
var run_speed := 6.5

var player: CharacterBody3D
var cat: Node3D
var arm: SpringArm3D
var yaw := 0.0
var pitch := -0.32
var walk_time := 0.0
var cache := {}
var shot_path := ""
var environment: Environment
var sun_light: DirectionalLight3D
var frame := 0


func _ready() -> void:
	shot_path = _arg("shot", "")
	_sky_and_light()
	_ground()
	_fountain()
	_garden()
	_player()
	_hud()


# Argumentos tras "--": --clave=valor (para las fotos de prueba).
func _arg(key: String, fallback: String) -> String:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--%s=" % key):
			return a.trim_prefix("--%s=" % key)
	return fallback


func _sky_and_light() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#3b6fd4")
	sky_mat.sky_horizon_color = Color("#f6c9a0")
	sky_mat.ground_horizon_color = Color("#f6c9a0")
	sky_mat.ground_bottom_color = Color("#2c3a4f")
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = Sky.new()
	env.sky.sky_material = sky_mat
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.45
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.fog_enabled = true
	env.fog_light_color = Color("#e8c3a8")
	env.fog_density = 0.004
	environment = env
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-38, 35, 0)
	sun.light_color = Color("#ffe2bd")
	sun.light_energy = 0.85
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 50.0
	sun_light = sun
	add_child(sun)


func _mat(color: Color, roughness := 0.9) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = roughness
	return m


func _cylinder(radius: float, height: float, color: Color, pos: Vector3, roughness := 0.9) -> void:
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = height
	mesh.radial_segments = 48
	mesh.material = _mat(color, roughness)
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	add_child(mi)


func _solid(shape: Shape3D, pos: Vector3) -> void:
	var body := StaticBody3D.new()
	var col := CollisionShape3D.new()
	col.shape = shape
	body.add_child(col)
	body.position = pos
	add_child(body)


func _round_solid(radius: float, pos: Vector3) -> void:
	var shape := CylinderShape3D.new()
	shape.radius = radius
	shape.height = 3.0
	_solid(shape, pos + Vector3(0, 1.5, 0))


func _ground() -> void:
	_solid(WorldBoundaryShape3D.new(), Vector3.ZERO)
	_cylinder(60.0, 0.2, Color("#3f7a34"), Vector3(0, -0.11, 0))
	_cylinder(7.5, 0.04, Color("#8f7f68"), Vector3(0, 0.0, 0))
	_cylinder(6.6, 0.04, Color("#a8957a"), Vector3(0, 0.005, 0))
	for dir in [Vector3.FORWARD, Vector3.BACK, Vector3.LEFT, Vector3.RIGHT]:
		var path := BoxMesh.new()
		path.size = Vector3(2.0 if dir.x == 0.0 else 11.0, 0.02, 11.0 if dir.x == 0.0 else 2.0)
		path.material = _mat(Color("#a8957a"))
		var mi := MeshInstance3D.new()
		mi.mesh = path
		mi.position = dir * 12.5 + Vector3(0, -0.005, 0)
		add_child(mi)


func _fountain() -> void:
	_cylinder(2.2, 0.5, Color("#b8b2a8"), Vector3(0, 0.25, 0))
	_cylinder(1.95, 0.04, Color("#3aa7e0"), Vector3(0, 0.51, 0), 0.05)
	_cylinder(0.3, 1.5, Color("#d9d3c7"), Vector3(0, 1.0, 0))
	_cylinder(0.75, 0.18, Color("#d9d3c7"), Vector3(0, 1.75, 0))
	_round_solid(2.25, Vector3.ZERO)
	var water := CPUParticles3D.new()
	var drop := SphereMesh.new()
	drop.radius = 0.035
	drop.height = 0.07
	drop.material = _mat(Color("#9fdcff"), 0.1)
	water.mesh = drop
	water.amount = 140
	water.lifetime = 0.9
	water.direction = Vector3.UP
	water.spread = 22.0
	water.initial_velocity_min = 2.2
	water.initial_velocity_max = 3.0
	water.position = Vector3(0, 1.85, 0)
	add_child(water)


# Carga un .glb una sola vez y devuelve copias.
func _model(path: String, lit := true) -> Node3D:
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


func _prop(model: String, pos: Vector3, size: float, turn := 0.0) -> void:
	var n := _model(NATURE + model + ".glb")
	n.position = pos
	n.scale = Vector3.ONE * size
	n.rotation.y = turn
	add_child(n)


func _garden() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 7  # el mismo jardín en cada arranque
	var trees := ["tree_oak", "tree_detailed", "tree_pineRoundC", "tree_pineTallA", "tree_oak_fall"]
	for i in 34:
		var a := TAU * i / 34.0 + rng.randf_range(-0.06, 0.06)
		if _on_path(a):
			continue
		var p := Vector3(cos(a), 0, sin(a)) * rng.randf_range(13.0, 17.5)
		_prop(trees[rng.randi() % trees.size()], p, rng.randf_range(2.8, 4.2), rng.randf() * TAU)
		_round_solid(0.45, p)
	for i in 260:
		var a := rng.randf() * TAU
		if _on_path(a):
			continue
		var p := Vector3(cos(a), 0, sin(a)) * rng.randf_range(8.0, 24.0)
		var deco: String = ["grass", "grass", "grass_large", "plant_bush", "rock_smallA"][rng.randi() % 5]
		_prop(deco, p, rng.randf_range(1.2, 2.2), rng.randf() * TAU)
	for i in 8:
		var a := TAU * i / 8.0 + TAU / 16.0
		var p := Vector3(cos(a), 0, sin(a)) * 8.4
		_prop("plant_bushLarge", p, 2.2)
		_round_solid(0.5, p)
	_prop("sign", Vector3(2.0, 0, 7.0), 3.0, PI)
	var title := Label3D.new()
	title.text = "Plaza de Oliver Academy"
	title.font_size = 96
	title.outline_size = 24
	title.pixel_size = 0.006
	title.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	title.position = Vector3(0, 3.1, 0)
	add_child(title)


func _exit_tree() -> void:
	for n in cache.values():
		n.free()


func _on_path(angle: float) -> bool:
	return absf(sin(angle * 2.0)) < 0.2  # deja libres los cuatro caminos


func _player() -> void:
	player = CharacterBody3D.new()
	var col := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.35
	capsule.height = 1.0
	col.shape = capsule
	col.position.y = 0.5
	player.add_child(col)
	cat = Node3D.new()
	var model := _model("res://assets/oliver.glb", false)
	model.scale = Vector3.ONE * 1.8
	cat.add_child(model)
	cat.rotation.y = PI
	player.add_child(cat)
	player.position = Vector3(0, 0, 6.0)
	add_child(player)
	arm = SpringArm3D.new()
	arm.spring_length = 4.5
	arm.margin = 0.2
	arm.add_excluded_object(player.get_rid())
	add_child(arm)
	yaw = float(_arg("yaw", str(yaw)))
	pitch = float(_arg("pitch", str(pitch)))
	arm.spring_length = float(_arg("dist", str(arm.spring_length)))
	var cam := Camera3D.new()
	cam.fov = 65.0
	arm.add_child(cam)
	_follow()


func _follow() -> void:
	arm.position = player.position + Vector3(0, 1.3, 0)
	arm.rotation = Vector3(pitch, yaw, 0)


func _hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var help := Label.new()
	help.text = "WASD / flechas: caminar   ·   Shift: correr   ·   Espacio: saltar\nArrastra el ratón: girar   ·   Rueda: acercar   ·   Esc: salir"
	help.position = Vector2(16, 12)
	var credit := Label.new()
	credit.text = "Gato: \"Orange Cat\" de ilhamtr (CC BY 4.0) · Naturaleza: Kenney (CC0)"
	credit.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT, Control.PRESET_MODE_MINSIZE, 12)
	credit.grow_vertical = Control.GROW_DIRECTION_BEGIN
	for l in [help, credit]:
		l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
		l.add_theme_constant_override("outline_size", 6)
		layer.add_child(l)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask != 0:
		yaw -= event.relative.x * 0.005
		pitch = clampf(pitch - event.relative.y * 0.004, -1.2, 0.1)
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			arm.spring_length = maxf(2.0, arm.spring_length - 0.5)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			arm.spring_length = minf(10.0, arm.spring_length + 0.5)
	elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		get_tree().quit()


func _key(a: Key, b: Key) -> float:
	return 1.0 if Input.is_physical_key_pressed(a) or Input.is_physical_key_pressed(b) else 0.0


func _physics_process(delta: float) -> void:
	var input := Vector2(_key(KEY_D, KEY_RIGHT) - _key(KEY_A, KEY_LEFT), _key(KEY_S, KEY_DOWN) - _key(KEY_W, KEY_UP))
	if shot_path != "" and frame < 50 and _arg("walk", "1") == "1":
		input = Vector2(-0.6, -1)
	var dir := Vector3(input.x, 0, input.y).rotated(Vector3.UP, yaw).limit_length()
	var speed := run_speed if Input.is_physical_key_pressed(KEY_SHIFT) else walk_speed
	player.velocity.x = dir.x * speed
	player.velocity.z = dir.z * speed
	if not player.is_on_floor():
		player.velocity.y -= 16.0 * delta
	elif Input.is_physical_key_pressed(KEY_SPACE):
		player.velocity.y = 6.0
	player.move_and_slide()
	var flat := Vector2(player.position.x, player.position.z).limit_length(radius)
	player.position = Vector3(flat.x, player.position.y, flat.y)

	# El modelo no trae animaciones: el paso se simula con rebote y balanceo.
	if dir != Vector3.ZERO:
		walk_time += delta * speed * 3.0
		cat.rotation.y = lerp_angle(cat.rotation.y, atan2(dir.x, dir.z), 12.0 * delta)
		cat.position.y = absf(sin(walk_time)) * 0.08
		cat.rotation.z = sin(walk_time) * 0.05
	else:
		cat.position.y = move_toward(cat.position.y, 0.0, delta)
		cat.rotation.z = move_toward(cat.rotation.z, 0.0, delta)
	_follow()


func _process(_delta: float) -> void:
	if shot_path == "":
		return
	frame += 1
	if frame == int(_arg("frames", "100")):
		get_viewport().get_texture().get_image().save_png(shot_path)
		print("foto lista, Oliver en ", player.position, " fps=", Engine.get_frames_per_second())
		get_tree().quit()
