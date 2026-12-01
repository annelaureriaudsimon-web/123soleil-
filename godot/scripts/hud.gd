# scripts/hud.gd — Tout ce qui se dessine par-dessus la course (comme js/render/hud.js, levelhud.js et tuto.js) :
# le chant (étoile « POW » derrière le vrai signal, mot piège rayé), la barre jusqu'à l'arrivée, les popups (« OUF ! »…),
# le geste du tutoriel (main ou touche Espace), les bannières, l'anneau vert du « ding », les rayons des yeux,
# les petites particules, et les cartes : intro, défaite, résultats.
# Rien n'est jamais dit seulement par la couleur : le vrai signal a son étoile, le piège démasqué est rayé.
class_name Hud
extends Control

const FONT := preload("res://assets/fonts/Fredoka-Bold.woff2")
const INK := Color("#2B2D42")
const EDGE := Color("#141A6E")
const GOLD := Color("#FFE066")
const SKIN := Color("#FFD8B5")
const SKIN_LO := Color("#F2B98E")
const SLEEVE := Color("#3B49F0")
const LOOP := 1.4                    # une boucle du geste du tutoriel (s)
const SHOW_STATES := ["chant", "turn", "peek", "hop"]
const BTN := {"orange": ["#FFC766", "#FF9F1C", "#7A3B00"], "green": ["#6BEA9E", "#22C55E", "#0B5A2A"], "white": ["#FFFFFF", "#F3F5FF", "#141A6E"]}

var lv: LevelPlay
var popups: Array = []
var parts: Array = []
var card := ""                       # "" · intro · fail · results
var card_t := 0.0
var card_info := {}
var btn: Button
var touch_ui := false
var fade_t := -9.0
var prev_state := ""
var _sb := {}
var btn_rect := Rect2()
var btn_fs := 16
# la mise en page (recalculée à chaque image)
var W := 390.0
var H := 844.0
var U := 390.0
var R := 78.0
var land := false
var ks := 1.0
var hy := 360.0
var sun_c := Vector2.ZERO
var head_px := Vector2.ZERO
var feet_px := Vector2.ZERO


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	touch_ui = DisplayServer.is_touchscreen_available() or Main.param("touch", "") == "1"
	btn = Button.new()
	btn.visible = false
	btn.focus_mode = Control.FOCUS_NONE
	btn.pressed.connect(func(): if card == "results" and card_t > 0.6: lv.retry())
	add_child(btn)


func reset() -> void:
	popups.clear()
	parts.clear()
	hide_cards()


# ---------- Mise en page ----------
func _layout() -> void:
	var sz := size if size.x > 1.0 else get_viewport_rect().size
	W = maxf(sz.x, 100.0)
	H = maxf(sz.y, 100.0)
	land = W > H
	U = minf(W, H)
	ks = maxf(1.0, H / 720.0)
	R = minf(W * 0.2, H * (0.13 if land else 0.105))
	hy = H * (0.47 if land else 0.43)
	sun_c = Vector2(W * 0.5, hy - R * 1.12)
	if lv and lv.sun_px != Vector2.ZERO:        # le soleil 3D : là où level.gd l'a posé
		R = lv.sun_r
		hy = lv.horizon_y
		sun_c = lv.sun_px
	if lv and lv.player:
		head_px = project(lv.player.global_position + Vector3(0, 1.5, 0))
		feet_px = project(lv.player.global_position)


func project(p: Vector3) -> Vector2:
	if lv == null or lv.cam == null or lv.cam.is_position_behind(p):
		return Vector2(-9999, -9999)
	return lv.cam.unproject_position(p)


func runner_h() -> float:
	return maxf(40.0, feet_px.y - head_px.y)


func above_head(k: float) -> Vector2:
	return head_px - Vector2(0, runner_h() * k)


func feet() -> Vector2:
	return feet_px


func sun_side(kx: float, ky: float) -> Vector2:
	return sun_c + Vector2(R * kx, R * ky)


func small(k: float, cap: float) -> float:
	return minf(U * k, cap * ks)


func chant_size() -> float:
	return minf(minf(U * 0.16, R), H * 0.09)


func chant_pos() -> Vector2:
	return Vector2(W * 0.5, sun_c.y - R * 1.5 - chant_size() * 0.15)


func top_line() -> Vector2:
	return Vector2(W * 0.5, hy + (feet_px.y - hy) * 0.18)


func bottom_line() -> Vector2:
	return Vector2(W * 0.5, H * 0.93)


func fit(t: String, sz: float, maxw: float) -> float:
	var w := _tw(t, sz)
	return sz * maxw / w if w > maxw and w > 0.0 else sz


func _tw(t: String, sz: float) -> float:           # la largeur d'un texte
	if t == "" or sz < 1.0:
		return 0.0
	return FONT.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(sz)).x


# ---------- Ce que le niveau demande ----------
# by_sun : les petits mots du soleil lui-même (« HÉ HÉ ! », « VU ! », « HA HA ! »), posés à côté de lui
func popup(t: String, pos: Vector2, col: Color, sz: float, life: float, arrow := 0, by_sun := false) -> void:
	if t == "" or pos.x < -1000.0:
		return
	var s := fit(t, sz, W * 0.9)
	if not by_sun:
		pos = _off_sun(pos, s, _tw(t, s), s * 0.7)
	popups.append({"text": t, "pos": pos, "col": col, "size": s, "life": life, "t": 0.0, "arrow": arrow})


# Rien ne passe jamais devant le visage du soleil (règle de la version web) : un texte qui le toucherait (même en
# montant de « rise » pendant sa vie) descend juste sous lui. Le chant, lui, est au-dessus.
func _off_sun(pos: Vector2, sz: float, tw := 0.0, rise := 0.0) -> Vector2:
	var half := maxf(tw, sz) * 0.5
	var top := pos.y - rise - sz * 0.55
	var bottom := pos.y + sz * 0.55
	var face_top := sun_c.y - R * 1.05
	var face_bottom := sun_c.y + R * 1.1
	if pos.x + half > sun_c.x - R * 1.05 and pos.x - half < sun_c.x + R * 1.05 and bottom > face_top and top < face_bottom:
		return Vector2(pos.x, face_bottom + rise + sz * 0.6)
	return pos


func sparks(pos: Vector2, n: int, col: Color) -> void:
	for i in n:
		var a := randf() * TAU
		var v := randf_range(80.0, 260.0) * ks
		parts.append({"kind": "spark", "p": pos, "v": Vector2(cos(a), sin(a)) * v - Vector2(0, 60.0 * ks), "t": 0.0,
			"life": randf_range(0.45, 0.8), "col": col, "s": randf_range(4.0, 8.0) * ks, "rot": randf() * TAU})


func confetti(n: int) -> void:
	var cols := [Color("#FFD166"), Color("#EF476F"), Color("#06D6A0"), Color("#4CC9F0"), Color("#9B5DE5"), Color.WHITE]
	for i in n:
		parts.append({"kind": "confetti", "p": Vector2(randf() * W, -20.0 - randf() * H * 0.3), "v": Vector2(randf_range(-40, 40), randf_range(120, 260)) * ks,
			"t": 0.0, "life": randf_range(2.0, 3.2), "col": cols[i % cols.size()], "s": randf_range(6.0, 11.0) * ks, "rot": randf() * TAU,
			"spin": randf_range(-8.0, 8.0)})


func smoke(pos: Vector2, n: int) -> void:
	if pos.x < -1000.0:
		return
	for i in n:
		parts.append({"kind": "smoke", "p": pos + Vector2(randf_range(-20, 20), randf_range(-10, 10)) * ks, "v": Vector2(randf_range(-30, 30), randf_range(-90, -40)) * ks,
			"t": 0.0, "life": randf_range(0.6, 1.0), "col": Color(0.35, 0.33, 0.36), "s": randf_range(10.0, 18.0) * ks, "rot": 0.0})


func dust(pos: Vector2, n: int) -> void:
	if pos.x < -1000.0:
		return
	for i in n:
		parts.append({"kind": "smoke", "p": pos + Vector2(randf_range(-25, 25), 0) * ks, "v": Vector2(randf_range(-70, 70), randf_range(-50, -10)) * ks,
			"t": 0.0, "life": randf_range(0.35, 0.6), "col": Color("#E8B796"), "s": randf_range(7.0, 12.0) * ks, "rot": 0.0})


func burst(pos: Vector2) -> void:                # victoire : une gerbe d'étincelles et un anneau doré
	sparks(pos, 26, Color("#FFD166"))
	sparks(pos, 14, Color.WHITE)
	parts.append({"kind": "ring", "p": pos, "v": Vector2.ZERO, "t": 0.0, "life": 0.6, "col": Color("#FFE066"), "s": runner_h() * 0.4, "rot": 0.0})


func show_intro() -> void:
	card = "intro"
	card_t = 0.0
	btn.visible = false


func show_fail(info: Dictionary) -> void:
	card = "fail"
	card_t = 0.0
	card_info = info
	btn.visible = false


func show_results(info: Dictionary) -> void:
	card = "results"
	card_t = 0.0
	card_info = info
	_style_button(btn, I18n.t("retryBtn"), "orange")
	btn.visible = true


func hide_cards() -> void:
	card = ""
	btn.visible = false


# ---------- Chaque image ----------
func _process(delta: float) -> void:
	if lv == null:
		return
	var dt := 0.0 if lv.frozen else delta
	card_t += dt
	for p in popups:
		p["t"] = float(p["t"]) + dt
	popups = popups.filter(func(p): return float(p["t"]) < float(p["life"]))
	for p in parts:
		p["t"] = float(p["t"]) + dt
		var g := 520.0 * ks if p["kind"] == "spark" else (30.0 * ks if p["kind"] == "confetti" else 0.0)
		p["v"] = (p["v"] as Vector2) + Vector2(0, g * dt)
		if p["kind"] == "smoke":
			p["v"] = (p["v"] as Vector2) * exp(-dt * 2.0)
		if p["kind"] == "confetti":
			p["rot"] = float(p["rot"]) + float(p["spin"]) * dt
			p["v"] = Vector2(float((p["v"] as Vector2).x) + sin(float(p["t"]) * 5.0 + float(p["spin"])) * 60.0 * dt, (p["v"] as Vector2).y)
		p["p"] = (p["p"] as Vector2) + (p["v"] as Vector2) * dt
	parts = parts.filter(func(p): return float(p["t"]) < float(p["life"]))
	if btn.visible and btn_rect.size.x > 0.0:
		btn.position = btn_rect.position
		btn.size = btn_rect.size
		btn.add_theme_font_size_override("font_size", btn_fs)
		btn.modulate.a = clampf((card_t - 0.6) / 0.2, 0.35, 1.0)
	if lv.m == null:
		return
	var st := String(lv.m.sun["state"])
	if SHOW_STATES.has(prev_state) and not SHOW_STATES.has(st):
		fade_t = lv.gtime
	prev_state = st
	queue_redraw()


func _draw() -> void:
	if lv == null or lv.m == null:
		return
	_layout()
	_draw_beams()
	_draw_halo()
	_draw_parts(false)
	_draw_chant()
	if lv.phase != "intro":
		_draw_bar()
	_draw_tut()
	_draw_dizzy()
	_draw_banner()
	_draw_popups()
	_draw_parts(true)
	_draw_card()


# ---------- Le chant : « 1… 2… 3… SOLEIL ! » ----------
func _draw_chant() -> void:
	var w: Dictionary = lv.m.sun
	var text := String(w["text"])
	if text == "" or lv.phase in ["intro", "win", "results"]:
		return
	var kind := String(w["textKind"])
	var st := String(w["state"])
	var a := 1.0
	if not SHOW_STATES.has(st):
		a = clampf(1.0 - (lv.gtime - fade_t) / 0.3, 0.0, 1.0)
	if a <= 0.01:
		return
	if kind == "trigger":
		text = I18n.clean(String(I18n.chant()["sun"]))
	var since := lv.gtime - lv.text_t
	var trap_shown := kind == "trap" and since > 0.2
	var sz := chant_size() * (1.15 if kind == "trigger" or kind == "trap" else (0.75 if kind == "hmm" else 1.0))
	sz = fit(text, sz, W * 0.92)
	var sc := 1.0 + 0.5 * exp(-since * 13.0)
	var col := Color("#06D6A0") if trap_shown else (Color("#FF4D6D") if kind == "trigger" or kind == "trap" else Color.WHITE)
	var rot := sin(lv.gtime * 22.0) * 0.06 * maxf(0.0, 1.0 - (since - 0.2) * 1.5) if trap_shown else 0.0
	draw_set_transform(chant_pos(), rot, Vector2(sc, sc))
	var loud := kind == "trigger" or (kind == "trap" and not trap_shown)
	var tw := _tw(text, sz)
	if loud:
		_burst(minf(tw * 0.56 + sz * 0.22, W * 0.47), sz * 0.82, a)
	_text(text, Vector2.ZERO, sz, col, a)
	if trap_shown:
		_strike(tw, sz, clampf((since - 0.2) / 0.12, 0.0, 1.0), a)
	if kind == "num" and st == "chant" and since > 0.42:          # il fait durer le suspense : « 3… »
		var n := 1 + int(floor((since - 0.42) / 0.22)) % 3
		_text(".".repeat(n), Vector2(tw * 0.5 + sz * 0.05, 0), sz, col, a, 0.0)
	draw_set_transform_matrix(Transform2D.IDENTITY)


func _burst(rx: float, ry: float, a: float) -> void:   # l'étoile « POW » de bande dessinée derrière le vrai signal
	var n := 16
	var t := lv.gtime
	var wob := 1.0 + 0.04 * sin(t * 18.0)
	var r0 := sin(t * 6.0) * 0.03
	var pts := PackedVector2Array()
	for i in n * 2:
		var ang := float(i) / float(n * 2) * TAU + r0
		var k := 0.72 if i % 2 == 1 else 1.08 * wob
		pts.append(Vector2(cos(ang) * rx * k, sin(ang) * ry * k))
	draw_colored_polygon(pts, Color(Color("#FFF4C2"), a * 0.95))
	_outline(pts, Color(INK, a), maxf(2.5, ry * 0.07))


func _strike(tw: float, sz: float, k: float, a: float) -> void:   # le piège démasqué : rayé d'un gros trait
	if k <= 0.0:
		return
	var x0 := -tw * 0.56
	var x1 := x0 + tw * 1.12 * k
	var p0 := Vector2(x0, sz * 0.12)
	var p1 := Vector2(x1, sz * 0.12 - (x1 - x0) * 0.12)
	_seg(p0, p1, Color(INK, a), sz * 0.2)
	_seg(p0, p1, Color(1, 1, 1, a), sz * 0.1)


# ---------- La barre jusqu'à l'arrivée, ta place, les mètres qui restent ----------
func _draw_bar() -> void:
	var m := lv.m
	var x0 := 14.0 * ks
	var x1 := minf(x0 + W * 0.3, W * 0.5 - R * 1.6) if land else W - 70.0 * ks
	var y := 16.0 * ks
	var bh := 14.0 * ks
	var w := maxf(60.0, x1 - x0)
	var L := float(m.level["length"])
	var k := clampf(float(m.player["z"]) / L, 0.0, 1.0)
	_rrect(Rect2(x0 - 3, y - 3, w + 6, bh + 6), (bh + 6) * 0.5, Color(0.17, 0.18, 0.26, 0.55))
	_rrect(Rect2(x0, y, w, bh), bh * 0.5, Color(1, 1, 1, 0.35))
	_rrect(Rect2(x0, y, maxf(bh, w * k), bh), bh * 0.5, Color("#FFD166"))
	for i in m.rivals.size():
		var rv: Dictionary = m.rivals[i]
		var rk := 1.0 if rv["state"] == "done" else clampf(float(rv["z"]) / L, 0.0, 1.0)
		var c: Color = Color("#2A2524") if rv["state"] == "grilled" else Color(String(lv.rival_chars[i].outfit.get("jacket", lv.rival_chars[i].outfit.get("body", "#FFFFFF"))))
		draw_circle(Vector2(x0 + w * rk, y + bh * 0.5), bh * 0.42, c)
		draw_arc(Vector2(x0 + w * rk, y + bh * 0.5), bh * 0.42, 0, TAU, 20, INK, 2.0, true)
	var pc := Vector2(x0 + w * k, y + bh * 0.5)
	draw_circle(pc, bh * 0.62, Color(String(lv.player.outfit.get("jacket", lv.player.outfit.get("body", "#FFFFFF")))))
	draw_arc(pc, bh * 0.62, 0, TAU, 24, Color.WHITE, 3.0, true)
	_sun_icon(Vector2(x1 + bh * 0.9, y + bh * 0.5), bh * 0.55)
	var fs := clampf(U * 0.075, 22.0, 38.0) * (ks if land else 1.0)
	var ty := y + bh + 10.0 + fs * 0.55
	var total := m.rivals.size() + 1
	if total > 1:
		var place: int = int(m.result["place"]) if m.result != null and m.result["win"] else m.place()
		_text(I18n.pos_of(place, total), Vector2(x0, ty), fs, Color("#FFD166") if place == 1 else Color.WHITE, 1.0, 0.0)
	var rem := maxi(0, int(ceil(L - float(m.player["z"]))))
	_text(I18n.t("toGo", {"m": rem}), Vector2(x0 + (fs * 2.9 if total > 1 else 0.0), ty + fs * 0.05), fs * 0.62, Color.WHITE, 1.0, 0.0)


func _sun_icon(c: Vector2, r: float) -> void:     # l'arrivée : un petit soleil
	for i in 8:
		var a := float(i) / 8.0 * TAU + lv.gtime * 0.6
		var d := Vector2(cos(a), sin(a))
		_seg(c + d * r * 1.15, c + d * r * 1.6, Color("#FF9F1C"), r * 0.32)
	draw_circle(c, r, Color("#FFD166"))
	draw_arc(c, r, 0, TAU, 24, INK, 2.0, true)


# ---------- L'anneau vert du vrai retour (le « ding »), les rayons des yeux ----------
func _draw_halo() -> void:
	var h := lv.halo
	if h <= 0.0:
		return
	var k := clampf(h / LevelPlay.HALO_LIFE, 0.0, 1.0)
	var rr := R * (1.2 + 1.3 * k * k)
	draw_arc(sun_c, rr, 0, TAU, 64, Color(0.024, 0.84, 0.63, 1.0 - k), maxf(2.0, R * 0.16 * (1.0 - k)), true)


func _draw_beams() -> void:
	for b in lv.beams:
		var c: Character = lv.rival_chars[int(b["r"])]
		var to := project(c.global_position + Vector3(0, 1.1, 0))
		if to.x < -1000.0:
			continue
		var k := float(b["t"]) / 0.5
		var a := 1.0 - k
		for sd: float in [-1.0, 1.0]:
			var from := sun_c + Vector2(sd * R * 0.36, -R * 0.14)
			_seg(from, to, Color(1.0, 0.48, 0.24, a * 0.55), R * 0.16 * (1.0 - k * 0.5))
			_seg(from, to, Color(1.0, 0.95, 0.8, a), R * 0.05)
		draw_circle(to, R * 0.3 * (0.6 + k), Color(1.0, 0.7, 0.3, a * 0.5))


# ---------- Le geste du tutoriel : une main qui appuie ou lève le doigt (ou la touche Espace) ----------
func _draw_tut() -> void:
	var hd: Variant = lv.hand
	if hd != null and (lv.phase == "play"):
		var h: Dictionary = hd
		var age := lv.gtime - float(h["t0"])
		var a := minf(1.0, age / 0.2) * (maxf(0.0, 1.0 - (lv.gtime - float(h["done"])) / 0.5) if float(h["done"]) > 0.0 else 1.0)
		_tut(String(h["kind"]), a)
		var wa := maxf(0.0, minf(1.0, (lv.gtime - float(h["wordAt"])) / 0.2)) if float(h["wordAt"]) > 0.0 else 1.0
		if String(h["text"]) != "" and wa > 0.0:
			_tut_word(String(h["text"]), Color("#FF8FA3") if h["kind"] == "release" else Color("#FFD166"), a * wa)
	if lv.hold_txt != null and lv.phase == "play":
		_tut_word(String(lv.hold_txt["text"]), Color("#FFD166"), 1.0)


func _tut_spot() -> Dictionary:
	var sz := clampf(U * 0.17, 54.0, 92.0 * ks)
	var room := H - feet_px.y
	if room >= sz * 0.95:
		return {"x": W * 0.5, "y": feet_px.y + room * 0.46, "size": sz}
	var x := minf(W - sz * 1.15, W * 0.5 + maxf(runner_h() * 1.2, sz * 1.7))
	return {"x": x, "y": feet_px.y - sz * 0.5, "size": sz}


func _tut(kind: String, a: float) -> void:
	var p := _tut_spot()
	var u := fmod(lv.gtime, LOOP) / LOOP
	var lift := 0.0
	var press := 0.0
	if kind == "hold":
		lift = 1.0 - _ease_out(u / 0.18) if u < 0.18 else 0.0
		press = (u - 0.18) / 0.82 if u >= 0.18 else 0.0
	else:
		lift = 0.0 if u < 0.3 else _ease_out(clampf((u - 0.3) / 0.3, 0.0, 1.0))
		press = u / 0.3 if u < 0.3 else 0.0
	var x := float(p["x"])
	var y := float(p["y"])
	var sz := float(p["size"])
	if touch_ui:
		_touch_point(x, y, sz, lift, press, a)
		if kind == "release":
			_lift_lines(x, y, sz, lift, a)
		_hand(x, y - sz * 0.04, sz, lift, a)
	else:
		_space_key(x, y - sz * 0.12, sz * 0.85, lift, press, a)
		if kind == "release":
			_lift_lines(x, y - sz * 0.42, sz, lift, a)


func _tut_word(t: String, col: Color, a: float) -> void:
	var s := fit(t, minf(U * 0.085, 44.0 * ks), W * 0.86) * (1.0 + sin(lv.gtime * 6.0) * 0.04)
	_text(t, _off_sun(above_head(0.55), s, _tw(t, s)), s, col, clampf(a, 0.0, 1.0))


func _hand(x: float, y: float, sz: float, lift: float, a: float) -> void:
	var fy := y - lift * sz * 0.42
	var fw := sz * 0.24
	var fh := sz * 0.6
	var lw := maxf(2.5, sz * 0.045)
	var ink := Color(INK, a)
	_rrect(Rect2(x - sz * 0.06, fy - fh - sz * 0.62, sz * 0.62, sz * 0.26), sz * 0.06, Color(SLEEVE, a), ink, lw)     # la manche
	_rrect(Rect2(x - sz * 0.13, fy - fh - sz * 0.4, sz * 0.62, sz * 0.5), sz * 0.18, Color(SKIN, a), ink, lw)          # la paume
	for i in 3:                                                                                                        # les doigts repliés
		var c := Vector2(x + sz * (0.17 + i * 0.12), fy - fh + sz * 0.08)
		draw_circle(c, sz * 0.085, Color(SKIN, a))
		draw_arc(c, sz * 0.085, 0, TAU, 20, ink, lw, true)
	_rrect(Rect2(x - sz * 0.27, fy - fh - sz * 0.22, sz * 0.22, sz * 0.14), sz * 0.07, Color(SKIN, a), ink, lw)        # le pouce
	_rrect(Rect2(x - fw * 0.5, fy - fh, fw, fh), fw * 0.5, Color(SKIN, a), ink, lw)                                     # l'index
	_rrect(Rect2(x - fw * 0.28, fy - fw * 0.75, fw * 0.56, fw * 0.4), fw * 0.2, Color(SKIN_LO, a))                     # l'ongle


func _touch_point(x: float, y: float, sz: float, lift: float, press: float, a: float) -> void:
	var r := sz * 0.16
	if lift < 0.05:
		for i in 2:
			var k := fmod(press * 1.6 + i * 0.5, 1.0)
			_ellipse_line(Vector2(x, y), r * (1.0 + k * 2.2), r * (0.45 + k), Color(1, 1, 1, 0.85 * (1.0 - k) * a), maxf(2.0, sz * 0.04))
	_ellipse_fill(Vector2(x, y), r, r * 0.45, Color(1, 1, 1, 0.85 * a))
	_ellipse_line(Vector2(x, y), r, r * 0.45, Color(INK, a), maxf(2.0, sz * 0.035))


func _lift_lines(x: float, y: float, sz: float, lift: float, a: float) -> void:
	if lift < 0.2:
		return
	var c := Color(1, 1, 1, 0.9 * minf(1.0, lift * 1.5) * a)
	var lw := maxf(2.5, sz * 0.05)
	for dx: float in [-0.32, 0.32]:
		var bx: float = x + dx * sz
		var by := y - sz * 0.1
		_seg(Vector2(bx, by), Vector2(bx, by - sz * 0.32 * lift), c, lw)
		_seg(Vector2(bx - sz * 0.08, by - sz * 0.24 * lift), Vector2(bx, by - sz * 0.33 * lift), c, lw)
		_seg(Vector2(bx, by - sz * 0.33 * lift), Vector2(bx + sz * 0.08, by - sz * 0.24 * lift), c, lw)


func _space_key(x: float, y: float, sz: float, lift: float, press: float, a: float) -> void:
	var w := sz * 1.9
	var h := sz * 0.6
	var down := (1.0 - lift) * h * 0.14
	var edge := h * 0.2
	var lw := maxf(2.5, sz * 0.045)
	_rrect(Rect2(x - w * 0.5, y - h * 0.5 + edge, w, h), h * 0.26, Color(Color("#B9C1DE"), a), Color(INK, a), lw)
	_rrect(Rect2(x - w * 0.5, y - h * 0.5 + down, w, h), h * 0.26, Color(Color("#E3E8F5") if lift < 0.05 else Color.WHITE, a), Color(INK, a), lw)
	var t := I18n.t("spaceKey")
	_text(t, Vector2(x, y + down + h * 0.02), fit(t, h * 0.36, w * 0.85), INK, a, 0.5, -1.0)
	if lift < 0.05:
		var k := fmod(press, 1.0)
		_rrect_line(Rect2(x - w * 0.5 - k * sz * 0.2, y - h * 0.5 + down - k * sz * 0.2, w + k * sz * 0.4, h + k * sz * 0.4), h * 0.3,
			Color(1, 1, 1, 0.8 * (1.0 - k) * a), maxf(2.0, sz * 0.04))


# « OUPS ! » : trois petites étoiles tournent au-dessus de la tête
func _draw_dizzy() -> void:
	if lv.oops == null:
		return
	var t := float(lv.oops["t"])
	var a := minf(1.0, t / 0.15) * maxf(0.0, minf(1.0, (1.4 - t) / 0.4))
	if a <= 0.0:
		return
	var c := above_head(0.12)
	var rx := runner_h() * 0.28
	var ry := runner_h() * 0.09
	for i in 3:
		var ang := t * 7.0 + float(i) * TAU / 3.0
		_star(c + Vector2(cos(ang) * rx, sin(ang) * ry), runner_h() * (0.06 + 0.02 * sin(ang)), Color(Color("#FFD23A"), a), ang, a)


func _draw_banner() -> void:
	var b: Variant = lv.banner
	if b == null:
		return
	var t := float(b["t"])
	var life := float(b["life"])
	var a := clampf(t / 0.25, 0.0, 1.0) * clampf((life - t) / 0.45, 0.0, 1.0)
	if a <= 0.0:
		return
	var y := hy + (feet_px.y - runner_h() * 1.0 - hy) * 0.4
	var title := String(b["title"])
	var sub := I18n.clean(String(b["sub"]))
	var s1 := fit(title, minf(U * 0.12, 64.0 * ks), W * 0.9)
	var s2 := fit(sub, minf(U * 0.05, 24.0 * ks), W * 0.92)
	var sc := 1.0 + 0.3 * exp(-t * 8.0)
	draw_set_transform(Vector2(W * 0.5, y), 0.0, Vector2(sc, sc))
	_text(title, Vector2.ZERO, s1, b["col"], a)
	_text(sub, Vector2(0, s1 * 0.85), s2, Color.WHITE, a)
	draw_set_transform_matrix(Transform2D.IDENTITY)


func _draw_popups() -> void:
	for p in popups:
		var t := float(p["t"])
		var life := float(p["life"])
		var k := t / life
		var a := minf(1.0, (1.0 - k) / 0.3)
		var sz := float(p["size"])
		var pos: Vector2 = (p["pos"] as Vector2) - Vector2(0, sz * 0.7 * _ease_out(k))
		var sc := 1.0 + 0.45 * exp(-t * 12.0)
		draw_set_transform(pos, 0.0, Vector2(sc, sc))
		_text(String(p["text"]), Vector2.ZERO, sz, p["col"], a)
		if int(p["arrow"]) != 0:                       # ▲ une place gagnée, ▼ une place perdue (la flèche est dessinée)
			var tw := _tw(String(p["text"]), sz)
			_triangle(Vector2(-tw * 0.5 - sz * 0.55, 0), sz * 0.36, int(p["arrow"]) > 0, Color(p["col"] as Color, a), a)
		draw_set_transform_matrix(Transform2D.IDENTITY)


func _draw_parts(front: bool) -> void:
	for p in parts:
		var is_front: bool = p["kind"] == "confetti" or p["kind"] == "spark" or p["kind"] == "ring"
		if is_front != front:
			continue
		var k := float(p["t"]) / float(p["life"])
		var pos: Vector2 = p["p"]
		var col: Color = p["col"]
		var s := float(p["s"])
		match String(p["kind"]):
			"spark":
				_star(pos, s * (1.0 - k * 0.5), Color(col, 1.0 - k), float(p["rot"]), 0.0)
			"confetti":
				draw_set_transform(pos, float(p["rot"]), Vector2(1.0, absf(cos(float(p["rot"]) * 1.7)) * 0.8 + 0.2))
				draw_rect(Rect2(-s * 0.5, -s * 0.3, s, s * 0.6), Color(col, minf(1.0, (1.0 - k) * 3.0)))
				draw_set_transform_matrix(Transform2D.IDENTITY)
			"smoke":
				draw_circle(pos, s * (1.0 + k * 1.4), Color(col, 0.55 * (1.0 - k)))
			"ring":
				draw_arc(pos, s * (0.6 + k * 1.8), 0, TAU, 48, Color(col, 1.0 - k), maxf(2.0, s * 0.18 * (1.0 - k)), true)


# ---------- Les cartes : intro, défaite, résultats (le même panneau bleu que la version web) ----------
func _draw_card() -> void:
	if card == "":
		return
	var pop := 1.0 + 0.15 * exp(-card_t * 9.0) - 0.15 * exp(-card_t * 30.0)
	var a := clampf(card_t / 0.15, 0.0, 1.0)
	match card:
		"intro":
			_card_intro(a, pop)
		"fail":
			_card_fail(a, pop)
		"results":
			_card_results(a, pop)


func _panel(r: Rect2, a: float) -> void:
	var rad := 26.0 * ks
	_rrect(Rect2(r.position + Vector2(0, 7.0 * ks), r.size), rad, Color(EDGE, a))                     # l'épaisseur
	_rrect(r, rad, Color(Color("#3440D8"), a), Color(EDGE, a), 4.0 * ks)
	_rrect(Rect2(r.position + Vector2(5, 5) * ks, Vector2(r.size.x - 10.0 * ks, r.size.y * 0.45)), rad - 4.0 * ks, Color(1, 1, 1, 0.08 * a))


func _ctext(t: String, c: Vector2, sz: float, col: Color, a: float, maxw: float) -> float:   # texte blanc bordé de bleu nuit
	var s := fit(t, sz, maxw)
	_text(t, c, s, col, a, 0.5, maxf(3.0, s * 0.2), EDGE)
	return s


func _card_intro(a: float, pop: float) -> void:
	var lvd: Dictionary = lv.def
	var tx := I18n.level(lv.level_id)
	var cw := minf(W * 0.92, 440.0 * ks)
	var fs := clampf(U * 0.045, 15.0, 19.0 * ks)
	var lines := 7.6
	var ch := fs * lines * 1.7
	var r := Rect2(W * 0.5 - cw * 0.5, H * 0.47 - ch * 0.5, cw, ch)
	draw_set_transform(Vector2(W * 0.5, H * 0.47) * (1.0 - pop), 0.0, Vector2(pop, pop))
	_panel(r, a)
	var y := r.position.y + fs * 1.3
	_ctext(I18n.t("levelN", {"n": int(lvd["num"])}).to_upper(), Vector2(W * 0.5, y), fs * 0.85, GOLD, a, cw * 0.9)
	y += fs * 1.9
	_ctext(I18n.clean(String(tx["name"])), Vector2(W * 0.5, y), fs * 2.0, Color.WHITE, a, cw * 0.9)
	y += fs * 2.0
	_ctext(I18n.clean(String(tx["tip"])), Vector2(W * 0.5, y), fs * 1.05, Color(1, 1, 1, 0.95), a, cw * 0.9)
	y += fs * 1.25
	var gbox := Rect2(r.position.x + cw * 0.08, y, cw * 0.84, fs * 3.4)
	_rrect(gbox, 14.0 * ks, Color(0.08, 0.1, 0.43, 0.35 * a))
	var gy := gbox.position.y + fs * 1.05
	for i in 2:
		var n := i + 2
		var gx := gbox.position.x + fs * 0.9
		for j in n:
			_star(Vector2(gx + j * fs * 0.85, gy), fs * 0.42, Color(GOLD, a), 0.0, a)
		var gt := I18n.clean(String(tx["goal"] if i == 0 else tx["challenge"]))
		var room := gbox.size.x - fs * 3.6
		_text(gt, Vector2(gbox.position.x + fs * 3.4, gy), fit(gt, fs, room), Color.WHITE, a, 0.0, maxf(2.0, fs * 0.16), EDGE)
		gy += fs * 1.4
	y = gbox.end.y + fs * 1.25
	var names: Array = []
	for rd in lvd.get("rivals", []):
		names.append(String(rd.get("name", "")))
	if names.size() > 0:
		_ctext(" · ".join(names), Vector2(W * 0.5, y), fs * 0.95, Color.WHITE, a, cw * 0.9)
		y += fs * 1.6
	var tap := I18n.t("tapStart") if touch_ui else I18n.t("keyStart")
	_ctext(tap, Vector2(W * 0.5, y), fs * 1.0, GOLD, a * (0.55 + 0.45 * absf(cos(lv.gtime * PI))), cw * 0.9)
	draw_set_transform_matrix(Transform2D.IDENTITY)


func _card_fail(a: float, pop: float) -> void:
	var cw := minf(W * 0.9, 420.0 * ks)
	var fs := clampf(U * 0.05, 16.0, 22.0 * ks)
	var ch := fs * 7.0
	var r := Rect2(W * 0.5 - cw * 0.5, H * 0.52 - ch * 0.5, cw, ch)
	_panel(r, a)
	var y := r.position.y + fs * 1.4
	_ctext(I18n.t("caught"), Vector2(W * 0.5, y), fs * 1.8, Color("#FFD0A8"), a, cw * 0.9)
	y += fs * 1.9
	_ctext(String(card_info.get("why", "")), Vector2(W * 0.5, y), fs * 0.95, Color.WHITE, a, cw * 0.9)
	y += fs * 1.4
	_ctext(String(card_info.get("almost", "")), Vector2(W * 0.5, y), fs * 0.95, Color.WHITE, a, cw * 0.9)
	y += fs * 1.6
	var tap := I18n.t("failTap") if touch_ui else I18n.t("keyRetry")
	_ctext(tap, Vector2(W * 0.5, y), fs * 0.9, GOLD, a * (0.55 + 0.45 * absf(cos(lv.gtime * PI))), cw * 0.9)


func _card_results(a: float, pop: float) -> void:
	var lvd: Dictionary = lv.def
	var tx := I18n.level(lv.level_id)
	var stars: Array = card_info.get("stars", [false, false, false])
	var rank: Array = card_info.get("ranking", [])
	var cw := minf(W * 0.92, 440.0 * ks)
	var fs := clampf(U * 0.042, 14.0, 18.0 * ks)
	var rows := mini(rank.size(), 5)
	var ch := fs * (13.6 + rows * 1.5)
	var r := Rect2(W * 0.5 - cw * 0.5, H * 0.47 - ch * 0.5, cw, ch)
	draw_set_transform(Vector2(W * 0.5, H * 0.47) * (1.0 - pop), 0.0, Vector2(pop, pop))
	_panel(r, a)
	var cx := W * 0.5
	var y := r.position.y + fs * 1.9
	_ctext(I18n.t("winTitle"), Vector2(cx, y), fs * 2.4, Color.WHITE, a, cw * 0.9)
	y += fs * 2.0
	_ctext("%s · %s" % [I18n.t("levelN", {"n": int(lvd["num"])}), I18n.clean(String(tx["name"]))], Vector2(cx, y), fs * 0.9, GOLD, a, cw * 0.9)
	y += fs * 2.6
	for i in 3:                                       # les étoiles s'allument une par une
		var at := 0.4 + i * LevelPlay.STAR_DELAY
		var on: bool = stars[i] and card_t >= at
		var k := clampf((card_t - at) / 0.3, 0.0, 1.0)
		var sc := (0.7 + 0.45 * _back_out(k)) if on else (0.7 + 0.15 * k)
		var sc_c := Vector2(cx + (i - 1) * fs * 3.3, y)
		_star(sc_c + Vector2(0, 4.0 * ks), fs * 1.45 * sc, Color(EDGE, a), 0.0, 0.0)
		_star(sc_c, fs * 1.45 * sc, Color(Color("#FFD23A"), a) if on else Color(0.08, 0.1, 0.43, 0.45 * a), 0.0, a, EDGE, 3.0 * ks)
	y += fs * 2.5
	var goals := [I18n.t("goalDone"), I18n.clean(String(tx["goal"])), I18n.clean(String(tx["challenge"]))]
	var gbox := Rect2(r.position.x + cw * 0.06, y - fs * 0.9, cw * 0.88, fs * 4.6)
	_rrect(gbox, 14.0 * ks, Color(0.08, 0.1, 0.43, 0.35 * a))
	for i in 3:
		var gy := y + i * fs * 1.45
		var at := 0.4 + i * LevelPlay.STAR_DELAY
		var shown := card_t >= at
		var ok: bool = stars[i]
		var col := Color.WHITE if not shown else (Color("#8CF5B5") if ok else Color("#FFB3C2"))
		for j in i + 1:
			_star(Vector2(gbox.position.x + fs * 0.8 + j * fs * 0.72, gy), fs * 0.34, Color(GOLD, a), 0.0, a)
		var gt := String(goals[i])
		var gx := gbox.position.x + fs * 3.0
		var room := gbox.size.x - fs * 4.4
		var s := fit(gt, fs, room)
		_text(gt, Vector2(gx, gy), s, col, a, 0.0, maxf(2.0, s * 0.16), EDGE)
		if shown:                                      # ✓ ou ✗ (dessinés)
			var mx := gx + _tw(gt, s) + fs * 0.7
			if ok:
				_check(Vector2(mx, gy), fs * 0.42, Color(col, a))
			else:
				_cross(Vector2(mx, gy), fs * 0.34, Color(col, a))
	y = gbox.end.y + fs * 1.2
	for i in rows:                                    # le classement
		var e: Dictionary = rank[i]
		var me: bool = e.get("you", false)
		var ry := y + i * fs * 1.5
		if me:
			_rrect(Rect2(cx - cw * 0.36, ry - fs * 0.72, cw * 0.72, fs * 1.44), 9.0 * ks, Color(1.0, 0.88, 0.4, 0.25 * a))
		_medal(Vector2(cx - cw * 0.3, ry), fs * 0.62, i + 1, a)
		var who := I18n.t("you") if me else String(e.get("name", ""))
		var col := GOLD if me else Color.WHITE
		_text(who, Vector2(cx - cw * 0.22, ry), fs, col, a, 0.0, maxf(2.0, fs * 0.16), EDGE)
		var tt := I18n.t("notIn") if e.get("time") == null else "%d s" % int(floor(float(e["time"])))
		_text(tt, Vector2(cx + cw * 0.32, ry), fs, col, a, 1.0, maxf(2.0, fs * 0.16), EDGE)
	draw_set_transform_matrix(Transform2D.IDENTITY)
	# le bouton « Rejouer » sous la carte
	var bw := minf(cw * 0.6, 260.0 * ks)
	var bh := fs * 2.6
	btn_rect = Rect2(cx - bw * 0.5, r.end.y + fs * 1.0, bw, bh)
	btn_fs = int(fs * 1.25)


func _medal(c: Vector2, r: float, n: int, a: float) -> void:
	var cols := {1: Color("#FFD23A"), 2: Color("#D9DEF7"), 3: Color("#F4A261")}
	if cols.has(n):
		draw_circle(c, r, Color(cols[n], a))
		draw_arc(c, r, 0, TAU, 24, Color(EDGE, a), 2.0 * ks, true)
		_text(str(n), c, r * 1.25, EDGE, a, 0.5, -1.0)
	else:
		_text("%d." % n, c, r * 1.4, Color.WHITE, a, 0.5, maxf(2.0, r * 0.25), EDGE)


func _style_button(b: Button, t: String, kind: String) -> void:
	var c: Array = BTN[kind]
	b.text = t
	b.add_theme_font_override("font", FONT)
	var fc := Color.WHITE if kind != "white" else Color(String(c[2]))
	for st: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(st, fc)
	b.add_theme_color_override("font_outline_color", Color(String(c[2])))
	b.add_theme_constant_override("outline_size", int(5 * ks) if kind != "white" else 0)
	for st: String in ["normal", "hover", "pressed", "focus"]:
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(String(c[1])) if st != "hover" else Color(String(c[0]))
		sb.border_color = Color(String(c[2]))
		sb.set_border_width_all(int(3 * ks))
		sb.border_width_bottom = int((3 if st == "pressed" else 8) * ks)
		sb.set_corner_radius_all(int(18 * ks))
		sb.content_margin_top = (8 if st == "pressed" else 4) * ks
		sb.anti_aliasing = true
		if st == "focus":
			sb.draw_center = false
			sb.set_border_width_all(0)
		b.add_theme_stylebox_override(st, sb)


# ---------- Petits outils de dessin ----------
func _text(t: String, c: Vector2, sz: float, col: Color, a := 1.0, align := 0.5, outline := 0.0, ocol := INK) -> void:
	var fs := int(round(sz))
	if fs < 4 or t == "":
		return
	var w := FONT.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
	var pos := Vector2(c.x - w * align, c.y + (FONT.get_ascent(fs) - FONT.get_descent(fs)) * 0.5)
	var ow := int(maxf(3.0, sz * 0.18)) if outline == 0.0 else int(outline)
	if outline >= 0.0 and ow > 0:
		draw_string_outline(FONT, pos, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, ow, Color(ocol, col.a * a))
	draw_string(FONT, pos, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(col, col.a * a))


func _seg(p0: Vector2, p1: Vector2, col: Color, w: float) -> void:   # un trait aux bouts ronds
	draw_line(p0, p1, col, w, true)
	draw_circle(p0, w * 0.5, col)
	draw_circle(p1, w * 0.5, col)


func _outline(pts: PackedVector2Array, col: Color, w: float) -> void:
	var p2 := pts.duplicate()
	p2.append(pts[0])
	draw_polyline(p2, col, w, true)


func _star(c: Vector2, r: float, col: Color, rot := 0.0, outline_a := 1.0, ocol := INK, ow := -1.0) -> void:
	var pts := PackedVector2Array()
	for i in 10:
		var ang := -PI * 0.5 + rot + float(i) * PI / 5.0
		pts.append(c + Vector2(cos(ang), sin(ang)) * (r if i % 2 == 0 else r * 0.48))
	draw_colored_polygon(pts, col)
	if outline_a > 0.0:
		_outline(pts, Color(ocol, outline_a), ow if ow > 0.0 else maxf(1.5, r * 0.14))


func _triangle(c: Vector2, r: float, up: bool, col: Color, a: float) -> void:
	var s := -1.0 if up else 1.0
	var pts := PackedVector2Array([c + Vector2(0, s * r), c + Vector2(r, -s * r * 0.7), c + Vector2(-r, -s * r * 0.7)])
	draw_colored_polygon(pts, col)
	_outline(pts, Color(INK, a), maxf(2.0, r * 0.25))


func _check(c: Vector2, r: float, col: Color) -> void:
	var p := [c + Vector2(-r, 0), c + Vector2(-r * 0.3, r * 0.7), c + Vector2(r, -r * 0.8)]
	_seg(p[0], p[1], Color(EDGE, col.a), r * 0.55)
	_seg(p[1], p[2], Color(EDGE, col.a), r * 0.55)
	_seg(p[0], p[1], col, r * 0.3)
	_seg(p[1], p[2], col, r * 0.3)


func _cross(c: Vector2, r: float, col: Color) -> void:
	for d: Vector2 in [Vector2(1, 1), Vector2(1, -1)]:
		_seg(c - d * r, c + d * r, Color(EDGE, col.a), r * 0.6)
	for d: Vector2 in [Vector2(1, 1), Vector2(1, -1)]:
		_seg(c - d * r, c + d * r, col, r * 0.32)


func _ellipse_pts(c: Vector2, rx: float, ry: float) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in 28:
		var a := float(i) / 28.0 * TAU
		pts.append(c + Vector2(cos(a) * rx, sin(a) * ry))
	return pts


func _ellipse_fill(c: Vector2, rx: float, ry: float, col: Color) -> void:
	draw_colored_polygon(_ellipse_pts(c, rx, ry), col)


func _ellipse_line(c: Vector2, rx: float, ry: float, col: Color, w: float) -> void:
	_outline(_ellipse_pts(c, rx, ry), col, w)


func _sbox(fill: Color, border: Color, bw: float, rad: float) -> StyleBoxFlat:
	var key := "%s|%s|%d|%d" % [fill.to_html(), border.to_html(), int(bw * 10), int(rad)]
	if _sb.has(key):
		return _sb[key]
	var sb := StyleBoxFlat.new()
	sb.bg_color = fill
	sb.border_color = border
	sb.set_border_width_all(int(round(bw)))
	sb.set_corner_radius_all(int(rad))
	sb.anti_aliasing = true
	if _sb.size() > 400:
		_sb.clear()
	_sb[key] = sb
	return sb


func _rrect(r: Rect2, rad: float, fill: Color, border := Color(0, 0, 0, 0), bw := 0.0) -> void:
	draw_style_box(_sbox(fill, border, bw if border.a > 0.0 else 0.0, minf(rad, minf(r.size.x, r.size.y) * 0.5)), r)


func _rrect_line(r: Rect2, rad: float, col: Color, w: float) -> void:
	var sb := _sbox(Color(0, 0, 0, 0), col, w, minf(rad, minf(r.size.x, r.size.y) * 0.5))
	sb.draw_center = false
	draw_style_box(sb, r)


static func _ease_out(x: float) -> float:
	var k := clampf(x, 0.0, 1.0)
	return 1.0 - (1.0 - k) * (1.0 - k) * (1.0 - k)


static func _back_out(x: float) -> float:
	var c := 1.70158
	var k := clampf(x, 0.0, 1.0) - 1.0
	return 1.0 + (c + 1.0) * k * k * k + c * k * k
