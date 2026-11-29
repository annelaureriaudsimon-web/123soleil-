# tools/editeur/personnage_editeur.py — Le personnage du jeu, prêt pour l'éditeur de three.js (threejs.org/editor,
# gratuit, dans le navigateur) : sans squelette, chaque morceau à part (les yeux, les sourcils et les joues séparés
# gauche/droite), avec son nom en français, et le centre de chaque morceau au milieu du morceau (on l'agrandit ou on le
# tourne sur place). Les morceaux sont rangés en groupes qu'on peut bouger d'un coup : la tête (qui tourne au cou), le
# corps, chaque bras (qui tourne à l'épaule), chaque jambe (qui tourne à la hanche). Les accessoires des autres tenues
# sont là aussi : l'éditeur les cache au chargement (« cache » dans les infos de chaque morceau).
# Les infos de chaque morceau (userData dans three.js) : piece = son nom dans godot/blender/runner.py, nom, cache.
# Lance, depuis la racine du dépôt, avec le module bpy de Blender :
#   python tools/editeur/personnage_editeur.py tools/editeur/personnage.glb
import os
import runpy
import sys
import tempfile

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'personnage.glb')
RUNNER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'blender', 'runner.py')

# 1. Le personnage du jeu, construit par runner.py (il écrit aussi un .glb avec squelette, ici dans un dossier jetable)
sys.argv = [RUNNER, os.path.join(tempfile.mkdtemp(), 'runner_tmp.glb')]
sys.path.insert(0, os.path.dirname(os.path.abspath(RUNNER)))
runpy.run_path(RUNNER, run_name='__main__')

import bmesh                       # noqa: E402  (bpy n'existe qu'une fois Blender chargé)
import bpy                         # noqa: E402
from mathutils import Matrix, Vector   # noqa: E402

# 2. Sans squelette : chaque morceau garde sa forme de repos (bras le long du corps)
arm = bpy.data.objects.get('Coureur')
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    for m in list(o.modifiers):
        if m.type == 'ARMATURE':
            o.modifiers.remove(m)
    mw = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = mw
    o.vertex_groups.clear()
if arm:
    bpy.data.objects.remove(arm, do_unlink=True)
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)


# 3. Les yeux, les sourcils et les joues : un morceau par côté (gauche = côté +x, la gauche du personnage)
def split_lr(o):
    right = o.copy()
    right.data = o.data.copy()
    bpy.context.collection.objects.link(right)
    for ob, keep_left in ((o, True), (right, False)):
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        kill = [v for v in bm.verts if (v.co.x > 0) != keep_left]
        bmesh.ops.delete(bm, geom=kill, context='VERTS')
        bm.to_mesh(ob.data)
        bm.free()
    o.name, right.name = o.name + '.L', o.name + '.R'
    return o, right


for base in ('eyes_open', 'eyes_x', 'brows', 'cheeks'):
    ob = bpy.data.objects.get(base)
    if ob:
        split_lr(ob)

# 4. Les noms, les groupes et ce qui est caché dans la tenue Classique
G, D = 'gauche', 'droit'
PIECES = {   # nom dans runner.py : (groupe, nom en français, caché au départ)
    'skull': ('Tête', 'Crâne', False), 'hair': ('Tête', 'Cheveux', False),
    'hair_spiky': ('Tête', 'Cheveux en pétard', True), 'cowlick': ('Tête', 'Épi', False),
    'ears.L': ('Tête', 'Oreille gauche', False), 'ears.R': ('Tête', 'Oreille droite', False),
    'eyes_open.L': ('Tête', 'Œil gauche', False), 'eyes_open.R': ('Tête', 'Œil droit', False),
    'eyes_x.L': ('Tête', 'Œil en croix gauche (grillé)', True), 'eyes_x.R': ('Tête', 'Œil en croix droit (grillé)', True),
    'brows.L': ('Tête', 'Sourcil gauche', False), 'brows.R': ('Tête', 'Sourcil droit', False),
    'cheeks.L': ('Tête', 'Joue gauche', False), 'cheeks.R': ('Tête', 'Joue droite', False),
    'nose': ('Tête', 'Nez', False), 'mouth_smile': ('Tête', 'Bouche (sourire)', False),
    'mouth_o': ('Tête', 'Bouche ronde (peur)', True),
    'acc_cap': ('Tête', 'Casquette', True), 'acc_band': ('Tête', 'Bandeau', True),
    'acc_straw': ('Tête', 'Chapeau de paille', True), 'acc_night': ('Tête', 'Bonnet de nuit', True),
    'nightcone': ('Tête', 'Pointe du bonnet de nuit', True), 'pompom': ('Tête', 'Pompon du bonnet', True),
    'acc_crown': ('Tête', 'Couronne', True), 'acc_hood': ('Tête', 'Capuche de dino', True),
    'neckskin': ('Corps', 'Cou', False), 'shirt': ('Corps', 'T-shirt', False), 'collar': ('Corps', 'Col du t-shirt', False),
    'bib': ('Corps', 'Dossard', False), 'stripe': ('Corps', 'Bande du t-shirt', True),
    'shorts': ('Corps', 'Short', False), 'shortleg.L': ('Corps', 'Jambe du short gauche', False),
    'shortleg.R': ('Corps', 'Jambe du short droite', False),
    'acc_cape': ('Corps', 'Cape', True), 'acc_collar': ('Corps', 'Col de vampire', True),
    'acc_ermine': ('Corps', 'Col de roi (hermine)', True), 'acc_spikes': ('Corps', 'Épines du dos', True),
    'acc_tail': ('Corps', 'Queue de dino', True),
}
for s, sd in (('L', G), ('R', D)):
    e = 'e' if sd == D else ''
    PIECES.update({
        f'arm.{s}': (f'Bras {sd}', f'Bras {sd} (peau)', False), f'sleeve.{s}': (f'Bras {sd}', f'Manche courte {sd}{e}', False),
        f'longsleeve.{s}': (f'Bras {sd}', f'Manche longue {sd}{e}', True), f'hands.{s}': (f'Bras {sd}', f'Main {sd}{e}', False),
        f'acc_wrist.{s}': (f'Bras {sd}', f'Bracelet {sd}', True),
        f'leg.{s}': (f'Jambe {sd}{e}', f'Jambe {sd}{e}', False), f'shoes.{s}': (f'Jambe {sd}{e}', f'Chaussure {sd}{e}', False),
    })
# Les groupes et l'endroit où ils tournent (coordonnées de Blender : z vers le haut, le personnage regarde vers −y)
GROUPS = {'Tête': (0, 0.008, 1.0), 'Corps': (0, 0, 0.5),
          'Bras gauche': (0.2, 0.01, 0.875), 'Bras droit': (-0.2, 0.01, 0.875),
          'Jambe gauche': (0.095, 0, 0.5), 'Jambe droite': (-0.095, 0, 0.5)}

col = bpy.context.collection
root = bpy.data.objects.new('Personnage', None)
col.objects.link(root)
root['nom'] = 'Personnage'
groups = {}
for name, loc in GROUPS.items():
    g = bpy.data.objects.new(name, None)
    col.objects.link(g)
    g.location = Vector(loc)
    g.parent = root
    g['nom'] = name
    g['groupe'] = True
    groups[name] = g
bpy.context.view_layer.update()

missing = []
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    info = PIECES.get(o.name)
    if not info:
        missing.append(o.name)
        continue
    group, nom, cache = info
    # le centre du morceau au milieu de sa forme : on l'agrandit et on le tourne sur place
    vs = [v.co for v in o.data.vertices]
    c = Vector(((min(v.x for v in vs) + max(v.x for v in vs)) / 2, (min(v.y for v in vs) + max(v.y for v in vs)) / 2,
                (min(v.z for v in vs) + max(v.z for v in vs)) / 2))
    o.data.transform(Matrix.Translation(-c))
    o.matrix_world = Matrix.Translation(c)
    o['piece'], o['nom'], o['cache'] = o.name, nom, cache
    g = groups[group]
    o.parent = g
    o.matrix_parent_inverse = g.matrix_world.inverted()
    o.name = nom
if missing:
    sys.exit('Morceaux sans nom : ' + ', '.join(missing))

# 5. L'export : un .glb sans squelette ni animation, avec les infos de chaque morceau
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True,
                          export_animations=False, export_skins=False, export_morph=False, export_extras=True)
print('OK', OUT, len(PIECES), 'morceaux')
