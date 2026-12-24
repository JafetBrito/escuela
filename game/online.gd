# Jugadores y chat en línea (autoload "Online") con Supabase Realtime, el mismo
# servicio de la web. Solo con sesión y cuenta de adulto aprobada.
# - Jugadores: un canal por lugar (game:campus…), quién está y dónde.
# - Chat: el chat global de la web («Clase Online»), tabla online_chat_messages.
extends Node

signal changed

const HEARTBEAT := 25.0
const SEND_EVERY := 0.15
const STILL_EVERY := 2.0  # aunque no te muevas, para que te vea quien llega
const MAX_PLAYERS := 40
const CHAT := "realtime:game-chat"

var room_prefix := "game:"  # las pruebas usan otro
var ws_base := ""  # las pruebas ponen su servidor
var socket: WebSocketPeer
var room := ""
var id := ""
var joined_at := 0
var players := {}  # id -> {name, avatar, mascot, pos (null hasta que llega), ry}
var messages: Array = []  # {id, name, text, mine}
var joins := {}  # topic -> ref
var next_ref := 0
var sent_token := ""
var retry := 0.0
var beat := 0.0
var since_sent := 0.0
var last_pos := Vector3.INF
var kicked := false


func _ready() -> void:
	id = Crypto.new().generate_random_bytes(16).hex_encode()
	joined_at = int(Time.get_unix_time_from_system() * 1000.0)


func wanted() -> bool:
	return Account.signed_in() and Account.adult and Game.setting("online", true) and not kicked


func live() -> bool:
	return socket != null and socket.get_ready_state() == WebSocketPeer.STATE_OPEN


func room_topic() -> String:
	return "realtime:" + room_prefix + room


func _process(delta: float) -> void:
	if not wanted():
		if socket != null or not messages.is_empty():
			_stop()
		return
	if socket == null:
		retry -= delta
		if retry <= 0.0:
			_open()
		return
	socket.poll()
	match socket.get_ready_state():
		WebSocketPeer.STATE_OPEN:
			if joins.is_empty():
				_join_all()
			while socket.get_available_packet_count() > 0:
				_heard(socket.get_packet().get_string_from_utf8())
				if socket == null:
					return
			beat += delta
			if beat >= HEARTBEAT:
				beat = 0.0
				_send("phoenix", "heartbeat", {})
			if Account.access != sent_token:  # pase renovado
				sent_token = Account.access
				for topic: String in joins:
					_send(topic, "access_token", {"access_token": sent_token})
		WebSocketPeer.STATE_CLOSED:
			_drop()
			retry = 5.0


func _open() -> void:
	socket = WebSocketPeer.new()
	var url := (ws_base if ws_base != "" else Account.base.replace("http", "ws")) + "/realtime/v1/websocket?apikey=%s&vsn=1.0.0" % Account.key
	if socket.connect_to_url(url) != OK:
		socket = null
		retry = 10.0


func _drop() -> void:
	socket = null
	joins.clear()
	players.clear()
	changed.emit()


func _stop() -> void:
	if socket != null:
		socket.close()
	messages.clear()
	_drop()


func _send(topic: String, event: String, payload: Dictionary) -> void:
	next_ref += 1
	socket.send_text(JSON.stringify({"topic": topic, "event": event, "payload": payload,
		"ref": str(next_ref), "join_ref": joins.get(topic, str(next_ref))}))


func _join(topic: String, presence: bool, tables: Array) -> void:
	joins[topic] = str(next_ref + 1)
	sent_token = Account.access
	_send(topic, "phx_join", {"access_token": sent_token, "config": {
		"broadcast": {"self": false, "ack": false},
		"presence": {"key": id if presence else "", "enabled": presence},
		"postgres_changes": tables, "private": false}})


func _join_all() -> void:
	_join(CHAT, false, [{"event": "INSERT", "schema": "public", "table": "online_chat_messages"}])
	if room != "":
		_join(room_topic(), true, [])


# El mundo te sitúa en cada fotograma.
func place(map: String, pos: Vector3, ry: float, delta: float) -> void:
	if map != room:
		if live() and joins.has(room_topic()):
			_send(room_topic(), "phx_leave", {})
			joins.erase(room_topic())
		room = map
		players.clear()
		last_pos = Vector3.INF
		if live() and not joins.is_empty():
			_join(room_topic(), true, [])
	if not live() or not joins.has(room_topic()):
		return
	since_sent += delta
	if since_sent < SEND_EVERY or (pos.distance_to(last_pos) < 0.05 and since_sent < STILL_EVERY):
		return
	since_sent = 0.0
	last_pos = pos
	_send(room_topic(), "broadcast", {"type": "broadcast", "event": "pos", "payload": {
		"id": id, "x": pos.x, "y": pos.y, "z": pos.z, "ry": ry,
		"name": Game.hero_name(), "avatar": Game.save.avatar, "mascot": Game.save.mascot}})


# ── Lo que llega (nada de fuera se da por bueno) ──
static func _dict(value: Variant) -> Dictionary:
	return value if value is Dictionary else {}


static func _text(value: Variant, most: int) -> String:
	return str(value).replace("\n", " ").strip_edges().left(most) if value is String else ""


static func _number(value: Variant) -> float:
	return clampf(value, -10000.0, 10000.0) if (value is float or value is int) and is_finite(value) else 0.0


func _heard(text: String) -> void:
	var message := _dict(JSON.parse_string(text))
	var topic := str(message.get("topic", ""))
	var payload := _dict(message.get("payload"))
	if not joins.has(topic):
		return
	match str(message.get("event", "")):
		"phx_reply":
			if str(message.get("ref", "")) != joins[topic]:
				return
			if payload.get("status") != "ok":
				socket.close()  # se reintenta
			elif topic == CHAT:
				_history()
			else:
				_send(topic, "presence", {"type": "presence", "event": "track", "payload": {
					"name": Game.hero_name(), "avatar": Game.save.avatar, "mascot": Game.save.mascot,
					"accountId": str(Account.user.get("id", "")), "joinedAt": joined_at}})
		"phx_error", "phx_close":
			socket.close()
		"presence_state":
			if topic != room_topic():
				return
			players.clear()
			_presence(payload)
		"presence_diff":
			if topic != room_topic():
				return
			for key in _dict(payload.get("leaves")):
				players.erase(key)
			_presence(_dict(payload.get("joins")))
		"broadcast":
			if topic == room_topic() and payload.get("event") == "pos":
				_moved(_dict(payload.get("payload")))
		"postgres_changes":
			_message(_dict(_dict(payload.get("data")).get("record")))
			changed.emit()


func _presence(state: Dictionary) -> void:
	for key: String in state:
		var metas = _dict(state[key]).get("metas")
		if key == id or not metas is Array or metas.is_empty():
			continue
		var meta := _dict(metas[-1])
		# como en la web: si tu cuenta entra en otro sitio, esta se retira
		if meta.get("accountId") == Account.user.get("id") and _number_big(meta.get("joinedAt")) > joined_at:
			kicked = true
			Game.toast.emit("Tu cuenta entró en otro sitio: aquí quedas sin conexión")
			_stop()
			return
		if players.size() >= MAX_PLAYERS and not players.has(key):
			continue
		var known: Dictionary = players.get(key, {"pos": null, "ry": 0.0})
		known.merge(_looks(meta), true)
		players[key] = known
	changed.emit()


static func _number_big(value: Variant) -> int:
	return int(value) if value is float or value is int else 0


func _looks(data: Dictionary) -> Dictionary:
	var avatar := _text(data.get("avatar"), 20)
	var mascot := int(_number(data.get("mascot")))
	var name := _text(data.get("name"), 18)
	return {"name": name if name != "" else "Alumno",
		"avatar": avatar if Game.data.avatars.any(func(a): return a.id == avatar) else Game.data.avatars[0].id,
		"mascot": mascot if Game.data.mascots.any(func(m): return int(m.id) == mascot) else int(Game.data.mascots[0].id)}


func _moved(data: Dictionary) -> void:
	var key := str(data.get("id", ""))
	if not players.has(key):  # solo quien figura como presente
		return
	players[key].pos = Vector3(_number(data.get("x")), _number(data.get("y")), _number(data.get("z")))
	players[key].ry = _number(data.get("ry"))


# ── Chat ──
func _message(row: Dictionary) -> void:
	var row_id := str(row.get("id", ""))
	var text := _text(row.get("message"), 300)
	if text == "" or messages.any(func(m): return m.id == row_id):
		return
	var name := _text(row.get("display_name"), 18)
	messages.append({"id": row_id, "name": name if name != "" else "Alumno", "text": text,
		"mine": row.get("user_id") == Account.user.get("id")})
	while messages.size() > 40:
		messages.pop_front()


func _history() -> void:
	# la web borra lo de más de un día solo cuando alguien la abre: aquí se filtra
	var since := Time.get_datetime_string_from_unix_time(int(Time.get_unix_time_from_system()) - 86400)
	var answer := await Account._request(HTTPClient.METHOD_GET,
		"/rest/v1/online_chat_messages?select=id,user_id,display_name,message&order=created_at.desc&limit=20&created_at=gte.%sZ" % since, null, Account.access)
	if answer.code == 200 and answer.data is Array:
		var rows: Array = answer.data
		rows.reverse()
		for row in rows:
			_message(_dict(row))
		changed.emit()


func say(text: String) -> void:
	var clean := _text(text, 300)
	if clean == "" or not wanted():
		return
	var answer := await Account._request(HTTPClient.METHOD_POST, "/rest/v1/online_chat_messages",
		{"user_id": Account.user.get("id"), "display_name": Game.hero_name(), "message": clean}, Account.access)
	if answer.code != 201:
		Game.toast.emit("No se pudo enviar el mensaje")
