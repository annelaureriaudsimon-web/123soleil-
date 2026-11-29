# scripts/i18n.gd — Les textes du jeu dans les 6 langues (data/i18n.json, copié des fichiers de la version web
# par tools/export_i18n.js). La langue : ?lang=xx dans l'adresse, sinon celle du navigateur, sinon l'anglais.
class_name I18n
extends RefCounted

static var _d: Dictionary = {}
static var lang := ""
static var _emoji: RegEx


static func data() -> Dictionary:
	if _d.is_empty():
		_d = JSON.parse_string(FileAccess.get_file_as_string("res://data/i18n.json"))
		_emoji = RegEx.new()
		# les émojis ne sont pas dans la police (Fredoka) : on les enlève pour l'instant (ils reviendront en dessins)
		_emoji.compile("\\s*[\\x{1F000}-\\x{1FAFF}\\x{2600}-\\x{27BF}\\x{2B00}-\\x{2BFF}\\x{FE0F}\\x{200D}\\x{2190}-\\x{21FF}\\x{25A0}-\\x{25FF}]+")
		lang = _pick()
	return _d


static func _known(c: String) -> bool:
	for l in _d["langs"]:
		if l["code"] == c:
			return true
	return false


static func _pick() -> String:
	var q := String(Main.param("lang", ""))
	if _known(q):
		return q
	var cands: Array = []
	if OS.has_feature("web"):
		var nav: Variant = JavaScriptBridge.eval("(navigator.languages || [navigator.language || 'en']).join(',')", true)
		if nav is String:
			cands = (nav as String).split(",")
	cands.append(OS.get_locale_language())
	for c in cands:
		var k := String(c).substr(0, 2).to_lower()
		if _known(k):
			return k
	return "en"


static func clean(s: String) -> String:
	data()
	return _emoji.sub(s, "", true).strip_edges()


# Un texte de l'interface. args : {"p": "Léo", "n": 2, "m": 30}
static func t(key: String, args: Dictionary = {}) -> String:
	var u: Dictionary = data()["ui"][lang]
	var s := String(u.get(key, data()["ui"]["en"].get(key, key)))
	for k in args:
		s = s.replace("{" + k + "}", str(args[k]))
	if not args.is_empty():                # « 30 m », « 0,08 s » : jamais coupés en fin de ligne (comme la version web)
		s = _unit.sub(s, "$1 $2", true)
	return clean(s)


static var _unit_re: RegEx
static var _unit: RegEx:
	get:
		if _unit_re == null:
			_unit_re = RegEx.new()
			_unit_re.compile("(\\d) (m|s)(?=$|[\\s.,!?;:)…·])")
		return _unit_re


# Un nombre à virgule comme dans la langue (0,08 en français, 0.08 en anglais)
static func num(x: float, digits := 2) -> String:
	var s := String.num(x, digits)
	return s.replace(".", String(data()["ui"][lang].get("decimal", ".")))


static func rival_done(name: String, place: int) -> String:
	var a: Array = data()["ui"][lang]["rivalDone"]
	return clean(String(a[clampi(place, 1, a.size()) - 1]).replace("{p}", name))


static func passed(place: int, better: bool) -> String:
	var a: Array = data()["ui"][lang]["passed" if better else "passedBy"]
	return clean(String(a[clampi(place, 1, a.size()) - 1]))


static func pos_of(place: int, total: int) -> String:
	var a: Array = data()["ui"][lang]["posOf"]
	return String(a[clampi(place, 1, a.size()) - 1][clampi(total, 1, a.size()) - 1])


static func chant() -> Dictionary:
	return data()["chant"][lang]


static func level(id: String) -> Dictionary:
	return data()["levels"][id][lang]


static func world(id: int) -> String:
	return clean(String(data()["worlds"][str(id)][lang]))
