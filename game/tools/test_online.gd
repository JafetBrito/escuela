# Jugadores y chat contra un Supabase FALSO en este PC (no toca la red).
#   godot --headless --path game -s res://tools/test_online.gd -- --smoke
extends SceneTree

var rest := TCPServer.new()
var live := TCPServer.new()
var client: WebSocketPeer
var heard: Array = []  # lo que el juego manda por el tiempo real
var posted: Array = []
var failures := 0


func _initialize() -> void:
	_run()


func _check(name: String, ok: bool) -> void:
	print("  %s %s" % ["OK  " if ok else "FALLA", name])
	failures += 0 if ok else 1


func _push(topic: String, event: String, payload: Dictionary, ref: Variant = null) -> void:
	client.send_text(JSON.stringify({"topic": topic, "event": event, "payload": payload, "ref": ref}))


# ── Tiempo real de mentira ──
func _serve_live() -> void:
	while live.is_listening():
		await process_frame
		if live.is_connection_available():
			client = WebSocketPeer.new()
			client.accept_stream(live.take_connection())
		if client == null:
			continue
		client.poll()
		while client.get_available_packet_count() > 0:
			var m: Dictionary = JSON.parse_string(client.get_packet().get_string_from_utf8())
			heard.append(m)
			if m.event == "phx_join":
				_push(m.topic, "phx_reply", {"status": "ok", "response": {}}, m.ref)


# ── REST de mentira: el historial del chat y el envío ──
func _serve_rest() -> void:
	while rest.is_listening():
		await process_frame
		if not rest.is_connection_available():
			continue
		var peer := rest.take_connection()
		var request := ""
		for i in 200:
			peer.poll()
			if peer.get_available_bytes() > 0:
				request += peer.get_utf8_string(peer.get_available_bytes())
			var cut := request.find("\r\n\r\n")
			if cut >= 0:
				var want := RegEx.create_from_string("(?i)content-length: *(\\d+)").search(request)
				if want == null or request.substr(cut + 4).to_utf8_buffer().size() >= int(want.get_string(1)):
					break
			await process_frame
		var code := 200
		var answer: Variant = [{"id": "1", "user_id": "a2", "display_name": "Ana", "message": "hola"}]
		if request.begins_with("POST "):
			posted.append(JSON.parse_string(request.get_slice("\r\n\r\n", 1)))
			code = 201
			answer = null
		var text := ("" if answer == null else JSON.stringify(answer)).to_utf8_buffer()
		peer.put_data(("HTTP/1.1 %d X\r\nContent-Length: %d\r\nConnection: close\r\n\r\n" % [code, text.size()]).to_utf8_buffer())
		if text.size() > 0:
			peer.put_data(text)
		peer.disconnect_from_host()


func _wait(frames := 30) -> void:
	for i in frames:
		await physics_frame


func _of(event: String) -> Array:
	return heard.filter(func(m): return m.event == event)


func _run() -> void:
	await process_frame
	var game := root.get_node("Game")
	var account := root.get_node("Account")
	var online := root.get_node("Online")
	rest.listen(54998, "127.0.0.1")
	live.listen(54997, "127.0.0.1")
	_serve_rest()
	_serve_live()
	account.base = "http://127.0.0.1:54998"
	online.ws_base = "ws://127.0.0.1:54997"
	game.save.name = "Yo"
	game.save.settings = {}
	root.add_child(load("res://main.tscn").instantiate())
	await _wait(60)
	var world: Node = root.find_children("*", "Node3D", true, false).filter(func(n): return "npcs" in n)[0]
	var hud: Node = world.hud
	print("Prueba en línea (servidor falso)")
	_check("sin sesión no se conecta ni muestra chat", online.socket == null and not hud.chat_box.visible)
	account.access = "acceso"
	account.user = {"id": "yo"}
	_check("cuenta de niño o sin aprobar: tampoco", not online.wanted())
	account.adult = true
	online.changed.emit()
	await _wait(90)
	var room := "realtime:game:campus"
	var joined: Array = _of("phx_join").map(func(m): return m.topic)
	_check("se une al chat y a la sala del lugar", online.CHAT in joined and room in joined)
	var track: Array = _of("presence")
	_check("se anuncia con su nombre", not track.is_empty() and track[0].payload.payload.name == "Yo")
	_check("y manda dónde está", not _of("broadcast").is_empty() and _of("broadcast")[0].payload.payload.id == online.id)
	_check("trae el historial del chat", online.messages.size() == 1 and online.messages[0].name == "Ana")

	_push(room, "presence_state", {"otra": {"metas": [{"name": "Ana\nmuy larga y con salto de línea", "avatar": "inventado",
		"mascot": 999999, "accountId": "a2", "joinedAt": 1}]}})
	_push(room, "broadcast", {"event": "pos", "payload": {"id": "fantasma", "x": 1, "y": 0, "z": 120}})
	_push(room, "broadcast", {"event": "pos", "payload": {"id": "otra", "x": 2, "y": "mal", "z": 128, "ry": 1.0}})
	await _wait()
	var other: Dictionary = online.players.get("otra", {})
	_check("limpia lo que manda otro jugador", other.get("name", "").length() <= 18 and not "\n" in other.name
		and other.avatar == game.data.avatars[0].id and other.pos == Vector3(2, 0, 128))
	_check("ve al jugador y a su Oliver en el mundo", world.remotes.has("otra") and world.remotes.otra.rig.is_inside_tree()
		and world.remotes.otra.pet.is_inside_tree())
	_check("ignora a quien no figura presente", not online.players.has("fantasma"))

	_push(online.CHAT, "postgres_changes", {"data": {"type": "INSERT", "record": {"id": "2", "user_id": "a2", "display_name": "Ana", "message": "¿qué tal?"}}})
	_push(online.CHAT, "postgres_changes", {"data": {"type": "INSERT", "record": {"id": "2", "user_id": "a2", "display_name": "Ana", "message": "¿qué tal?"}}})
	await _wait()
	_check("llega un mensaje nuevo una sola vez", online.messages.size() == 2 and "Ana: ¿qué tal?" in hud.chat_log.text)
	online.say("  buenas  ")
	await _wait()
	_check("envía en tu nombre", posted.size() == 1 and posted[0].user_id == "yo" and posted[0].display_name == "Yo" and posted[0].message == "buenas")
	hud.chat_input.grab_focus()
	_check("mientras escribes no te mueves", hud.blocking())
	hud.chat_input.release_focus()

	_push(room, "presence_diff", {"joins": {}, "leaves": {"otra": {"metas": [{}]}}})
	await _wait()
	_check("al irse desaparece", online.players.is_empty() and world.remotes.is_empty())

	game.set_setting("online", false)
	await _wait()
	_check("apagado en Ajustes: se desconecta y borra el chat", online.socket == null and online.messages.is_empty() and not hud.chat_box.visible)
	game.set_setting("online", true)
	await _wait(90)
	_push(room, "presence_state", {"yo2": {"metas": [{"name": "Yo", "accountId": "yo", "joinedAt": online.joined_at + 5000}]}})
	await _wait()
	_check("si tu cuenta entra en otro sitio, esta se retira", online.kicked and online.socket == null)

	rest.stop()
	live.stop()
	print("Resultado: %s" % ("TODO OK" if failures == 0 else "%d FALLAS" % failures))
	quit(1 if failures else 0)
