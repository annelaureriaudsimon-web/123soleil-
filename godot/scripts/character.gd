# scripts/character.gd — Un personnage (toi ou un rival) : le modèle 3D de Blender, sa tenue, ses animations, son visage.
# Le modèle (assets/models/runner.glb) regarde vers +Z ; ici, on le tourne vers −Z (vers le soleil).
class_name Character
extends Node3D

const MODEL := preload("res://assets/models/runner.glb")
const SKIN_COLOR := Color("#F2B48C")
const CHAR_COLOR := Color("#2A2524")       # grillé : les couleurs tournent au charbon
const LOOPS := ["run", "idle", "freeze", "caught", "win"]

var model: Node3D
var anim: AnimationPlayer
var outfit: Dictionary = {}
var _mats: Array[ShaderMaterial] = []      # les matériaux de CE personnage (pour le noircir quand il est grillé)
var _base: Array[Color] = []
var toast := 0.0
var current := ""
var head: HeadTurn


func setup(o: Dictionary) -> Character:
	outfit = o
	model = MODEL.instantiate()
	model.rotation.y = PI
	add_child(model)
	anim = model.find_child("AnimationPlayer", true, false) as AnimationPlayer
	for n in LOOPS:
		if anim.has_animation(n):
			anim.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	var sks := model.find_children("*", "Skeleton3D", true, false)
	if sks.size() > 0:
		head = HeadTurn.new()
		sks[0].add_child(head)
	_apply_outfit()
	set_face("normal")
	play("idle")
	return self


# Les couleurs de la tenue : chaque matériau du modèle porte un nom (Shirt, Shorts, Legs, Hair…)
func _color_for(mat_name: String) -> Variant:
	var o := outfit
	match mat_name:
		"Shirt": return o.get("body")
		"Shorts": return o.get("shorts")
		"Legs": return SKIN_COLOR if o.get("legs") == Outfits.SKIN else o.get("legs")
		"Shoes": return o.get("shoes")
		"Hair": return o.get("hair")
		"Stripe": return o.get("trim", o.get("stripe", o.get("body")))
		"AccA":
			return o.get("hatC", o.get("bagC", o.get("wrist", "#FFD166")))
		"AccB":
			var c := Color(String(o.get("hatC", o.get("bagC", "#E8B84A"))))
			return c.darkened(0.18)
		"Sleeve": return o.get("sleeveC", o.get("body"))           # v2.9 : les manches longues (du haut, ou du blouson)
		"Jacket": return o.get("jacket", "#1C1C22")                # blouson, doudoune, costume
		"Hand": return o.get("body") if o.get("hood", false) else SKIN_COLOR     # gants verts du dino
		"Cape": return o.get("cape", "#16161F")
		"CapeIn": return o.get("capeIn", "#C1121F")
		"Spike": return o.get("spikes", "#F4A261")
		"Ribbon": return o.get("ribbon", "#E63946")
	return null


const SHADER := preload("res://shaders/cartoon.gdshader")      # le rendu dessin animé (ombre nette)
const INK := preload("res://shaders/ink.gdshader")             # le contour noir
const NO_INK := ["Pupil", "Mouth", "Brow", "Cheek", "Shine"]   # les petits traits du visage : pas de contour


# Chaque matériau du modèle devient le rendu dessin animé (shaders/cartoon.gdshader), avec la couleur de la tenue,
# et reçoit le contour noir (shaders/ink.gdshader) en deuxième passe.
func _apply_outfit() -> void:
	var ink := ShaderMaterial.new()                 # un contour pour tout le personnage
	ink.shader = INK
	var ink_thin := ShaderMaterial.new()            # plus fin autour des yeux
	ink_thin.shader = INK
	ink_thin.set_shader_parameter("width_px", 1.5)
	for mi in model.find_children("*", "MeshInstance3D", true, false):
		var m3 := mi as MeshInstance3D
		for i in m3.mesh.get_surface_count():
			var src := m3.mesh.surface_get_material(i) as StandardMaterial3D
			if src == null:
				continue
			var m := ShaderMaterial.new()
			m.shader = SHADER
			var col: Variant = _color_for(src.resource_name)
			var c: Color = src.albedo_color if col == null else (col if col is Color else Color(String(col)))
			m.set_shader_parameter("albedo", c)
			var skin_like: bool = src.resource_name == "Skin" or (src.resource_name == "Hand" and not outfit.get("hood", false))
			match "Skin" if skin_like else src.resource_name:
				"Skin":
					m.set_shader_parameter("shade_tint", Color(0.9, 0.74, 0.76))      # l'ombre de la peau : rosée
				"Gold":
					m.set_shader_parameter("shine", 0.35)                             # la couronne, les chaînes, la montre brillent
				"Frame":
					m.set_shader_parameter("shine", 0.9)                              # les lunettes
				"Chrome":
					m.set_shader_parameter("shine", 0.7)                              # fermetures éclair, chaîne de portefeuille
				"Shirt", "Sleeve":
					_pattern(m)                                                       # rayures, pois, losanges du pull
				"Eye", "Shine":
					m.set_shader_parameter("shade_tint", Color(0.88, 0.88, 0.96))
				"Pupil", "Mouth", "Brow", "Cheek":
					m.set_shader_parameter("shade_tint", Color(0.85, 0.85, 0.9))
				"Hair":
					m.set_shader_parameter("shade_tint", Color(0.66, 0.56, 0.66))
					m.set_shader_parameter("shine", 0.22)                             # un petit reflet net
			var shine: Dictionary = outfit.get("shine", {})               # v2.9 : ce qui brille dans cette tenue (survêt', cuir…)
			if shine.has(src.resource_name):
				m.set_shader_parameter("shine", float(shine[src.resource_name]))
			if not NO_INK.has(src.resource_name):
				m.next_pass = ink_thin if src.resource_name == "Eye" else ink
			m3.set_surface_override_material(i, m)
			_mats.append(m)
			_base.append(c)
	_accessories(false)


# Ce qu'on montre ou cache selon la tenue (spiky : grillé, les cheveux en pétard à la place de ce qui est sur la tête)
func _accessories(spiky: bool) -> void:
	var o := outfit
	var hat: String = String(o.get("hat", ""))
	var hood: bool = o.get("hood", false)
	var turn: String = String(o.get("capTurn", ""))           # v2.9 : la casquette à l'endroit, à l'envers, de côté
	_show("acc_cap", not spiky and hat == "cap" and turn == "")
	_show("acc_cap_back", not spiky and hat == "cap" and turn == "back")
	_show("acc_cap_side", not spiky and hat == "cap" and turn == "side")
	_show("acc_beanie", not spiky and hat == "beanie")
	_show("acc_band", not spiky and hat == "band")
	_show("acc_straw", not spiky and hat == "straw")
	for n in ["acc_night", "nightcone", "pompom"]:
		_show(n, not spiky and hat == "night")
	_show("acc_crown", not spiky and o.get("crown", false))
	_show("acc_hood", hood)
	_show("acc_spikes", o.has("spikes"))
	_show("acc_tail", o.get("tail", false))
	_show("acc_cape", o.has("cape"))
	_show("acc_collar", o.get("collar", false))
	_show("acc_ermine", o.get("ermine", false))
	_show("acc_wrist_L", o.has("wrist"))
	_show("acc_wrist_R", o.has("wrist"))
	_show("longsleeve_L", o.get("sleeves") == "long")
	_show("longsleeve_R", o.get("sleeves") == "long")
	_show("stripe", o.has("stripe"))
	_show("bib", o.get("bib", false))
	var slick: bool = String(o.get("hairStyle", "")) == "slick"
	_show("hair_spiky", spiky and not hood)
	_show("hair", not spiky and not hood and not slick)
	_show("hair_slick", not spiky and not hood and slick)
	# v2.9 — les tenues de « niais » à « sigma » : les vêtements (sous une veste, pas de manches courtes du t-shirt)
	var top: String = String(o.get("top", ""))
	var shoe: String = String(o.get("shoeType", "sneakers"))
	var coat: bool = top in ["leather", "puffer", "suit"]
	_show("sleeve_L", not coat)
	_show("sleeve_R", not coat)
	_show("longsleeve_short_L", o.get("sleeves") == "tooShort")
	_show("longsleeve_short_R", o.get("sleeves") == "tooShort")
	_show("shoes_L", shoe == "sneakers")
	_show("shoes_R", shoe == "sneakers")
	for k in ["sandals", "hightops", "boots", "dress"]:
		_show(k, shoe == k)
	_show("socks", o.get("socks") == "high")
	_show("socks_low", o.get("socks") == "low")
	_show("ankles", o.get("hem", false))
	_show("tuck", o.get("tuck", false))
	_show("acc_collarflap", top in ["polo", "sweater"])
	_show("acc_placket", top == "polo")
	_show("acc_zip", top == "track")
	_show("acc_track", top == "track")
	_show("acc_hoodie", top == "hoodie")
	_show("acc_jacket", top == "leather")
	_show("acc_puffer", top == "puffer")
	_show("acc_puffsleeves", top == "puffer")
	_show("acc_suit", top == "suit")
	_show("acc_turtleneck", top == "suit")
	_show("acc_backpack", o.get("bag") == "backpack")
	_show("acc_fanny", o.get("bag") == "fanny")
	_show("acc_belt", o.get("belt", false))
	_show("acc_cargo", o.get("cargo", false))
	_show("acc_glasses", o.get("glasses", false))
	_show("acc_chain", o.get("chain") == "silver")
	_show("acc_goldchain", o.get("chain") == "gold")
	_show("acc_watch", o.get("watch", false))
	# le visage : le nez romain et la fossette du menton des tenues stylées (la version web redessine aussi la mâchoire,
	# les sourcils, les paupières, le regard et la bouche)
	var g := _sigma()
	_show("nose", g < 0.15)
	_show("nose_roman", g >= 0.15)
	_show("chin_cleft", g > 0.5)
	_show("ears_L", not hood)
	_show("ears_R", not hood)
	_show("cowlick", _has_cowlick() and not spiky)


func _has_cowlick() -> bool:          # comme la version web : pas d'épi sous un chapeau, une couronne ou la capuche
	var hat: String = String(outfit.get("hat", ""))
	return hat in ["", "band"] and not outfit.get("crown", false) and not outfit.get("hood", false) \
		and String(outfit.get("hairStyle", "")) != "slick"


# v2.9 : de 0 (« niais ») à 1 (« sigma »), comme dans la version web : les traits marqués commencent à mood = 0,2
func _sigma() -> float:
	var mood := float(outfit.get("mood", -1.0))
	return clampf((mood - 0.2) / 0.8, 0.0, 1.0) if mood >= 0.0 else 0.0


# Les motifs du t-shirt, dessinés par le rendu (shaders/cartoon.gdshader) : rayures du pyjama, pois de la tenue paille
func _pattern(m: ShaderMaterial) -> void:
	if outfit.has("stripes"):
		m.set_shader_parameter("pattern", 1)
		m.set_shader_parameter("pattern_color", Color(String(outfit["stripes"])))
	elif outfit.has("dots"):
		m.set_shader_parameter("pattern", 2)
		m.set_shader_parameter("pattern_color", Color(String(outfit["dots"])))
	elif outfit.has("argyle"):                                # v2.9 : le pull à losanges (premier de la classe)
		m.set_shader_parameter("pattern", 3)
		m.set_shader_parameter("pattern_color", Color(String(outfit["argyle"])))


func _show(node_name: String, on: bool) -> void:
	var n := model.find_child(node_name, true, false) as Node3D
	if n:
		n.visible = on


# La souplesse (scripts/floppy.gd) : chaque os suit son animation au bout d'un ressort qui vit dans le monde.
# os → [fréquence (Hz : plus bas = plus mou), amortissement (moins de 1 : ça rebondit), poids vers le bas (m/s²),
#       élan (part du coup de frein du corps ressentie), angle max (°), vent (ce qui flotte derrière quand on court)]
const FLOPPY := {
	"spine": [6.0, 0.45, 0.0, 0.2, 10.0], "chest": [5.5, 0.4, 0.0, 0.25, 12.0],
	"neck": [4.5, 0.32, 0.0, 0.3, 16.0], "head": [3.4, 0.3, 0.0, 0.35, 22.0],
	"shoulder.L": [5.0, 0.4, 0.0, 0.15, 18.0], "upperarm.L": [2.9, 0.26, 2.0, 0.4, 60.0],
	"forearm.L": [2.6, 0.24, 2.0, 0.45, 70.0], "hand.L": [2.4, 0.24, 1.5, 0.45, 60.0],
	"shoulder.R": [5.0, 0.4, 0.0, 0.15, 18.0], "upperarm.R": [2.9, 0.26, 2.0, 0.4, 60.0],
	"forearm.R": [2.6, 0.24, 2.0, 0.45, 70.0], "hand.R": [2.4, 0.24, 1.5, 0.45, 60.0],
	"cowlick.1": [3.4, 0.28, 0.0, 0.5, 50.0], "cowlick.2": [3.2, 0.26, 0.0, 0.5, 60.0],
	"ribbon.L.1": [1.6, 0.3, 4.0, 0.8, 80.0, 0.8], "ribbon.L.2": [1.5, 0.28, 4.0, 0.8, 80.0, 0.9],
	"ribbon.R.1": [1.6, 0.3, 4.0, 0.8, 80.0, 0.8], "ribbon.R.2": [1.5, 0.28, 4.0, 0.8, 80.0, 0.9],
	# les tenues spéciales : le bonnet de nuit, la cape (3 bandes de 3 morceaux), la queue du dino
	"nightcap.1": [3.4, 0.45, 3.0, 0.4, 25.0, 0.25], "nightcap.2": [3.0, 0.42, 3.0, 0.45, 32.0, 0.3],
	"nightcap.3": [2.7, 0.4, 3.0, 0.5, 40.0, 0.35],
	"cape.L.1": [2.2, 0.4, 4.0, 0.35, 35.0, 0.9], "cape.L.2": [1.8, 0.36, 4.0, 0.45, 50.0, 1.0], "cape.L.3": [1.6, 0.33, 4.0, 0.55, 55.0, 1.1],
	"cape.C.1": [2.2, 0.4, 4.0, 0.35, 35.0, 0.9], "cape.C.2": [1.8, 0.36, 4.0, 0.45, 50.0, 1.0], "cape.C.3": [1.6, 0.33, 4.0, 0.55, 55.0, 1.1],
	"cape.R.1": [2.2, 0.4, 4.0, 0.35, 35.0, 0.9], "cape.R.2": [1.8, 0.36, 4.0, 0.45, 50.0, 1.0], "cape.R.3": [1.6, 0.33, 4.0, 0.55, 55.0, 1.1],
	"tail.1": [2.8, 0.32, 2.0, 0.5, 30.0, 0.15], "tail.2": [2.4, 0.3, 2.0, 0.6, 40.0, 0.25], "tail.3": [2.1, 0.28, 2.0, 0.6, 50.0, 0.3],
}
var floppy: Floppy


func enable_springs() -> void:
	if Main.param("springs", "1") == "0":    # ?springs=0 : sans la physique souple (pour comparer)
		return
	var sk: Skeleton3D = model.find_children("*", "Skeleton3D", true, false)[0]
	floppy = Floppy.new()
	sk.add_child(floppy)                     # après HeadTurn : le ressort part de la tête déjà tournée
	var kf := float(Main.param("freq", "1"))  # le labo peut tout changer pour comparer
	var kz := float(Main.param("damp", "1"))
	var cfg := {}
	var o := outfit
	for b in FLOPPY:
		var n := String(b)                 # on ne calcule que ce qui se voit dans cette tenue
		if (n.begins_with("ribbon") and o.get("hat") != "band") or (n.begins_with("cowlick") and not _has_cowlick()) \
				or (n.begins_with("nightcap") and o.get("hat") != "night") or (n.begins_with("cape") and not o.has("cape")) \
				or (n.begins_with("tail") and not o.get("tail", false)):
			continue
		var c: Array = FLOPPY[b]
		cfg[b] = [float(c[0]) * kf, float(c[1]) * kz, float(c[2]), float(c[3]) * float(Main.param("elan", "1")), float(c[4]),
			float(c[5]) if c.size() > 5 else 0.0]
	floppy.setup(cfg)


func set_jitter(j: Vector3) -> void:      # le tremblement de la statue (ou du grillé) ne fait pas gigoter les bras
	if floppy != null:
		floppy.jitter = j


# normal · scared (figé, regardé) · dizzy (grillé) · happy (gagné)
func set_face(f: String) -> void:
	_show("eyes_open", f != "dizzy")
	_show("eyes_x", f == "dizzy")
	_show("mouth_smile", f == "normal" or f == "happy")
	var mood := float(outfit.get("mood", -1.0))           # v2.9 : les dents de lapin des tenues « bof »
	_show("teeth", (f == "normal" or f == "happy") and mood >= 0.0 and mood < 0.45)
	_show("mouth_o", f == "scared" or f == "dizzy")


# Grillé : 0 = normal, 1 = tout charbonneux et les cheveux en pétard
func set_toast(k: float) -> void:
	if is_equal_approx(k, toast):
		return
	toast = k
	for i in _mats.size():
		_mats[i].set_shader_parameter("albedo", _base[i].lerp(CHAR_COLOR, clampf(k, 0.0, 1.0) * 0.85))
	_accessories(k > 0.35)


func play(name: String, speed := 1.0, blend := 0.15) -> void:
	if name != current:
		current = name
		anim.play(name, blend)
	anim.speed_scale = speed


# Pour les captures : une image précise d'une animation
func pose_at(name: String, t: float) -> void:
	current = name
	anim.play(name, 0.0)
	anim.seek(t, true)
	anim.pause()
