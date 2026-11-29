# scripts/game/brain.gd — Les rivaux (et les joueurs simulés) : des « cerveaux » qui réagissent au chant.
# Traduction fidèle de js/game/rivals.js : mêmes réglages, mêmes dés dans le même ordre.
class_name Brain
extends RefCounted

const TEMPT_K := {"fakeRet": 1.2, "fakeBack": 1.2, "sneeze": 1.0, "crack": 0.9, "star": 0.8, "fly": 0.3, "taunt": 0.25,
	"recount": 1.0, "planeGo": 1.0, "alarm": 1.0, "herd": 1.2}
const CRACK_AT := {"star": 0.0, "fakeRet": 0.0, "fakeBack": 0.05, "sneeze": 0.9, "crack": 0.0, "fly": 0.8, "taunt": 0.1,
	"recount": 0.05, "planeGo": 0.2, "alarm": 0.15, "herd": 0.05}
const PLANE_STOP_K := 1.2
const CLOUD_K := 1.4
const CLOUD_RESTART := 0.12

const PROFILES := {
	"prudent": {"react": [0.26, 0.05], "on3": 0.75, "fooled": 0.35, "greed": [0, 0], "impatience": [0, 0], "impatientP": 0,
		"restart": [0.35, 0.12], "trapRestart": 0.3, "hesitate": 0.15, "speed": 0.93, "crack": 0.02, "learn": 0.5, "slick": 1},
	"fonceur": {"react": [0.2, 0.05], "on3": 0, "fooled": 0.08, "greed": [0.1, 0.09], "impatience": [0.6, 0.25], "impatientP": 0.6,
		"restart": [0, 0.04], "trapRestart": 0, "hesitate": 0, "speed": 1.14, "crack": 0.35, "learn": 0.9, "slick": 0.35},
	"regulier": {"react": [0.21, 0.03], "on3": 0.35, "fooled": 0.05, "greed": [0, 0], "impatience": [0, 0], "impatientP": 0,
		"restart": [0.06, 0.03], "trapRestart": 0.05, "hesitate": 0.03, "speed": 1.0, "crack": 0.05, "learn": 0.5, "slick": 1},
	"expert": {"react": [0.20, 0.03], "on3": 0, "fooled": 0, "greed": [0, 0], "impatience": [0, 0], "impatientP": 0,
		"restart": [0, 0], "trapRestart": 0, "hesitate": 0, "speed": 1, "crack": 0.015, "learn": 0.1, "slick": 1},
	"moyen": {"react": [0.36, 0.07], "on3": 0.3, "fooled": 0.3, "greed": [0, 0], "impatience": [1.0, 0.35], "impatientP": 0.3, "waryK": 0.4,
		"restart": [0, 0.04], "trapRestart": 0.12, "hesitate": 0, "speed": 1, "crack": 0.15, "learn": 0.4, "slick": 0.75},
	"patient": {"react": [0.22, 0.03], "on3": 1, "waitDing": true, "fooled": 0, "greed": [0, 0], "impatience": [0, 0], "impatientP": 0,
		"restart": [0, 0], "trapRestart": 0, "hesitate": 0, "speed": 1, "crack": 0.015, "learn": 0.1},
	"debutant": {"react": [0.45, 0.10], "on3": 0, "fooled": 0.2, "greed": [0, 0], "impatience": [0, 0], "impatientP": 0,
		"restart": [0.15, 0.1], "trapRestart": 0.15, "hesitate": 0, "speed": 1, "crack": 0.35, "learn": 0.7, "slick": 0.5},
}

var kind: String
var p: Dictionary
var rnd: Rng
var press := false
var queue: Array = []          # actions datées : {t, press, why}
var why := ""
var so_t := -1.0
var imp := INF
var imp_done := true
var wary := false
var cloudy := false
var seen := {}


func _init(k: String, r: Rng, over: Dictionary = {}, seen_list: Array = []) -> void:
	kind = k
	rnd = r
	p = (PROFILES.get(k, PROFILES["regulier"]) as Dictionary).duplicate()
	for key in over:
		p[key] = over[key]
	if not p.has("waryK"):
		p["waryK"] = 1.0
	if not p.has("crack"):
		p["crack"] = 0.05
	if not p.has("learn"):
		p["learn"] = 0.5
	for s in seen_list:
		seen[s] = true


func react_t() -> float:
	return maxf(0.08, rnd.gauss(float(p["react"][0]), float(p["react"][1])))


func sample(arr: Array) -> float:
	return rnd.gauss(float(arr[0]), float(arr[1])) if float(arr[1]) != 0.0 else float(arr[0])


func wants_run() -> bool:      # son intention, après ses actions prévues
	return bool(queue[queue.size() - 1]["press"]) if queue.size() > 0 else press


func _sort() -> void:
	queue.sort_custom(func(x, y): return float(x["t"]) < float(y["t"]))


func release(t: float, w: String) -> void:   # s'arrêter : les départs prévus sont annulés
	queue = queue.filter(func(q): return not q["press"])
	queue.append({"t": t, "press": false, "why": w})
	_sort()


func go(t: float) -> void:
	queue.append({"t": t, "press": true, "why": ""})
	_sort()


func r() -> float:
	return rnd.next()


# Un événement du soleil vient d'arriver à l'instant « now »
func see(type: String, now: float, data: Dictionary = {}) -> void:
	match type:
		"start":
			go(now + react_t() + 0.15 * r())
		"num":
			var n: int = int(data.get("n", -1))
			if n == 2:
				so_t = now
				imp_done = false
				var imp0 := float(p["impatience"][0])
				imp = maxf(0.3, sample(p["impatience"])) if imp0 > 0.0 and r() < float(p["impatientP"]) else INF
			if not wants_run():
				return
			if n == 2 and data.get("slick", false) and r() < float(p.get("slick", 0.9)):
				release(now + react_t(), "slick")
				imp_done = true
				return
			if n == 2 and r() < float(p["on3"]) * (float(p["waryK"]) if wary else 1.0):
				release(now + react_t(), "3")
			elif r() < float(p["hesitate"]):
				var t1 := now + react_t()
				release(t1, "hes")
				go(t1 + 0.2 + 0.3 * r())
		"trap":
			wary = true
			if not wants_run():
				if not p.get("waitDing", false):
					go(now + react_t() + float(p["trapRestart"]))
			elif r() < float(p["fooled"]):
				var t1 := now + react_t()
				release(t1, "fool")
				go(t1 + react_t() + 0.2)
			imp_done = true
		"trigger":
			imp_done = true
			wary = false
			if wants_run():
				release(now + react_t() + maxf(0.0, sample(p["greed"])), "soleil")
		"return":
			if not wants_run():
				go(now + react_t() * 0.8 + maxf(0.0, sample(p["restart"])) + (CLOUD_RESTART if cloudy else 0.0))
			cloudy = false
		"tempt", "fakeRet", "fakeBack":
			if data.get("from_brain") == self:
				return
			var tt: String = String(data.get("type", "")) if type == "tempt" else type
			var pc := float(p["crack"]) * float(TEMPT_K.get(tt, 1.0)) * (CLOUD_K if cloudy else 1.0)
			if seen.get(tt, false):
				pc *= float(p["learn"])
			seen[tt] = true
			if r() < pc and not wants_run():
				go(now + float(CRACK_AT.get(tt, 0.0)) + react_t())
		"planeStop":
			var pf := float(p["fooled"]) * PLANE_STOP_K
			if seen.get("planeStop", false):
				pf *= float(p["learn"])
			seen["planeStop"] = true
			if wants_run() and r() < pf:
				var t1 := now + react_t()
				release(t1, "plane")
				go(t1 + react_t() + 0.2)
		"cloud":
			cloudy = true
		"slick":
			if wants_run() and r() < float(p.get("slick", 0.9)):
				release(now + react_t(), "slick")
				imp_done = true


# Applique les actions arrivées à échéance. so_long : pendant un long « 3… » (impatience)
func tick(now: float, so_long: bool) -> bool:
	while queue.size() > 0 and float(queue[0]["t"]) <= now:
		var q: Dictionary = queue.pop_front()
		press = q["press"]
		if not q["press"]:
			why = q["why"]
	if not imp_done and so_long and not press and queue.is_empty() and now - so_t > imp:
		imp_done = true
		go(now + 0.05)
	return press


# Après un retour au départ (rival grillé) : il repart dès que c'est sûr
func reset_brain(now: float, safe: bool) -> void:
	queue = []
	press = false
	imp_done = true
	cloudy = false
	if safe:
		go(now + react_t() + 0.2)
