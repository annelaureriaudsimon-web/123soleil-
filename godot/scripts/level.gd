# scripts/level.gd — Un niveau qui se joue : le moteur (game/match.gd), la cour en 3D, les personnages, le soleil
# et l'interface (hud.gd). Comme js/modes/levels.js : ce fichier ne décide rien, il met en scène.
# Étape 1 : le niveau 1-1 « Premiers pas » (niveau en douceur : « OUPS ! », on recule, on ne perd jamais).
class_name LevelPlay
extends Node3D

# ---------- Réglages (les mêmes que js/modes/levels.js) ----------
const STEP := 1.0 / 120.0          # un pas du moteur (js/main.js)
const WIN_DUR := 1.5               # la fête avant les résultats (s)
const CAUGHT_DUR := 0.65           # le ralenti « GRILLÉ ! » avant la carte de défaite (s)
const RETRY_ARM := 0.22            # la carte de défaite accepte un appui après ce délai (s)
const NEAR := 15.0                 # « Touche le soleil ! » à 15 m de l'arrivée
const HALO_LIFE := 0.7             # l'anneau vert du vrai retour (s)
const HAND_LIFE := 2.4             # une consigne dessinée reste au plus 2,4 s
const OOPS_SPIN := 0.6             # la toupie du « OUPS ! » (s)
const OOPS_WORD := 0.7             # « OUPS ! » reste 0,7 s, puis « LÂCHE ! » prend sa place
const PLACE_STABLE := 0.45         # une place gagnée ou perdue est annoncée si elle tient 0,45 s
const STAR_DELAY := 0.45           # résultats : une étoile s'allume toutes les 0,45 s
# ---------- La 3D ----------
const LANE_W := 1.0                # une voie = 1 m. Toi, tu es dans la voie de droite (la plus près de la caméra) :
                                   # les rivaux sont à ta gauche, dans l'ordre de leurs voies, et ne te cachent jamais.
const SUN_DIST := 220.0            # le soleil est loin dans le ciel, derrière tout le décor
const KIDS := ["leo", "zoe", "hugo", "ines", "max", "jade", "tom", "lila", "sam", "nino"]
const CAM_DEFAULT := {
	"yaw_p": 13.0, "pitch_p": -6.0, "rx_p": 0.47, "ry_p": 0.8, "dist_p": 4.2, "fov_p": 64.0,
	"yaw_l": 30.0, "pitch_l": -2.5, "rx_l": 0.5, "ry_l": 0.78, "dist_l": 4.4, "fov_l": 46.0,
	"head": 62.0, "head_r": 0.35, "sunx_p": 0.54, "sunx_l": 0.56,
}

var level_id := "w1-1"
var def: Dictionary
var m: Match
var attempt := 0
var phase := ""
var pt := 0.0                      # depuis quand on est dans cette phase (s)
var gtime := 0.0
var acc := 0.0
var shot_at := -1.0                # captures : on avance jusqu'à ce moment puis on fige tout
var auto_brain := ""
var debug := false
var frozen := false
var scripted: Array = []           # captures : ?hold=0-4.6,6-9 → on « maintient » pendant ces moments-là (en s de jeu)

# l'appui (souris, doigt, Espace)
var mouse_down := false
var key_down := false
var touches := {}
var pressing := false

# la scène
var world: WorldCour
var player: Character
var rival_chars: Array = []
var sun: Sun3D
var cam: Camera3D
var hud: Hud
var cam_z := 0.0
var cam_cfg := {}
var lane_x: Array = []             # la position (x) de chaque rival à l'écran

# ce que l'interface montre (lu par hud.gd)
var shown_hints := {}
var hand: Variant = null           # {kind: hold|release, text, t0, until, life, wordAt, done}
var hold_txt: Variant = null       # « MAINTIENS » qui reste tant qu'on n'a pas maintenu
var banner: Variant = null         # {title, sub, t, life, col}
var oops: Variant = null           # {t, back}
var halo := 0.0
var spin := 0.0
var ray_angle := 0.0
var laugh := 0.0
var angry_until := 0.0
var text_t := 0.0                  # le dernier mot du chant est arrivé à…
var text_fade_t := 0.0
var last_state := ""
var info: Dictionary = {}
var place_shown := 1
var place_cand := 1
var place_t := 0.0
var player_toast := 0.0
var statue := 0.0
var beams: Array = []              # rayons des yeux vers un rival grillé : {r, t}


func _ready() -> void:
	def = LevelData.by_id(level_id)
	auto_brain = Main.param("auto", "")
	debug = Main.param("debug", "") == "1"
	for part in Main.param("hold", "").split(",", false):
		var ab := part.split("-")
		if ab.size() == 2:
			scripted.append([float(ab[0]), float(ab[1])])
	shot_at = float(Main.param("at", "-1"))
	# La caméra : on choisit son angle (yaw = de combien elle est sur le côté, pitch = vers le bas), où tu te tiens
	# à l'écran (rx, ry) et à quelle distance elle est. Portrait (_p) et paysage (_l) ont leurs propres réglages.
	cam_cfg = {}
	for k in CAM_DEFAULT:
		cam_cfg[k] = float(Main.param(k, str(CAM_DEFAULT[k])))
	Main.environment(self)
	var nr := (def["rivals"] as Array).size()
	var order: Array = range(nr)
	order.sort_custom(func(a, b): return _lane_of(a) > _lane_of(b))
	lane_x.resize(nr)
	for k in order.size():
		lane_x[order[k]] = -LANE_W * float(k + 1)
	world = WorldCour.new()
	add_child(world)
	world.build(float(def["length"]), int(def["seed"]), -LANE_W * (float(nr) + 0.75), LANE_W * 0.75, LANE_W)
	player = Character.new()
	add_child(player)
	player.setup(Outfits.make(Main.param("outfit", "classic")))
	player.enable_springs()                       # souple : bras, tête, épi qui rebondissent (scripts/floppy.gd)
	for i in (def["rivals"] as Array).size():
		var rd: Dictionary = def["rivals"][i]
		var c := Character.new()
		add_child(c)
		c.setup(Outfits.kid(String(rd["id"])) if KIDS.has(String(rd["id"])) else Outfits.make(String((rd.get("look", {}) as Dictionary).get("outfit", "classic")), rd.get("look", {})))
		c.enable_springs()
		rival_chars.append(c)
	sun = Sun3D.new()
	add_child(sun)
	cam = Camera3D.new()
	cam.near = 0.1
	cam.far = 900.0
	add_child(cam)
	cam.make_current()
	world.add_clouds(0.0)
	hud = Hud.new()
	hud.lv = self
	var layer := CanvasLayer.new()
	add_child(layer)
	layer.add_child(hud)
	attempt = int(Main.param("attempt", "1")) - 1
	open(false)
	var ph := Main.param("phase", "")
	if ph == "intro":
		shot_at = 0.0
	elif auto_brain != "" or shot_at >= 0.0 or not scripted.is_empty():
		begin_play()


# Un essai : la graine change un peu à chaque essai (le rythme du soleil aussi), comme dans la version web
func open(retry: bool) -> void:
	attempt += 1
	var opts := {}
	if auto_brain != "":
		opts["playerBrain"] = auto_brain
	m = Match.new(def, attempt, I18n.chant()["traps"], opts)
	shown_hints = {}
	hand = null
	hold_txt = null
	banner = null
	oops = null
	halo = 0.0
	spin = 0.0
	laugh = 0.0
	info = {}
	place_shown = 1
	place_cand = 1
	player_toast = 0.0
	statue = 0.0
	beams = []
	acc = 0.0
	player.set_toast(0.0)
	player.set_face("normal")
	for c in rival_chars:
		c.set_toast(0.0)
		c.set_face("normal")
	hud.reset()
	_present(0.0)
	if retry:
		_set_phase("play")
		hud.popup(I18n.t("go"), hud.chant_pos(), Color("#06D6A0"), hud.chant_size(), 0.7)
	else:
		_set_phase("intro")
		hud.show_intro()


func begin_play() -> void:
	hud.hide_cards()
	hand = null
	_set_phase("play")


func retry() -> void:
	open(true)


func _lane_of(i: int) -> float:
	var rd: Dictionary = def["rivals"][i]
	return float(rd["lane"]) if rd.has("lane") else float(Match.LANES[i % Match.LANES.size()])


func _set_phase(p: String) -> void:
	phase = p
	pt = 0.0
	if debug:
		print("[niveau] %s  t=%.2f z=%.1f essai=%d" % [p, m.t, float(m.player["z"]), attempt])


# ---------- L'appui : maintenir = courir ----------
func _unhandled_input(e: InputEvent) -> void:
	var was := pressing
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
		mouse_down = e.pressed
	elif e is InputEventScreenTouch:
		if e.pressed:
			touches[e.index] = true
		else:
			touches.erase(e.index)
	elif e is InputEventKey and (e.keycode == KEY_SPACE or e.keycode == KEY_ENTER) and not e.echo:
		key_down = e.pressed
	else:
		return
	pressing = mouse_down or key_down or not touches.is_empty()
	if pressing and not was:
		_press()


# Appuie-t-on (vraiment, ou le cerveau / le script des captures) ?
func _pressing_now() -> bool:
	return pressing or _scripted_press(m.t) or (m.player["brain"] != null and bool(m.player["press"]))


func _scripted_press(t: float) -> bool:
	for ab in scripted:
		if t >= float(ab[0]) and t < float(ab[1]):
			return true
	return false


func _press() -> void:                 # un appui (ou Espace) : passer la carte d'intro, rejouer…
	if phase == "intro" and pt > 0.15:
		begin_play()
	elif phase == "fail" and pt > RETRY_ARM:
		retry()
	elif phase == "results" and pt > 0.6 and key_down:
		retry()


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:     # on quitte la fenêtre : on lâche tout
		mouse_down = false
		key_down = false
		touches.clear()
		pressing = false


# ---------- Chaque image ----------
func _process(delta: float) -> void:
	if shot_at > 0.0 and phase == "play" and m.t < shot_at and m.result == null:
		_fast_forward()                              # capture : on avance d'un coup jusqu'au moment demandé
	frozen = shot_at >= 0.0 and phase == "play" and m.t >= shot_at
	if frozen:
		delta = 0.0                                  # capture : tout est figé (l'interface aussi)
	var dt := minf(delta, 0.1 * Engine.time_scale) if shot_at < 0.0 else delta
	gtime += dt
	pt += dt
	if banner != null:
		banner["t"] = float(banner["t"]) + dt
		if float(banner["t"]) > float(banner["life"]):
			banner = null
	match phase:
		"intro":
			pass
		"play":
			if not shown_hints.has("start"):
				_hints_for("start", 0)
			acc += dt
			var n := 0
			while acc >= STEP and m.result == null:
				var limit := shot_at if shot_at >= 0.0 else INF
				if m.t >= limit:
					acc = 0.0
					break
				m.step(STEP, pressing or _scripted_press(m.t))
				acc -= STEP
				n += 1
				_events()
			_watch_place(dt)
			if hold_txt != null and _pressing_now():
				hold_txt = null
			_watch_hand()
			if oops != null:
				oops["t"] = float(oops["t"]) + dt
				if float(oops["t"]) > 1.4:
					oops = null
			if not shown_hints.has("near") and float(def["length"]) - float(m.player["z"]) < NEAR:
				_hints_for("near", 0)
		"caught":
			var r: Dictionary = m.player
			var sdt := dt * 0.18
			r["v"] = maxf(0.0, float(r["v"]) - float(r["dec"]) * sdt)
			r["z"] = float(r["z"]) + float(r["v"]) * sdt
			if pt >= 0.3 and player_toast == 0.0:
				player_toast = 0.01
				hud.smoke(_head_px(), 14)
			if player_toast > 0.0:
				player_toast = minf(1.0, player_toast + dt * 6.0)
			if pt >= CAUGHT_DUR:
				_set_phase("fail")
				hud.show_fail(info)
		"win":
			var r: Dictionary = m.player
			r["v"] = maxf(0.0, float(r["v"]) - 9.0 * dt)
			r["z"] = float(r["z"]) + float(r["v"]) * dt
			for rv in m.rivals:
				if rv["state"] == "race":
					rv["v"] = maxf(0.0, float(rv["v"]) - 20.0 * dt)
					rv["z"] = float(rv["z"]) + float(rv["v"]) * dt
			if pt >= WIN_DUR:
				_set_phase("results")
				hud.show_results(info)
	_effects(dt)
	_present(dt)
	world.update_clouds(dt, cam.position.z)


func _fast_forward() -> void:
	_hints_for("start", 0)
	while m.t < shot_at and m.result == null:
		m.step(STEP, pressing or _scripted_press(m.t))
		_events()
		gtime += STEP
		for p in hud.popups:
			p["t"] = float(p["t"]) + STEP
		_effects(STEP)
		if oops != null:
			oops["t"] = float(oops["t"]) + STEP
		if banner != null:
			banner["t"] = float(banner["t"]) + STEP
		_watch_hand()
		if int(m.t / STEP) % 6 == 0:                 # de temps en temps, la mise en scène (animations, visages)
			_present(STEP * 6.0)
			for c in [player] + rival_chars:
				(c as Character).anim.advance(STEP * 6.0)
	hud.popups = hud.popups.filter(func(p): return float(p["t"]) < float(p["life"]))
	if debug:
		print("[niveau] capture à %.2f  main=%s  popups=%s" % [m.t, str(hand), str(hud.popups)])


# ---------- Les événements du moteur → popups, bannières, visages ----------
func _events() -> void:
	for e in m.out:
		match String(e["type"]):
			"word":
				text_t = gtime
				sun.bump = 1.0
				var ev: Dictionary = e["ev"]
				if ev["kind"] == "trigger":
					_hints_for("trigger", m.cycle)
			"reveal":                                 # c'était un piège : il se marre
				laugh = 1.0
				hud.popup(I18n.t("heh"), hud.sun_side(1.15, -0.2), Color("#06D6A0"), hud.small(0.05, 24), 0.9, 0, true)
				_hints_for("reveal", m.cycle)
			"ouf":
				var c := int(e["combo"])
				var t := I18n.t("ouf") + (" ×%d" % c if c > 1 else "")
				hud.popup(t, hud.above_head(0.75), Color("#FFD166") if c > 2 else Color.WHITE, hud.small(0.07 + 0.006 * c, 46), 1.0)
				hud.sparks(hud.above_head(0.4), 10 + c * 3, Color("#FFF3B0"))
			"trapFell":
				if banner == null:
					hud.popup(I18n.t("trapped"), hud.above_head(0.85), Color("#FF8FA3"), hud.small(0.06, 32), 0.9)
			"trapAvoided":
				hud.popup(I18n.t("notTrapped"), hud.above_head(0.85), Color("#8CF5B5"), hud.small(0.06, 32), 0.9)
			"return":
				_hints_for("return", m.cycle)
			"clear":                                  # le VRAI retour : anneau vert et rayons qui tournent (le « ding »)
				halo = 0.001
				spin = 1.0
			"quick":
				hud.popup(I18n.t("quickStart"), hud.above_head(0.55), Color("#4CC9F0"), hud.small(0.055, 28), 0.8)
			"rivalGrilled":
				var r: Dictionary = e["r"]
				laugh = 1.0
				angry_until = gtime + 0.8
				hud.popup(I18n.t("haha"), hud.sun_side(-1.2, -0.3), Color("#FFD166"), hud.small(0.055, 26), 1.0, 0, true)
				var ch: Character = rival_chars[int(r["idx"])]
				var p := hud.project(ch.global_position + Vector3(0, 1.9, 0))
				if p.x > -1.0:
					hud.popup(I18n.t("rivalBurnt", {"p": r["name"]}), p, Color("#FF7A3D"), hud.small(0.055, 28), 1.2)
				beams.append({"r": int(r["idx"]), "t": 0.0})
			"rivalBack":
				var r: Dictionary = e["r"]
				var ch: Character = rival_chars[int(r["idx"])]
				ch.set_toast(0.0)
				ch.set_face("normal")
				hud.popup(I18n.t("rivalBack", {"p": r["name"]}), hud.bottom_line(), Color.WHITE, hud.small(0.04, 18), 1.3)
			"rivalFinish":
				hud.popup(I18n.rival_done(String(e["r"]["name"]), int(e["place"])), hud.top_line(), Color("#FFD166"), hud.small(0.05, 24), 1.4)
			"oops":
				_on_oops(e)
			"grilled":
				_on_caught()
			"finish":
				_on_win()
		if debug and e["type"] in ["oops", "ouf", "rivalGrilled", "rivalFinish", "clear", "finish", "trapFell", "trapAvoided"]:
			print("[niveau]   %s t=%.2f" % [e["type"], float(e["t"])])
	m.out.clear()


# Indications du niveau (champ « hints ») : un geste dessiné, un texte qui reste, une bannière ou un petit popup
func _hints_for(on: String, cycle: int) -> void:
	var hs: Array = def.get("hints", [])
	var texts: Array = I18n.level(level_id)["hints"]
	for i in hs.size():
		var h: Dictionary = hs[i]
		if h["on"] != on or (h.has("cycle") and int(h["cycle"]) != cycle):
			continue
		var key := "%s:%d" % [on, int(h.get("cycle", 0))]
		if shown_hints.has(key):
			continue
		shown_hints[key] = true
		var txt := I18n.clean(String(texts[i]))
		if h.has("banner"):
			_show_banner(String(h["banner"]))
		elif h.has("hand"):
			if not (h.get("until", "") == "press" and _pressing_now()):
				hand = {"kind": h["hand"], "text": txt, "t0": gtime, "until": h.get("until", h["hand"]), "life": HAND_LIFE, "wordAt": 0.0, "done": 0.0}
		elif h.get("until", "") == "press":
			if not _pressing_now():
				hold_txt = {"text": txt, "t0": gtime}
		else:
			hud.popup(txt, hud.above_head(1.0), Color("#FFD166"), hud.small(0.075, 40), 1.3)
	shown_hints[on] = true


func _show_banner(kind: String) -> void:
	if kind == "trap":
		banner = {"title": I18n.t("trapTitle"), "sub": I18n.t("trapSub"), "t": 0.0, "life": 2.2, "col": Color("#06D6A0")}


# La consigne dessinée disparaît quand le geste est fait (appuyé / lâché), ou au bout de HAND_LIFE s
func _watch_hand() -> void:
	if hand == null:
		return
	var h: Dictionary = hand
	var age := gtime - float(h["t0"])
	var pr := _pressing_now()
	if h["until"] == "press" and pr and age > 0.25:
		hand = null
	elif h["until"] == "release" and not pr and float(h["done"]) == 0.0 and age > 0.5 and (float(h["wordAt"]) == 0.0 or gtime > float(h["wordAt"]) + 0.5):
		h["done"] = gtime
	if hand != null and ((float(h["done"]) > 0.0 and gtime - float(h["done"]) > 0.5) or age > float(h["life"])):
		hand = null


func _watch_place(dt: float) -> void:
	var p := m.place()
	if m.t < 2.5:
		place_shown = p
		place_cand = p
		return
	if p != place_cand:
		place_cand = p
		place_t = 0.0
	elif p != place_shown:
		place_t += dt
		if place_t >= PLACE_STABLE:
			var better := p < place_shown
			place_shown = p
			hud.popup(I18n.passed(p, better), hud.above_head(0.7) + Vector2(hud.runner_h() * 0.7, 0), Color("#8CF5B5") if better else Color("#FF8FA3"), hud.small(0.05, 24), 0.8, 1 if better else -1)


# ---------- Niveau en douceur : « OUPS ! », tu recules en faisant la toupie, le soleil rigole ----------
func _on_oops(e: Dictionary) -> void:
	oops = {"t": 0.0, "back": e["back"]}
	laugh = 1.0
	angry_until = gtime + 0.6
	hud.popup(I18n.t("oops"), hud.above_head(1.0), Color("#FF8FA3"), hud.small(0.1, 54), OOPS_WORD)
	hud.popup(I18n.t("oopsSun"), hud.sun_side(1.15, -0.3), Color.WHITE, hud.small(0.055, 28), 0.9, 0, true)
	hud.dust(hud.feet(), 10)
	hand = {"kind": "release", "text": I18n.t("letGo"), "t0": gtime, "until": "release", "life": HAND_LIFE + OOPS_WORD,
		"wordAt": gtime + OOPS_WORD, "done": 0.0}


func _on_caught() -> void:
	var res: Dictionary = m.result
	_set_phase("caught")
	var rem := int(ceil(float(res["remaining"])))
	var why := I18n.t("failWhyRunning")
	if res["why"] == "late":
		why = I18n.t("late", {"s": I18n.num(float(res["val"]))})
	elif res["why"] == "early" or res["why"] == "hop":
		why = I18n.t("early", {"s": I18n.num(float(res["val"]))})
	info = {"res": res, "why": why, "almost": I18n.t("failAlmost", {"m": rem})}


func _on_win() -> void:
	_set_phase("win")
	info = {"res": m.result, "stars": m.stars(), "ranking": m.ranking()}
	hud.confetti(70)
	hud.burst(hud.above_head(0.2))


# ---------- Les effets : l'anneau du « ding », les rayons qui tournent, le rire, les rayons des yeux ----------
func _effects(dt: float) -> void:
	if halo > 0.0:
		halo += dt
		if halo > HALO_LIFE:
			halo = 0.0
	if spin > 0.01:
		ray_angle += dt * 9.0 * spin
		spin *= exp(-dt * 3.0)
	if phase == "win" or phase == "results":
		ray_angle += dt * 3.0
	laugh = maxf(0.0, laugh - dt * 1.1)
	for b in beams:
		b["t"] = float(b["t"]) + dt
	beams = beams.filter(func(b): return float(b["t"]) < 0.5)


# ---------- Mise en scène : où est chacun, quelle animation, quel visage ----------
func _present(dt: float) -> void:
	var w: Dictionary = m.sun
	var eyes: bool = w["state"] == "look" or (w["state"] == "turn" and float(w["turnP"]) > 0.55) or w["state"] == "peek" or w["state"] == "hop"
	var pl: Dictionary = m.player
	var vmax := float(pl["vmax"])
	# toi
	var pz := -float(pl["z"])
	statue += ((1.0 if eyes and float(pl["v"]) == 0.0 and phase == "play" else 0.0) - statue) * minf(1.0, dt * 12.0)
	var jx := (randf() - 0.5) * 0.02 if statue > 0.5 else 0.0
	player.position = Vector3(jx, 0, pz)
	player.set_jitter(Vector3(jx, 0, 0))
	player.model.rotation.y = PI + _oops_spin()
	if phase == "win" or phase == "results":
		player.play("win", 1.0, 0.12)
		player.set_face("happy")
	elif phase == "caught" or phase == "fail":
		player.play("caught", 1.0, 0.1)
		player.set_face("dizzy")
		player.set_toast(player_toast)
	elif oops != null and float(oops["t"]) < 1.0:
		player.play("caught", 1.6, 0.08)
		player.set_face("dizzy")
	else:
		_run_anim(player, float(pl["v"]), vmax, eyes)
		player.set_face("scared" if statue > 0.5 else "normal")
	_head(player, dt)
	# les rivaux
	for i in m.rivals.size():
		var r: Dictionary = m.rivals[i]
		var c: Character = rival_chars[i]
		c.position = Vector3(float(lane_x[i]), 0, -float(r["z"]))
		c.set_jitter(Vector3.ZERO)
		if r["state"] == "grilled":
			c.play("caught", 1.0, 0.1)
			c.set_face("dizzy")
			var bt := float(r["burnT"])
			if bt >= 0.3:
				c.set_toast(minf(1.0, (bt - 0.3) * 6.0))
				if bt - dt < 0.3:
					hud.smoke(hud.project(c.global_position + Vector3(0, 1.0, 0)), 12)
			var sh := (randf() - 0.5) * 0.05 if bt < 0.8 else 0.0
			c.position.x += sh
			c.set_jitter(Vector3(sh, 0, 0))
		elif r["state"] == "done":
			if float(r["v"]) < 1.5:
				c.play("win", 1.0, 0.2)
				c.set_face("happy")
			else:
				c.play("run", _run_speed(float(r["v"]), float(r["vmax"])), 0.15)
		else:
			_run_anim(c, float(r["v"]), float(r["vmax"]), eyes)
			c.set_face("scared" if eyes and float(r["v"]) == 0.0 else "normal")
		_head(c, dt)
	_camera(dt)
	_sun(dt)
	hud._layout()                                    # les positions à l'écran (têtes, pieds, soleil) restent à jour
	hud.queue_redraw()


func _run_speed(v: float, vmax: float) -> float:
	return 0.55 + 1.35 * clampf(v / maxf(vmax, 0.1), 0.0, 1.2)


func _run_anim(c: Character, v: float, vmax: float, eyes: bool) -> void:
	if v > 0.35:
		c.play("run", _run_speed(v, vmax), 0.14)
	elif eyes:
		c.play("freeze", 1.0, 0.08)               # la statue : on ne bouge plus
	else:
		c.play("idle", 1.0, 0.25)


# La tête : tournée vers la caméra (on voit le visage de trois quarts), un peu levée vers le soleil
func _head(c: Character, dt: float) -> void:
	if c.head == null:
		return
	var vp := get_viewport().get_visible_rect().size
	var yaw := float(cam_cfg["yaw_p" if vp.y > vp.x else "yaw_l"])
	var want := deg_to_rad(float(cam_cfg["head"])) * (-1.0 if yaw >= 0.0 else 1.0)   # vers la caméra (positif = vers sa gauche)
	if c != player:
		want *= float(cam_cfg["head_r"])            # les rivaux regardent surtout le soleil
	if c.current == "caught" or c.current == "win":
		want *= 0.4
	c.head.yaw = lerpf(c.head.yaw, want, minf(1.0, dt * 6.0)) if dt > 0.0 else want
	c.head.pitch = 0.12


func _oops_spin() -> float:
	if oops == null or float(oops["t"]) >= OOPS_SPIN:
		return 0.0
	var k := float(oops["t"]) / OOPS_SPIN
	return sin(minf(1.0, k) * PI) * 0.5 + k * TAU


# La caméra : derrière toi et sur le côté (trois quarts), elle te suit. Elle est réglée par ce qu'on voit :
# son angle, puis l'endroit de l'écran où tu te tiens ; sa position s'en déduit (ça marche en portrait comme en paysage).
func _camera(dt: float) -> void:
	var vp := get_viewport().get_visible_rect().size
	var o := "_p" if vp.y > vp.x else "_l"
	var c := cam_cfg
	cam.fov = float(c["fov" + o])
	var pz := maxf(-float(m.player["z"]), -(float(def["length"]) - 1.5))   # à l'arrivée, la caméra s'arrête avant l'arche :
	cam_z = pz if dt == 0.0 or abs(cam_z - pz) > 8.0 else lerpf(cam_z, pz, minf(1.0, dt * 10.0))   # tu passes dessous en courant
	cam_z = maxf(cam_z, pz)          # quand tu recules (« OUPS ! »), elle recule avec toi : tu ne fonces jamais sur l'écran
	cam.rotation = Vector3(deg_to_rad(float(c["pitch" + o])), deg_to_rad(float(c["yaw" + o])), 0.0)
	var dir := cam.project_ray_normal(Vector2(vp.x * float(c["rx" + o]), vp.y * float(c["ry" + o])))
	cam.position = Vector3(0.0, 0.8, cam_z) - dir * float(c["dist" + o])


# Le soleil : toujours au même endroit du ciel, juste au-dessus de l'horizon ; il te fait face quand il se retourne
var sun_px := Vector2.ZERO          # où il est à l'écran (lu par hud.gd)
var sun_r := 78.0                   # son rayon à l'écran (px)
var horizon_y := 360.0


func _sun(dt: float) -> void:
	var vp := get_viewport().get_visible_rect().size
	var land := vp.x > vp.y
	sun_r = minf(vp.x * 0.2, vp.y * (0.13 if land else 0.105))
	var fwd := -cam.global_transform.basis.z
	fwd.y = 0.0
	horizon_y = cam.unproject_position(cam.global_position + fwd.normalized() * 1000.0).y
	sun_px = Vector2(vp.x * float(cam_cfg["sunx_l" if land else "sunx_p"]), horizon_y - sun_r * 1.3)
	var vfov := deg_to_rad(cam.fov)
	sun.global_position = cam.project_position(sun_px, SUN_DIST)
	var s := sun_r * 2.0 * SUN_DIST * tan(vfov * 0.5) / vp.y
	sun.scale = Vector3.ONE * s
	sun.look_at(cam.global_position, Vector3.UP, true)
	var w: Dictionary = m.sun
	sun.turn(float(w["turnP"]))
	var md := "calm"
	if gtime < angry_until or phase == "caught" or phase == "fail":
		md = "angry"
	elif laugh > 0.35 or phase == "win" or phase == "results":
		md = "laugh"
	elif w["state"] in ["look", "peek", "hop"] or (w["state"] == "turn" and float(w["turnP"]) > 0.55):
		md = "look"
	elif w["state"] == "chant" and gtime - text_t < 0.3:
		md = "sing"
	sun.set_mood(md)
	sun.ray_angle = ray_angle


# ---------- Pour l'interface ----------
func _head_px() -> Vector2:
	return hud.project(player.global_position + Vector3(0, 1.45, 0))
