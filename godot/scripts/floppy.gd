# scripts/floppy.gd — La souplesse des personnages : chaque os d'une chaîne (bras, tête, épi, rubans…) suit son
# animation comme au bout d'un ressort. Quand le corps démarre, s'arrête net ou tourne sur lui-même, les membres
# continuent sur leur lancée, dépassent, puis reviennent en tremblant : le personnage est mou (« flasque »), pas raide.
#
# Le ressort est calculé autour du corps (le corps qui court à vitesse constante ne fait rien traîner) :
#   - fréquence (Hz) : plus c'est bas, plus c'est mou ; amortissement : moins de 1, ça rebondit ;
#   - poids : tire le bout de l'os vers le bas (m/s²) ;
#   - élan : la part du coup de frein ou d'accélération du corps que l'os ressent (0 : rien, 1 : tout) ;
#   - angle max : l'os ne s'écarte jamais plus que ça de son animation (degrés) ;
#   - vent : ce qui flotte (cape, rubans, bonnet, queue) part en arrière quand le corps avance (m/s² par m/s).
# Calcul en petits pas de 1/120 s : reste stable même si une image est lente.
class_name Floppy
extends SkeletonModifier3D

var config := {}                     # os → [fréquence, amortissement, poids, élan, angle max, vent]
const MAX_WIND := 8.0                # m/s : au-delà (le recul du « OUPS ! »), le vent ne souffle pas plus fort
var _ids: Array = []                 # les os, des parents vers les enfants
var _cfg: Array = []
var _len: Array = []
var _p: Array = []                   # le bout simulé de chaque os, par rapport au corps (dans le monde)
var _v: Array = []
var _t_prev: Array = []              # la cible à l'image d'avant (pour sa vitesse)
var _ready_sim := false
var _root_prev := Vector3.ZERO
var _root_vel := Vector3.ZERO
var jitter := Vector3.ZERO           # un tremblement voulu (la statue qui tremble) : il secoue le corps, pas les ressorts
var wobble := 0.0                    # la plus grande vitesse d'un bout d'os par rapport à son animation (m/s), pour les tests :
                                     # elle saute quand le corps s'arrête net, puis retombe à 0 (la statue ne bouge plus)
const STEP := 1.0 / 120.0
const MAX_KICK := 3.0                # m/s : le plus gros coup de frein que les os ressentent


func setup(cfg: Dictionary) -> void:
	config = cfg
	_ready_sim = false


func reset_sim() -> void:            # après une téléportation (retour au départ, nouvel essai)
	_ready_sim = false


func _build(sk: Skeleton3D) -> void:
	_ids.clear()
	_cfg.clear()
	_len.clear()
	for i in sk.get_bone_count():            # l'ordre du squelette : un parent vient toujours avant ses enfants
		var n := sk.get_bone_name(i)
		if config.has(n):
			_ids.append(i)
			_cfg.append(config[n])
			var kids := sk.get_bone_children(i)
			var L := 0.08
			if kids.size() > 0:
				L = sk.get_bone_rest(kids[0]).origin.length()
			_len.append(maxf(0.03, L))


func _process_modification_with_delta(delta: float) -> void:
	var sk := get_skeleton()
	if sk == null or config.is_empty():
		return
	if _ids.is_empty():
		_build(sk)
	wobble = 0.0
	var xf := sk.global_transform
	var root := xf.origin
	var rk := root - jitter                          # le corps sans son tremblement : lui seul donne de l'élan
	var kick := Vector3.ZERO                         # le coup de frein (ou d'accélération) du corps
	if _ready_sim and delta > 0.0:
		if rk.distance_to(_root_prev) > 2.0:         # téléporté : on repart de la pose animée
			_ready_sim = false
		else:
			var rv := (rk - _root_prev) / delta
			kick = (rv - _root_vel).limit_length(MAX_KICK)     # un gros choc (« OUPS ! ») ne plie pas tout le corps
			_root_vel = rv
	_root_prev = rk
	if not _ready_sim:
		_p.resize(_ids.size())
		_v.resize(_ids.size())
		_t_prev.resize(_ids.size())
		_root_vel = Vector3.ZERO
	for k in _ids.size():
		var b: int = _ids[k]
		var par := sk.get_bone_parent(b)
		var parent_g := sk.get_bone_global_pose(par) if par >= 0 else Transform3D.IDENTITY
		var g := parent_g * sk.get_bone_pose(b)          # l'os tel que l'animation le veut (repère du squelette)
		var gw := xf * g                                 # … dans le monde
		var base := gw.origin
		var L: float = _len[k]
		var dir_anim := gw.basis.y.normalized()
		var t := base - root + dir_anim * L              # la cible, par rapport au corps
		if not _ready_sim or delta <= 0.0:
			if not _ready_sim:
				_p[k] = t
				_v[k] = Vector3.ZERO
				_t_prev[k] = t
			_apply(sk, b, k, parent_g, gw, xf, base - root, t)
			continue
		var c: Array = _cfg[k]
		var w := TAU * float(c[0])
		var z := float(c[1])
		var grav := Vector3(0, -float(c[2]), 0)
		if c.size() > 5 and float(c[5]) > 0.0:                    # le vent de la course
			var hv := Vector3(_root_vel.x, 0.0, _root_vel.z).limit_length(MAX_WIND)
			grav -= hv * float(c[5])
		var vt: Vector3 = (t - (_t_prev[k] as Vector3)) / delta    # la vitesse de la cible (l'animation)
		var p: Vector3 = _p[k]
		var v: Vector3 = (_v[k] as Vector3) - kick * float(c[3])  # l'élan du corps
		var t0: Vector3 = _t_prev[k]
		var left := delta
		while left > 1e-6:                                         # le ressort, en petits pas
			var h := minf(STEP, left)
			var tt := t0.lerp(t, 1.0 - (left - h) / delta)
			v += (w * w * (tt - p) + 2.0 * z * w * (vt - v) + grav) * h
			p += v * h
			left -= h
		if not (p.is_finite() and v.is_finite()):                    # jamais d'os qui s'envole : on repart de l'animation
			p = t
			v = vt
		_p[k] = p
		_v[k] = v
		_t_prev[k] = t
		wobble = maxf(wobble, (v - vt).length())
		_apply(sk, b, k, parent_g, gw, xf, base - root, p)
	_ready_sim = delta > 0.0 or _ready_sim


# Tourner l'os de sa direction animée vers sa direction simulée (sans dépasser l'angle max)
func _apply(sk: Skeleton3D, b: int, k: int, parent_g: Transform3D, gw: Transform3D, xf: Transform3D, base_rel: Vector3, p: Vector3) -> void:
	var from := gw.basis.y.normalized()
	var d := p - base_rel
	if d.length() < 1e-5:
		return
	var to := d.normalized()
	var axis := from.cross(to)
	if axis.length() < 1e-6:
		return
	var ang := minf(from.angle_to(to), deg_to_rad(float((_cfg[k] as Array)[4])) if _cfg.size() > k else PI)
	var q := Quaternion(axis.normalized(), ang)
	var new_basis_w := Basis(q) * gw.basis
	var new_local := parent_g.basis.inverse() * (xf.basis.inverse() * new_basis_w)
	sk.set_bone_pose_rotation(b, new_local.get_rotation_quaternion())
