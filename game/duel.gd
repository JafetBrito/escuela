# Duelo de preguntas: las reglas de la web (useCombatStore.js).
extends RefCounted

var enemy: Dictionary
var enemy_hp: float
var phase := "turn"  # turn · asking · won · lost
var question: Dictionary = {}
var removed: Array = []
var pending := ""
var log: Array[String] = []
var reward := ""


func _init(foe: Dictionary) -> void:
	enemy = foe
	enemy_hp = foe.hp
	log = ["⚔️ ¡%s te desafía a un duelo!" % foe.name]


func _say(text: String) -> void:
	log.push_front(text)
	log.resize(mini(log.size(), 4))


func use(id: String) -> bool:
	var skill: Dictionary = Game.data.skills[id]
	if phase != "turn" or Game.energy < skill.cost:
		return false
	pending = id
	question = Game.data.questions.pick_random()
	removed = []
	if id in ["debug_pulse", "scratch"]:  # quitan una respuesta incorrecta
		var wrong := range(4).filter(func(i): return i != int(question.correct))
		removed = [wrong.pick_random()]
	phase = "asking"
	return true


# -1 = se acabó el tiempo.
func answer(option: int) -> void:
	if phase != "asking":
		return
	var skill: Dictionary = Game.data.skills[pending]
	Game.energy = maxf(0.0, Game.energy - skill.cost)
	var right := option == int(question.correct)
	# Fallar no es perderlo todo: 50 % de que el golpe entre igual.
	var hit := right or (option >= 0 and randf() < 0.5)
	var damage := (50 if skill.cost >= 35 else 28 if skill.cost >= 20 else 15) if hit else 0
	enemy_hp = maxf(0.0, enemy_hp - damage)
	if right:
		_say("✅ ¡Correcto! %s %s → %d de daño" % [skill.icon, skill.name, damage])
	elif option < 0:
		_say("⏰ Se acabó el tiempo: pierdes el turno")
	elif hit:
		_say("⚠️ Incorrecto, pero el golpe entró por suerte → %d" % damage)
	else:
		_say("❌ Incorrecto: %s falló" % skill.name)
	if enemy_hp <= 0:
		_win()
	else:
		_enemy_turn()


func rest() -> void:
	if phase == "turn":
		Game.energy = minf(100.0, Game.energy + 30.0)
		_say("😮‍💨 Descansas: +30 de energía")
		_enemy_turn()


func _enemy_turn() -> void:
	var damage := randi_range(6, 17)
	Game.hp = maxf(0.0, Game.hp - damage)
	_say("💀 %s ataca → %d de daño" % [enemy.name, damage])
	phase = "turn"
	if Game.hp <= 0:
		Game.hp = Game.max_hp() * 0.5
		phase = "lost"
		_say("💔 Fuiste derrotado…")


func _win() -> void:
	phase = "won"
	var coins := randi_range(300, 600)
	Game.save.coins = int(Game.save.coins) + coins
	Game.save["kills" if enemy.get("mob", false) else "wins"] += 1
	reward = "+60 XP  ·  +%d monedas" % coins
	for loot: Dictionary in enemy.get("loot", []):
		if loot.type == "item" and randf() < loot.chance:
			var item: Dictionary = loot["item"]
			Game.save.loot[item.id] = item
			Game.save["items"][item.id] = int(Game.save["items"].get(item.id, 0)) + 1
			reward += "  ·  %s %s" % [item.icon, item.name]
	Game.add_xp(60)
	Game.write()
