# scripts/outfits.gd — Les 8 tenues du casier (les mêmes couleurs que js/game/content.js) et les enfants de la cour.
# Une tenue : body (t-shirt), shorts, legs (« skin » = jambes nues), shoes, hair, et des extras (hat, hatC, stripe, wrist…).
# En plus de la version web : sleeves = "long" (manches longues : pyjama, vampire, dino, roi).
class_name Outfits
extends RefCounted

const SKIN := "skin"

const LIST := {
	"classic": {"body": "#EF476F", "shorts": "#3A3F66", "legs": "#2B2D42", "shoes": "#FFFFFF", "hair": "#5B3A29", "bib": true},
	"cap": {"body": "#118AB2", "shorts": "#2B2D42", "legs": "#2B2D42", "shoes": "#FFD166", "hair": "#2B1B12", "bib": true, "hat": "cap", "hatC": "#FFD166"},
	"tennis": {"body": "#FFFFFF", "stripe": "#EF476F", "shorts": "#FFFFFF", "legs": SKIN, "shoes": "#FFFFFF", "hair": "#E0B04A", "bib": true,
		"hat": "band", "hatC": "#EF476F", "wrist": "#EF476F"},
	"straw": {"body": "#F4A261", "dots": "#FFFFFF", "shorts": "#2A9D8F", "legs": SKIN, "shoes": "#E76F51", "hair": "#5B3A29", "hat": "straw", "hatC": "#E9C46A", "ribbon": "#E63946"},
	"pyjama": {"body": "#8EB8E5", "stripes": "#FFFFFF", "shorts": "#8EB8E5", "legs": "#8EB8E5", "shoes": "#F28482", "hair": "#5B3A29", "hat": "night", "hatC": "#8EB8E5", "sleeves": "long"},
	"vampire": {"body": "#22223B", "shorts": "#22223B", "legs": "#1B1B2F", "shoes": "#111111", "hair": "#111111", "cape": "#16161F", "capeIn": "#C1121F", "collar": true, "sleeves": "long"},
	"dino": {"body": "#5DBB63", "shorts": "#5DBB63", "legs": "#4CA64F", "shoes": "#3E8E41", "hair": "#5DBB63", "hood": true, "spikes": "#F4A261", "tail": true, "sleeves": "long"},
	"king": {"body": "#FFD166", "shorts": "#7B2CBF", "legs": "#2B2D42", "shoes": "#7B2CBF", "hair": "#5B3A29", "cape": "#7B2CBF", "capeIn": "#FFFFFF", "ermine": true, "crown": true, "sleeves": "long"},
}

# Les enfants de la cour (levels/world1.js, KIDS) : une tenue + d'autres couleurs
const KIDS := {
	"leo": {"name": "Léo", "kind": "prudent", "look": {"outfit": "cap", "body": "#06D6A0", "hatC": "#FFFFFF", "shoes": "#FFFFFF"}},
	"zoe": {"name": "Zoé", "kind": "prudent", "look": {"outfit": "tennis", "stripe": "#7B2CBF", "hatC": "#7B2CBF", "wrist": "#7B2CBF", "hair": "#2B1B12"}},
	"hugo": {"name": "Hugo", "kind": "fonceur", "look": {"outfit": "classic", "body": "#FF9F1C", "shorts": "#2B2D42", "hair": "#2B1B12"}},
	"jade": {"name": "Jade", "kind": "regulier", "look": {"outfit": "classic", "body": "#00BBF9", "shorts": "#FFFFFF", "hair": "#E0B04A"}},
	"max": {"name": "Max", "kind": "fonceur", "look": {"outfit": "cap", "body": "#E63946", "hatC": "#2B2D42", "shoes": "#FFD166", "hair": "#E0B04A"}},
}


# Une tenue complète : celle du casier, avec les couleurs changées par « look »
static func make(id: String, over: Dictionary = {}) -> Dictionary:
	var o: Dictionary = (LIST.get(id, LIST["classic"]) as Dictionary).duplicate()
	for k in over:
		if k != "outfit":
			o[k] = over[k]
	return o


static func kid(id: String) -> Dictionary:
	var k: Dictionary = KIDS[id]
	var look: Dictionary = k["look"]
	return make(String(look["outfit"]), look)
