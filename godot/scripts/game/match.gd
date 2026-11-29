# scripts/game/match.gd — Le moteur d'un niveau, sans affichage : le soleil, toi, les rivaux, la ligne d'arrivée.
# Traduction fidèle de js/game/match.js et du chant de js/game/chant.js (buildChant) : mêmes réglages, mêmes dés,
# dans le même ordre. La partie se déroule donc exactement comme dans la version web.
# Étape 1 : tout le moteur des niveaux, sauf le déroulé des tentations du monde 2 (leurs dés sont déjà tirés).
# Le moteur range ce qui se passe dans `out` (mots, OUF, OUPS, rival grillé, arrivée…) : l'affichage s'en sert.
class_name Match
extends RefCounted

# ---------- Réglages (js/core/config.js) ----------
const VMAX0 := 8.0
const ACC := 30.0
const DEC := 40.0
const ICE_DEC := 13.0
const MUD_ACC := 9.0
const MUD_SPEED := 0.55
const SLOPE_SPEED := 1.3
const SLOPE_DEC := 26.0
const V_EPS := 0.12
const CLOSE := 0.18
const RET_DUR := 0.28
const HOP_DUR := 0.16
const PEEK_P := 0.56
# ---------- Réglages (js/game/match.js) ----------
const FIRST_PAUSE := 1.2
const LAUGH := [0.5, 0.75]
const TRAP_WIN := 0.6
const RIVAL_RESPAWN := 1.5
const LANES := [-1.0, 1.0, -1.7, 1.7, -2.4, 2.4]
const QUICK := 0.35
const KNOCK := 0.5
const NIGHT_WARN := 5.0
const SLICK_AHEAD := 9.0
const TEMPT := {
	"star": {"at": 0.1, "need": 1.6, "group": ["runner"]},
	"fakeRet": {"at": 0.5, "jit": 0.3, "need": 1.25, "group": ["face"]},
	"sneeze": {"at": 0.2, "need": 2.2, "group": ["face", "voice"]},
	"taunt": {"at": 0.25, "need": 1.7, "group": ["voice"]},
	"fly": {"at": 0.1, "need": 2.0, "group": ["runner"]},
	"crack": {"at": 0.5, "jit": 0.3, "need": 1.5, "group": ["rival"]},
	"recount": {"at": 0.35, "jit": 0.35, "need": 2.0, "group": ["voice", "chant"]},
	"planeGo": {"at": 0.25, "jit": 0.45, "need": 1.7, "group": ["sky"]},
	"alarm": {"at": 0.3, "jit": 0.4, "need": 1.7, "group": ["rival", "voice"]},
	"herd": {"at": 0.45, "jit": 0.35, "need": 1.6, "group": ["rival"]},
}
const TEMPT_ORDER := ["star", "fakeRet", "sneeze", "taunt", "fly", "crack"]
const TEMPT_V25 := ["recount", "planeGo", "alarm", "herd"]
const PLANE_STOP := [0.2, 0.45]
const SUN_BASE := {
	"word": [0.55, 0.65], "jitter": 0.08, "soK": 0.6, "turn": [0.70, 0.76], "look": [1.2, 1.9], "pause": [0.5, 1.0],
	"traps": 0.0, "double": 0.0, "hesitate": 0.0, "hesLen": [0.9, 1.5], "hesOnTrap": 0.4, "stutter": 0.0, "stutterRush": 0.65,
	"express": 0.0, "expressK": 0.5, "expressTurn": 0.9, "words": null, "tempt": null, "fakeBack": 0.0, "peek": [0.5, 1.1],
	"look2": [0.6, 1.0], "planeStop": 0.0, "cloud": 0.0,
}

var level: Dictionary
var attempt: int
var seed: int
var t := 0.0
var cycle := 0
var cc: Dictionary = {}
var out: Array = []
var result: Variant = null
var started := false
var so_seen := false
var trap_track: Variant = null
var sun: Dictionary
var player: Dictionary
var rivals: Array = []
var finishers: Array = []
var stats := {"oufs": 0, "combo": 0, "comboMax": 0, "trapsFell": 0, "trapsAvoided": 0, "looks": 0, "cycles": 0, "resisted": 0, "quick": 0, "oops": 0}
var look: Variant = null
var quick_t := -1.0
var night := 0.0
var warned := false
var sun_up := false
var revived := false
var sun_traps: Array = []


static func normalize(def: Dictionary) -> Dictionary:
	var L := {"speed": 1.0, "rivals": [], "script": {}, "hints": [], "mechanics": [], "mud": [], "firstPause": FIRST_PAUSE,
		"boss": false, "night": 0.0, "chairs": 0, "scoops": 0, "melt": 0.0, "slope": [], "ice": []}
	for k in def:
		L[k] = def[k]
	var s := SUN_BASE.duplicate()
	var ds: Dictionary = def.get("sun", {})
	for k in ds:
		s[k] = ds[k]
	L["sun"] = s
	L["slick"] = (L["slope"] as Array).size() + (L["ice"] as Array).size() > 0
	return L


static func _body(id: String, lane: float, vmax: float) -> Dictionary:
	return {"id": id, "z": 0.0, "v": 0.0, "dec": DEC, "press": false, "stopT": -9.0, "phase": 0.0, "lane": lane, "vmax": vmax,
		"state": "race", "finishT": 0.0, "ground": "", "knock": null, "lock": false, "brain": null}


# Un essai : la graine du niveau, mêlée au numéro de l'essai (le rythme change un peu d'un essai à l'autre)
func _init(def: Dictionary, attempt_n: int, traps_list: Array, opts: Dictionary = {}) -> void:
	sun_traps = traps_list
	level = normalize(def)
	attempt = attempt_n
	seed = Rng.mix_seed(int(level["seed"]), attempt)
	sun = {"state": "pause", "t": 0.0, "pauseDur": float(level["firstPause"]), "turnP": 0.0, "text": "", "textKind": "", "textAt": 0.0,
		"chant": null, "evI": 0, "turnDur": 0.65, "lookDur": 1.5, "second": false, "retTo": 0.0, "cloud": false, "trapsThisChant": 0,
		"revealed": true, "shut": 0, "spotted": false, "peekDur": 0.0, "plane": null}
	player = _body("you", 0.0, VMAX0 * float(level["speed"]))
	var rd_list: Array = level["rivals"]
	for i in rd_list.size():
		var rd: Dictionary = rd_list[i]
		var b := Brain.new(String(rd.get("kind", "regulier")), Rng.new(Rng.mix_seed(seed, 100 + i)), rd.get("brain", {}))
		var lane: float = float(rd["lane"]) if rd.has("lane") else float(LANES[i % LANES.size()])
		var body := _body(String(rd.get("id", "r%d" % i)), lane, VMAX0 * float(level["speed"]) * float(b.p["speed"]))
		body.merge({"idx": i, "def": rd, "kind": rd.get("kind", ""), "name": rd.get("name", ""), "brain": b, "resp": 0.0, "burnT": 9.0,
			"grills": 0, "anim": "", "forced": false}, true)
		if rd.has("z0"):
			body["z"] = float(rd["z0"])
		rivals.append(body)
	night = float(level.get("night", 0.0))
	if opts.has("playerBrain"):
		player["brain"] = Brain.new(String(opts["playerBrain"]), Rng.new(Rng.mix_seed(seed, 999)), opts.get("brainOver", {}), opts.get("brainSeen", []))
	cc = cycle_config(1)
	sun["pauseDur"] = cc["pause"]


static func _pick(a: Array, x: float) -> float:
	return float(a[0]) + (float(a[1]) - float(a[0])) * x


# Les réglages d'un cycle (16 dés toujours dans le même ordre), puis les événements prévus du niveau (script)
func cycle_config(n: int) -> Dictionary:
	var P: Dictionary = level["sun"]
	var scripts: Dictionary = level["script"]
	var sc: Dictionary = scripts.get(str(n), {})
	var rnd := Rng.new(Rng.mix_seed(seed, 1000 + n))
	var d: Array = []
	for i in 16:
		d.append(rnd.next())
	var c := {"n": n, "rnd": rnd, "word": _pick(P["word"], d[0]), "jitter": float(P["jitter"]), "turn": _pick(P["turn"], d[1]),
		"look": _pick(P["look"], d[2]), "pause": _pick(P["pause"], d[3]),
		"traps": (2 if d[5] < float(P["double"]) else 1) if d[4] < float(P["traps"]) else 0,
		"hes": d[6] < float(P["hesitate"]), "hesLen": _pick(P["hesLen"], d[7]), "stutter": d[8] < float(P["stutter"]),
		"stutterAt": 0 if d[9] < 0.5 else 1, "stutterRush": float(P["stutterRush"]), "express": d[10] < float(P["express"]),
		"expressK": float(P["expressK"]), "laugh": _pick(LAUGH, d[11]), "words": [], "move": sc.get("move")}
	if sc.has("traps"):
		c["traps"] = int(sc["traps"])
	if sc.has("hes"):
		c["hes"] = bool(sc["hes"])
		if typeof(sc["hes"]) in [TYPE_FLOAT, TYPE_INT] and not (sc["hes"] is bool):
			c["hesLen"] = float(sc["hes"])
	if sc.has("stutter"):
		c["stutter"] = bool(sc["stutter"])
	if sc.has("express"):
		c["express"] = bool(sc["express"])
	for k in ["turn", "look", "pause", "word"]:
		if sc.has(k):
			c[k] = float(sc[k])
	if n == 1 and not sc.has("pause"):
		c["pause"] = float(level["firstPause"])
	if c["express"] and not sc.has("turn"):
		c["turn"] = float(c["turn"]) * float(P["expressTurn"])
	if not c["hes"]:
		c["hesAt"] = -1
	elif c["traps"] > 0 and d[12] < float(P["hesOnTrap"]):
		c["hesAt"] = mini(c["traps"] - 1, int(floor(d[13] * c["traps"])))
	else:
		c["hesAt"] = c["traps"]
	if c["hes"] and sc.has("hesAt"):
		c["hesAt"] = mini(int(sc["hesAt"]), c["traps"])
	var list: Array = sun_traps
	if P["words"] != null:
		list = (P["words"] as Array).map(func(i): return sun_traps[int(i)])
	var i1 := int(floor(d[14] * list.size()))
	var i2 := int(floor(d[15] * list.size()))
	if i2 == i1:
		i2 = (i2 + 1) % list.size()
	c["words"] = [list[i1], list[i2]]
	var r3 := Rng.new(Rng.mix_seed(seed, 7000 + n))
	var f: Array = []
	for i in 16:
		f.append(r3.next())
	_lies_config(c, sc, f)
	_look_config(c, sc, f)
	return c


func _lies_config(c: Dictionary, sc: Dictionary, f: Array) -> void:
	var P: Dictionary = level["sun"]
	c["cloud"] = bool(sc["cloud"]) if sc.has("cloud") else f[10] < float(P["cloud"])
	c["planeStop"] = (not c["cloud"]) and (bool(sc["planeStop"]) if sc.has("planeStop") else f[8] < float(P["planeStop"]))
	c["planeU"] = f[9]


func _look_config(c: Dictionary, sc: Dictionary, f: Array) -> void:
	var P: Dictionary = level["sun"]
	var r := Rng.new(Rng.mix_seed(seed, 5000 + int(c["n"])))
	var e: Array = []
	for i in 24:
		e.append(r.next())
	c["fakeBack"] = bool(sc["fakeBack"]) if sc.has("fakeBack") else e[0] < float(P["fakeBack"])
	c["peek"] = _pick(P["peek"], e[1])
	c["look2"] = _pick(P["look2"], e[2])
	var list: Array = []
	if sc.has("tempt"):
		list = (sc["tempt"] as Array).duplicate()
	elif P["tempt"] != null:
		var pt: Dictionary = P["tempt"]
		for i in TEMPT_ORDER.size():
			if e[3 + i] < float(pt.get(TEMPT_ORDER[i], 0.0)):
				list.append(TEMPT_ORDER[i])
		for i in TEMPT_V25.size():
			if f[i] < float(pt.get(TEMPT_V25[i], 0.0)):
				list.append(TEMPT_V25[i])
	if c["planeStop"] or c["cloud"]:
		list = list.filter(func(k): return k != "planeGo")
	var mx: int = 3 if sc.has("tempt") else (int((P["tempt"] as Dictionary).get("max", 1)) if P["tempt"] != null else 1)
	var groups := {}
	var count := 0
	var kept: Array = []
	for k in list:
		var gs: Array = TEMPT[k]["group"]
		var clash := false
		for g in gs:
			if groups.has(g):
				clash = true
		if count >= mx or clash:
			continue
		for g in gs:
			groups[g] = true
		count += 1
		kept.append(k)
	c["tempt"] = []
	for i in kept.size():
		var k: String = kept[i]
		var v := TEMPT_V25.find(k)
		var jit := float(TEMPT[k].get("jit", 0.0))
		(c["tempt"] as Array).append({"type": k, "at": float(TEMPT[k]["at"]) + jit * (e[9 + i] if v < 0 else f[4 + v])})


# Le chant d'un cycle : « 1… 2… 3… » puis le mot (vrai ou piège) — js/game/chant.js, buildChant
func build_chant(c: Dictionary) -> Dictionary:
	var w := float(c["word"]) * (float(c["expressK"]) if c["express"] else 1.0)
	var rnd: Rng = c["rnd"]
	var J := func() -> float: return 1.0 + (rnd.next() * 2.0 - 1.0) * float(c["jitter"])
	var ev: Array = []
	var tt := 0.0
	var rush := 1.0
	var seq := [0, 1, 2]
	if c["stutter"]:
		seq.insert(int(c["stutterAt"]) + 1, int(c["stutterAt"]))
	for i in seq.size():
		var n: int = seq[i]
		if c["stutter"] and i == int(c["stutterAt"]) + 1:
			rush = float(c["stutterRush"])
		ev.append({"t": tt, "text": str(n + 1), "kind": "num", "n": n})
		tt += w * J.call() * rush
	var i := 0
	while true:
		var last: bool = i >= int(c["traps"])
		var hes: bool = i == int(c["hesAt"])
		if hes:
			ev[ev.size() - 1]["hes"] = true
			tt += float(c["hesLen"])
		else:
			J.call()                                     # le dé de l'ancien « SO » est toujours tiré
		if last:
			ev.append({"t": tt, "text": "SOLEIL !", "kind": "trigger"})
			break
		ev.append({"t": tt, "text": c["words"][i], "kind": "trap"})
		tt += float(c["laugh"])
		ev.append({"t": tt, "text": "3", "kind": "num", "n": 2})
		tt += w * J.call() * rush
		i += 1
	return {"events": ev, "trig": tt}


func emit(type: String, data: Dictionary = {}) -> void:
	var e := {"type": type, "t": t}
	e.merge(data, true)
	out.append(e)


func feed(type: String, data: Dictionary = {}) -> void:     # tous les cerveaux voient le même mot au même instant
	var slk: bool = type == "num" and level["slick"]
	if player["brain"] != null:
		(player["brain"] as Brain).see(type, t, _feed_data(player, data, slk))
	for r in rivals:
		if r["state"] == "race":
			(r["brain"] as Brain).see(type, t, _feed_data(r, data, slk))


func _feed_data(body: Dictionary, data: Dictionary, slk: bool) -> Dictionary:
	if not slk:
		return data
	body["slk"] = slick_near(body["z"])
	var d := data.duplicate()
	d["slick"] = body["slk"]
	return d


func so_long() -> bool:
	return sun["state"] == "chant" and sun["textKind"] == "num" and sun["text"] == "3"


func safe_to_run() -> bool:
	return sun["state"] == "pause" or sun["state"] == "return" or (sun["state"] == "chant" and not so_seen)


static func _in_any(ps: Array, z: float) -> bool:
	for p in ps:
		if z >= float(p[0]) and z < float(p[1]):
			return true
	return false


func ground_at(z: float) -> String:
	if (level["mud"] as Array).size() > 0 and _in_any(level["mud"], z):
		return "mud"
	if not level["slick"]:
		return ""
	return "ice" if _in_any(level["ice"], z) else ("slope" if _in_any(level["slope"], z) else "")


func slick_near(z: float) -> bool:
	for p in level["ice"]:
		if z >= float(p[0]) - SLICK_AHEAD and z < float(p[1]):
			return true
	for p in level["slope"]:
		if z >= float(p[0]) - SLICK_AHEAD and z < float(p[1]):
			return true
	return false


# Un pas de physique (js/game/physics.js, kinStep)
static func kin_step(v: float, press: bool, dt: float, ground: String, vmax: float) -> Dictionary:
	var dec := ICE_DEC if ground == "ice" else (SLOPE_DEC if ground == "slope" else DEC)
	var pv := v
	if press:
		if v < vmax:
			v = minf(vmax, v + (MUD_ACC if ground == "mud" else ACC) * dt)
		else:
			v = maxf(vmax, v - DEC * 0.6 * dt)
	else:
		v = maxf(0.0, v - dec * dt)
	return {"dz": (pv + v) * 0.5 * dt, "v": v, "dec": dec}


func move(r: Dictionary, press: bool, dt: float) -> void:
	var g := ground_at(r["z"])
	var vmax: float = float(r["vmax"]) * (MUD_SPEED if g == "mud" else (SLOPE_SPEED if g == "slope" else 1.0))
	var pv: float = r["v"]
	var k := kin_step(r["v"], press, dt, g, vmax)
	r["mud"] = g == "mud"
	if g != String(r["ground"]) and is_same(r, player) and (g == "ice" or g == "slope"):
		emit("ground", {"g": g})
	r["ground"] = g
	r["v"] = k["v"]
	r["dec"] = k["dec"]
	r["z"] = float(r["z"]) + float(k["dz"])
	r["phase"] = float(r["phase"]) + float(r["v"]) * dt * 1.6
	r["press"] = press
	if pv > 0.0 and float(r["v"]) == 0.0:
		r["stopT"] = t


# Un pas de jeu. input : le joueur maintient-il ?
func step(dt: float, input: bool) -> void:
	if result != null:
		return
	if not started:
		started = true
		feed("start")
	t += dt
	var pl := player
	var press: bool = (pl["brain"] as Brain).tick(t, so_long()) if pl["brain"] != null else input
	if pl["knock"] != null:
		_knock_step(pl, dt)
	else:
		move(pl, _unlocked(pl, press), dt)
	if float(pl["z"]) >= float(level["length"]):
		_win()
		return
	if night > 0.0 and not sun_up:
		if t >= night:
			_lose("night", 0.0)
			return
		if not warned and night - t <= NIGHT_WARN:
			warned = true
			emit("nightWarn")
	if quick_t >= 0.0 and pl["press"]:
		if t - quick_t <= QUICK:
			stats["quick"] += 1
			emit("quick", {"n": stats["quick"]})
		quick_t = -1.0
	_track_trap()
	for r in rivals:
		_step_rival(r, dt)
	_step_sun(dt)


func _unlocked(pl: Dictionary, press: bool) -> bool:
	if pl["lock"]:
		if not press:
			pl["lock"] = false
		return false
	return press


func _knock_step(pl: Dictionary, dt: float) -> void:      # niveau en douceur : il recule après un « OUPS ! »
	var k: Dictionary = pl["knock"]
	k["t"] = float(k["t"]) + dt
	var u := minf(1.0, float(k["t"]) / KNOCK)
	pl["z"] = float(k["from"]) + (float(k["to"]) - float(k["from"])) * (1.0 - (1.0 - u) * (1.0 - u))
	pl["v"] = 0.0
	pl["phase"] = float(pl["phase"]) - dt * 9.0
	if u >= 1.0:
		pl["knock"] = null


# Le soleil te voit bouger : grillé… sauf dans un niveau en douceur (« OUPS ! », tu recules et tu continues)
func _seen(why: String, val: float) -> void:
	if not level.has("soft") or level["soft"] == null:
		_lose(why, val)
		return
	var pl := player
	var back := float((level["soft"] as Dictionary).get("back", 6.0))
	stats["oops"] += 1
	stats["combo"] = 0
	pl["knock"] = {"from": pl["z"], "to": maxf(0.0, float(pl["z"]) - back), "t": 0.0}
	pl["v"] = 0.0
	pl["press"] = false
	pl["stopT"] = t
	pl["lock"] = true
	if pl["brain"] != null:
		(pl["brain"] as Brain).reset_brain(t, safe_to_run())
	emit("oops", {"why": why, "val": val, "back": float(pl["knock"]["from"]) - float(pl["knock"]["to"])})


func _step_rival(r: Dictionary, dt: float) -> void:
	if r["state"] == "done":
		r["v"] = maxf(0.0, float(r["v"]) - DEC * 0.35 * dt)
		r["z"] = float(r["z"]) + float(r["v"]) * dt
		r["phase"] = float(r["phase"]) + float(r["v"]) * dt * 1.6
		return
	if r["state"] == "grilled":
		r["burnT"] = float(r["burnT"]) + dt
		r["v"] = 0.0
		r["resp"] = float(r["resp"]) - dt
		if float(r["resp"]) <= 0.0:                    # pouf ! retour au départ du niveau
			r.merge({"state": "race", "z": 0.0, "v": 0.0, "phase": 0.0, "stopT": t, "press": false}, true)
			(r["brain"] as Brain).reset_brain(t, safe_to_run())
			emit("rivalBack", {"r": r})
		return
	move(r, r["forced"] or (r["brain"] as Brain).tick(t, so_long()), dt)
	if float(r["z"]) >= float(level["length"]):
		r["state"] = "done"
		r["finishT"] = t
		finishers.append(r)
		emit("rivalFinish", {"r": r, "place": finishers.size()})
		if int(level["chairs"]) > 0 and result == null and finishers.size() >= int(level["chairs"]):
			_lose("chairs", 0.0)


func _step_sun(dt: float) -> void:
	var w := sun
	w["t"] = float(w["t"]) + dt
	match String(w["state"]):
		"pause":
			if float(w["t"]) >= float(w["pauseDur"]):
				_start_chant()
		"chant":
			var ev: Array = w["chant"]["events"]
			while int(w["evI"]) < ev.size() and float(ev[int(w["evI"])]["t"]) <= float(w["t"]):
				var e: Dictionary = ev[int(w["evI"])]
				w["evI"] = int(w["evI"]) + 1
				_chant_word(e)
			if w["textKind"] == "trap" and not w["revealed"] and t - float(w["textAt"]) > 0.2:
				w["revealed"] = true
				emit("reveal")
			if w["plane"] != null and not w["plane"]["fired"] and float(w["t"]) >= float(w["plane"]["at"]):
				w["plane"]["fired"] = true
				emit("plane", {"kind": "stop"})
				feed("planeStop")
			if float(w["t"]) >= float(w["chant"]["trig"]):
				w["state"] = "turn"
				w["t"] = 0.0
				w["turnP"] = 0.0
				emit("turn", {"dur": w["turnDur"]})
		"turn":
			w["turnP"] = minf(1.0, float(w["t"]) / float(w["turnDur"]))
			if float(w["t"]) >= float(w["turnDur"]):
				w["turnP"] = 1.0
				w["state"] = "look"
				w["t"] = 0.0
				_look_start()
		"look":
			if float(player["v"]) > V_EPS:
				_seen("hop" if w["second"] else "early", float(w["lookDur"]) - float(w["t"]))
				return
			for r in rivals:
				if r["state"] == "race" and float(r["v"]) > V_EPS:
					_grill_rival(r, "early")
			if float(w["t"]) >= float(w["lookDur"]):
				w["turnP"] = 1.0
				w["shut"] = 0
				if cc["fakeBack"] and not w["second"]:
					w["state"] = "return"
					w["t"] = 0.0
					w["retTo"] = PEEK_P
					emit("fakeBack")
					feed("fakeBack")
				else:
					_true_return()
		"peek":
			if not w["spotted"] and (float(player["v"]) > V_EPS or rivals.any(func(r): return r["state"] == "race" and float(r["v"]) > V_EPS)):
				w["spotted"] = true
				w["peekDur"] = minf(float(w["peekDur"]), float(w["t"]) + 0.1)
			if float(w["t"]) >= float(w["peekDur"]):
				w["state"] = "hop"
				w["t"] = 0.0
				emit("hop")
		"hop":
			w["turnP"] = PEEK_P + (1.0 - PEEK_P) * minf(1.0, float(w["t"]) / HOP_DUR)
			if float(w["t"]) >= HOP_DUR:
				w["turnP"] = 1.0
				w["state"] = "look"
				w["t"] = 0.0
				w["second"] = true
				w["lookDur"] = cc["look2"]
				for r in rivals:
					if r["state"] == "race" and float(r["v"]) > V_EPS:
						_grill_rival(r, "hop")
				if float(player["v"]) > V_EPS:
					_seen("hop", float(w["lookDur"]))
					return
				emit("look2")
		"return":
			var rt := float(w["retTo"])
			w["turnP"] = rt + (1.0 - rt) * maxf(0.0, 1.0 - float(w["t"]) / RET_DUR)
			if float(w["t"]) >= RET_DUR and rt > 0.0:
				w["turnP"] = rt
				w["state"] = "peek"
				w["t"] = 0.0
				w["peekDur"] = cc["peek"]
				w["spotted"] = false
				emit("peek")
			elif float(w["t"]) >= RET_DUR:
				w.merge({"turnP": 0.0, "state": "pause", "t": 0.0, "text": "", "textKind": "", "second": false, "retTo": 0.0}, true)
				cc = cycle_config(cycle + 1)
				w["pauseDur"] = cc["pause"]


# Le vrai retour : le « ding ». Les tentations du regard comptent comme résistées.
func _true_return() -> void:
	var w := sun
	w["state"] = "return"
	w["t"] = 0.0
	w["retTo"] = 0.0
	look = null
	quick_t = t
	emit("return")
	emit("clear", {"resisted": []})
	feed("return")


func _start_chant() -> void:
	var w := sun
	var c := cc
	cycle = int(c["n"])
	stats["cycles"] = cycle
	so_seen = false
	w["chant"] = build_chant(c)
	w.merge({"state": "chant", "t": 0.0, "evI": 0, "trapsThisChant": 0, "revealed": true, "turnDur": c["turn"], "lookDur": c["look"],
		"cloud": c["cloud"]}, true)
	var ev0: float = float(w["chant"]["events"][0]["t"]) + float(PLANE_STOP[0])
	w["plane"] = {"at": ev0 + maxf(0.0, float(w["chant"]["trig"]) - float(PLANE_STOP[1]) - ev0) * float(c["planeU"]), "fired": false} if c["planeStop"] else null
	emit("cycle", {"n": c["n"], "move": c["move"]})
	if c["cloud"]:
		emit("cloud")
		feed("cloud")


func _chant_word(ev: Dictionary) -> void:
	var w := sun
	w["text"] = ev["text"]
	w["textKind"] = ev["kind"]
	w["textAt"] = t
	if ev["kind"] == "num" and int(ev["n"]) == 2:               # le « 3 » : le mot arrive
		if trap_track != null and float(trap_track["trapT"]) >= 0.0:
			_judge_trap()
		so_seen = true
		trap_track = {"moving": float(player["v"]) > 2.0, "stopped": false, "trapT": -1.0}
	if ev["kind"] == "trap":
		w["trapsThisChant"] = int(w["trapsThisChant"]) + 1
		w["revealed"] = false
		if trap_track != null:
			trap_track["trapT"] = t
	if ev["kind"] == "trigger":
		trap_track = null
	emit("word", {"ev": ev})
	feed(String(ev["kind"]), ev)


func _track_trap() -> void:
	if trap_track == null:
		return
	if float(player["v"]) < 0.5:
		trap_track["stopped"] = true
	if float(trap_track["trapT"]) >= 0.0 and t - float(trap_track["trapT"]) >= TRAP_WIN:
		_judge_trap()


func _judge_trap() -> void:
	var k: Dictionary = trap_track
	if k["moving"] and k["stopped"]:
		stats["trapsFell"] += 1
		emit("trapFell")
	elif k["moving"]:
		stats["trapsAvoided"] += 1
		emit("trapAvoided")
	trap_track = null


# Le soleil vient de finir de se retourner : qui bouge encore ?
func _look_start() -> void:
	var pl := player
	var w := sun
	stats["looks"] += 1
	var items: Array = (cc.get("tempt", []) as Array).map(func(x): return {"type": x["type"], "at": x["at"], "fired": false})
	if items.size() > 0:
		look = {"items": items, "last": ""}
		for it in items:
			w["lookDur"] = maxf(float(w["lookDur"]), float(it["at"]) + float(TEMPT[it["type"]]["need"]))
	else:
		look = null
	for r in rivals:
		if r["state"] == "race" and float(r["v"]) > V_EPS:
			_grill_rival(r, "running" if r["press"] else "late")
	if float(pl["v"]) > V_EPS:
		if pl["press"]:
			_seen("running", float(w["turnDur"]))
		else:
			_seen("late", float(pl["v"]) / float(pl["dec"]))
		return
	var since := 0.0 if float(pl["v"]) > 0.0 else t - float(pl["stopT"])
	if since < CLOSE:                                            # « OUF ! » : arrêté au tout dernier moment
		stats["oufs"] += 1
		stats["combo"] += 1
		stats["comboMax"] = maxi(stats["comboMax"], stats["combo"])
		emit("ouf", {"combo": stats["combo"]})
	else:
		stats["combo"] = 0
		emit("safe")


func _grill_rival(r: Dictionary, why: String) -> void:
	var b: Brain = r["brain"]
	r.merge({"state": "grilled", "resp": RIVAL_RESPAWN, "burnT": 0.0, "v": 0.0, "press": false, "forced": false}, true)
	r["grills"] = int(r["grills"]) + 1
	r["anim"] = "fall" if b.rnd.next() < 0.5 else "stomp"
	b.queue = []
	b.press = false
	emit("rivalGrilled", {"r": r, "why": why})


func place() -> int:
	var n := 1 + finishers.size()
	for r in rivals:
		if r["state"] == "race" and float(r["z"]) > float(player["z"]):
			n += 1
	return n


# Le classement : les arrivés, puis toi, puis les autres par distance (js/game/match.js, ranking)
func ranking() -> Array:
	var list: Array = []
	for r in finishers:
		list.append({"id": r["id"], "name": r["name"], "kind": r["kind"], "time": r["finishT"]})
	if result != null and result["win"]:
		list.append({"id": "you", "you": true, "time": result["time"]})
	var rest := rivals.filter(func(r): return r["state"] != "done")
	var zz := func(r: Dictionary) -> float: return float(r["z"]) if r["state"] == "race" else 0.0
	rest.sort_custom(func(a, b): return zz.call(a) > zz.call(b))
	for r in rest:
		list.append({"id": r["id"], "name": r["name"], "kind": r["kind"], "time": null, "z": zz.call(r)})
	return list


func _win() -> void:
	var pl := player
	pl["state"] = "done"
	pl["finishT"] = t
	var beaten: Array = []
	for r in rivals:
		if r["state"] != "done":
			beaten.append(r["id"])
	result = {"win": true, "time": t, "place": finishers.size() + 1, "total": rivals.size() + 1, "stats": stats, "beaten": beaten, "revived": revived}
	emit("finish", {"place": result["place"]})


func _lose(why: String, val: float) -> void:
	var pl := player
	result = {"win": false, "why": why, "val": val, "time": t, "z": pl["z"], "remaining": maxf(0.0, float(level["length"]) - float(pl["z"])),
		"place": place(), "total": rivals.size() + 1, "stats": stats, "cycle": cycle, "afterTrap": int(sun["trapsThisChant"]) > 0}
	emit("grilled", {"why": why, "val": val})


# Les étoiles d'un essai gagné : [finir, objectif, défi]
static func goal_met(g: Variant, res: Dictionary) -> bool:
	if g == null or not res["win"]:
		return false
	var s: Dictionary = res["stats"]
	match String(g["type"]):
		"top": return int(res["place"]) <= int(g["n"])
		"first": return int(res["place"]) == 1
		"oufs": return int(s["oufs"]) >= int(g["n"])
		"combo": return int(s["comboMax"]) >= int(g["n"])
		"noTrap": return int(s["trapsFell"]) == 0
		"avoid": return int(s["trapsAvoided"]) >= int(g["n"])
		"time": return float(res["time"]) <= float(g["s"])
		"beat": return (res["beaten"] as Array).has(g["who"])
		"quick": return int(s["quick"]) >= int(g["n"])
		"resist": return int(s["resisted"]) >= int(g["n"])
	return false


func stars() -> Array:
	return [bool(result["win"]), goal_met(level.get("goal"), result), not result.get("revived", false) and goal_met(level.get("challenge"), result)]
