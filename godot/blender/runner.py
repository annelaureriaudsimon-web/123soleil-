# godot/blender/runner.py — Le coureur (et les rivaux) en 3D : doux, coloré, grosse tête, visage visible de trois quarts.
# Lance : <python avec bpy> godot/blender/runner.py godot/assets/models/runner.glb
# Repère Blender : z vers le haut, le personnage regarde vers −y (son côté gauche est en +x). Unités : mètres.
# Les couleurs sont celles de la tenue « Classique » ; Godot recolore les autres tenues par nom de matériau.
# Morceaux à montrer ou cacher dans Godot (par nom) : acc_cap, acc_band, acc_wrist, stripe, bib, hair, hair_spiky, cowlick,
# eyes_open, eyes_x (grillé), mouth_smile, mouth_o ; v3 (tenues spéciales) : acc_straw, acc_night + nightcone + pompom,
# acc_crown, acc_cape, acc_collar, acc_ermine, acc_hood, acc_spikes, acc_tail, longsleeve.L/R.
# v2 : bras, jambes et cou sont des tuyaux souples (poids lisses) ; os de la poitrine, du cou, des épaules, de l'épi et
# des rubans du bandeau : Godot les fait rebondir (character.gd, physique « ressort »).
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toolkit import (reset, material, blob, ball, capsule, cone, torus, box, join, armature, bind, bind_weights,
                     chain_weights, tube, new_action, key_pose, finish_action, export_glb, apply_transform)
from mathutils import Vector, Matrix, Quaternion
import bmesh
import bpy

OUT = sys.argv[1] if len(sys.argv) > 1 else 'runner.glb'
reset()

# ---------- Matériaux (les noms comptent : Godot les recolore) ----------
M = {
    'Skin': material('Skin', '#F2B48C', 0.62),
    'Shirt': material('Shirt', '#EF476F', 0.72),
    'Shorts': material('Shorts', '#3A3F66', 0.72),
    'Legs': material('Legs', '#2B2D42', 0.7),
    'Shoes': material('Shoes', '#FFFFFF', 0.5),
    'Sole': material('Sole', '#D5D9E6', 0.65),
    'Hair': material('Hair', '#5B3A29', 0.5),
    'Eye': material('Eye', '#FFFFFF', 0.25),
    'Pupil': material('Pupil', '#2A2238', 0.2),
    'Shine': material('Shine', '#FFFFFF', 0.1, emit='#FFFFFF', emit_k=0.6),
    'Mouth': material('Mouth', '#8C3046', 0.5),
    'Cheek': material('Cheek', '#FF9BAE', 0.7),
    'Brow': material('Brow', '#3B2418', 0.55),
    'Bib': material('Bib', '#FFFFFF', 0.65),
    'AccA': material('AccA', '#FFD166', 0.55),
    'AccB': material('AccB', '#E8B84A', 0.55),
    'Stripe': material('Stripe', '#EF476F', 0.65),
    # v3 : les tenues spéciales du casier (Godot recolore aussi par nom)
    'Hand': material('Hand', '#F2B48C', 0.62),          # les mains (vertes avec la capuche du dino)
    'Cape': material('Cape', '#16161F', 0.6),           # la cape, dehors…
    'CapeIn': material('CapeIn', '#C1121F', 0.6),       # … et dedans (et le col du vampire)
    'Gold': material('Gold', '#FFD166', 0.4),           # la couronne
    'Gem': material('Gem', '#E63946', 0.3),
    'White': material('White', '#FFFFFF', 0.7),         # pompon, bord du bonnet, hermine
    'Dot': material('Dot', '#2B2D42', 0.5),             # les points noirs de l'hermine
    'Spike': material('Spike', '#F4A261', 0.6),         # les épines du dino
    'Ribbon': material('Ribbon', '#E63946', 0.6),       # le ruban du chapeau de paille
}

# ---------- Proportions ----------
HEAD_C = Vector((0, 0.0, 1.2))      # centre de la tête
HA, HB, HC = 0.285, 0.265, 0.265     # demi-axes de la tête (x, y, z)


def head_point(az, el, out=0.0):
    """Un point à la surface de la tête : az = 0 devant (−y), + vers sa gauche (+x) ; el = hauteur (rad)."""
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    t = (d.x ** 2 / HA ** 2 + d.y ** 2 / HB ** 2 + d.z ** 2 / HC ** 2) ** -0.5
    return HEAD_C + d * (t + out), d


# ---------- Squelette (v2 : souple) ----------
# Plus d'os qu'avant : poitrine, cou, épaules, et des petites chaînes dans l'épi et les rubans du bandeau.
# Godot les fait rebondir (physique « ressort ») : c'est ce qui rend le personnage mou et vivant.
J = {}                                       # les jointures (pour les poids lisses)
for sd, s in ((1, 'L'), (-1, 'R')):
    J[f'sho.{s}'] = Vector((sd * 0.2, 0.01, 0.875))       # épaule
    J[f'elb.{s}'] = Vector((sd * 0.262, 0.022, 0.705))    # coude
    J[f'wri.{s}'] = Vector((sd * 0.29, 0.0, 0.545))       # poignet
    J[f'han.{s}'] = Vector((sd * 0.296, -0.006, 0.455))   # bout de la main
    J[f'hip.{s}'] = Vector((sd * 0.095, 0.0, 0.5))        # hanche
    J[f'kne.{s}'] = Vector((sd * 0.1, 0.005, 0.29))       # genou
    J[f'ank.{s}'] = Vector((sd * 0.1, 0.0, 0.085))        # cheville
    J[f'toe.{s}'] = Vector((sd * 0.1, -0.14, 0.04))       # bout du pied
BONES = [('hips', (0, 0, 0.5), (0, 0, 0.6), None),
         ('spine', (0, 0, 0.6), (0, 0, 0.75), 'hips'),
         ('chest', (0, 0, 0.75), (0, 0, 0.9), 'spine'),
         ('neck', (0, 0.008, 0.9), (0, 0.008, 1.0), 'chest'),
         ('head', (0, 0.008, 1.0), (0, 0, 1.46), 'neck')]
for sd, s in ((1, 'L'), (-1, 'R')):
    BONES += [(f'shoulder.{s}', (sd * 0.04, 0.006, 0.87), tuple(J[f'sho.{s}']), 'chest'),
              (f'upperarm.{s}', tuple(J[f'sho.{s}']), tuple(J[f'elb.{s}']), f'shoulder.{s}'),
              (f'forearm.{s}', tuple(J[f'elb.{s}']), tuple(J[f'wri.{s}']), f'upperarm.{s}'),
              (f'hand.{s}', tuple(J[f'wri.{s}']), tuple(J[f'han.{s}']), f'forearm.{s}'),
              (f'thigh.{s}', tuple(J[f'hip.{s}']), tuple(J[f'kne.{s}']), 'hips'),
              (f'shin.{s}', tuple(J[f'kne.{s}']), tuple(J[f'ank.{s}']), f'thigh.{s}'),
              (f'foot.{s}', tuple(J[f'ank.{s}']), tuple(J[f'toe.{s}']), f'shin.{s}')]
# l'épi : deux os (il rebondit) ; les rubans du bandeau : deux os chacun
CK0, CKD = head_point(2.75, 0.92, -0.01)
CK1 = CK0 + CKD * 0.07 + Vector((0, 0.03, 0.03))
CK2 = CK1 + Vector((0.0, -0.045, 0.045))
BONES += [('cowlick.1', tuple(CK0), tuple(CK1), 'head'), ('cowlick.2', tuple(CK1), tuple(CK2), 'cowlick.1')]
TAILS = {}
for sd, s in ((1, 'L'), (-1, 'R')):
    k0 = Vector((sd * 0.025, 0.285, HEAD_C.z + 0.105))
    k1 = k0 + Vector((sd * 0.035, 0.04, -0.075))
    k2 = k1 + Vector((sd * 0.02, 0.025, -0.075))
    TAILS[s] = (k0, k1, k2)
    BONES += [(f'ribbon.{s}.1', tuple(k0), tuple(k1), 'head'), (f'ribbon.{s}.2', tuple(k1), tuple(k2), f'ribbon.{s}.1')]
# v3 : les tenues spéciales du casier. Le bonnet de nuit (il part du sommet et retombe derrière, sur le côté droit),
# la cape (vampire, roi : 3 bandes de haut en bas, chacune en 3 morceaux) et la queue du dino : des chaînes d'os à
# ressort, comme l'épi (Godot les fait flotter et rebondir).
NC = [Vector(p) for p in ((0.0, 0.03, 1.5), (-0.07, 0.08, 1.67), (-0.25, 0.13, 1.68), (-0.42, 0.17, 1.48))]
BONES += [('nightcap.1', tuple(NC[0]), tuple(NC[1]), 'head'), ('nightcap.2', tuple(NC[1]), tuple(NC[2]), 'nightcap.1'),
          ('nightcap.3', tuple(NC[2]), tuple(NC[3]), 'nightcap.2')]
CAPE_A = 1.25                                     # la cape couvre le dos, de −72° à +72° autour du corps
CAPE_COLS = (('L', 0.8), ('C', 0.0), ('R', -0.8))


def cape_pt(a, v):
    """Un point de la cape : a = l'angle autour du corps (0 : au milieu du dos, + : vers sa gauche), v = 0 en haut, 1 en bas."""
    return Vector(((0.262 + 0.11 * v) * math.sin(a), 0.012 + (0.205 + 0.12 * v) * math.cos(a), 0.93 - 0.6 * v))


for c, a in CAPE_COLS:
    for k in range(3):
        BONES.append((f'cape.{c}.{k + 1}', tuple(cape_pt(a, k / 3)), tuple(cape_pt(a, (k + 1) / 3)), 'chest' if k == 0 else f'cape.{c}.{k}'))
TL = [Vector(p) for p in ((0, 0.15, 0.5), (0, 0.31, 0.41), (0, 0.45, 0.28), (0, 0.55, 0.13))]
BONES += [('tail.1', tuple(TL[0]), tuple(TL[1]), 'hips'), ('tail.2', tuple(TL[1]), tuple(TL[2]), 'tail.1'),
          ('tail.3', tuple(TL[2]), tuple(TL[3]), 'tail.2')]
ARM = armature('Coureur', BONES)

parts = []          # (objet, os) ; (objet, fonction de poids) pour les morceaux souples


def add(ob, bone):
    parts.append((ob, bone))
    return ob


def chain(*names):
    """La chaîne d'os (nom, tête, queue) pour des poids lisses."""
    d = {b[0]: b for b in BONES}
    return [(n, Vector(d[n][1]), Vector(d[n][2])) for n in names]


def mix(fa, fb, za, zb):
    """Fondu entre deux fonctions de poids selon la hauteur : fa sous za, fb au-dessus de zb."""
    def fn(co):
        u = min(1.0, max(0.0, (co.z - za) / (zb - za)))
        u = u * u * (3 - 2 * u)
        out = {}
        for k, w in fa(co).items():
            out[k] = out.get(k, 0.0) + w * (1 - u)
        for k, w in fb(co).items():
            out[k] = out.get(k, 0.0) + w * u
        return out
    return fn


def one(bone):
    return lambda co: {bone: 1.0}


TORSO = chain_weights(chain('hips', 'spine', 'chest'), 0.06)

# ---------- Jambes (des tuyaux souples : genou qui plie en douceur), baskets ----------
for sd, s in ((1, 'L'), (-1, 'R')):
    top = J[f'hip.{s}'] + Vector((0, 0, 0.03))
    add(tube(f'leg.{s}', [top, J[f'kne.{s}'], J[f'ank.{s}'] + Vector((0, 0, -0.01))], [0.062, 0.052, 0.045], M['Legs'], segs=18, step=0.012),
        chain_weights(chain(f'thigh.{s}', f'shin.{s}', f'foot.{s}'), 0.05))
    x = sd * 0.1
    shoe = blob(f'shoe.{s}', 0.072, 0.13, 0.058, 2.3, (x, -0.035, 0.062), M['Shoes'], bend=0.25)
    sole = blob(f'sole.{s}', 0.078, 0.137, 0.022, 3.2, (x, -0.035, 0.022), M['Sole'])
    tongue = blob(f'tongue.{s}', 0.045, 0.05, 0.03, 2.2, (x, -0.1, 0.1), M['Shoes'], rot=(0.5, 0, 0))
    add(join(f'shoes.{s}', [shoe, sole, tongue]), f'foot.{s}')

# ---------- Short ----------
add(blob('shorts', 0.215, 0.158, 0.105, 2.6, (0, 0.006, 0.505), M['Shorts']), 'hips')
for sd, s in ((1, 'L'), (-1, 'R')):
    add(blob(f'shortleg.{s}', 0.09, 0.09, 0.078, 2.4, (sd * 0.1, 0.004, 0.44), M['Shorts']),
        mix(one(f'thigh.{s}'), one('hips'), 0.46, 0.52))

# ---------- T-shirt (il suit le dos qui se plie), col, dossard, bande (tennis) ----------
torso = blob('shirt', 0.235, 0.168, 0.235, 2.5, (0, 0.012, 0.72), M['Shirt'], taper=-0.1, taper_y=-0.06)
add(torso, TORSO)
add(torus('collar', 0.072, 0.022, (0, 0.012, 0.935), M['Shirt'], scale=(1.15, 1.0, 1.0)), 'chest')
def bib_mesh():
    """Le dossard, épousant le dos arrondi (avant, le t-shirt passait à travers par endroits)."""
    ob = box('bib', (0.19, 0.012, 0.15), (0, 0, 0.75), M['Bib'], bevel=0.015)
    apply_transform(ob)
    for v in ob.data.vertices:
        u = (v.co.z - 0.72) / 0.235
        a, b = 0.235 * (1 - 0.1 * u), 0.168 * (1 - 0.06 * u)
        back = 0.012 + b * max(0.0, 1 - (abs(v.co.x) / a) ** 2.5) ** (1 / 2.5)   # le dos du t-shirt à cet endroit
        v.co.y += back + 0.012                                                     # 6 mm d'épaisseur, 6 mm devant le dos
    return ob


add(bib_mesh(), TORSO)


def band(name, z0, z1, scale, mat):
    """Une bande horizontale qui épouse le t-shirt (pour la tenue de tennis)."""
    ob = blob(name, 0.235 * scale, 0.168 * scale, 0.235 * scale, 2.5, (0, 0.012, 0.72), mat, taper=-0.1, taper_y=-0.06)
    apply_transform(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not (z0 <= f.calc_center_median().z <= z1)], context='FACES')
    bm.to_mesh(ob.data)
    bm.free()
    return ob


add(band('stripe', 0.79, 0.85, 1.012, M['Stripe']), TORSO)

# ---------- Bras (des tuyaux souples : coude qui plie en douceur), manches, mains, poignets ----------
for sd, s in ((1, 'L'), (-1, 'R')):
    sho, elb, wri = J[f'sho.{s}'], J[f'elb.{s}'], J[f'wri.{s}']
    start = sho + (sho - elb).normalized() * 0.03
    add(tube(f'arm.{s}', [start, elb, wri + (wri - elb).normalized() * 0.02], [0.047, 0.043, 0.037], M['Skin'], segs=16, step=0.01),
        chain_weights(chain(f'shoulder.{s}', f'upperarm.{s}', f'forearm.{s}', f'hand.{s}'), 0.045))
    s0 = Vector((sd * 0.165, 0.01, 0.905))
    s1 = sho + (elb - sho).normalized() * 0.085
    add(tube(f'sleeve.{s}', [s0, s1], [0.085, 0.074], M['Shirt'], segs=20, step=0.012),
        chain_weights(chain(f'shoulder.{s}', f'upperarm.{s}'), 0.03))
    hp = wri + Vector((sd * 0.006, -0.006, -0.05))
    hand = ball(f'fist.{s}', 0.064, tuple(hp), M['Hand'], scale=(0.85, 0.8, 1.05))
    thumb = ball(f'thumb.{s}', 0.026, tuple(hp + Vector((-sd * 0.026, -0.044, 0.02))), M['Hand'], scale=(1, 1, 1.3))
    add(join(f'hands.{s}', [hand, thumb]), f'hand.{s}')
    add(torus(f'acc_wrist.{s}', 0.05, 0.02, tuple(wri + Vector((0, 0.003, 0.02))), M['AccA'], rot=(0, -sd * 0.17, 0)), f'forearm.{s}')
    # v3 : les manches longues (pyjama, vampire, dino, roi) : un tuyau un peu plus gros par-dessus le bras
    add(tube(f'longsleeve.{s}', [start, elb, wri + (wri - elb).normalized() * 0.004], [0.059, 0.055, 0.05], M['Shirt'], segs=16, step=0.01),
        chain_weights(chain(f'shoulder.{s}', f'upperarm.{s}', f'forearm.{s}', f'hand.{s}'), 0.045))

# ---------- Cou, tête, oreilles, visage ----------
add(tube('neckskin', [(0, 0.008, 0.86), (0, 0.008, 1.04)], [0.057, 0.055], M['Skin'], segs=16, step=0.01),
    chain_weights(chain('chest', 'neck', 'head'), 0.03))
add(blob('skull', HA, HB, HC, 2.15, tuple(HEAD_C), M['Skin'], segs=40, rings=24), 'head')   # (pas « head » : c'est le nom de l'os)
for sd, s in ((1, 'L'), (-1, 'R')):
    p, d = head_point(sd * 1.62, -0.05, -0.02)
    ear = ball(f'ear.{s}', 0.062, tuple(p), M['Skin'], scale=(0.55, 0.85, 1.0), rot=(0, 0, -sd * 0.25))
    inner = ball(f'earin.{s}', 0.036, tuple(p + Vector((sd * 0.018, -0.012, 0))), M['Cheek'], scale=(0.4, 0.7, 0.85), rot=(0, 0, -sd * 0.25))
    add(join(f'ears.{s}', [ear, inner]), 'head')
nose_p, _ = head_point(0.0, -0.1, 0.012)
add(ball('nose', 0.036, tuple(nose_p), M['Skin'], scale=(1.0, 0.8, 0.85)), 'head')

eyes, eyes_x, brows, cheeks = [], [], [], []
for sd, s in ((1, 'L'), (-1, 'R')):
    az = sd * 0.56                                            # assez écartés : de trois quarts dos, on voit encore un œil
    p, d = head_point(az, 0.06, -0.012)
    rot = (0, 0, az)                                          # l'œil suit la courbe de la tête
    eyes.append(ball(f'eyew.{s}', 0.074, tuple(p), M['Eye'], scale=(0.78, 0.36, 1.12), rot=rot))
    pp, _ = head_point(az * 0.97, 0.045, 0.016)
    eyes.append(ball(f'pupil.{s}', 0.047, tuple(pp), M['Pupil'], scale=(0.8, 0.34, 1.12), rot=rot))
    hp, _ = head_point(az * 0.9, 0.1, 0.03)
    eyes.append(ball(f'shine.{s}', 0.015, tuple(hp), M['Shine'], scale=(1, 0.6, 1), rot=rot))
    hp2, _ = head_point(az * 1.05, 0.02, 0.028)
    eyes.append(ball(f'shine2.{s}', 0.008, tuple(hp2), M['Shine'], scale=(1, 0.6, 1), rot=rot))
    # grillé : des yeux en croix
    xc, _ = head_point(az, 0.06, 0.004)
    for k in (1, -1):
        a = Vector((math.cos(az) * 0.05, math.sin(az) * 0.05, 0))
        eyes_x.append(capsule(f'x{k}.{s}', tuple(xc - a - Vector((0, 0, 0.05 * k))), tuple(xc + a + Vector((0, 0, 0.05 * k))), 0.012, 0.012, M['Pupil']))
    b0, _ = head_point(az - sd * 0.16, 0.27, 0.01)
    b1, _ = head_point(az + sd * 0.16, 0.3, 0.01)
    brows.append(capsule(f'brow.{s}', tuple(b0), tuple(b1), 0.014, 0.012, M['Brow']))
    cp, _ = head_point(sd * 0.78, -0.16, -0.004)
    cheeks.append(ball(f'cheek.{s}', 0.05, tuple(cp), M['Cheek'], scale=(0.4, 0.9, 0.6), rot=(0, 0, sd * 0.78)))
add(join('eyes_open', eyes), 'head')
add(join('eyes_x', eyes_x), 'head')
add(join('brows', brows), 'head')
add(join('cheeks', cheeks), 'head')
mp, _ = head_point(0.0, -0.3, -0.006)
add(torus('mouth_smile', 0.045, 0.011, tuple(mp + Vector((0, 0, 0.03))), M['Mouth'], rot=(math.pi / 2, 0, 0), arc=math.pi * 0.7, arc0=math.pi * 1.15), 'head')
add(ball('mouth_o', 0.032, tuple(mp), M['Mouth'], scale=(0.9, 0.4, 1.1)), 'head')


# ---------- Cheveux : une calotte qui plonge sous la peau là où il n'y en a pas ----------
def hair_cap():
    ob = blob('hair', HA + 0.022, HB + 0.022, HC + 0.024, 2.15, (0, 0.006, HEAD_C.z + 0.012), M['Hair'], segs=48, rings=28)
    apply_transform(ob)
    for v in ob.data.vertices:
        rel = v.co - HEAD_C
        az = abs(math.atan2(rel.x, -rel.y))                   # 0 devant, π derrière
        u = min(1.0, max(0.0, (az - 0.35) / 2.3))
        u = u * u * (3 - 2 * u)
        line = 0.07 - 0.25 * u                                # la limite des cheveux : front, tempes, nuque
        k = min(1.0, max(0.0, (line - rel.z) / 0.03))
        if k > 0:
            v.co = HEAD_C + rel * (1.0 - 0.16 * k)            # sous la limite : la calotte rentre sous la peau
    return ob


hair = hair_cap()
tufts = []
for i, az in enumerate((-0.32, -0.08, 0.16, 0.38)):          # la frange : des mèches rondes
    p, d = head_point(az, 0.36 - 0.03 * (i % 2), 0.0)
    tufts.append(ball(f'fringe{i}', 0.07, tuple(p), M['Hair'], scale=(1.0, 0.55, 0.75), rot=(0.55, 0, az)))


def lock(name, az, el, w, t, l, out=0.012, tilt=0.0, curve=0.35, taper=0.72):
    """Une mèche en goutte posée sur la tête : large en haut (vers le sommet), pointue en bas.
    w, t, l : demi-largeur, demi-épaisseur, demi-longueur ; tilt : tourne la mèche sur la tête (rad)."""
    p, d = head_point(az, el, out)
    n = d.normalized()
    up = Vector((0, 0, 1))
    t_up = (up - n * up.dot(n)).normalized()
    t_up = Quaternion(n, tilt) @ t_up
    x = n.cross(t_up)
    R = Matrix((x, n, t_up)).transposed()                    # x = largeur, y = vers dehors, z = vers le sommet
    ob = blob(name, w, t, l, 2.0, (0, 0, 0), M['Hair'], segs=18, rings=12, taper=taper)
    for v in ob.data.vertices:                                # elle épouse la tête : les bouts rentrent un peu
        u = v.co.z / l
        v.co.y -= curve * u * u * t * 1.6
    ob.matrix_world = Matrix.Translation(p) @ R.to_4x4()
    apply_transform(ob)
    return ob


# la nuque : une rangée de mèches qui se chevauchent (de dos, c'est ce qu'on voit le plus)
for i, (az, el, k) in enumerate(((math.pi, -0.5, 1.0), (math.pi - 0.42, -0.47, 0.95), (math.pi + 0.42, -0.47, 0.95),
                                 (math.pi - 0.84, -0.38, 0.85), (math.pi + 0.84, -0.38, 0.85))):
    tilt = -(az - math.pi) * 0.35
    tufts.append(lock(f'nape{i}', az, el, 0.07 * k, 0.03, 0.105 * k, tilt=tilt))
# une 2e rangée plus haut, décalée : des mèches plus grosses qui donnent du volume
for i, (az, el) in enumerate(((math.pi - 0.21, -0.12), (math.pi + 0.21, -0.12), (math.pi - 0.68, -0.05), (math.pi + 0.68, -0.05))):
    tufts.append(lock(f'back{i}', az, el, 0.085, 0.032, 0.12, out=0.016, tilt=-(az - math.pi) * 0.3))
# les pattes au-dessus des oreilles
for sd in (1, -1):
    tufts.append(lock(f'side{sd}', sd * 1.25, -0.05, 0.05, 0.026, 0.085, out=0.008, tilt=sd * 0.25))
# l'épi : une mèche recourbée en crochet, en haut derrière (plus de corne)
add(tube('cowlick', [CK0, CK1, CK2], [0.034, 0.022, 0.007], M['Hair'], segs=12, step=0.008),     # à part : caché sous la casquette
    mix(one('head'), chain_weights(chain('cowlick.1', 'cowlick.2'), 0.02), CK0.z, CK0.z + 0.02))
add(join('hair', [hair] + tufts), 'head')

spikes = []                                                   # grillé : cheveux en pétard
for i in range(16):
    az = -math.pi + (i + 0.5) * 2 * math.pi / 16
    for el in (0.45, 0.95):
        p, d = head_point(az + (0.2 if el > 0.5 else 0), el, -0.03)
        spikes.append(cone(f'spike{i}_{el}', tuple(p), tuple(p + d * (0.16 if el > 0.5 else 0.13)), 0.05, 0.0, M['Hair'], segs=8))
add(join('hair_spiky', [blob('hair_base', HA + 0.012, HB + 0.012, HC + 0.014, 2.15, (0, 0.006, HEAD_C.z + 0.02), M['Hair'])] + spikes), 'head')

# ---------- Accessoires ----------
def dome(name, a, b, c, z, mat):
    ob = blob(name, a, b, c, 2.2, (0, 0.01, z), mat, segs=40, rings=24)
    apply_transform(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < z - 1e-4], context='FACES')
    bm.to_mesh(ob.data)
    bm.free()
    return ob


CAP_Z = HEAD_C.z + 0.11                                                              # le bord : au-dessus des sourcils
cap_dome = dome('capdome', HA + 0.035, HB + 0.035, 0.25, CAP_Z, M['AccA'])           # assez grande pour couvrir les cheveux
cap_rim = torus('caprim', HA + 0.035, 0.02, (0, 0.01, CAP_Z), M['AccA'], scale=(1.0, (HB + 0.035) / (HA + 0.035), 1.0))
visor = blob('visor', 0.15, 0.105, 0.02, 3.0, (0, -(HB + 0.1), CAP_Z + 0.01), M['AccB'], rot=(-0.14, 0, 0))   # relevée : on voit les yeux
button = ball('capbtn', 0.03, (0, 0.01, CAP_Z + 0.245), M['AccB'], scale=(1, 1, 0.6))
add(join('acc_cap', [cap_dome, cap_rim, visor, button]), 'head')

band_ring = torus('bandring', HA + 0.022, 0.032, (0, 0.006, HEAD_C.z + 0.1), M['AccA'], scale=(1.0, (HB + 0.022) / (HA + 0.022), 1.0), rot=(-0.12, 0, 0))
ribbons = [tube(f'ribbon{s}', list(TAILS[s]), [0.026, 0.023, 0.018], M['AccA'], segs=10, step=0.01) for s in ('L', 'R')]
RIB = {s: chain_weights(chain(f'ribbon.{s}.1', f'ribbon.{s}.2'), 0.025) for s in ('L', 'R')}


def band_weights(co):                       # l'anneau suit la tête ; les rubans, eux, flottent (os à ressort)
    if co.y > 0.27 and co.z < HEAD_C.z + 0.115:
        return RIB['L' if co.x > 0 else 'R'](co)
    return {'head': 1.0}


add(join('acc_band', [band_ring] + ribbons), band_weights)


# ---------- v3 : les accessoires des 5 tenues spéciales du casier (mêmes idées que la version web) ----------
def shell(name, rows, mat_out, mat_in=None, gap=0.007, center=(0, 0, 0)):
    """Une feuille (cape, col) à partir d'une grille de points rows[j][i]. Dehors (tourné à l'opposé de center) :
    mat_out ; dedans : mat_in, une 2e surface juste derrière (vers center), tournée vers l'intérieur. Le rendu cache
    l'envers des faces : chaque côté a sa couleur, et le contour noir reste derrière."""
    center = Vector(center)
    bm = bmesh.new()
    nv, nu = len(rows), len(rows[0])
    outer = [[bm.verts.new(tuple(p)) for p in row] for row in rows]
    for j in range(nv - 1):
        for i in range(nu - 1):
            bm.faces.new((outer[j][i], outer[j + 1][i], outer[j + 1][i + 1], outer[j][i + 1]))
    bm.normal_update()
    flip = [f for f in bm.faces if f.normal.dot(f.calc_center_median() - center) < 0]
    bmesh.ops.reverse_faces(bm, faces=flip)
    bm.normal_update()
    if mat_in is not None:
        inner = [[bm.verts.new(tuple(v.co - v.normal * gap)) for v in row] for row in outer]
        for j in range(nv - 1):
            for i in range(nu - 1):
                f = bm.faces.new((inner[j][i], inner[j][i + 1], inner[j + 1][i + 1], inner[j + 1][i]))
                f.material_index = 1
        bm.normal_update()
        inner_faces = [f for f in bm.faces if f.material_index == 1]
        bmesh.ops.reverse_faces(bm, faces=[f for f in inner_faces if f.normal.dot(f.calc_center_median() - center) > 0])
    return _mesh(name, bm, [mat_out] + ([mat_in] if mat_in is not None else []))


def _mesh(name, bm, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# Le chapeau de paille (tenue « paille ») : grand bord, calotte, ruban rouge
STRAW_Z = HEAD_C.z + 0.13
brim = blob('brim', 0.47, 0.45, 0.018, 2.2, (0, 0.01, STRAW_Z), M['AccA'], segs=48, rings=12)
straw_top = dome('strawtop', 0.29, 0.275, 0.22, STRAW_Z, M['AccA'])
straw_band = torus('strawband', 0.292, 0.026, (0, 0.01, STRAW_Z + 0.04), M['Ribbon'], scale=(1.0, 0.275 / 0.29, 0.75), segs=40)
add(join('acc_straw', [brim, straw_top, straw_band]), 'head')

# Le bonnet de nuit (tenue « pyjama ») : il couvre le haut de la tête, retombe sur le côté, pompon blanc au bout
night_dome = dome('nightdome', HA + 0.03, HB + 0.03, 0.3, HEAD_C.z + 0.1, M['AccA'])
night_rim = torus('nightrim', HA + 0.034, 0.034, (0, 0.006, HEAD_C.z + 0.1), M['White'], scale=(1.0, (HB + 0.034) / (HA + 0.034), 1.0), segs=40)
NIGHT_W = mix(one('head'), chain_weights(chain('nightcap.1', 'nightcap.2', 'nightcap.3'), 0.035), 1.5, 1.56)
add(join('acc_night', [night_dome, night_rim]), 'head')
def spline(pts, n=6):
    """Une courbe douce (Catmull-Rom) qui passe par les points : pas de pli brusque dans un tuyau qui se plie."""
    P = [pts[0] * 2 - pts[1]] + list(pts) + [pts[-1] * 2 - pts[-2]]
    out = []
    for k in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[k - 1], P[k], P[k + 1], P[k + 2]
        for i in range(n):
            t = i / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    out.append(pts[-1])
    return out


NC_CURVE = spline(NC)
add(tube('nightcone', NC_CURVE, [0.028 + (0.16 - 0.028) * (1 - u) ** 1.4 for u in (i / (len(NC_CURVE) - 1) for i in range(len(NC_CURVE)))],
         M['AccA'], segs=16, step=0.01), NIGHT_W)
add(ball('pompom', 0.062, tuple(NC[3] + (NC[3] - NC[2]).normalized() * 0.03), M['White']), 'nightcap.3')

# La couronne (tenue « roi ») : un anneau doré à 5 pointes, une pierre rouge devant, une perle au bout des pointes
def crown_mesh():
    bm = bmesh.new()
    n, z0, rx, ry = 60, HEAD_C.z + 0.2, 0.205, 0.195
    def tip_h(t):                              # 5 pointes (une devant) : une dent de scie arrondie
        u = (t / (2 * math.pi) * 5 + 0.5) % 1.0
        return 0.075 + 0.1 * (1.0 - abs(u - 0.5) * 2) ** 1.6
    bot, top = [], []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y = rx * math.sin(t), -ry * math.cos(t) + 0.01       # t = 0 : devant (−y)
        bot.append(bm.verts.new((x, y, z0)))
        top.append(bm.verts.new((x * 1.06, (y - 0.01) * 1.06 + 0.01, z0 + tip_h(t))))
    for i in range(n):
        bm.faces.new((bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.014)
    ob = _mesh('crown', bm, [M['Gold']])
    tips = []
    for k in range(5):
        t = 2 * math.pi * k / 5
        tips.append(ball(f'pearl{k}', 0.02, (rx * 1.06 * math.sin(t), -ry * 1.06 * math.cos(t) + 0.01, z0 + 0.175 + 0.012), M['Gold']))
    gem = ball('gem', 0.032, (0, -ry * 1.03 + 0.01 - 0.008, z0 + 0.06), M['Gem'], scale=(1, 0.6, 1.1))
    return join('acc_crown', [ob, gem] + tips)


add(crown_mesh(), 'head')

# La cape (tenues « vampire » et « roi ») : noire et rouge dedans pour le vampire, violette et blanche pour le roi.
# Elle pend des épaules dans le dos ; ses 3 bandes (gauche, milieu, droite) ont chacune 3 os : elle ondule.
CAPE_NU, CAPE_NV = 25, 16
cape_rows = [[cape_pt(-CAPE_A + 2 * CAPE_A * i / (CAPE_NU - 1), j / (CAPE_NV - 1)) for i in range(CAPE_NU)] for j in range(CAPE_NV)]
cape = shell('acc_cape', cape_rows, M['Cape'], M['CapeIn'], gap=0.008, center=(0, 0, 0.62))


def cape_weights(co):
    v = min(1.0, max(0.0, (0.93 - co.z) / 0.6))
    a = math.atan2(co.x / (0.262 + 0.11 * v), (co.y - 0.012) / (0.205 + 0.12 * v))
    cols = {}                                          # entre deux bandes : un fondu
    for (c0, a0), (c1, a1) in zip(CAPE_COLS[:-1], CAPE_COLS[1:]):
        if a1 <= a <= a0:
            u = (a0 - a) / (a0 - a1)
            u = u * u * (3 - 2 * u)
            cols = {c0: 1 - u, c1: u}
    if not cols:
        cols = {'L': 1.0} if a > 0 else {'R': 1.0}
    out = {}
    if v < 0.05:                                       # le haut est cousu aux épaules
        out['chest'] = 1.0 - v / 0.05
    for c, wc in cols.items():
        rows = chain_weights(chain(f'cape.{c}.1', f'cape.{c}.2', f'cape.{c}.3'), 0.05)(cape_pt(dict(CAPE_COLS)[c], v))
        for b, wb in rows.items():
            out[b] = out.get(b, 0.0) + wc * wb * (min(1.0, v / 0.05))
    return out


add(cape, cape_weights)

# Le col du vampire : une collerette rouge dressée derrière le cou, évasée, pointue sur les côtés (elle ne cache pas
# la tête : vue de dos, la tête dépasse bien au-dessus)
collar_rows = []
for j in range(7):
    v = j / 6
    row = []
    for i in range(23):
        a = -1.5 + 3.0 * i / 22
        tip = 0.09 * (abs(a) / 1.5) ** 2.5 * v
        r = 0.2 + 0.16 * v
        row.append(Vector((r * 1.12 * math.sin(a), 0.03 + r * math.cos(a), 0.9 + 0.12 * v + tip)))
    collar_rows.append(row)
add(shell('acc_collar', collar_rows, M['CapeIn'], M['CapeIn'], gap=0.008, center=(0, 0.03, 0.95)), 'chest')

# L'hermine du roi : un col de fourrure blanche à points noirs, sur les épaules
ermine = torus('erminering', 0.205, 0.05, (0, 0.025, 0.925), M['White'], scale=(1.18, 1.0, 0.75), segs=40, ring_segs=12)
dots = []
for k in range(9):
    t = -2.2 + 4.4 * k / 8
    p = Vector((0.205 * 1.18 * math.sin(t), 0.025 - 0.205 * math.cos(t), 0.925))
    p += Vector((math.sin(t), -math.cos(t), 0)) * 0.05 + Vector((0, 0, 0.012 * (k % 2)))
    dots.append(ball(f'ermdot{k}', 0.014, tuple(p), M['Dot'], scale=(1, 1, 1.6)))
add(join('acc_ermine', [ermine] + dots), 'chest')

# La capuche du dino : une coque autour de la tête, ouverte sur le visage, avec 3 épines orange sur le dessus
def hood_mesh():
    ob = blob('hoodshell', HA + 0.05, HB + 0.05, HC + 0.05, 2.15, (0, 0.012, HEAD_C.z + 0.012), M['Shirt'], segs=48, rings=28)
    apply_transform(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    cut = []
    for f in bm.faces:
        rel = f.calc_center_median() - HEAD_C
        az = abs(math.atan2(rel.x, -rel.y))           # 0 devant
        el = math.atan2(rel.z, math.hypot(rel.x, rel.y))
        if az < 1.08 and -0.62 < el < 0.42:            # le visage reste découvert (yeux, sourcils, joues, bouche)
            cut.append(f)
    bmesh.ops.delete(bm, geom=cut, context='FACES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.022)
    bpy.data.objects.remove(ob, do_unlink=True)        # la forme de départ ne sert plus
    shell_ob = _mesh('hood', bm, [M['Shirt']])
    spikes = []
    for i, el in enumerate((1.3, 0.92, 0.52, 0.12)):             # du front à la nuque, de plus en plus petites
        p, d = head_point(math.pi, el, 0.045)
        h = 0.16 - 0.025 * i
        spikes.append(cone(f'hoodspike{i}', tuple(p - d * 0.03), tuple(p + d * h), 0.075 - 0.008 * i, 0.0, M['Spike'], segs=12))
    return join('acc_hood', [shell_ob] + spikes)


add(hood_mesh(), 'head')

# Les épines du dos (dino) : 4 épines orange le long de la colonne
bspikes = []
for i, z in enumerate((0.86, 0.76, 0.66, 0.56)):
    y = 0.012 + 0.168 * (1.0 - 0.1 * (z - 0.72) / 0.235) + 0.005
    bspikes.append(cone(f'backspike{i}', (0, y - 0.03, z), (0, y + 0.085, z + 0.03), 0.048, 0.0, M['Spike'], segs=12))
add(join('acc_spikes', bspikes), TORSO)

# La queue du dino : un tuyau qui s'affine, avec 2 épines ; 3 os : elle balance et rebondit
TAIL_W = mix(chain_weights(chain('tail.1', 'tail.2', 'tail.3'), 0.04), one('hips'), 0.47, 0.5)
tail_spikes = []
for i, u in enumerate((0.35, 0.62)):
    k = int(u * 3)
    p = TL[k].lerp(TL[k + 1], u * 3 - k)
    d = (TL[k + 1] - TL[k]).normalized()
    up = Vector((0, 0, 1)) - d * d.z
    tail_spikes.append(cone(f'tailspike{i}', tuple(p + up.normalized() * 0.02), tuple(p + up.normalized() * (0.1 - 0.02 * i)), 0.04, 0.0, M['Spike'], segs=10))
add(join('acc_tail', [tube('tailtube', TL, [0.085, 0.066, 0.042, 0.014], M['Shirt'], segs=16, step=0.01)] + tail_spikes),
    lambda co: TAIL_W(co))

# ---------- Tout attacher au squelette ----------
for ob, bone in parts:
    if callable(bone):
        bind_weights(ob, ARM, bone)
    else:
        bind(ob, ARM, bone)

# ---------- Animations (v2 : souples) ----------
# Chaque partie suit la précédente avec un peu de retard (hanches → poitrine → épaules → coudes → mains ; la tête
# rebondit en retard) : c'est ce décalage qui rend le mouvement mou. Godot ajoute par-dessus la physique « ressort ».
# Axes (repère du squelette au repos) : X = de côté (+ : la jambe ou le bras part en arrière ; avant-bras − : le coude
# plie), Y = vers l'arrière (bras : écarté du corps), Z = vers le haut (torsion).
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def pose(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    return out


def side(s, d):
    return {k.replace('#', s): v for k, v in d.items()}


def arm(s, swing, elbow, hand=0.0, out=0.14, shrug=0.0):
    sd = 1 if s == 'L' else -1
    return side(s, {'shoulder.#': [(Y, -sd * shrug)], 'upperarm.#': [(Y, -sd * out), (X, swing)],
                    'forearm.#': [(X, elbow)], 'hand.#': [(X, hand)]})


def leg(s, thigh, shin, foot=0.0):
    return side(s, {'thigh.#': [(X, thigh)], 'shin.#': [(X, shin)], 'foot.#': [(X, foot)]})


def soft(x):                     # 0 → 1, arrondi
    return max(0.0, x) ** 1.5


# Course : 16 images (0,67 s à 24 i/s ; Godot accélère selon la vitesse)
act = new_action(ARM, 'run')
for f in range(1, 18):           # une clé par image : la boucle est parfaitement lisse (pas d'à-coup au raccord)
    ph = (f - 1) / 16 * 2 * math.pi
    c = math.cos(ph)
    p = {}
    for s, o in (('L', 0.0), ('R', math.pi)):
        q = ph + o
        knee = 0.22 + 1.1 * soft(-math.sin(q - 0.35))                 # le genou plie fort quand la jambe revient
        p = pose(p, leg(s, -0.68 * math.cos(q), knee, -0.25 * math.sin(q + 0.4)))
        sw = 0.85 * math.cos(q - 0.3)                                  # le bras opposé à la jambe, un peu en retard
        el = -(0.55 + 0.45 * math.cos(q - 0.95))                       # l'avant-bras suit, encore plus en retard (bras longs, mous)
        p = pose(p, arm(s, sw, el, 0.55 * math.cos(q - 1.7), 0.24 + 0.08 * math.sin(q), 0.1 * math.cos(q - 0.5)))
    bob = math.cos(2 * ph)
    p = pose(p, {'hips': [(Z, 0.13 * c)], 'spine': [(X, 0.1), (Z, -0.1 * c)], 'chest': [(X, 0.08), (Z, -0.12 * math.cos(ph - 0.3))],
                 'neck': [(X, -0.06 + 0.05 * math.cos(2 * ph - 1.0))], 'head': [(X, -0.06 + 0.08 * math.cos(2 * ph - 1.6)), (Z, 0.06 * math.cos(ph - 0.8))]})
    key_pose(ARM, f, p, {'hips': (0, 0, -0.022 - 0.03 * bob)})
finish_action(ARM, act)

# Au repos : il respire, ses bras pendent et se balancent un peu, il change d'appui (2 s)
act = new_action(ARM, 'idle')
for f in range(1, 50):
    k = (f - 1) / 48 * 2 * math.pi
    b = math.sin(k)
    p = pose(arm('L', 0.06 * math.sin(k - 0.6), -0.22 - 0.05 * b, 0.12 * math.sin(k - 1.2), 0.12 + 0.02 * b, 0.03 * b),
             arm('R', -0.06 * math.sin(k - 0.6), -0.22 - 0.05 * b, 0.12 * math.sin(k - 1.4), 0.12 + 0.02 * b, 0.03 * b),
             leg('L', -0.03 * b, 0.06 + 0.04 * b), leg('R', 0.03 * b, 0.06 - 0.04 * b),
             {'hips': [(Y, 0.025 * b)], 'spine': [(X, 0.02 * b), (Y, -0.02 * b)], 'chest': [(X, 0.03 * math.sin(k - 0.4))],
              'neck': [(Y, 0.03 * math.sin(k - 0.8))], 'head': [(X, 0.04 * math.sin(k - 1.1)), (Y, 0.04 * math.cos(k))]})
    key_pose(ARM, f, p, {'hips': (0.008 * b, 0, -0.006 - 0.006 * math.sin(2 * k))})
finish_action(ARM, act)

# Figé (« statue ») : les bras levés en V, comme dans la version web, saisi en plein pas (un pied décollé). La physique
# fait trembler les bras à l'arrivée dans la pose, puis plus rien ne bouge : le soleil regarde.
# (En V et pas « en cactus » : vus de derrière et d'en haut, des avant-bras dressés disparaissent derrière la grosse tête.)
act = new_action(ARM, 'freeze')
FREEZE = pose(arm('L', 0.0, -0.28, 0.25, 1.65, 0.2), arm('R', 0.0, -0.28, 0.25, 1.65, 0.2),       # les bras en V
              leg('L', 0.05, 0.08), leg('R', -0.55, 1.0, 0.3),
              {'spine': [(X, 0.12), (Y, -0.05)], 'chest': [(X, 0.07)], 'neck': [(X, -0.03)], 'head': [(Y, 0.12), (X, -0.05)]})
for f in (1, 25):
    key_pose(ARM, f, FREEZE, {'hips': (0.02, 0, 0.0)})
finish_action(ARM, act)

# Grillé (ou « OUPS ! ») : sonné, tout mou, il tangue, la tête roule, les bras ballants (1,33 s)
act = new_action(ARM, 'caught')
for f in range(1, 34):
    k = (f - 1) / 32 * 2 * math.pi
    s1, c1 = math.sin(k), math.cos(k)
    p = pose(arm('L', 0.15 * s1, -0.3 - 0.15 * c1, 0.4, 0.42 + 0.14 * s1, -0.08), arm('R', -0.15 * s1, -0.3 + 0.15 * c1, 0.4, 0.42 - 0.14 * s1, -0.08),
             leg('L', -0.3, 0.6 + 0.1 * s1), leg('R', -0.3, 0.6 - 0.1 * s1),
             {'spine': [(Y, 0.14 * s1), (X, 0.06)], 'chest': [(Y, 0.1 * math.sin(k - 0.6)), (X, 0.04)],
              'neck': [(Y, -0.16 * math.sin(k - 1.0))], 'head': [(Y, -0.24 * math.sin(k - 1.5)), (X, 0.1 + 0.06 * c1)]})
    key_pose(ARM, f, p, {'hips': (0.025 * s1, 0, -0.07)})
finish_action(ARM, act)

# Gagné : il saute de joie, les bras levés en grand V à chaque saut (on les voit bien de chaque côté de la tête),
# puis ils retombent mollement à la réception (0,83 s). Tête à peine levée : la physique la fait rebondir.
act = new_action(ARM, 'win')
WIN = [(1, 0.0, 0.0), (5, 0.16, 0.75), (9, 0.3, 1.0), (13, 0.24, 0.9), (17, 0.06, 0.35), (21, 0.0, 0.0)]
for f, hz, w in WIN:
    tuck = max(0.0, hz / 0.3)
    crouch = 1.0 - min(1.0, hz / 0.06)                    # au sol : genoux pliés pour sauter
    up = 0.55 + 1.05 * w                                  # les bras : écartés en bas → grand V en haut
    p = pose(arm('L', -0.1, -0.5 + 0.2 * w, 0.25, up, 0.12 + 0.18 * w), arm('R', -0.1, -0.5 + 0.2 * w, 0.25, up, 0.12 + 0.18 * w),
             leg('L', -0.55 * tuck - 0.5 * crouch, 1.1 * tuck + 1.0 * crouch, 0.3 * tuck - 0.5 * crouch),
             leg('R', -0.4 * tuck - 0.5 * crouch, 0.9 * tuck + 1.0 * crouch, 0.3 * tuck - 0.5 * crouch),
             {'spine': [(X, 0.08 * crouch)], 'chest': [(X, -0.03 * w)], 'neck': [(X, -0.02)], 'head': [(X, -0.06 * w)]})
    key_pose(ARM, f, p, {'hips': (0, 0, hz - 0.05 * crouch)})     # accroupi : les pieds restent au sol
finish_action(ARM, act)

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
export_glb(os.path.abspath(OUT))
print('OK', OUT, len(parts), 'morceaux')
