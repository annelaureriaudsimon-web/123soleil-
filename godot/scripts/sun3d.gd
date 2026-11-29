# scripts/sun3d.gd — Le soleil en 3D (assets/models/sun.glb) : il se retourne, il chante, il se fâche, il rit.
# turn(p) : 0 = de dos (on voit son épi), 1 = il te regarde. Les rayons ne tournent pas avec la tête.
class_name Sun3D
extends Node3D

const MODEL := preload("res://assets/models/sun.glb")
const SHADER := preload("res://shaders/soft_toon.gdshader")
const FACE := ["head", "mouth_smile", "mouth_open", "mouth_angry", "mouth_laugh", "brow_L", "brow_R", "lid_L", "lid_R"]

var pivot := Node3D.new()        # la tête (elle tourne)
var rays: Node3D
var parts := {}
var pupil_mats: Array[ShaderMaterial] = []
var bump := 0.0                  # le petit sursaut à chaque mot
var ray_angle := 0.0             # posé par level.gd : les rayons ne tournent qu'au vrai retour et à la victoire
var mood := ""


func _ready() -> void:
	var m := MODEL.instantiate()
	add_child(m)
	add_child(pivot)
	for n in FACE:
		var node := m.find_child(n, true, false) as Node3D
		if node:
			node.reparent(pivot, true)
			parts[n] = node
	rays = m.find_child("rays", true, false) as Node3D
	for mi in find_children("*", "MeshInstance3D", true, false):
		var m3 := mi as MeshInstance3D
		for i in m3.mesh.get_surface_count():
			var src := m3.mesh.surface_get_material(i) as StandardMaterial3D
			if src == null:
				continue
			var mat := ShaderMaterial.new()
			mat.shader = SHADER
			mat.set_shader_parameter("albedo", src.albedo_color)
			mat.set_shader_parameter("shade_tint", Color(1.0, 0.72, 0.55))      # l'ombre du soleil reste chaude
			mat.set_shader_parameter("rim_strength", 0.35)
			match src.resource_name:
				"SunBody", "SunRay", "SunRay2", "SunCheek", "SunLine":
					mat.set_shader_parameter("emission", 0.32)                   # il brille un peu
				"Eye", "Shine":
					mat.set_shader_parameter("emission", 0.25)
					mat.set_shader_parameter("spec_strength", 0.5)
				"Pupil":
					pupil_mats.append(mat)
					mat.set_shader_parameter("spec_strength", 0.5)
			m3.set_surface_override_material(i, mat)
	set_mood("calm")
	turn(0.0)


func turn(p: float) -> void:
	pivot.rotation.y = PI * (1.0 - clampf(p, 0.0, 1.0))


func _show(n: String, on: bool) -> void:
	if parts.has(n):
		(parts[n] as Node3D).visible = on


# calm · sing (il dit un mot) · look (il te surveille) · angry (grillé !) · laugh (piège, victoire)
func set_mood(md: String) -> void:
	if md == mood:
		return
	mood = md
	for k: String in ["mouth_smile", "mouth_open", "mouth_angry", "mouth_laugh"]:
		_show(k, false)
	match md:
		"sing": _show("mouth_open", true)
		"angry": _show("mouth_angry", true)
		"laugh": _show("mouth_laugh", true)
		_: _show("mouth_smile", true)
	var brow_rot := {"angry": 0.45, "look": 0.18, "laugh": -0.15}.get(md, 0.0) as float
	var brow_up := {"laugh": 0.06, "sing": 0.04}.get(md, 0.0) as float
	for s: String in ["L", "R"]:
		var b := parts.get("brow_" + s) as Node3D
		if b:
			b.rotation.z = brow_rot * (1.0 if s == "L" else -1.0)        # fâché : le bout intérieur descend
			b.position.y = b.get_meta("y0", b.position.y) + brow_up
			if not b.has_meta("y0"):
				b.set_meta("y0", b.position.y - brow_up)
		var lid := parts.get("lid_" + s) as Node3D
		if lid:
			lid.scale = Vector3(1, {"look": 0.55, "angry": 0.4}.get(md, 0.001) as float, 1)
	var red := md == "angry"
	for pm in pupil_mats:
		pm.set_shader_parameter("albedo", Color("#D7263D") if red else Color("#3A2416"))
		pm.set_shader_parameter("emission", 0.5 if red else 0.0)


func _process(delta: float) -> void:
	bump = maxf(0.0, bump - delta * 4.0)
	var s := 1.0 + bump * 0.06
	pivot.scale = Vector3(s, s, s)
	if rays:
		rays.rotation.z = ray_angle
		var k := 1.0 + bump * 0.12
		rays.scale = Vector3(k, k, k)
