# scripts/head_turn.gd — Tourne un peu la tête du personnage par-dessus son animation (pour qu'on voie son visage
# de trois quarts pendant toute la course). Ajouté sous le squelette du modèle par character.gd.
class_name HeadTurn
extends SkeletonModifier3D

var yaw := 0.0          # radians : la tête tourne autour du cou
var pitch := 0.0        # radians : elle lève le menton (vers le soleil)
var _bone := -1
var _spine := -1


func _process_modification() -> void:
	var sk := get_skeleton()
	if sk == null:
		return
	if _bone < 0:                  # à l'import, l'os « head » devient « head_2 » (un objet s'appelle déjà « head »)
		for i in sk.get_bone_count():
			if sk.get_bone_name(i).begins_with("head"):
				_bone = i
		_spine = sk.find_bone("spine")
	if _bone < 0:
		return
	# un tiers du mouvement dans le dos, le reste dans le cou : ça reste souple
	if _spine >= 0:
		var qs := sk.get_bone_pose_rotation(_spine)
		sk.set_bone_pose_rotation(_spine, qs * Quaternion(Vector3.UP, yaw * 0.3))
	var q := sk.get_bone_pose_rotation(_bone)
	sk.set_bone_pose_rotation(_bone, q * Quaternion(Vector3.UP, yaw * 0.7) * Quaternion(Vector3.RIGHT, -pitch))
