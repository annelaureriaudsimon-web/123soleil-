# scripts/outfits.gd — Les 8 tenues du casier (les mêmes que js/game/content.js) et les enfants de la cour.
# v2.9 — de « niais » à « sigma » : plus une tenue coûte d'étoiles, plus il a l'air sigma (mood, de 0 à 1). Ici, les
# vêtements sont les mêmes que dans la version web ; du visage, seuls les morceaux changent (les dents de lapin des
# tenues « bof », le nez romain et la fossette du menton des tenues stylées) : la version web, elle, redessine aussi la
# mâchoire, les sourcils, les paupières, le regard et la bouche.
# Une tenue : body (le haut), shorts, legs (« skin » = jambes nues), shoes, hair, et des extras (voir content.js) : top,
# jacket, sleeves (long, tooShort, puffer), sleeveC, socks (high, low), hem, tuck, shoeType, hat (cap + capTurn, beanie),
# hatC, bag (fanny, backpack), bagC, trim, argyle, belt, cargo, glasses, chain (silver, gold), watch, hairStyle, shine.
class_name Outfits
extends RefCounted

const SKIN := "skin"

const LIST := {
	"classic": {"body": "#EF476F", "shorts": "#3A3F66", "legs": "#2B2D42", "shoes": "#FFFFFF", "hair": "#5B3A29", "bib": true, "mood": 0.0},
	"sandals": {"body": "#9CC5A1", "top": "polo", "tuck": true, "shorts": "#D8C7A0", "legs": SKIN, "socks": "high", "shoeType": "sandals",
		"shoes": "#7A5230", "hair": "#6B4A33", "bag": "fanny", "bagC": "#6D597A", "mood": 1.0 / 7.0},
	"nerd": {"body": "#C9A227", "argyle": "#7B4B2A", "top": "sweater", "trim": "#FFFFFF", "sleeves": "long", "shorts": "#6B6457", "legs": "#6B6457",
		"hem": true, "socks": "low", "shoeType": "dress", "shoes": "#6F4E37", "hair": "#3B2A1E", "glasses": true, "bag": "backpack", "bagC": "#D1495B",
		"mood": 2.0 / 7.0},
	"tracksuit": {"body": "#2E5EAA", "top": "track", "trim": "#FFFFFF", "sleeves": "tooShort", "shorts": "#2E5EAA", "legs": "#2E5EAA", "hem": true,
		"socks": "low", "shoes": "#FFFFFF", "hat": "cap", "capTurn": "side", "hatC": "#FFFFFF", "hair": "#5B3A29",
		"shine": {"Shirt": 0.45, "Sleeve": 0.45, "Legs": 0.4, "Shorts": 0.4}, "mood": 3.0 / 7.0},
	"street": {"body": "#5C6770", "top": "hoodie", "trim": "#F1F1F1", "sleeves": "long", "shorts": "#4A5240", "legs": "#4A5240", "cargo": true,
		"shoeType": "hightops", "shoes": "#EDEDED", "hat": "cap", "capTurn": "back", "hatC": "#1B1B1F", "hair": "#2B1B12", "mood": 4.0 / 7.0},
	"leather": {"body": "#FFFFFF", "top": "leather", "jacket": "#1C1C22", "sleeves": "long", "sleeveC": "#1C1C22", "tuck": true, "belt": true,
		"shorts": "#3B5B8C", "legs": "#3B5B8C", "shoeType": "boots", "shoes": "#5A3A22", "chain": "silver", "hair": "#1A1210",
		"shine": {"Jacket": 0.55, "Sleeve": 0.55, "Shoes": 0.3}, "mood": 5.0 / 7.0},
	"puffer": {"body": "#1E1E24", "top": "puffer", "jacket": "#26262E", "sleeves": "puffer", "shorts": "#2B2D42", "legs": "#2B2D42",
		"shoeType": "hightops", "shoes": "#F1F1F1", "hat": "beanie", "hatC": "#C8553D", "chain": "gold", "hair": "#2B1B12",
		"shine": {"Jacket": 0.5}, "mood": 6.0 / 7.0},
	"boss": {"body": "#0E0E12", "top": "suit", "jacket": "#25262E", "sleeves": "tooShort", "sleeveC": "#25262E", "shorts": "#25262E",
		"legs": "#25262E", "shoeType": "dress", "shoes": "#0F0F12", "watch": true, "hair": "#141010", "hairStyle": "slick",
		"shine": {"Shoes": 0.6, "Hair": 0.55, "Jacket": 0.12, "Sleeve": 0.12}, "mood": 1.0},
}
# les anciennes tenues → celle qui avait le même prix
const OLD := {"cap": "sandals", "tennis": "nerd", "straw": "tracksuit", "pyjama": "street", "vampire": "leather", "dino": "puffer", "king": "boss"}

# Les enfants de la cour (levels/world1.js, KIDS) : une tenue + d'autres couleurs
const KIDS := {
	"leo": {"name": "Léo", "kind": "prudent", "look": {"outfit": "sandals", "body": "#06D6A0", "bagC": "#3A3F66"}},
	"zoe": {"name": "Zoé", "kind": "prudent", "look": {"outfit": "nerd", "body": "#7B2CBF", "argyle": "#B388EB", "bagC": "#06D6A0", "hair": "#2B1B12"}},
	"hugo": {"name": "Hugo", "kind": "fonceur", "look": {"outfit": "classic", "body": "#FF9F1C", "shorts": "#2B2D42", "hair": "#2B1B12"}},
	"ines": {"name": "Inès", "kind": "regulier", "look": {"outfit": "tracksuit", "body": "#9B5DE5", "shorts": "#9B5DE5", "legs": "#9B5DE5", "hatC": "#FFD166"}},
	"max": {"name": "Max", "kind": "fonceur", "look": {"outfit": "sandals", "body": "#E63946", "bagC": "#2B2D42", "hair": "#E0B04A"}},
	"jade": {"name": "Jade", "kind": "regulier", "look": {"outfit": "classic", "body": "#00BBF9", "shorts": "#FFFFFF", "hair": "#E0B04A"}},
	"tom": {"name": "Tom", "kind": "prudent", "look": {"outfit": "street", "body": "#F4A261", "hatC": "#2B2D42"}},
	"lila": {"name": "Lila", "kind": "prudent", "look": {"outfit": "leather", "jacket": "#3A0CA3", "sleeveC": "#3A0CA3", "body": "#F72585"}},
	"sam": {"name": "Sam", "kind": "regulier", "look": {"outfit": "puffer", "jacket": "#4CC9F0", "shorts": "#277DA1", "legs": "#277DA1", "hatC": "#FFD166", "hair": "#4CC9F0"}},
	"nino": {"name": "Nino", "kind": "fonceur", "look": {"outfit": "nerd", "body": "#06D6A0", "argyle": "#048A6B", "bagC": "#EF476F", "hair": "#5B3A29"}},
}


# Une tenue complète : celle du casier, avec les couleurs changées par « look »
static func make(id: String, over: Dictionary = {}) -> Dictionary:
	var o: Dictionary = (LIST.get(OLD.get(id, id), LIST["classic"]) as Dictionary).duplicate()
	for k in over:
		if k != "outfit":
			o[k] = over[k]
	return o


static func kid(id: String) -> Dictionary:
	var k: Dictionary = KIDS[id]
	var look: Dictionary = k["look"]
	return make(String(look["outfit"]), look)
