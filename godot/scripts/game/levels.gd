# scripts/game/levels.gd — Les mondes et les niveaux, lus dans data/levels.json (fabriqué par tools/export_levels.js
# à partir de levels/*.js : les niveaux restent écrits à un seul endroit).
class_name LevelData
extends RefCounted

static var _data: Dictionary = {}


static func data() -> Dictionary:
	if _data.is_empty():
		var f := FileAccess.open("res://data/levels.json", FileAccess.READ)
		_data = JSON.parse_string(f.get_as_text())
	return _data


static func by_id(id: String) -> Dictionary:
	for w in data()["worlds"]:
		for lv in w["levels"]:
			if lv["id"] == id:
				return lv
	return {}


static func sun_traps() -> Array:
	return data()["sunTraps"]
