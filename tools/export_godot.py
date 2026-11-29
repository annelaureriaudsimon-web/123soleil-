# tools/export_godot.py — Exporte la version Godot pour le web dans essai-godot/ (à essayer en ligne), avec les
# licences à livrer avec le jeu : celle de Godot et de ses composants, et celle de la police Fredoka.
# Lance : python3 tools/export_godot.py [chemin de Godot 4.7]   (les modèles d'export web de Godot doivent être installés)
import os, shutil, subprocess, sys, gzip
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GODOT = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('GODOT', 'godot')
PROJ, OUT = os.path.join(ROOT, 'godot'), os.path.join(ROOT, 'essai-godot')
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT)
subprocess.run([GODOT, '--headless', '--path', PROJ, '--import'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=600)
r = subprocess.run([GODOT, '--headless', '--path', PROJ, '--export-release', 'Web'], capture_output=True, text=True, timeout=600)
errs = [l for l in (r.stdout + r.stderr).splitlines() if 'SCRIPT ERROR' in l or 'Parse Error' in l]
if not os.path.exists(os.path.join(OUT, 'index.wasm')) or errs:
    sys.exit('EXPORT RATÉ\n' + '\n'.join(errs or (r.stdout + r.stderr).splitlines()[-15:]))
subprocess.run([GODOT, '--headless', '--script', os.path.join(ROOT, 'tools', 'godot_licences.gd'), '--',
                os.path.join(OUT, 'LICENCES-GODOT.txt')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
shutil.copy(os.path.join(PROJ, 'assets', 'fonts', 'OFL-Fredoka.txt'), OUT)
tot, gz = 0, 0
for f in sorted(os.listdir(OUT)):
    b = open(os.path.join(OUT, f), 'rb').read()
    tot += len(b)
    gz += len(gzip.compress(b, 9))
print(f'essai-godot/ : {len(os.listdir(OUT))} fichiers, {tot / 1e6:.1f} Mo ({gz / 1e6:.1f} Mo compressés en gzip)')
