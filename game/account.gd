# Cuenta de la web (autoload "Account"): inicia sesión en Supabase y TRAE el
# progreso. Lo único que escribe son las clases que completas aquí.
# La contraseña no se guarda; si eliges mantener la sesión, se guarda el token
# de renovación cifrado en este PC.
extends Node

signal changed

const PORT := 54545  # vuelta del navegador al entrar con Google
const REDIRECT := "http://127.0.0.1:54545/callback"

var base := ""
var key := ""
var session_path := "user://session.dat"
var open_browser := true  # las pruebas lo apagan
var access := ""
var renew := ""
var user := {}
var busy := false
var message := ""
var server: TCPServer
var verifier := ""
var waiting := 0.0
var adult := false  # cuenta de adulto y aprobada: puede jugar en línea
var renew_in := 3000.0
var pushing := false
var studied := false  # abriste la web: al volver al juego, se trae lo nuevo


func _ready() -> void:
	var web: Dictionary = Game.data.get("supabase", {})
	base = web.get("url", "")
	key = web.get("key", "")
	if Game.testing():
		session_path = "user://session_test.dat"
		return
	var handed := OS.get_environment("OLIVER_TOKEN")
	OS.unset_environment("OLIVER_TOKEN")  # que no lo hereden navegador ni otros
	if handed == "":
		restore()
	else:
		adopt(handed)


# Abierto desde la app: usas la sesión que ya tienes allí. Llega solo el pase
# temporal (una hora), no se guarda y no se puede renovar.
func adopt(token: String) -> void:
	busy = true
	var answer := await _request(HTTPClient.METHOD_GET, "/auth/v1/user", null, token)
	busy = false
	if answer.code != 200 or not answer.data is Dictionary:
		await restore()
		return
	access = token
	renew = ""
	user = answer.data
	busy = true
	await sync()
	busy = false
	changed.emit()


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_IN and studied and signed_in() and not busy:
		studied = false
		sync()


func signed_in() -> bool:
	return access != ""


func _say(text: String) -> void:
	message = text
	changed.emit()


func _request(method: int, path: String, body: Variant = null, token := "") -> Dictionary:
	var http := HTTPRequest.new()
	http.timeout = 20
	add_child(http)
	var headers := ["apikey: " + key, "Content-Type: application/json", "Authorization: Bearer " + (token if token != "" else key)]
	var error := http.request(base + path, headers, method, "" if body == null else JSON.stringify(body))
	if error != OK:
		http.queue_free()
		return {"code": 0, "data": null}
	var answer: Array = await http.request_completed
	http.queue_free()
	var text: String = answer[3].get_string_from_utf8()
	return {"code": answer[1] if answer[0] == HTTPRequest.RESULT_SUCCESS else 0, "data": JSON.parse_string(text) if text != "" else null}


func _error(answer: Dictionary) -> String:
	if answer.code == 0:
		return "No hay conexión con el servidor."
	if answer.code in [401, 403] and access != "" and renew == "":
		return "La sesión que te pasó la app caducó: cierra el juego y vuelve a entrar al campus desde la app."
	var data = answer.data
	var detail := ""
	if data is Dictionary:
		detail = str(data.get("error_description", data.get("msg", data.get("message", ""))))
	if detail == "Invalid login credentials":
		return "Correo o contraseña incorrectos. Si te registraste con Google, usa ese botón."
	return "El servidor respondió %d. %s" % [answer.code, detail]


func _start(data: Dictionary) -> void:
	access = data.access_token
	renew = data.refresh_token
	user = data.user
	if Game.setting("remember", true):
		# ponytail: cifrado con el identificador del PC; para algo más fuerte,
		# el almacén de credenciales de Windows.
		var file := FileAccess.open_encrypted_with_pass(session_path, FileAccess.WRITE, OS.get_unique_id() + "oliver")
		if file:
			file.store_string(renew)


func sign_in(email: String, password: String) -> void:
	if busy:
		return
	if email.strip_edges() == "" or password == "":
		_say("Escribe tu correo y tu contraseña.")
		return
	busy = true
	_say("Entrando…")
	var answer := await _request(HTTPClient.METHOD_POST, "/auth/v1/token?grant_type=password", {"email": email.strip_edges(), "password": password})
	if answer.code == 200:
		_start(answer.data)
		await sync()
	else:
		_say(_error(answer))
	busy = false
	changed.emit()


func _renew_with(token: String) -> bool:
	if token == "":
		return false
	var answer := await _request(HTTPClient.METHOD_POST, "/auth/v1/token?grant_type=refresh_token", {"refresh_token": token})
	if answer.code == 200:
		_start(answer.data)
		return true
	if answer.code >= 400 and answer.code < 500:  # caducada o revocada
		_forget()
	return false


func restore() -> void:
	if not FileAccess.file_exists(session_path):
		return
	var file := FileAccess.open_encrypted_with_pass(session_path, FileAccess.READ, OS.get_unique_id() + "oliver")
	if file == null:
		return
	var token := file.get_as_text()
	file.close()
	busy = true
	if await _renew_with(token):
		await sync()
	busy = false
	changed.emit()


# Las clases completadas aquí van al buzón de la cuenta (user_metadata) y la web
# las suma a tu progreso. Si se escribieran en el progreso, la web abierta las
# pisaría al guardar.
func push_lessons() -> void:
	if pushing or not signed_in() or Game.save.pending.is_empty():
		return
	pushing = true
	var sent: Dictionary = Game.save.pending.duplicate(true)
	var answer := await _request(HTTPClient.METHOD_GET, "/auth/v1/user", null, access)
	if answer.code in [401, 403] and await _renew_with(renew):
		answer = await _request(HTTPClient.METHOD_GET, "/auth/v1/user", null, access)
	if answer.code == 200 and answer.data is Dictionary:
		var meta = answer.data.get("user_metadata")
		var inbox: Dictionary = meta.game_lessons if meta is Dictionary and meta.get("game_lessons") is Dictionary else {}
		for id: String in sent:
			var list: Array = inbox[id] if inbox.get(id) is Array else []
			for module in sent[id]:
				if not module in list:
					list.append(module)
			inbox[id] = list
		answer = await _request(HTTPClient.METHOD_PUT, "/auth/v1/user", {"data": {"game_lessons": inbox}}, access)
	pushing = false
	if answer.code != 200:
		_say("Tus clases siguen en este PC; se guardarán en la web más tarde. " + _error(answer))
		return
	for id: String in sent:
		var left: Array = Game.save.pending.get(id, []).filter(func(m): return not m in sent[id])
		if left.is_empty():
			Game.save.pending.erase(id)
		else:
			Game.save.pending[id] = left
	Game.write()
	Game.toast.emit("☁️ Clase guardada en tu cuenta de la web")
	push_lessons()  # las que completaste mientras tanto


func sync() -> void:
	await push_lessons()
	var path: String = "/rest/v1/profiles?select=*&id=eq." + str(user.get("id", "")).uri_encode()
	var answer := await _request(HTTPClient.METHOD_GET, path, null, access)
	if answer.code == 401 and await _renew_with(renew):
		answer = await _request(HTTPClient.METHOD_GET, path, null, access)
	if answer.code != 200 or not answer.data is Array:
		_say(_error(answer))
		return
	adult = not answer.data.is_empty() and answer.data[0].get("account_status") != "pending" \
		and not answer.data[0].get("age_profile") in ["kids", "seniors"]
	var shown = null if answer.data.is_empty() else answer.data[0].get("display_name")
	if answer.data.is_empty() or not answer.data[0].get("snapshot") is Dictionary:
		if shown is String and shown != "":
			Game.save.name = shown.left(18)
		_say("Entraste, pero tu cuenta aún no tiene progreso guardado en la web.")
		return
	_say(Game.import_web(answer.data[0].snapshot, shown if shown is String else "", str(user.id)))
	Game.toast.emit("☁️ Progreso de la web cargado")


func _forget() -> void:
	access = ""
	renew = ""
	user = {}
	adult = false
	if FileAccess.file_exists(session_path):
		DirAccess.remove_absolute(session_path)


func sign_out() -> void:
	if access != "" and renew != "":  # con la sesión de la app, cerrarla te sacaría de la web
		# scope=local: cierra solo la sesión del juego, no la de tu navegador
		await _request(HTTPClient.METHOD_POST, "/auth/v1/logout?scope=local", null, access)
	_forget()
	_say("Sesión cerrada en el juego.")


# ── Entrar con Google (OAuth con PKCE y vuelta a este PC) ──
static func url_base64(bytes: PackedByteArray) -> String:
	return Marshalls.raw_to_base64(bytes).replace("+", "-").replace("/", "_").replace("=", "")


func google() -> void:
	cancel()
	verifier = url_base64(Crypto.new().generate_random_bytes(48))
	var hasher := HashingContext.new()
	hasher.start(HashingContext.HASH_SHA256)
	hasher.update(verifier.to_utf8_buffer())
	server = TCPServer.new()
	if server.listen(PORT, "127.0.0.1") != OK:
		server = null
		_say("No pude esperar la respuesta: el puerto %d está ocupado." % PORT)
		return
	waiting = 180.0
	_say("Termina de entrar en tu navegador y vuelve aquí…")
	if open_browser:
		OS.shell_open("%s/auth/v1/authorize?provider=google&redirect_to=%s&code_challenge=%s&code_challenge_method=s256"
			% [base, REDIRECT.uri_encode(), url_base64(hasher.finish())])


func cancel() -> void:
	if server:
		server.stop()
		server = null


func _process(delta: float) -> void:
	if renew != "":  # el pase dura una hora: se renueva antes
		renew_in -= delta
		if renew_in <= 0.0:
			renew_in = 3000.0
			_renew_with(renew)
	if server == null:
		return
	waiting -= delta
	if waiting <= 0.0:
		cancel()
		_say("No llegó la respuesta de Google. Revisa que %s esté en las URL permitidas de Supabase." % REDIRECT)
	elif server.is_connection_available():
		_answer(server.take_connection())


func _answer(peer: StreamPeerTCP) -> void:
	for i in 120:
		peer.poll()
		if peer.get_available_bytes() > 0:
			break
		await get_tree().process_frame
	var request := peer.get_utf8_string(peer.get_available_bytes())
	var found := RegEx.create_from_string("^GET /callback\\?(?:[^ ]*&)?code=([\\w.~-]+)").search(request)
	var page := "<h2>Listo. Vuelve a Oliver Academy.</h2>" if found else "<h2>Oliver Academy</h2><p>No llegó ningún código.</p>"
	peer.put_data(("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nConnection: close\r\n\r\n<meta charset=utf-8>" + page).to_utf8_buffer())
	peer.disconnect_from_host()
	if found == null or server == null:
		return
	cancel()
	busy = true
	_say("Entrando…")
	var answer := await _request(HTTPClient.METHOD_POST, "/auth/v1/token?grant_type=pkce", {"auth_code": found.get_string(1), "code_verifier": verifier})
	if answer.code == 200:
		_start(answer.data)
		await sync()
	else:
		_say(_error(answer))
	busy = false
	changed.emit()
