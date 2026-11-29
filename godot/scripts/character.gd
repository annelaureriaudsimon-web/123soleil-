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
		"Stripe": return o.get("stripe", o.get("body"))
		"AccA":
			return o.get("hatC", o.get("wrist", "#FFD166"))
		"AccB":
			var c := Color(String(o.get("hatC", "#E8B84A")))
			return c.darkened(0.18)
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
			match src.resource_name:
				"Skin":
					m.set_shader_parameter("shade_tint", Color(0.9, 0.74, 0.76))      # l'ombre de la peau : rosée
				"Eye", "Shine":
					m.set_shader_parameter("shade_tint", Color(0.88, 0.88, 0.96))
				"Pupil", "Mouth", "Brow", "Cheek":
					m.set_shader_parameter("shade_tint", Color(0.85, 0.85, 0.9))
				"Hair":
					m.set_shader_parameter("shade_tint", Color(0.66, 0.56, 0.66))
					m.set_shader_parameter("shine", 0.22)                             # un petit reflet net
			if not NO_INK.has(src.resource_name):
				m.next_pass = ink_thin if src.resource_name == "Eye" else ink
			m3.set_surface_override_material(i, m)
			_mats.append(m)
			_base.append(c)
	var o := outfit
	_show("acc_cap", o.get("hat") == "cap")
	_show("acc_band", o.get("hat") == "band")
	_show("acc_wrist_L", o.has("wrist"))
	_show("acc_wrist_R", o.has("wrist"))
	_show("stripe", o.has("stripe"))
	_show("bib", o.get("bib", false))
	_show("hair_spiky", false)
	_show("cowlick", o.get("hat") != "cap")


func _show(node_name: String, on: bool) -> void:
	var n := model.find_child(node_name, true, false) as Node3D
	if n:
		n.visible = on


# La souplesse (scripts/floppy.gd) : chaque os suit son animation au bout d'un ressort qui vit dans le monde.
# os → [fréquence (Hz : plus bas = plus mou), amortissement (moins de 1 : ça rebondit), poids vers le bas (m/s²),
#       élan (part du coup de frein du corps ressentie), angle max (°)]
const FLOPPY := {
	"spine": [6.0, 0.45, 0.0, 0.2, 10.0], "chest": [5.5, 0.4, 0.0, 0.25, 12.0],
	"neck": [4.5, 0.32, 0.0, 0.3, 16.0], "head": [3.4, 0.3, 0.0, 0.35, 22.0],
	"shoulder.L": [5.0, 0.4, 0.0, 0.15, 18.0], "upperarm.L": [2.9, 0.26, 2.0, 0.4, 60.0],
	"forearm.L": [2.6, 0.24, 2.0, 0.45, 70.0], "hand.L": [2.4, 0.24, 1.5, 0.45, 60.0],
	"shoulder.R": [5.0, 0.4, 0.0, 0.15, 18.0], "upperarm.R": [2.9, 0.26, 2.0, 0.4, 60.0],
	"forearm.R": [2.6, 0.24, 2.0, 0.45, 70.0], "hand.R": [2.4, 0.24, 1.5, 0.45, 60.0],
	"cowlick.1": [3.4, 0.28, 0.0, 0.5, 50.0], "cowlick.2": [3.2, 0.26, 0.0, 0.5, 60.0],
	"ribbon.L.1": [1.6, 0.3, 4.0, 0.8, 80.0], "ribbon.L.2": [1.5, 0.28, 4.0, 0.8, 80.0],
	"ribbon.R.1": [1.6, 0.3, 4.0, 0.8, 80.0], "ribbon.R.2": [1.5, 0.28, 4.0, 0.8, 80.0],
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
	for b in FLOPPY:
		var c: Array = FLOPPY[b]
		cfg[b] = [float(c[0]) * kf, float(c[1]) * kz, float(c[2]), float(c[3]) * float(Main.param("elan", "1")), float(c[4])]
	floppy.setup(cfg)


func set_jitter(j: Vector3) -> void:      # le tremblement de la statue (ou du grillé) ne fait pas gigoter les bras
	if floppy != null:
		floppy.jitter = j


# normal · scared (figé, regardé) · dizzy (grillé) · happy (gagné)
func set_face(f: String) -> void:
	_show("eyes_open", f != "dizzy")
	_show("eyes_x", f == "dizzy")
	_show("mouth_smile", f == "normal" or f == "happy")
	_show("mouth_o", f == "scared" or f == "dizzy")


# Grillé : 0 = normal, 1 = tout charbonneux et les cheveux en pétard
func set_toast(k: float) -> void:
	if is_equal_approx(k, toast):
		return
	toast = k
	for i in _mats.size():
		_mats[i].set_shader_parameter("albedo", _base[i].lerp(CHAR_COLOR, clampf(k, 0.0, 1.0) * 0.85))
	var spiky := k > 0.35
	_show("hair_spiky", spiky)
	_show("hair", not spiky)
	_show("cowlick", not spiky and outfit.get("hat") != "cap")
	_show("acc_cap", not spiky and outfit.get("hat") == "cap")
	_show("acc_band", not spiky and outfit.get("hat") == "band")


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
