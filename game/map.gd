# Mapas de la web (campus, hospital, santuario, caverna, oficinas), generados con
#   node game/tools/export-web.mjs
extends "res://world.gd"

var data: Dictionary = {}
var dark: Array = []
var portals: Array = []
var in_portal := false
var base_sun := 0.75
var base_ambient := 0.4


func build() -> void:
	walk_speed = 4.5
	run_speed = 14.0
	var base := "res://assets/maps/" + Game.map_id
	var file := FileAccess.get_file_as_string(base + ".json")
	if file == "":
		OS.alert("Falta este mapa. Genéralo desde la raíz del proyecto con:\nnode game/tools/export-web.mjs", "Oliver Academy")
		return
	data = JSON.parse_string(file)
	spawn = Vector3(data.spawn[0], data.spawnY + 0.5, data.spawn[1])
	zones = data.zones
	buildings = data.buildings
	dark = zones.filter(func(z): return z.dark > 0)
	portals = data.portals
	_geometry(base + ".glb")
	if data.terrain == "river":
		_river()
	_signs()
	_lamps()
	for info in data.npcs:
		add_npc(info)
	if Game.map_id == "campus":
		for at in [Vector3(-12, 0, 20), Vector3(12, 0, 22), Vector3(-25, 0, 70), Vector3(26, 0, 66), Vector3(0, 0, 100), Vector3(-30, 0, 125)]:
			add_mob(at)
	for p in portals:
		label("🌀 Portal", Vector3(p.x, p.y + 6.5, p.z), 72, Color("#ffb347"))


func _geometry(path: String) -> void:
	var map := model(path)
	add_child(map)
	var shapes := {}  # una forma de colisión por malla, compartida
	for mi: MeshInstance3D in map.find_children("col_*", "MeshInstance3D", true, false):
		if not shapes.has(mi.mesh):
			var s: ConcavePolygonShape3D = mi.mesh.create_trimesh_shape()
			s.backface_collision = true
			shapes[mi.mesh] = s
		var body := StaticBody3D.new()
		var c := CollisionShape3D.new()
		c.shape = shapes[mi.mesh]
		body.add_child(c)
		mi.add_child(body)
		mi.layers = 0  # no se dibuja, pero sigue chocando


func _river() -> void:
	var water := PlaneMesh.new()
	water.size = Vector2(1400, 200)
	water.material = mat(Color(0.12, 0.52, 0.7, 0.9), 0.1)
	var mi := MeshInstance3D.new()
	mi.mesh = water
	mi.position = Vector3(0, -2.6, 336)
	add_child(mi)


func _signs() -> void:
	for s in data.signs:
		var board := Node3D.new()
		board.position = Vector3(s.x, s.y, s.z)
		board.rotation.y = s.ry
		box(Vector3(s.w, s.h, 0.06), Vector3.ZERO, Color("#1f3d33"), false, board)
		var text := Label3D.new()
		text.text = s.text
		text.font_size = 64
		# que quepa a lo alto y a lo ancho del cartel
		text.pixel_size = minf(s.h * 0.75 / 64.0, s.w * 0.92 / (64.0 * 0.55 * maxi(1, s.text.length())))
		text.modulate = Color("#fdfaf0")
		text.position.z = 0.045
		board.add_child(text)
		add_child(board)


# Luces de las lámparas interiores: sin sombras y apagadas a lo lejos.
func _lamps() -> void:
	for at in data.lights:
		var l := OmniLight3D.new()
		l.position = Vector3(at[0], at[1], at[2])
		l.light_color = Color("#ffe6bf")
		l.light_energy = 0.9
		l.omni_range = 9.0
		l.distance_fade_enabled = true
		l.distance_fade_begin = 25.0
		l.distance_fade_length = 10.0
		add_child(l)


func _process(delta: float) -> void:
	super(delta)
	if data.is_empty():
		return
	# Cueva: las zonas oscuras apagan la luz del cielo al entrar.
	var d := 0.0
	for z in dark:
		var dist := Vector2(player.position.x - z.x, player.position.z - z.z).length()
		d = maxf(d, z.dark * (1.0 - smoothstep(z.r * 0.7, z.r * 1.5, dist)))
	sun_light.light_energy = base_sun * (1.0 - 0.9 * d)
	environment.ambient_light_energy = base_ambient * (1.0 - 0.9 * d)
	environment.background_energy_multiplier = 1.0 - 0.6 * d
	var on := portals.any(func(p): return Vector2(player.position.x - p.x, player.position.z - p.z).length() < 2.5)
	if on and not in_portal:
		hud.open("map")
	in_portal = on
