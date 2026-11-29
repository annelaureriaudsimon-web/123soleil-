# tools/tests/test_godot.py — La version Godot joue-t-elle EXACTEMENT comme la version web ?
# 1. node tools/godot_trace.js (moteur web) ; 2. Godot rejoue les mêmes essais (godot/tests/trace.gd) ;
# 3. on compare ligne à ligne (mots du chant, regards, OUF, OUPS, rivaux grillés, positions toutes les 0,5 s, résultat).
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
sys.exit(0 if ok == len(web) else 1)
