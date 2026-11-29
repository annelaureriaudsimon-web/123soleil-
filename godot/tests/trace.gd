# tests/trace.gd — Le déroulé exact des mêmes essais que tools/godot_trace.js, avec le moteur Godot.
# Lance : godot --headless --path godot --script res://tests/trace.gd  →  écrit tests/trace_godot.json
extends SceneTree


func _r6(x: float) -> String:
	var v := snappedf(x, 0.000001)
	var s := String.num(v, 6)
	if s.contains("."):
		s = s.rstrip("0").rstrip(".")
	return "0" if s == "-0" else s


func _init() -> void:
	var web: Array = JSON.parse_string(FileAccess.open("res://tests/trace_web.json", FileAccess.READ).get_as_text())
	var out: Array = []
	for run in web:
		var m := Match.new(LevelData.by_id(run["id"]), int(run["attempt"]), LevelData.sun_traps(), {"playerBrain": run["brain"]})
		var lines: Array = []
		var i := 0
		while i < 60 * 120 and m.result == null:
			m.out = []
			m.step(1.0 / 60.0, false)
			for e in m.out:
				var x: Array = [e["type"], _r6(e["t"])]
				if e["type"] == "word":
					x.append(e["ev"]["kind"])
					x.append(e["ev"]["text"])
				if e.has("r"):
					x.append(e["r"]["id"])
				lines.append("|".join(x))
			if i % 30 == 0:
				var p: Array = ["pos", _r6(m.t), _r6(m.player["z"])]
				for r in m.rivals:
					p.append(_r6(r["z"]))
				lines.append("|".join(p))
			i += 1
		var res = {"win": m.result["win"], "place": m.result["place"], "why": m.result.get("why", "")} if m.result != null else null
		lines.append("result|" + JSON.stringify(res))
		out.append({"id": run["id"], "attempt": run["attempt"], "brain": run["brain"], "lines": lines})
	var f := FileAccess.open("res://tests/trace_godot.json", FileAccess.WRITE)
	f.store_string(JSON.stringify(out))
	f.close()
	print("trace ok ", out.size())
	quit()
