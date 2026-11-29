# tools/godot_licences.gd — Écrit la licence de Godot et celles de ses composants (la version web Godot les contient).
# La licence MIT de Godot demande de les livrer avec le jeu. Lancé par tools/export_godot.py :
#   godot --headless --script tools/godot_licences.gd -- <fichier de sortie>
extends SceneTree


func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var path := args[0] if args.size() > 0 else "LICENCES-GODOT.txt"
	var out := "Godot Engine — licence et composants tiers\n(« 1, 2, 3… SOLEIL ! » utilise Godot Engine, godotengine.org)\n\n"
	out += Engine.get_license_text() + "\n\n==================== Composants tiers ====================\n\n"
	for part in Engine.get_copyright_info():
		out += "- " + str(part["name"]) + "\n"
		for p in part["parts"]:
			out += "    fichiers : " + ", ".join(p["files"]) + "\n"
			for c in p["copyright"]:
				out += "    © " + str(c) + "\n"
			out += "    licence : " + str(p["license"]) + "\n"
		out += "\n"
	out += "==================== Textes des licences ====================\n\n"
	var info := Engine.get_license_info()
	for k in info:
		out += "----- " + str(k) + " -----\n" + str(info[k]) + "\n\n"
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(out)
	f.close()
	quit()
