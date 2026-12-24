# Campus Universitario: el mismo mapa que la web, generado con
#   node game/tools/export-campus.mjs
# Reutiliza cielo, cámara y a Oliver de la plaza (main.gd).
extends "res://main.gd"

var zones: Array = []
var zone_label: Label
var data: Dictionary = {}
var npcs: Array = []  # {node, info, line}
var near := -1
var talking := -1
var prompt: Label
var dialog: PanelContainer
var speaker: Label
var speech: Label
var time := 0.0
var physics_step := 0

const REACH := 3.5


func _ready() -> void:
	shot_path = _arg("shot", "")
	radius = 600.0
	walk_speed = 4.5
	run_speed = 14.0
	_sky_and_light()
	environment.fog_density = 0.0016
	environment.tonemap_exposure = 0.82
	environment.ambient_light_energy = 0.34
	sun_light.light_energy = 0.65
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
	_npcs()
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
	_dialog_ui(layer)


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


func _bounds(root: Node3D) -> AABB:
	var box := AABB()
	var first := true
	for mi: MeshInstance3D in root.find_children("*", "MeshInstance3D", true, false):
		var xf := mi.transform
		var p := mi.get_parent()
		while p != root:
			xf = p.transform * xf
			p = p.get_parent()
		var b := xf * mi.get_aabb()
		box = b if first else box.merge(b)
		first = false
	return box


func _npcs() -> void:
	for info in data.npcs:
		var npc := Node3D.new()
		npc.position = Vector3(info.x, info.y, info.z)
		var model := _model(info.model, false)
		var box := _bounds(model)
		var k: float = info.height / maxf(box.size.y, 0.001)
		model.scale *= k
		var center := box.get_center()
		model.position = Vector3(-center.x, -box.position.y, -center.z) * k
		if info.tint != "#ffffff":
			var tint := _mat(Color(info.tint))
			for mi: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
				mi.material_override = tint
		var body := Node3D.new()  # lo que respira y gira; el cartel no
		body.add_child(model)
		npc.add_child(body)
		var tag := Label3D.new()
		tag.text = info.name
		tag.font_size = 48
		tag.outline_size = 14
		tag.pixel_size = 0.006
		tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		tag.modulate = Color(info.color).lightened(0.4)
		tag.position.y = info.height + 0.45
		npc.add_child(tag)
		add_child(npc)
		npcs.append({"root": npc, "node": body, "at": npc.position, "info": info, "line": 0})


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
		_round_solid(0.45, npc.at)


func _physics_process(delta: float) -> void:
	physics_step += 1
	if physics_step == 2:
		_ground_npcs()
	super(delta)


func _dialog_ui(layer: CanvasLayer) -> void:
	prompt = Label.new()
	prompt.add_theme_font_size_override("font_size", 24)
	prompt.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	prompt.add_theme_constant_override("outline_size", 8)
	prompt.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM, Control.PRESET_MODE_MINSIZE, 90)
	prompt.grow_horizontal = Control.GROW_DIRECTION_BOTH
	prompt.grow_vertical = Control.GROW_DIRECTION_BEGIN
	layer.add_child(prompt)
	dialog = PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.06, 0.09, 0.16, 0.94)
	style.set_corner_radius_all(14)
	style.set_content_margin_all(20)
	style.border_color = Color("#f97316")
	style.set_border_width_all(2)
	dialog.add_theme_stylebox_override("panel", style)
	dialog.anchor_left = 0.18
	dialog.anchor_right = 0.82
	dialog.anchor_top = 1.0
	dialog.anchor_bottom = 1.0
	dialog.offset_bottom = -48
	dialog.grow_vertical = Control.GROW_DIRECTION_BEGIN
	var col := VBoxContainer.new()
	speaker = Label.new()
	speaker.add_theme_font_size_override("font_size", 24)
	speech = Label.new()
	speech.add_theme_font_size_override("font_size", 20)
	speech.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var hint := Label.new()
	hint.text = "E: seguir   ·   Esc: cerrar"
	hint.modulate = Color(1, 1, 1, 0.55)
	col.add_child(speaker)
	col.add_child(speech)
	col.add_child(hint)
	dialog.add_child(col)
	dialog.visible = false
	layer.add_child(dialog)


func _talk() -> void:
	if near < 0:
		return
	var npc: Dictionary = npcs[near]
	talking = near
	speaker.text = npc.info.name
	speaker.modulate = Color(npc.info.color).lightened(0.4)
	speech.text = npc.info.lines[npc.line % npc.info.lines.size()]
	npc.line += 1
	dialog.visible = true


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode == KEY_E:
			_talk()
			return
		if event.keycode == KEY_ESCAPE and dialog.visible:
			dialog.visible = false
			talking = -1
			return
	super(event)


func _process(delta: float) -> void:
	if player == null:
		return
	time += delta
	near = -1
	var closest := REACH
	for i in npcs.size():
		var npc: Dictionary = npcs[i]
		var to: Vector3 = player.position - npc.at
		var d := to.length()
		npc.node.position.y = sin(time * 2.0 + i) * 0.03 + 0.03
		# mira al jugador cuando está cerca; si no, al sur
		npc.node.rotation.y = lerp_angle(npc.node.rotation.y, atan2(to.x, to.z) if d < 9.0 else 0.0, 4.0 * delta)
		if d < closest:
			closest = d
			near = i
	if talking >= 0 and near != talking:
		dialog.visible = false
		talking = -1
	prompt.text = "E · hablar con %s" % npcs[near].info.name if near >= 0 and not dialog.visible else ""
	if shot_path != "" and frame == 80 and _arg("talk", "") != "":
		_talk()
	super(delta)
	var here := ""
	var best := INF
	for z in zones:
		var d := Vector2(player.position.x - z.x, player.position.z - z.z).length()
		if d < z.r and z.r < best:
			best = z.r
			here = z.name
	zone_label.text = here
