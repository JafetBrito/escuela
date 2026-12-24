# Plaza de la fuente: jardín armado por código.
extends "res://world.gd"

# ponytail: la naturaleza (Kenney, CC0) se lee de ../public para no duplicarla;
# al exportar un instalador habrá que copiarla dentro de game/.
const NATURE := "res://../public/MODELOS 3D/MAPA MUNDO/"


func build() -> void:
	radius = 17.0
	spawn = Vector3(0, 0.2, 6.0)
	_ground()
	_fountain()
	_garden()


func _ground() -> void:
	solid_shape(WorldBoundaryShape3D.new(), Vector3.ZERO)
	cylinder(60.0, 0.2, Color("#3f7a34"), Vector3(0, -0.11, 0))
	cylinder(7.5, 0.04, Color("#8f7f68"), Vector3(0, 0.0, 0))
	cylinder(6.6, 0.04, Color("#a8957a"), Vector3(0, 0.005, 0))
	for dir in [Vector3.FORWARD, Vector3.BACK, Vector3.LEFT, Vector3.RIGHT]:
		var size := Vector3(2.0 if dir.x == 0.0 else 11.0, 0.02, 11.0 if dir.x == 0.0 else 2.0)
		box(size, dir * 12.5 + Vector3(0, -0.005, 0), Color("#a8957a"), false)


func _fountain() -> void:
	cylinder(2.2, 0.5, Color("#b8b2a8"), Vector3(0, 0.25, 0))
	cylinder(1.95, 0.04, Color("#3aa7e0"), Vector3(0, 0.51, 0), 0.05)
	cylinder(0.3, 1.5, Color("#d9d3c7"), Vector3(0, 1.0, 0))
	cylinder(0.75, 0.18, Color("#d9d3c7"), Vector3(0, 1.75, 0))
	round_solid(2.25, Vector3.ZERO)
	var water := CPUParticles3D.new()
	var drop := SphereMesh.new()
	drop.radius = 0.035
	drop.height = 0.07
	drop.material = mat(Color("#9fdcff"), 0.1)
	water.mesh = drop
	water.amount = 140
	water.lifetime = 0.9
	water.direction = Vector3.UP
	water.spread = 22.0
	water.initial_velocity_min = 2.2
	water.initial_velocity_max = 3.0
	water.position = Vector3(0, 1.85, 0)
	add_child(water)


func _prop(prop: String, pos: Vector3, size: float, turn := 0.0) -> void:
	var n := model(NATURE + prop + ".glb", true)
	n.position = pos
	n.scale = Vector3.ONE * size
	n.rotation.y = turn
	add_child(n)


func _on_path(angle: float) -> bool:
	return absf(sin(angle * 2.0)) < 0.2  # deja libres los cuatro caminos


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
		round_solid(0.45, p)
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
		round_solid(0.5, p)
	_prop("sign", Vector3(2.0, 0, 7.0), 3.0, PI)
	label("Plaza de Oliver Academy", Vector3(0, 3.1, 0), 96)
