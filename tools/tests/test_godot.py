# tools/tests/test_godot.py — La version Godot joue-t-elle EXACTEMENT comme la version web ?
# 1. node tools/godot_trace.js (moteur web) ; 2. Godot rejoue les mêmes essais (godot/tests/trace.gd) ;
# 3. on compare ligne à ligne (mots du chant, regards, OUF, OUPS, rivaux grillés, positions toutes les 0,5 s, résultat).
# 4. Le niveau 1-1 jouable (godot/scripts/level.gd), sans écran, dans les 6 langues : un cerveau le joue du début aux
#    résultats, sans aucune erreur de script ; puis un « OUPS ! » (on court encore quand il se retourne).
# 5. Les personnages souples (godot/scripts/floppy.gd) dans le labo des mouvements : à l'arrêt net, les membres partent
#    sur leur lancée, puis tout s'immobilise ; toutes les scènes du labo tournent sans erreur.
# Lance : python3 tools/tests/test_godot.py [chemin de Godot]
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GODOT = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('GODOT', 'godot')
subprocess.run(['node', os.path.join(ROOT, 'tools', 'godot_trace.js')], check=True, stdout=subprocess.DEVNULL)
subprocess.run([GODOT, '--headless', '--path', os.path.join(ROOT, 'godot'), '--import'], check=False,   # 1re fois : Godot range le projet
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=600)
subprocess.run([GODOT, '--headless', '--path', os.path.join(ROOT, 'godot'), '--script', 'res://tests/trace.gd'], check=True,
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
web = json.load(open(os.path.join(ROOT, 'godot', 'tests', 'trace_web.json')))
gd = json.load(open(os.path.join(ROOT, 'godot', 'tests', 'trace_godot.json')))
def norm(lines):                                   # le résultat est un JSON : on compare son contenu, pas l'ordre des clés
    return [l if not l.startswith('result|') else 'result|' + json.dumps(json.loads(l[7:]), sort_keys=True) for l in lines]
ok = 0
for a, b in zip(web, gd):
    a, b = dict(a, lines=norm(a['lines'])), dict(b, lines=norm(b['lines']))
    name = f"{a['id']} essai {a['attempt']} ({a['brain']})"
    diff = next((i for i, (x, y) in enumerate(zip(a['lines'], b['lines'])) if x != y), None)
    if diff is None and len(a['lines']) == len(b['lines']):
        ok += 1
        print(f'  ✅ {name} : {len(a["lines"])} lignes identiques, {a["lines"][-1]}')
    else:
        i = diff if diff is not None else min(len(a['lines']), len(b['lines']))
        print(f'  ❌ {name} : différent à la ligne {i}\n      web   : {a["lines"][i] if i < len(a["lines"]) else "(fin)"}\n      godot : {b["lines"][i] if i < len(b["lines"]) else "(fin)"}')
print(f'BILAN : {ok}/{len(web)} essais identiques')

# ---------- Le niveau jouable, sans écran ----------
def play(args):
    r = subprocess.run([GODOT, '--headless', '--path', os.path.join(ROOT, 'godot'), '--fixed-fps', '60', '--quit-after', '2400', '--']
                       + args + ['debug=1'], capture_output=True, text=True, timeout=300)
    out = r.stdout + r.stderr
    errs = [l for l in out.splitlines() if 'SCRIPT ERROR' in l or 'Parse Error' in l]
    return [l for l in out.splitlines() if l.startswith('[niveau]')], errs
LANGS = ['fr', 'en', 'es', 'pt', 'de', 'it']
ok2, total2 = 0, 0
for lang in LANGS:
    total2 += 1
    log, errs = play([f'lang={lang}', 'auto=expert'])
    phases = [l.split()[1] for l in log if not l.startswith('[niveau]   ')]
    good = phases[:4] == ['intro', 'play', 'win', 'results'] and not errs
    ok2 += good
    print(f"  {'✅' if good else '❌'} 1-1 joué jusqu'aux résultats ({lang}) : {' → '.join(phases)}" + (f' — erreurs : {errs[:2]}' if errs else ''))
total2 += 1
log, errs = play(['lang=fr', 'hold=0-4.6,5.8-60'])
oops = [l for l in log if 'oops' in l]
good = len(oops) >= 1 and 'oops t=4.24' in oops[0] and not any('grilled' in l for l in log) and not errs
ok2 += good
print(f"  {'✅' if good else '❌'} niveau en douceur : on court encore quand il se retourne → « OUPS ! » à 4,24 s, jamais grillé"
      + (f' — erreurs : {errs[:2]}' if errs else ''))
print(f'BILAN : {ok2}/{total2} parties jouées sans écran')

# ---------- Les personnages souples (godot/scripts/floppy.gd), dans le labo des mouvements ----------
# Arrêt net (la statue) : les bras, la tête et l'épi partent sur leur lancée (pic de vitesse par rapport à
# l'animation), puis tout s'immobilise (3,2 s plus tard, plus rien ne bouge). Les autres scènes : aucune erreur.
def lab(scene, extra=()):
    r = subprocess.run([GODOT, '--headless', '--path', os.path.join(ROOT, 'godot'), '--fixed-fps', '60', '--quit-after', '330', '--',
                        'view=lab', f'scene={scene}', 'debug=1'] + list(extra), capture_output=True, text=True, timeout=300)
    out = r.stdout + r.stderr
    errs = [l for l in out.splitlines() if 'SCRIPT ERROR' in l or 'Parse Error' in l]
    rep = next((l for l in out.splitlines() if l.startswith('[labo]')), '')
    vals = dict(kv.split('=') for kv in rep.split()[2:]) if rep else {}
    return {k: float(v) for k, v in vals.items()}, errs
ok3, total3 = 0, 0
for who, extra in [('toi', []), ('Zoé, avec ses rubans', ['kid=zoe']), ('le vampire, avec sa cape', ['outfit=vampire']),
                   ('le dino, avec sa queue', ['outfit=dino']), ('le pyjama, avec son bonnet de nuit', ['outfit=pyjama'])]:
    total3 += 1
    v, errs = lab('stop', extra)
    good = v.get('pic', 0) > 3.0 and v.get('reste', 9) < 0.05 and not errs
    ok3 += good
    print(f"  {'✅' if good else '❌'} statue souple ({who}) : les membres partent sur leur lancée (pic {v.get('pic', 0):.1f} m/s),"
          f" puis plus rien ne bouge ({v.get('reste', 9):.3f} m/s)" + (f' — erreurs : {errs[:2]}' if errs else ''))
for scene, extra in [('oops', []), ('win', []), ('idle', []), ('lineup', []), ('lineup', ['set=casier'])]:
    total3 += 1
    v, errs = lab(scene, extra)
    good = not errs
    ok3 += good
    print(f"  {'✅' if good else '❌'} labo, scène « {scene} »{' (les 8 tenues du casier)' if extra else ''} : sans erreur"
          + (f' — erreurs : {errs[:2]}' if errs else ''))
total3 += 1
v, errs = lab('stop', ['springs=0'])
good = not errs and not v        # sans la physique souple : rien à mesurer, et pas d'erreur
ok3 += good
print(f"  {'✅' if good else '❌'} labo sans la physique souple (?springs=0) : sans erreur")
print(f'BILAN : {ok3}/{total3} essais des personnages souples')
sys.exit(0 if ok == len(web) and ok2 == total2 and ok3 == total3 else 1)
