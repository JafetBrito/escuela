# Campus Universitario: el mismo mapa que la web, generado con
#   node game/tools/export-campus.mjs
# Reutiliza cielo, cámara y a Oliver de la plaza (main.gd).
extends "res://main.gd"

var zones: Array = []
var zone_label: Label
var data: Dictionary = {}


func _ready() -> void:
	shot_path = _arg("shot", "")
	radius = 600.0
	walk_speed = 4.5
	run_speed = 14.0
	_sky_and_light()
	environment.fog_density = 0.0016
	environment.tonemap_exposure = 0.82
	environment.glow_enabled = false
	sun_light.directional_shadow_max_distance = 140.0
	var file := FileAccess.get_file_as_string("res://assets/campus.json")
	if file == "":
		OS.alert("Falta el campus. Genéralo con:\nnode game/tools/export-campus.mjs", "Oliver Academy")
		get_tree().quit()
		return
	data = JSON.parse_string(file)
	zones = data.zones
	_campus()
	_river()
	_signs()
	_player()
	# Inicio del mapa, o --pos=x,z para las fotos de prueba.
	var at := _arg("pos", "%s,%s" % [data.spawn[0], data.spawn[1]]).split(",")
	player.position = Vector3(float(at[0]), 2.0, float(at[1]))
	_follow()
	_hud()
	zone_label = Label.new()
	zone_label.add_theme_font_size_override("font_size", 30)
	zone_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	zone_label.add_theme_constant_override("outline_size", 8)
	zone_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP, Control.PRESET_MODE_MINSIZE, 80)
	zone_label.grow_horizontal = Control.GROW_DIRECTION_BOTH
	var layer := CanvasLayer.new()
	layer.add_child(zone_label)
	add_child(layer)


func _campus() -> void:
	var campus := _model("res://assets/campus.glb", false)
	add_child(campus)
	var shapes := {}  # una forma de colisión por malla, compartida
	for mi: MeshInstance3D in campus.find_children("col_*", "MeshInstance3D", true, false):
		if not shapes.has(mi.mesh):
			var shape: ConcavePolygonShape3D = mi.mesh.create_trimesh_shape()
			shape.backface_collision = true
			shapes[mi.mesh] = shape
		var body := StaticBody3D.new()
		var col := CollisionShape3D.new()
		col.shape = shapes[mi.mesh]
		body.add_child(col)
		mi.add_child(body)
		mi.layers = 0  # no se dibuja, pero sigue chocando


func _river() -> void:
	var water := PlaneMesh.new()
	water.size = Vector2(1400, 200)
	var m := _mat(Color(0.12, 0.52, 0.7, 0.9), 0.1)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	water.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = water
	mi.position = Vector3(0, -2.6, 336)
	add_child(mi)


func _signs() -> void:
	for s in data.signs:
		var board := Node3D.new()
		board.position = Vector3(s.x, s.y, s.z)
		board.rotation.y = s.ry
		var box := BoxMesh.new()
		box.size = Vector3(s.w, s.h, 0.06)
		box.material = _mat(Color("#1f3d33"))
		var back := MeshInstance3D.new()
		back.mesh = box
		board.add_child(back)
		var text := Label3D.new()
		text.text = s.text
		text.font_size = 64
		# que quepa a lo alto y a lo ancho del cartel
		text.pixel_size = minf(s.h * 0.75 / 64.0, s.w * 0.92 / (64.0 * 0.55 * maxi(1, s.text.length())))
		text.modulate = Color("#fdfaf0")
		text.position.z = 0.045
		board.add_child(text)
		add_child(board)


func _process(delta: float) -> void:
	super(delta)
	if player == null:
		return
	var here := ""
	var best := INF
	for z in zones:
		var d := Vector2(player.position.x - z.x, player.position.z - z.z).length()
		if d < z.r and z.r < best:
			best = z.r
			here = z.name
	zone_label.text = here
