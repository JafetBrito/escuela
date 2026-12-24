# Prueba de la cuenta contra un Supabase FALSO en este PC (no toca la red).
#   godot --headless --path game -s res://tools/test_account.gd -- --smoke
extends SceneTree

const PASSWORD := "clave-de-prueba"
const RENEW := "token-de-renovacion-falso"

var server := TCPServer.new()
var seen: Array[String] = []
var snapshot := {}
var metadata := {}
var broken := false  # el servidor rechaza guardar
var failures := 0


func _initialize() -> void:
	_run()


func _check(name: String, ok: bool) -> void:
	print("  %s %s" % ["OK  " if ok else "FALLA", name])
	failures += 0 if ok else 1


# ── Supabase de mentira ──
func _serve() -> void:
	while server.is_listening():
		await process_frame
		if not server.is_connection_available():
			continue
		var peer := server.take_connection()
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
		var line := request.get_slice("\r\n", 0)
		var body = request.get_slice("\r\n\r\n", 1)
		body = JSON.parse_string(body) if body != "" else {}
		seen.append(line)
		var code := 200
		var answer: Variant = {"access_token": "acceso", "refresh_token": RENEW, "user": {"id": "usuario-1", "email": "prueba@example.test"}}
		if "grant_type=password" in line and body.password != PASSWORD:
			code = 400
			answer = {"error_description": "Invalid login credentials"}
		elif "grant_type=refresh_token" in line and body.refresh_token != RENEW:
			code = 400
		elif "grant_type=pkce" in line and (body.auth_code != "codigo" or str(body.code_verifier).length() < 43):
			code = 400
		elif "/auth/v1/user" in line and not "Bearer acceso" in request:
			code = 403
		elif "/auth/v1/user" in line:
			if line.begins_with("PUT "):
				if broken:
					code = 500
				else:
					metadata.merge(body.data, true)
			answer = {"id": "usuario-1", "user_metadata": metadata}
		elif "/rest/v1/profiles" in line:
			answer = [{"display_name": "Cuenta", "snapshot": snapshot}]
			if not "Bearer acceso" in request:
				code = 401
		var text := JSON.stringify(answer).to_utf8_buffer()
		peer.put_data(("HTTP/1.1 %d X\r\nContent-Type: application/json\r\nContent-Length: %d\r\nConnection: close\r\n\r\n" % [code, text.size()]).to_utf8_buffer())
		peer.put_data(text)
		peer.disconnect_from_host()


func _idle(account: Node) -> void:
	for i in 10:
		await process_frame
	while account.pushing:
		await process_frame


func _run() -> void:
	await process_frame
	var game := root.get_node("Game")
	var account := root.get_node("Account")
	server.listen(54999, "127.0.0.1")
	_serve()
	account.base = "http://127.0.0.1:54999"
	account.open_browser = false
	DirAccess.remove_absolute(account.session_path)

	var course: Dictionary = game.data.courses[0]
	var lessons: Array = JSON.parse_string(FileAccess.get_file_as_string("res://assets/courses/%s.json" % course.id))
	snapshot = {
		"xp": 1750, "coins": 123456, "selectedMascotId": 10, "unlockedMascots": [8, 10],
		"purchasedItems": [3000], "bags": {"player": [2002], "oliver": []},
		"equippedItems": {"player": {"head": 2002, "weapon": null}},
		"collectionItems": [{"id": "medalla", "name": "Medalla", "icon": "🏅"}],
		"gameState": {"player": {"nickname": "Jafet Web", "avatarId": "mujer", "class": "hacker"}},
		"progress": {course.id: {"moduleProgress": [{"moduleId": lessons[1].id, "completed": true}, {"moduleId": lessons[2].id, "completed": false}]}},
		"dailyRewards": {"lastClaimDate": "2026-01-01", "streak": 3},
	}
	print("Prueba de la cuenta (servidor falso)")
	await account.sign_in("prueba@example.test", "mala")
	_check("contraseña mala: no entra y lo explica", not account.signed_in() and "incorrectos" in account.message)
	await account.sign_in("prueba@example.test", PASSWORD)
	_check("entra: %s" % account.message, account.signed_in())
	var save: Dictionary = game.save
	_check("nombre, avatar y clase", save.name == "Jafet Web" and save.avatar == "mujer" and save["class"] == "hacker")
	_check("mascota comprada en la web", int(save.mascot) == 10 and game.mascot_unlocked(game.mascot()))
	_check("XP, nivel y monedas", int(save.xp) == 1750 and game.level() == 4 and int(save.coins) == 123456)
	_check("objetos por número, botín y equipo", game.owns("gafas-sol") and game.owns("medalla") and "gorra_estudiante" in save.equipped)
	_check("clase completada (solo la aprobada)", game.lessons_done(course.id) == [1])
	_check("racha diaria", int(save.daily.streak) == 3)

	save.coins = int(save.coins) + 1000  # ganado jugando
	snapshot.coins = 100000  # gastado en la web
	snapshot.xp = 2000
	await account.sync()
	_check("volver a traer no pisa lo ganado en el juego", int(save.coins) == 123456 + 1000 - 23456 and int(save.xp) == 2000)

	var second: String = str(int(lessons[3].id)) if lessons[3].id is float else str(lessons[3].id)
	game.complete_lesson(course.id, 3, lessons.size())
	await _idle(account)
	_check("completar una clase la deja en el buzón de la web", metadata.get("game_lessons", {}).get(course.id) == [second] and game.save.pending.is_empty())
	broken = true
	game.complete_lesson(course.id, 4, lessons.size())
	await _idle(account)
	_check("si falla, se queda pendiente", game.save.pending.get(course.id, []).size() == 1)
	broken = false
	await account.sync()
	_check("y se guarda al volver a traer el progreso", game.save.pending.is_empty() and metadata.game_lessons[course.id].size() == 2)
	game.complete_lesson("vr-intro-filosofia", 0, 1)
	_check("las clases del Salón no van a la web", game.save.pending.is_empty())

	var file := FileAccess.get_file_as_bytes(account.session_path)
	_check("sesión guardada cifrada y sin contraseña", file.size() > 0
		and not RENEW in file.get_string_from_ascii() and not PASSWORD in file.get_string_from_ascii())
	account.access = ""
	await account.restore()
	_check("la sesión se recupera al abrir", account.signed_in())
	await account.sign_out()
	_check("cerrar sesión borra el token", not account.signed_in() and not FileAccess.file_exists(account.session_path))
	_check("y no cierra la de tu navegador", seen.any(func(l): return "logout?scope=local" in l))

	account.google()
	var browser := StreamPeerTCP.new()
	browser.connect_to_host("127.0.0.1", account.PORT)
	for i in 60:
		await process_frame
		browser.poll()
		if browser.get_status() == StreamPeerTCP.STATUS_CONNECTED:
			break
	browser.put_data("GET /callback?code=codigo HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n".to_utf8_buffer())
	for i in 600:
		await process_frame
		if account.signed_in() and not account.busy:
			break
	_check("entrar con Google (vuelta del navegador)", account.signed_in() and account.server == null)
	await account.sign_out()
	game.complete_lesson(course.id, 0, lessons.size())
	await _idle(account)
	_check("sin sesión queda apuntada para luego", game.save.pending.get(course.id, []).size() == 1)
	await account.sign_in("prueba@example.test", PASSWORD)
	_check("y sube al entrar", game.save.pending.is_empty() and metadata.game_lessons[course.id].size() == 3)
	await account.sign_out()
	await account.adopt("pase-malo")
	_check("un pase caducado de la app no entra", not account.signed_in())
	await account.adopt("acceso")
	_check("con el pase de la app entra sin pedir nada", account.signed_in() and account.user.id == "usuario-1")
	_check("y no lo guarda en el PC", not FileAccess.file_exists(account.session_path))
	var before: int = seen.filter(func(l): return "logout" in l).size()
	await account.sign_out()
	_check("cerrar en el juego no te saca de la app", not account.signed_in() and seen.filter(func(l): return "logout" in l).size() == before)
	_check("nunca escribe tu progreso, monedas ni mochila", not seen.any(func(l): return "/rest/" in l and not l.begins_with("GET ")))

	server.stop()
	print("Resultado: %s" % ("TODO OK" if failures == 0 else "%d FALLAS" % failures))
	quit(1 if failures else 0)
