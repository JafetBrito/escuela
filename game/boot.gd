# Escena única: crea el mundo que toque (--map=id). Viajar recarga esta escena.
extends Node


func _ready() -> void:
	var loading := Label.new()
	loading.text = "Cargando %s…" % Game.MAPS[Game.map_id][1]
	loading.add_theme_font_size_override("font_size", 30)
	loading.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	loading.grow_horizontal = Control.GROW_DIRECTION_BOTH
	add_child(loading)
	await get_tree().process_frame
	await get_tree().process_frame
	var script: String = {"plaza": "res://plaza.gd", "course": "res://course.gd", "salon": "res://salon.gd"}.get(Game.map_id, "res://map.gd")
	# cada lugar empieza contigo y Oliver siguiéndote
	Game.who = Game.arg("who", "jafet")
	Game.stay = false
	add_child(load(script).new())
	loading.queue_free()
