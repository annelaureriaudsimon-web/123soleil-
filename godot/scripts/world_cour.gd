# scripts/world_cour.gd — Le décor du monde 1, « La cour de récré » : herbe, piste, arbres, bancs, barrières, panier,
# l'école au fond, des collines et des nuages. Les décors viennent de assets/models/cour.glb (Blender).
# Chaque sorte de décor est dessinée en une fois pour toutes ses copies (MultiMesh) : c'est léger pour le web.
class_name WorldCour
extends Node3D

const PROPS := preload("res://assets/models/cour.glb")
const SHADER := preload("res://shaders/soft_toon.gdshader")
const TRACK := preload("res://shaders/track.gdshader")

var length := 135.0
var x0 := -2.75                  # le bord gauche de la piste
var x1 := 0.75                   # le bord droit
var lane := 1.0
var rng := RandomNumberGenerator.new()
var protos := {}                 # nom → Mesh (avec les matériaux « doux »)
var placements := {}             # nom → [Transform3D]
var clouds: Array[Node3D] = []


func build(level_length: float, seed_value: int, left: float, right: float, lane_w: float) -> void:
	length = level_length
	x0 = left
	x1 = right
	lane = lane_w
	rng.seed = seed_value
	_load_protos()
	_ground()
	_scatter()
	for n in placements:
		_multimesh(n, placements[n])
	_finish_arch()


func _toon(src: StandardMaterial3D) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = SHADER
	m.set_shader_parameter("albedo", src.albedo_color)
	m.set_shader_parameter("rim_strength", 0.16)
	m.set_shader_parameter("spec_strength", 0.06)
	return m


func _load_protos() -> void:
	var root := PROPS.instantiate()
	for mi in root.find_children("*", "MeshInstance3D", true, false):
		var m3 := mi as MeshInstance3D
		var mesh := m3.mesh.duplicate() as ArrayMesh
		for i in mesh.get_surface_count():
			var src := mesh.surface_get_material(i) as StandardMaterial3D
			if src:
				mesh.surface_set_material(i, _toon(src))
		protos[String(m3.name)] = mesh
	root.free()


func put(n: String, pos: Vector3, rot_y := 0.0, s := 1.0) -> void:
	if not placements.has(n):
		placements[n] = []
	(placements[n] as Array).append(Transform3D(Basis(Vector3.UP, rot_y).scaled(Vector3(s, s, s)), pos))


func _multimesh(n: String, xs: Array) -> void:
	if not protos.has(n):
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = protos[n]
	mm.instance_count = xs.size()
	for i in xs.size():
		mm.set_instance_transform(i, xs[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.name = n
	add_child(mmi)


func _plane(size: Vector2, pos: Vector3, mat: Material) -> MeshInstance3D:
	var pm := PlaneMesh.new()
	pm.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = pm
	mi.position = pos
	mi.material_override = mat
	add_child(mi)
	return mi


func _ground() -> void:
	var grass := ShaderMaterial.new()
	grass.shader = SHADER
	grass.set_shader_parameter("albedo", Color("#8ED36B"))
	grass.set_shader_parameter("rim_strength", 0.0)
	grass.set_shader_parameter("spec_strength", 0.0)
	var far := length + 400.0
	_plane(Vector2(600, far + 100), Vector3(0, -0.01, -far / 2 + 40), grass)
	var track := ShaderMaterial.new()
	track.shader = TRACK
	track.set_shader_parameter("finish", length)
	track.set_shader_parameter("x_left", x0)
	track.set_shader_parameter("x_right", x1)
	track.set_shader_parameter("lane", lane)
	_plane(Vector2(x1 - x0 + 0.02, length + 60), Vector3((x0 + x1) * 0.5, 0.0, -(length + 60) / 2 + 12), track)


# Le long du chemin : barrières, arbres, buissons, bancs, panier, fleurs. Toujours la même cour pour un niveau (graine).
func _scatter() -> void:
	var z := -8.0
	var mid := (x0 + x1) * 0.5
	var half := (x1 - x0) * 0.5
	while z < length + 30.0:
		for sd: float in [-1.0, 1.0]:
			put("fence", Vector3(mid + sd * (half + 0.85), 0, -z), PI / 2)
		z += 2.0
	z = 2.0
	while z < length + 60.0:
		for sd: float in [-1.0, 1.0]:
			var x := mid + sd * (half + rng.randf_range(3.0, 6.5))
			var k := rng.randf()
			if k < 0.45:
				put("tree_round", Vector3(x, 0, -z), rng.randf() * TAU, rng.randf_range(0.85, 1.2))
			elif k < 0.65:
				put("tree_tall", Vector3(x, 0, -z), rng.randf() * TAU, rng.randf_range(0.9, 1.2))
			elif k < 0.85:
				put("bush", Vector3(mid + sd * (half + rng.randf_range(1.7, 2.6)), 0, -z), rng.randf() * TAU)
			else:
				put("flowers", Vector3(mid + sd * (half + rng.randf_range(1.4, 2.0)), 0, -z), rng.randf() * TAU)
			if rng.randf() < 0.35:
				put("tree_round", Vector3(mid + sd * (half + rng.randf_range(8.5, 15.0)), 0, -z - rng.randf() * 4.0), rng.randf() * TAU, rng.randf_range(1.0, 1.5))
		if int(z) % 24 < 6:
			var bs := 1.0 if int(z / 6.0) % 2 == 0 else -1.0
			put("bench", Vector3(mid + bs * (half + 1.8), 0, -z), -PI / 2 if bs > 0.0 else PI / 2)
		z += rng.randf_range(5.0, 8.0)
	put("hoop", Vector3(mid - half - 4.0, 0, -length * 0.45), PI / 2)
	put("school", Vector3(mid + half + 7.0, 0, -(length + 28.0)), 0.0, 1.1)
	for i in 7:                                            # des collines au loin
		put("hill", Vector3(-90.0 + i * 30.0 + rng.randf_range(-6, 6), -1.0, -(length + 110.0 + rng.randf_range(0, 40))), 0.0, rng.randf_range(1.3, 2.2))


func _finish_arch() -> void:                     # l'arche d'arrivée, à la largeur de la piste
	var t := Transform3D(Basis.from_scale(Vector3(maxf(0.75, (x1 - x0 + 0.6) / 5.1), 1.0, 1.0)), Vector3((x0 + x1) * 0.5, 0, -length))
	_multimesh("arch", [t])


# Des nuages qui avancent doucement, toujours au-dessus de l'horizon
func add_clouds(cam_z: float) -> void:
	if not protos.has("cloud"):
		return
	for i in 7:                                         # plus loin que le soleil : ils passent derrière lui
		var mi := MeshInstance3D.new()
		mi.mesh = protos["cloud"]
		mi.position = Vector3(rng.randf_range(-220, 220), rng.randf_range(60, 120), cam_z - rng.randf_range(300, 420))
		var s := rng.randf_range(8.0, 14.0)
		mi.scale = Vector3(s, s, s)
		add_child(mi)
		clouds.append(mi)


func update_clouds(delta: float, cam_z: float) -> void:
	for c in clouds:
		c.position.x += delta * 3.0
		if c.position.x > 240.0:
			c.position.x = -240.0
		if c.position.z > cam_z - 280.0:
			c.position.z -= 140.0
