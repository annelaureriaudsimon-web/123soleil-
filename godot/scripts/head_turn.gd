# scripts/head_turn.gd — Tourne un peu la tête du personnage par-dessus son animation (pour qu'on voie son visage
# de trois quarts pendant toute la course). Ajouté sous le squelette du modèle par character.gd.
class_name HeadTurn
extends SkeletonModifier3D

var yaw := 0.0          # radians : la tête tourne autour du cou
var pitch := 0.0        # radians : elle lève le menton (vers le soleil)
const SHARE := {"chest": 0.2, "neck": 0.35, "head": 0.45}     # le mouvement est réparti : ça reste souple
var _bones := {}


func _process_modification() -> void:
	var sk := get_skeleton()
	if sk == null:
		return
	if _bones.is_empty():
		for n in SHARE:
			var i := sk.find_bone(n)
			if i >= 0:
				_bones[n] = i
	for n in _bones:
		var i: int = _bones[n]
		var q := sk.get_bone_pose_rotation(i) * Quaternion(Vector3.UP, yaw * float(SHARE[n]))
		if n == "head":
			q = q * Quaternion(Vector3.RIGHT, -pitch)
		sk.set_bone_pose_rotation(i, q)
