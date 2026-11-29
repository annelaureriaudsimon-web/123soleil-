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


const SHADER := preload("res://shaders/soft_toon.gdshader")


# Chaque matériau du modèle devient le rendu « doux » (shaders/soft_toon.gdshader), avec la couleur de la tenue.
func _apply_outfit() -> void:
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
				"Eye", "Shine":
					m.set_shader_parameter("rim_strength", 0.0)
					m.set_shader_parameter("spec_strength", 0.5)
					m.set_shader_parameter("emission", 0.25)
				"Pupil", "Mouth", "Brow":
					m.set_shader_parameter("rim_strength", 0.0)
					m.set_shader_parameter("spec_strength", 0.45)
				"Hair":
					m.set_shader_parameter("spec_strength", 0.14)      # un reflet doux sur les cheveux
					m.set_shader_parameter("spec_size", 16.0)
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
