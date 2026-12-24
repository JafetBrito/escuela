# Base de todos los mundos: cielo, Jafet y su mascota Oliver (andar, correr,
# saltar, agacharse, volar), cámara, personajes, zonas e interfaz.
# Cada mapa implementa build().
extends Node3D

const HUD := preload("res://menus.gd")
const Duel := preload("res://duel.gd")
const GRAVITY := 16.0
const JUMP := 6.0
const STEP := 0.22  # altura que se sube sin saltar
const STAND := {"jafet": 1.7, "oliver": 0.9}
const CROUCH := {"jafet": 1.1, "oliver": 0.5}
# Medidas de cada humano en su propio modelo (alto 1, centro en 0): ver pose.gdshader
const POSE := {
	"hombre.glb": {"shoulder_y": 0.18, "shoulder_z": 0.11, "waist_y": -0.06, "leg_y": -0.05, "drop": 0.66},
	"mujer.glb": {"shoulder_y": 0.245, "shoulder_z": 0.095, "waist_y": 0.17, "leg_y": -0.22, "drop": 1.33},
}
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
var rigs := {}  # "jafet" y "oliver": uno lo controlas, el otro acompaña
var trail: Array[Vector3] = []
var flashlight: SpotLight3D
var cooldowns := {}
var effects := {}  # habilidad → segundos que le quedan
var muted := false
var mobs: Array = []
var near_mob := -1
var walk_dir := Vector3.ZERO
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
var buildings: Array = []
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
	Game.changed.connect(_on_changed)
	_looks = _look_key()
	if Game.pending_zone != "":
		go_inside(Game.pending_zone)
		hud.show_school(Game.pending_zone)
		Game.pending_zone = ""


var _looks := ""


func _look_key() -> String:
	return str([Game.save.avatar, Game.save.mascot, Game.save.skin, Game.save.equipped])


# Si cambias de avatar, mascota o ropa, se rehacen los modelos.
func _on_changed() -> void:
	if _look_key() != _looks:
		_looks = _look_key()
		refresh_looks()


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


func interact() -> void:
	if near >= 0:
		talk()
	elif near_mob >= 0:
		hud.start_duel(mobs[near_mob])
	elif hud.school_here() != "-":
		hud.enter_school()


# Te deja a la puerta de un edificio, mirando hacia él.
func go_to_zone(zone_name: String) -> void:
	for z in zones:
		if z.name == zone_name:
			var center := Vector3(z.x, z.y, z.z)
			var out := (Vector3(0, z.y, 30) - center).normalized()  # hacia el centro del campus
			yaw = atan2(out.x, out.z)
			teleport(center + out * z.r * 0.8 + Vector3(0, 1.5, 0))
			return


# Te mete dentro de un edificio, justo tras la puerta.
func go_inside(zone_name: String) -> void:
	for b: Dictionary in buildings:
		if b.name != zone_name:
			continue
		var out := Vector3(0, 0, 1).rotated(Vector3.UP, b.rot)  # hacia la puerta
		yaw = atan2(out.x, out.z)
		pitch = -0.25
		arm.spring_length = 3.0
		teleport(Vector3(b.x, b.y, b.z) + out * (b.d / 2.0 - 3.0) + Vector3(0, 0.8, 0))
		return
	go_to_zone(zone_name)


func talk() -> void:
	if near < 0:
		return
	var npc: Dictionary = npcs[near]
	talking = near
	var text := Game.talk(npc.info.name)
	if text == "":
		text = npc.info.lines[npc.line % npc.info.lines.size()]
		npc.line += 1
	if npc.info.get("teacher", false):
		hud.open("vrclasses")
		return
	speak(text)
	if npc.info.name == "Mercader Korin":
		hud.open("shop")
		hud.notify("Korin: " + text)
	else:
		hud.say(npc.info.name, Color(npc.info.color), text)


# Voz de Windows (si hay una en español instalada).
func speak(text: String) -> void:
	if muted or not DisplayServer.has_feature(DisplayServer.FEATURE_TEXT_TO_SPEECH):
		return
	var voices := DisplayServer.tts_get_voices_for_language("es")
	DisplayServer.tts_stop()
	if not voices.is_empty():
		DisplayServer.tts_speak(text, voices[0])


# ── Bugs de código (como en el campus de la web) ──
func add_mob(at: Vector3) -> void:
	var info: Dictionary = Game.data.mobs["bug-de-codigo"]
	var node := Node3D.new()
	node.position = at
	var body := SphereMesh.new()
	body.radius = 0.4
	body.height = 0.55
	body.radial_segments = 8
	body.rings = 4
	body.material = mat(Color(info.color))
	var mi := MeshInstance3D.new()
	mi.mesh = body
	mi.position.y = 0.35
	node.add_child(mi)
	label("%s %s  Nv.%d" % [info.icon, info.name, info.level], Vector3(0, 1.2, 0), 40, Color("#fca5a5"), node)
	add_child(node)
	mobs.append({"root": node, "home": at, "name": info.name, "icon": info.icon, "color": info.color,
		"hp": float(info.maxHp), "level": int(info.level), "loot": info.loot, "mob": true})


func remove_mob(foe: Dictionary) -> void:
	for i in mobs.size():
		if mobs[i].root == foe.get("root"):
			mobs[i].root.queue_free()
			mobs.remove_at(i)
			near_mob = -1
			return


# ── Jafet, Oliver y cámara ──
func _player() -> void:
	player = CharacterBody3D.new()
	player.floor_snap_length = 0.3
	col = CollisionShape3D.new()
	shape = CapsuleShape3D.new()
	shape.radius = 0.25
	col.shape = shape
	player.add_child(col)
	_set_height(STAND[Game.who])
	player.position = spawn
	checkpoint = spawn
	add_child(player)
	refresh_looks()
	flashlight = SpotLight3D.new()
	flashlight.spot_range = 18.0
	flashlight.spot_angle = 32.0
	flashlight.light_energy = 4.0
	flashlight.visible = false
	add_child(flashlight)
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
	reset_buddy()


func buddy() -> String:
	return "oliver" if Game.who == "jafet" else "jafet"


# Crea (o rehace) los dos modelos según avatar, mascota, color y adornos.
func refresh_looks() -> void:
	for who in ["jafet", "oliver"]:
		var at := Transform3D(Basis.from_euler(Vector3(0, PI, 0)), spawn)
		if rigs.has(who):
			at = rigs[who].transform
			rigs[who].queue_free()
		var info: Dictionary = Game.avatar() if who == "jafet" else Game.mascot()
		var rig := _make_rig(info, who)
		rig.transform = at
		if who == "oliver":
			_dress(rig.get_child(0), info)
		add_child(rig)
		rigs[who] = rig


# Un personaje de jugador: avatar ("jafet") o mascota ("oliver").
func _make_rig(info: Dictionary, who: String) -> Node3D:
	var m := model(info.model)
	var holder := Node3D.new()  # la orientación propia de cada modelo
	holder.rotation.y = info.rot
	holder.add_child(m)
	var b := _bounds(m)
	if info.model == "res://assets/oliver.glb":
		m.scale = Vector3.ONE * 1.8
		m.position = Vector3.ZERO
	else:
		var tall: float = 1.7 if who == "jafet" else (0.65 if info.name == "Gato" else 0.95)
		var k := tall / maxf(b.size.y, 0.001)
		var center := b.get_center()
		m.scale *= k
		m.position = Vector3(-center.x, -b.position.y, -center.z) * k
	var rig := Node3D.new()
	var body := Node3D.new()  # lo que rebota al andar
	body.add_child(holder)
	rig.add_child(body)
	rig.set_meta("pose", _pose(m, info.model))
	return rig


# ── Los demás jugadores ──
var remotes := {}  # id -> {rig, pet, looks}


func _sync_remotes(delta: float) -> void:
	for id: String in remotes.keys():
		var other: Dictionary = Online.players.get(id, {})
		if other.get("pos") == null or remotes[id].looks != [other.name, other.avatar, other.mascot]:
			remotes[id].rig.queue_free()
			remotes[id].pet.queue_free()
			remotes.erase(id)
	for id: String in Online.players:
		var other: Dictionary = Online.players[id]
		if other.pos == null:
			continue
		if not remotes.has(id):
			remotes[id] = _make_remote(other)
		var rig: Node3D = remotes[id].rig
		var pet: Node3D = remotes[id].pet
		var moving := _flat(rig.position, other.pos) > 0.05
		rig.position = rig.position.lerp(other.pos, minf(1.0, 10.0 * delta))
		rig.rotation.y = lerp_angle(rig.rotation.y, other.ry, 10.0 * delta)
		_animate(rig, moving, delta)
		# su Oliver le sigue un paso por detrás
		var behind: Vector3 = rig.position - Vector3(sin(rig.rotation.y), 0, cos(rig.rotation.y)) * 1.1
		if _flat(pet.position, behind) > 0.1:
			pet.rotation.y = atan2(behind.x - pet.position.x, behind.z - pet.position.z)
		_animate(pet, moving, delta)
		pet.position = pet.position.lerp(behind, minf(1.0, 6.0 * delta))


func _make_remote(other: Dictionary) -> Dictionary:
	var avatar: Dictionary = Game.data.avatars.filter(func(a): return a.id == other.avatar)[0]
	var mascot: Dictionary = Game.data.mascots.filter(func(m): return int(m.id) == other.mascot)[0]
	var rig := _make_rig(avatar, "jafet")
	var pet := _make_rig(mascot, "oliver")
	rig.position = other.pos
	pet.position = other.pos
	add_child(rig)
	add_child(pet)
	label(other.name, Vector3(0, 2.1, 0), 44, Color("#7dd3fc"), rig)
	return {"rig": rig, "pet": pet, "looks": [other.name, other.avatar, other.mascot]}


func _pose(m: Node3D, path: String) -> Array:
	var made: Array = []
	var sizes = POSE.get(path.get_file())
	if sizes == null:
		return made
	for mi: MeshInstance3D in m.find_children("*", "MeshInstance3D", true, false):
		var to_model := mi.transform
		var parent := mi.get_parent()
		while parent != m:
			to_model = parent.transform * to_model
			parent = parent.get_parent()
		for s in mi.mesh.get_surface_count():
			var old := mi.get_active_material(s) as BaseMaterial3D
			var mat_pose := ShaderMaterial.new()
			mat_pose.shader = preload("res://pose.gdshader")
			if old:
				mat_pose.set_shader_parameter("albedo", old.albedo_color)
				mat_pose.set_shader_parameter("albedo_tex", old.albedo_texture)
				mat_pose.set_shader_parameter("orm_tex", old.roughness_texture)
				mat_pose.set_shader_parameter("normal_tex", old.normal_texture if old.normal_enabled else null)
				mat_pose.set_shader_parameter("roughness_mul", old.roughness)
				mat_pose.set_shader_parameter("metallic_mul", old.metallic)
			mat_pose.set_shader_parameter("to_model", Projection(to_model))
			mat_pose.set_shader_parameter("from_model", Projection(to_model.affine_inverse()))
			for key: String in sizes:
				mat_pose.set_shader_parameter(key, sizes[key])
			mi.set_surface_override_material(s, mat_pose)
			made.append(mat_pose)
	return made


func _dress(body: Node3D, info: Dictionary) -> void:
	for skin: Dictionary in Game.data.skins:
		if skin.id == Game.save.skin and skin.color != null:
			var tint := mat(Color(Color(skin.color), 0.45))
			for mi: MeshInstance3D in body.find_children("*", "MeshInstance3D", true, false):
				mi.material_overlay = tint
	var icons := ""
	for id in Game.save.equipped:
		var item: Dictionary = Game.item_info(id)
		if item.kind == "cosmetic" or (item.kind == "equipment" and item.owner == "oliver"):
			icons += item.icon
	if icons != "":
		label(icons, Vector3(0, 0.95 if info.name == "Gato Naranja" else 1.2, 0), 40, Color.WHITE, body)


# El acompañante vuelve justo detrás de ti.
func reset_buddy() -> void:
	trail.clear()
	var back := Vector3(0.7, 0, 1.0).rotated(Vector3.UP, yaw)
	rigs[buddy()].position = player.position + back
	rigs[Game.who].position = player.position


func switch_character() -> void:
	var next := buddy()
	if STAND[next] > shape.height and player.test_move(player.global_transform, Vector3(0, STAND[next] - shape.height, 0)):
		hud.notify("Aquí no cabe %s" % ("Oliver" if next == "oliver" else Game.save.name))
		return
	var there: Vector3 = rigs[next].position
	Game.who = next
	crouched = false
	_set_height(STAND[next])
	if Game.stay:  # cada uno donde lo dejaste
		player.position = there
		player.velocity = Vector3.ZERO
		checkpoint = there
		trail.clear()
	else:
		reset_buddy()
	cooldowns.clear()
	Game.changed.emit()


func toggle_stay() -> void:
	Game.stay = not Game.stay
	trail.clear()
	var other: String = "Oliver" if buddy() == "oliver" else Game.save.name
	hud.notify("%s %s" % [other, "se queda aquí" if Game.stay else "te sigue"])
	Game.changed.emit()


func _set_height(h: float) -> void:
	shape.height = h
	col.position.y = h / 2.0


func teleport(to: Vector3) -> void:
	player.position = to
	player.velocity = Vector3.ZERO
	checkpoint = to
	if not Game.stay:
		reset_buddy()


func _follow() -> void:
	var eye: float = 0.6 if crouched else 1.2
	if Game.who == "jafet":
		eye = 1.0 if crouched else 1.6
	arm.position = player.position + Vector3(0, eye, 0)
	arm.rotation = Vector3(pitch, yaw, 0)


# ── Habilidades (teclas 1 a 4) ──
func cast(slot: int) -> void:
	var list := Game.skills()
	if slot >= list.size():
		return
	var id: String = list[slot]
	var skill: Dictionary = Game.data.skills[id]
	if cooldowns.get(id, 0.0) > 0.0:
		return
	if Game.energy < skill.cost:
		hud.notify("⚡ Sin energía para %s" % skill.name)
		return
	Game.energy -= skill.cost
	cooldowns[id] = skill.cooldown
	effects[id] = 3.0
	_burst(Color(skill.color))
	if id == "pounce":  # salto felino de verdad
		player.velocity.y = 7.0
		effects[id] = 0.6
	hud.notify("%s %s" % [skill.icon, skill.name])
	if near_mob >= 0:
		hud.start_duel(mobs[near_mob])


func _burst(color: Color) -> void:
	var p := CPUParticles3D.new()
	var dot := SphereMesh.new()
	dot.radius = 0.05
	dot.height = 0.1
	var m := mat(color)
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	dot.material = m
	p.mesh = dot
	p.one_shot = true
	p.explosiveness = 0.9
	p.amount = 40
	p.lifetime = 0.7
	p.direction = Vector3.UP
	p.spread = 180.0
	p.initial_velocity_min = 1.5
	p.initial_velocity_max = 3.0
	p.position = player.position + Vector3(0, shape.height * 0.6, 0)
	add_child(p)
	p.finished.connect(p.queue_free)
	p.emitting = true


func toggle_flashlight() -> void:
	if not Game.owns("linterna"):
		hud.notify("🔦 Aún no tienes linterna: cómprala en la tienda")
		return
	flashlight.visible = not flashlight.visible


func take_photo() -> void:
	DirAccess.make_dir_recursive_absolute("user://fotos")
	var file := "user://fotos/foto_%d.png" % Time.get_unix_time_from_system()
	get_viewport().get_texture().get_image().save_png(file)
	hud.notify("📸 Foto guardada en " + ProjectSettings.globalize_path(file))


func _unhandled_input(event: InputEvent) -> void:
	if hud.blocking():
		return
	if event is InputEventMouseMotion and event.button_mask != 0:
		var s: float = Game.setting("sensitivity", 1.0)
		yaw -= event.relative.x * 0.005 * s
		pitch = clampf(pitch - event.relative.y * 0.004 * s, -1.3, 0.4)
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			arm.spring_length = maxf(1.5, arm.spring_length - 0.5)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			arm.spring_length = minf(30.0 if OS.is_debug_build() else 10.0, arm.spring_length + 0.5)
	elif event is InputEventKey and event.pressed and not event.echo and not hud.blocking():
		match event.physical_keycode:
			KEY_E:
				interact()
			KEY_TAB:
				switch_character()
			KEY_Q:
				toggle_stay()
			KEY_F:
				toggle_flashlight()
			KEY_1, KEY_2, KEY_3, KEY_4:
				cast(event.physical_keycode - KEY_1)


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
	var hero: Node3D = rigs[Game.who]
	var full: float = STAND[Game.who]
	var low: float = CROUCH[Game.who]
	hero.scale = Vector3.ONE * mods.size
	rigs[buddy()].scale = Vector3.ONE

	# Agacharse: la cápsula se encoge; solo se levanta si hay espacio encima.
	if want_crouch and not flying and not crouched:
		crouched = true
		_set_height(low)
	elif crouched and (flying or not want_crouch):
		if flying or not player.test_move(player.global_transform, Vector3(0, full - low, 0)):
			crouched = false
			_set_height(full)
	if crouched:
		hero.scale.y *= low / full + 0.05

	var dir := Vector3(input.x, 0, input.y).rotated(Vector3.UP, yaw).limit_length()
	var speed: float = (run_speed if running else walk_speed) * mods.speed * (0.45 if crouched else 1.0)
	player.velocity.x = dir.x * speed
	player.velocity.z = dir.z * speed

	if effects.has("pounce"):
		var ahead := Vector3(0, 0, 8.0).rotated(Vector3.UP, rigs[Game.who].rotation.y)
		player.velocity.x = ahead.x
		player.velocity.z = ahead.z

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

	walk_dir = dir
	hero.position = player.position
	if dir != Vector3.ZERO:
		walk_time += delta * speed * 3.0
		hero.rotation.y = lerp_angle(hero.rotation.y, atan2(dir.x, dir.z), 12.0 * delta)
	_animate(hero, dir != Vector3.ZERO, delta)
	_move_buddy(delta)
	_follow()


# Los modelos no traen animaciones: el paso se simula con rebote y balanceo.
func _animate(rig: Node3D, moving: bool, delta: float) -> void:
	var body: Node3D = rig.get_child(0)
	var swing: float = move_toward(rig.get_meta("swing", 0.0), 0.45 if moving else 0.0, delta * 4.0)
	rig.set_meta("swing", swing)
	for m: ShaderMaterial in rig.get_meta("pose", []):
		m.set_shader_parameter("swing", swing)
		m.set_shader_parameter("phase", walk_time)
	if moving:
		body.position.y = absf(sin(walk_time)) * 0.07
		body.rotation.z = sin(walk_time) * 0.05
	else:
		body.position.y = move_toward(body.position.y, 0.0, delta)
		body.rotation.z = move_toward(body.rotation.z, 0.0, delta)


func _flat(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


# El acompañante pisa por donde pisaste: así no atraviesa paredes.
func _move_buddy(delta: float) -> void:
	var rig: Node3D = rigs[buddy()]
	if Game.stay:
		_animate(rig, false, delta)
		return
	if trail.is_empty() or _flat(trail[-1], player.position) > 0.1:
		trail.append(player.position)
	# tira del rastro lo que ya quede a más de 1,3 m por detrás de ti
	var behind := 0.0
	var target := rig.position
	for i in range(trail.size() - 1, 0, -1):
		behind += _flat(trail[i], trail[i - 1])
		if behind >= 1.3:
			target = trail[i - 1]
			for j in i - 1:
				trail.pop_front()
			break
	if walk_dir == Vector3.ZERO and player.is_on_floor() and Vector2(target.x - player.position.x, target.z - player.position.z).length() < 2.0:
		# parado: que no se quede flotando donde lo dejó un salto o un viaje
		target.y = player.position.y
	var step := target - rig.position
	rig.position = rig.position.lerp(target, minf(1.0, 10.0 * delta))
	var moving := Vector2(step.x, step.z).length() > 0.05
	if moving:
		rig.rotation.y = lerp_angle(rig.rotation.y, atan2(step.x, step.z), 10.0 * delta)
	_animate(rig, moving, delta)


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
	if rigs.has("jafet"):
		Online.place(Game.map_id, rigs.jafet.position, rigs.jafet.rotation.y, delta)
	_sync_remotes(delta)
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
	_update_hero(delta)
	_shot()


func _update_hero(delta: float) -> void:
	Game.energy = minf(100.0, Game.energy + 6.0 * delta)
	Game.hp = minf(Game.max_hp(), Game.hp + 2.0 * delta)
	for id in cooldowns:
		cooldowns[id] = maxf(0.0, cooldowns[id] - delta)
	near_mob = -1
	for i in mobs.size():
		var mob: Dictionary = mobs[i]
		var home: Vector3 = mob.home
		mob.root.position = home + Vector3(sin(time * 0.6 + i * 2.0), 0, cos(time * 0.4 + i)) * 2.5
		if player.position.distance_to(mob.root.position) < 2.5:
			near_mob = i
	flashlight.position = player.position + Vector3(0, shape.height, 0)
	flashlight.rotation = Vector3(pitch * 0.4, yaw, 0)
	# efectos de las habilidades sobre quien controlas
	var see_through := 0.0
	var rainbow := false
	for id in effects.keys():
		effects[id] -= delta
		if effects[id] <= 0.0:
			effects.erase(id)
			continue
		if id in ["shadow_stalk", "ghost_form", "camouflage_coat"]:
			see_through = 0.75
		rainbow = rainbow or id == "chromatic_fur"
	for mi: MeshInstance3D in rigs[Game.who].find_children("*", "MeshInstance3D", true, false):
		mi.transparency = see_through
	rigs[Game.who].get_child(0).scale = Vector3.ONE * (1.0 + (0.08 * sin(time * 20.0) if rainbow else 0.0))


# --shot=foto.png [--walk=0 --talk --panel=mods --frames=100]
func _shot() -> void:
	var path := Game.arg("shot", "")
	if path == "":
		return
	frame += 1
	bot = {"move": Vector2(-0.6, -1)} if frame < 50 and Game.arg("walk", "1") == "1" else {"move": Vector2.ZERO}
	if frame == 80:
		if Game.arg("talk", "") != "":
			interact()
		if Game.arg("panel", "") != "":
			hud.open(Game.arg("panel", ""))
	if frame == int(Game.arg("frames", "100")):
		get_viewport().get_texture().get_image().save_png(path)
		print("foto lista, Oliver en ", player.position, " fps=", Engine.get_frames_per_second())
		get_tree().quit()
