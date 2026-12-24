# Salón de Clases de la web (/vr/salon): el mismo modelo, con Jafet de profesor
# y sus clases paso a paso (data/vrClassRegistry.js).
extends "res://world.gd"

const MODEL := "res://../public/MODELOS 3D/SALON DE CLASES/computer_lab.glb"
const SCALE := 0.08  # el modelo no viene en metros
const FLOOR := -8.92  # altura del piso en unidades del modelo
const CENTER := Vector2(34.6, -8.1)

var board: Label3D


func build() -> void:
	radius = 9.0
	spawn = Vector3(-0.3, 0.1, 0.1)  # pasillo central, entre las mesas
	var room := model(MODEL)
	room.scale = Vector3.ONE * SCALE
	room.position = Vector3(-CENTER.x, -FLOOR, -CENTER.y) * SCALE
	add_child(room)
	for mi: MeshInstance3D in room.find_children("*", "MeshInstance3D", true, false):
		var s: ConcavePolygonShape3D = mi.mesh.create_trimesh_shape()
		s.backface_collision = true
		var body := StaticBody3D.new()
		var c := CollisionShape3D.new()
		c.shape = s
		body.add_child(c)
		mi.add_child(body)
	solid_shape(WorldBoundaryShape3D.new(), Vector3(0, -0.02, 0))
	environment.ambient_light_energy = 0.7
	environment.fog_enabled = false
	for x in [-3.5, 3.5]:
		for z in [-3.0, 3.0]:
			var lamp := OmniLight3D.new()
			lamp.position = Vector3(x, 3.0, z)
			lamp.light_color = Color("#fff1d6")
			lamp.omni_range = 7.0
			add_child(lamp)
	# pizarra
	box(Vector3(4.6, 1.7, 0.08), Vector3(0, 2.0, -4.4), Color("#14332a"), false)
	board = label("Salón de Clases\nHabla con el profesor (E)", Vector3(0, 2.0, -4.33), 40, Color("#f8fafc"))
	board.billboard = BaseMaterial3D.BILLBOARD_DISABLED
	board.width = 720
	board.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	zones = [{"name": "Salón de Clases", "x": 0.0, "y": 0.0, "z": 0.0, "r": 12.0}]
	add_npc({"name": "Profesor Jafet", "color": "#a78bfa", "teacher": true, "x": 2.0, "y": 0.0, "z": -0.1,
		"model": "res://../public/MODELOS 3D/NPC/mage_elder.glb", "height": 1.8, "tint": "#ffffff",
		"lines": ["¿Listo para la clase?"]})


# El profesor no se reubica sobre las mesas.
func _ground_npcs() -> void:
	for npc: Dictionary in npcs:
		round_solid(0.45, npc.at)
