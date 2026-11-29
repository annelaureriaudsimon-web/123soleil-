# scripts/main.gd — Le point de départ. Dans le navigateur, ?view=… choisit ce qu'on montre :
#   (rien) ou game : le jeu (étape 1 : le niveau 1-1) ;  viewer : la vitrine des personnages (pour les captures) ;
#   lab : le labo des mouvements (la souplesse des personnages, scripts/lab.gd).
# Réglages pour les captures et les essais : ?lang=de, ?auto=moyen (un cerveau joue à ta place), ?at=6.5 (tout se fige
# à 6,5 s de jeu), ?speed=3 (le temps va 3 fois plus vite), ?phase=intro, ?yaw=34&dist=4.6&h=2.3 (la caméra)…
class_name Main
extends Node3D


func _ready() -> void:
	var view := param("view", "game")
	Engine.time_scale = clampf(float(param("speed", "1")), 0.1, 8.0)
	if view == "viewer":
		_viewer()
	elif view == "sun":
		_sun_view()
	elif view == "outfits":
		_outfits_view()
	elif view == "lab":
		add_child(MotionLab.new())
	else:
		var lv := LevelPlay.new()
		lv.level_id = param("level", "w1-1")
		add_child(lv)


# Un réglage passé dans l'adresse (navigateur : ?view=viewer&...) ou en ligne de commande (-- view=viewer)
static func param(key: String, def: String) -> String:
	if OS.has_feature("web"):
		var q: Variant = JavaScriptBridge.eval("window.location.search", true)
		if q is String:
			for kv in (q as String).trim_prefix("?").split("&"):
				var p := kv.split("=")
				if p.size() == 2 and p[0] == key:
					return p[1].uri_decode()
	for a in OS.get_cmdline_user_args():
		if a.begins_with(key + "="):
			return a.substr(key.length() + 1)
	return def


# La lumière et le ciel du matin (doux et coloré)
static func environment(parent: Node) -> DirectionalLight3D:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color("#7EC8F2")
	sm.sky_horizon_color = Color("#FFD9C2")
	sm.ground_horizon_color = Color("#FFD9C2")
	sm.ground_bottom_color = Color("#8BC28C")
	sm.sun_angle_max = 0.0
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#B7BCDD")
	env.ambient_light_energy = 0.5
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED   # pas de reflet du ciel : les couleurs restent franches
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	var we := WorldEnvironment.new()
	we.environment = env
	parent.add_child(we)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-48, 28, 0)
	light.light_color = Color("#FFF3E2")
	light.light_energy = 0.74
	light.shadow_enabled = true
	light.shadow_blur = 1.5
	light.directional_shadow_max_distance = 40.0
	light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL     # une seule carte d'ombres : léger sur téléphone
	parent.add_child(light)
	return light


func _viewer() -> void:
	environment(self)
	var ground := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(30, 30)
	ground.mesh = pm
	var gm := StandardMaterial3D.new()
	gm.albedo_color = Color("#E9967A")
	ground.material_override = gm
	add_child(ground)
	var row := [
		[Outfits.make("classic"), "run", 0.18, "normal"],
		[Outfits.make("classic"), "freeze", 0.0, "scared"],
		[Outfits.kid("leo"), "idle", 0.4, "normal"],
		[Outfits.kid("zoe"), "win", 0.28, "happy"],
		[Outfits.make("classic"), "caught", 0.3, "dizzy"],
	]
	var only := int(param("only", "-1"))
	for i in row.size():
		if only >= 0 and i != only:
			continue
		var c := Character.new()
		add_child(c)
		c.setup(row[i][0])
		c.position = Vector3((i - 2) * 1.0, 0, -i * 0.35) if only < 0 else Vector3.ZERO
		c.pose_at(row[i][1], row[i][2])
		c.set_face(row[i][3])
		if c.head:
			c.head.yaw = deg_to_rad(float(param("head", "0")))
		if row[i][1] == "caught":
			c.set_toast(1.0)
	var cam := Camera3D.new()
	cam.fov = 40
	add_child(cam)
	match param("cam", "tq"):
		"front":
			cam.position = Vector3(0, 0.9, -3.6)
		"side":
			cam.position = Vector3(3.6, 0.9, 0)
		"back":
			cam.position = Vector3(0, 1.2, 3.6)
		_:
			cam.position = Vector3(2.6, 2.1, 4.2) if only < 0 else Vector3(1.9, 1.5, 2.6)
	cam.look_at(Vector3(0.0, 0.75, -0.6) if only < 0 else Vector3(0, 0.75, 0))


# La vitrine du soleil : de dos, en train de se retourner, puis ses humeurs (pour les captures).
# ?view=sun&one=1 : un seul soleil sur le bleu du ciel (l'icône et l'écran de chargement : assets/icon.png, splash.png)
func _sun_view() -> void:
	environment(self)
	if param("one", "") == "1":
		var env := (find_children("*", "WorldEnvironment", false, false)[0] as WorldEnvironment).environment
		env.background_mode = Environment.BG_COLOR
		env.background_color = Color("#7EC8F2")
		var c1 := Camera3D.new()
		c1.fov = 30
		c1.position = Vector3(0, 0, 9.2)
		add_child(c1)
		var s1 := Sun3D.new()
		add_child(s1)
		s1.turn(1.0)
		s1.set_mood("calm")
		return
	var cam := Camera3D.new()
	cam.fov = 30
	cam.position = Vector3(0, 0, 16)
	add_child(cam)
	var moods := [[0.0, "calm"], [0.5, "calm"], [1.0, "calm"], [1.0, "look"], [1.0, "angry"], [1.0, "laugh"]]
	for i in moods.size():
		var sn := Sun3D.new()
		add_child(sn)
		sn.position = Vector3((i % 3 - 1) * 3.3, 1.65 - (i / 3) * 3.3, 0)
		sn.scale = Vector3.ONE * 1.05
		sn.turn(moods[i][0])
		sn.set_mood(moods[i][1])


# Toi et les enfants de la cour (Léo, Zoé, Hugo, Jade, Max), de trois quarts (pour les captures).
# ?view=outfits&all=1 : les 8 tenues du casier (les accessoires spéciaux arrivent à une prochaine étape)
func _outfits_view() -> void:
	environment(self)
	var ground := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(40, 40)
	ground.mesh = pm
	var gm := ShaderMaterial.new()
	gm.shader = preload("res://shaders/soft_toon.gdshader")
	gm.set_shader_parameter("albedo", Color("#8ED36B"))
	gm.set_shader_parameter("rim_strength", 0.0)
	ground.material_override = gm
	add_child(ground)
	var looks: Array = []
	if param("all", "") == "1":
		for id in Outfits.LIST:
			looks.append(Outfits.make(String(id)))
	else:
		looks.append(Outfits.make("classic"))
		for id in ["leo", "zoe", "hugo", "jade", "max"]:
			looks.append(Outfits.kid(id))
	var anims := ["run", "idle", "win", "run", "idle", "run", "win", "idle"]
	var per := 4 if looks.size() > 6 else 3
	for i in looks.size():
		var c := Character.new()
		add_child(c)
		c.setup(looks[i])
		c.position = Vector3((i % per - (per - 1) * 0.5) * 1.2, 0, -(i / per) * 1.7)
		c.rotation.y = PI + 0.5
		c.pose_at(anims[i], 0.15 + 0.07 * i)
		c.set_face("happy" if anims[i] == "win" else "normal")
	var cam := Camera3D.new()
	cam.fov = 34
	cam.position = Vector3(0.0, 2.2, 6.4)
	add_child(cam)
	cam.look_at(Vector3(0, 0.8, -0.9))
