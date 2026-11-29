# scripts/lab.gd — Le labo des mouvements (pour régler la souplesse des personnages et faire des captures).
# ?view=lab&scene=stop : il court, puis s'arrête net (la statue) ; scene=oops : la toupie du « OUPS ! » ;
# scene=win : il saute de joie ; scene=idle : il attend ; scene=lineup : toi et les 5 enfants de la cour, en rang
# (ils courent, se figent, repartent ; Hugo, le fonceur, se fait prendre et fait la toupie).
# ?kid=leo (zoe, hugo, jade, max) : un enfant de la cour au lieu de toi ; ?outfit=cap : une tenue du casier ;
# scene=lineup&set=casier : les 8 tenues du casier en rang (capes, queue, bonnet de nuit qui flottent).
# ?springs=0 : sans la physique souple (pour comparer) ; ?cam=side|front|game|back|wide|wideback.
# Avec Godot en « Movie Maker » (--write-movie), chaque image est rendue au même rythme : on peut comparer.
class_name MotionLab
extends Node3D

const LINEUP := ["zoe", "hugo", "", "leo", "jade", "max"]   # "" : toi (la tenue classique), au milieu
const CASIER := ["king", "dino", "classic", "vampire", "straw", "pyjama", "tennis", "cap"]   # ?set=casier : les 8 tenues
const GAP := 1.15                                            # entre deux couloirs (m)

var chars: Array[Character] = []
var c: Character                     # le premier (celui des scènes à un personnage)
var cam: Camera3D
var t := 0.0
var z := 0.0
var v := 0.0
var scene := "stop"
var casier := false                  # la scène en rang avec les 8 tenues du casier (au lieu des enfants de la cour)
var zs: Array[float] = []            # la scène en rang : chacun avance à sa vitesse
var vs: Array[float] = []
var debug := false                   # ?debug=1 : le labo écrit ce que fait la physique souple (lu par les tests)
var peak := 0.0                      # la plus grande vitesse d'un bout d'os juste après l'arrêt (m/s)
var rest := 0.0                      # … et ce qu'il en reste 3,2 s plus tard (les cheveux bougent encore un peu avant)
var told := false


func _ready() -> void:
	Main.environment(self)
	var ground := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(60, 400)
	ground.mesh = pm
	var gm := ShaderMaterial.new()
	gm.shader = preload("res://shaders/track.gdshader")
	gm.set_shader_parameter("finish", 1000.0)
	scene = Main.param("scene", "stop")
	casier = Main.param("set", "cour") == "casier"
	var who: Array = (CASIER if casier else LINEUP) if scene == "lineup" else [Main.param("kid", "")]
	var half := GAP * who.size() * 0.5
	gm.set_shader_parameter("x_left", -maxf(1.5, half))
	gm.set_shader_parameter("x_right", maxf(1.5, half))
	ground.material_override = gm
	ground.position = Vector3(0, 0, -150)
	add_child(ground)
	for i in who.size():
		var k := String(who[i])
		var ch := Character.new()
		add_child(ch)
		if casier and scene == "lineup":
			ch.setup(Outfits.make(k))
		else:
			ch.setup(Outfits.kid(k) if k != "" else Outfits.make(Main.param("outfit", "classic")))
		if Main.param("springs", "1") == "1":
			ch.enable_springs()
		ch.position.x = (float(i) - (who.size() - 1) * 0.5) * (1.0 if casier else GAP)
		chars.append(ch)
		zs.append(0.0)
		vs.append(0.0)
	c = chars[0]
	debug = Main.param("debug", "0") == "1"
	cam = Camera3D.new()
	cam.fov = float(Main.param("fov", "40"))
	add_child(cam)
	cam.make_current()
	_frame()


func _process(dt: float) -> void:
	t += dt
	if scene == "lineup":
		_lineup(dt)
		_frame()
		return
	match scene:
		"stop":                                   # 1,4 s de course, puis arrêt net : la statue
			if t < 1.4:
				v = minf(7.5, v + dt * 14.0)
				c.play("run", 0.55 + 1.35 * v / 7.5, 0.12)
			else:
				v = 0.0
				c.play("freeze", 1.0, 0.08)
				c.set_face("scared")
		"idle":
			c.play("idle", 1.0, 0.2)
		"win":
			c.play("win", 1.0, 0.1)
			c.set_face("happy")
		"oops":                                   # il court, puis la toupie du « OUPS ! » en reculant
			if t < 1.0:
				v = minf(7.5, v + dt * 14.0)
				c.play("run", 1.8, 0.12)
			elif t < 1.6:
				v = -6.0 / 0.6
				_spin(c, (t - 1.0) / 0.6)
			else:
				v = 0.0
				c.model.rotation.y = PI
				c.play("idle", 1.0, 0.2)
				c.set_face("normal")
	z += v * dt
	c.position.z = -z
	_frame()
	if debug:
		_report()


# Pour les tests (tools/tests/test_godot.py) : la statue bouge-t-elle à l'arrivée, puis s'immobilise-t-elle ?
func _report() -> void:
	if c.floppy == null:
		return
	var a := c.floppy.wobble
	if t >= 1.4 and t < 2.0:
		peak = maxf(peak, a)
	elif t >= 4.6 and t < 5.0:
		rest = maxf(rest, a)
	elif t >= 5.0 and not told:
		told = true
		print("[labo] %s pic=%.2f reste=%.3f" % [scene, peak, rest])


func _spin(ch: Character, k: float) -> void:     # la toupie du « OUPS ! » (comme level.gd)
	ch.model.rotation.y = PI + sin(minf(1.0, k) * PI) * 0.5 + k * TAU
	ch.play("caught", 1.6, 0.08)
	ch.set_face("dizzy")


# En rang : on court (chacun à sa vitesse), « SOLEIL ! » on se fige, on repart… Hugo se fait prendre la 2e fois.
func _lineup(dt: float) -> void:
	var go := t < 1.5 or (t >= 3.1 and t < 4.5) or t >= 6.4
	for i in chars.size():
		var ch := chars[i]
		var hugo: bool = i == 1                                     # le 2e du rang (Hugo, ou le dino) est un fonceur
		var late := 0.04 * float(i % 3)                             # pas tous en même temps…
		var late2 := 0.25 if hugo else late                         # … et le fonceur s'arrête trop tard la 2e fois
		var running := go or (t >= 1.5 and t < 1.5 + late) or (t >= 4.5 and t < 4.5 + late2)
		var vmax := 6.8 + 0.08 * float((i * 7) % 4)
		var caught_t := t - (4.5 + late2)
		if hugo and caught_t >= 0.0 and caught_t < 0.6:           # pris : la toupie, il recule
			vs[i] = -3.0 / 0.6
			_spin(ch, caught_t / 0.6)
		elif running:
			vs[i] = minf(vmax, maxf(0.0, vs[i]) + dt * 14.0)
			ch.model.rotation.y = PI
			ch.play("run", 0.55 + 1.35 * vs[i] / 7.5, 0.12)
			ch.set_face("normal")
		else:
			vs[i] = 0.0
			ch.model.rotation.y = PI
			if hugo and caught_t >= 0.6:
				ch.play("idle", 1.0, 0.2)
				ch.set_face("normal")
			else:
				ch.play("freeze", 1.0, 0.08)
				ch.set_face("scared")
		zs[i] += vs[i] * dt
		ch.position.z = -zs[i]
	var mean := 0.0
	for q in zs:
		mean += q
	mean /= zs.size()
	z = lerpf(z, mean, minf(1.0, dt * 6.0)) if t > dt else mean


func _frame() -> void:                 # la caméra suit : de côté, de trois quarts devant, ou comme dans le jeu
	var off := {"side": Vector3(3.6, 0.95, 0.0), "front": Vector3(2.2, 1.0, -2.9), "game": Vector3(1.0, 2.0, 3.6),
		"back": Vector3(2.2, 1.2, 2.9), "wide": Vector3(0.4, 1.45, -7.6), "wideback": Vector3(0.0, 2.2, 7.2)}.get(Main.param("cam", "wide" if scene == "lineup" else "side"),
		Vector3(3.6, 0.95, 0.0)) as Vector3
	if scene == "lineup" and off.z < 0.0:
		off *= maxf(1.0, chars.size() / 6.0)             # de face, plus de monde : la caméra recule
	cam.position = Vector3(0, 0, -z) + off
	cam.look_at(Vector3(0, 0.72 if scene != "lineup" else 0.6, -z))
