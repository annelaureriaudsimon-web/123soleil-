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
    'Frame': material('Frame', '#17171F', 0.12),              # v3 : les montures des lunettes (premier de la classe)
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
    # v3 : les tenues de « niais » à « sigma »
    'Sleeve': material('Sleeve', '#EF476F', 0.72),      # les manches longues (de la couleur du haut, ou du blouson)
    'Jacket': material('Jacket', '#1C1C22', 0.5),       # blouson, doudoune, veste de costume
    'Chrome': material('Chrome', '#C9CED6', 0.3),       # fermetures éclair, chaîne de portefeuille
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
SLEEVE_END = 0.6                                  # v3 : le bas des manches trop courtes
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
    add(tube(f'longsleeve.{s}', [start, elb, wri + (wri - elb).normalized() * 0.004], [0.059, 0.055, 0.05], M['Sleeve'], segs=16, step=0.01),
        chain_weights(chain(f'shoulder.{s}', f'upperarm.{s}', f'forearm.{s}', f'hand.{s}'), 0.045))
    cut = elb + (wri - elb) * ((elb.z - SLEEVE_END) / (elb.z - wri.z))      # v3 : trop courtes (on voit le poignet)
    add(tube(f'longsleeve_short.{s}', [start, elb, cut], [0.059, 0.055, 0.0525], M['Sleeve'], segs=16, step=0.01),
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


# ---------- v3 : l'expression des tenues (de « niais » à « sigma ») ----------
def face_point_z(z, out):
    """Le point du visage (az = 0) à la hauteur z."""
    lo, hi = -1.2, 0.6
    for _ in range(40):
        mid = (lo + hi) / 2
        if head_point(0.0, mid, out)[0].z < z:
            lo = mid
        else:
            hi = mid
    return head_point(0.0, (lo + hi) / 2, out)[0]


# les dents de lapin (l'air niais) : deux dents sous le milieu du sourire, un peu en avant
tc = face_point_z(mp.z + 0.03 - 0.045 - 0.008, 0.004)
add(join('teeth', [blob(f'tooth.{s}', 0.0093, 0.005, 0.011, 4.0, tuple(tc + Vector((sd * 0.0102, 0, 0))), M['White'], segs=12, rings=8)
                   for sd, s in ((1, 'L'), (-1, 'R'))]), 'head')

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


def lock(name, az, el, w, t, l, out=0.012, tilt=0.0, curve=0.35, taper=0.72, segs=18, rings=12):
    """Une mèche en goutte posée sur la tête : large en haut (vers le sommet), pointue en bas.
    w, t, l : demi-largeur, demi-épaisseur, demi-longueur ; tilt : tourne la mèche sur la tête (rad)."""
    p, d = head_point(az, el, out)
    n = d.normalized()
    up = Vector((0, 0, 1))
    t_up = (up - n * up.dot(n)).normalized()
    t_up = Quaternion(n, tilt) @ t_up
    x = n.cross(t_up)
    R = Matrix((x, n, t_up)).transposed()                    # x = largeur, y = vers dehors, z = vers le sommet
    ob = blob(name, w, t, l, 2.0, (0, 0, 0), M['Hair'], segs=segs, rings=rings, taper=taper)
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
cap = join('acc_cap', [cap_dome, cap_rim, visor, button])
add(cap, 'head')
CAP_YAW = {'acc_cap_back': 2.6, 'acc_cap_side': 1.35}         # v3 : la casquette tournée (survêt', streetwear)
for name, a in CAP_YAW.items():
    me = cap.data.copy()
    me.transform(Matrix.Translation(HEAD_C) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation(-HEAD_C))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    add(ob, 'head')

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

# ---------- v3 : les 8 tenues du casier, de « niais » (0 ★) à « sigma » (200 ★) ----------
# Plus la tenue coûte d'étoiles, plus il a l'air « sigma » : le nez romain et la fossette du menton grandissent (la
# mâchoire carrée, elle, est une déformation du crâne faite dans js/render/chars3d.js). Les premières tenues sont « bof »
# (chaussettes-sandales, premier de la classe, survêt' trop petit), les suivantes de vraies tenues stylées.
def _tF(x, y, z):
    """La forme du t-shirt (1 sur sa surface) : la même que blob('shirt', …), évasée vers le bas."""
    u = (z - 0.72) / 0.235
    return abs(x / (0.235 * (1 - 0.1 * u))) ** 2.5 + abs((y - 0.012) / (0.168 * (1 - 0.06 * u))) ** 2.5 + abs(u) ** 2.5


def torso_n(p):
    e = 1e-4
    return Vector((_tF(p.x + e, p.y, p.z) - _tF(p.x - e, p.y, p.z), _tF(p.x, p.y + e, p.z) - _tF(p.x, p.y - e, p.z),
                   _tF(p.x, p.y, p.z + e) - _tF(p.x, p.y, p.z - e))).normalized()


def torso_pt(phi, z, out=0.0):
    """Un point sur le t-shirt : phi = l'angle autour du corps (0 devant, + vers sa gauche), à la hauteur z ; poussé de
    out vers l'extérieur (le long de la normale)."""
    u = (z - 0.72) / 0.235
    s = max(0.0, 1.0 - abs(u) ** 2.5) ** 0.4
    ax, by = max(1e-5, 0.235 * (1 - 0.1 * u) * s), max(1e-5, 0.168 * (1 - 0.06 * u) * s)
    sx, cy = math.sin(phi), math.cos(phi)
    rho = (abs(sx / ax) ** 2.5 + abs(cy / by) ** 2.5) ** -0.4
    p = Vector((rho * sx, 0.012 - rho * cy, z))
    return p + torso_n(p) * out if out else p


LOD = float(os.environ.get('RUNNER_LOD', '1'))           # 0,6 pour la version web : moins de facettes


def torso_band(name, z0, z1, out, mat, nu=56):
    """Une bande fermée qui fait le tour du t-shirt, de z0 à z1 (ceinture, sangle)."""
    rows = [[torso_pt(2 * math.pi * i / (nu - 1), z0 + (z1 - z0) * j / 2, out) for i in range(nu)] for j in range(3)]
    return shell(name, rows, mat, None, center=(0, 0.012, (z0 + z1) / 2))


def grid(fn, nv, nu):
    nv, nu = max(3, int(round(nv * LOD))), max(5, int(round(nu * LOD)))
    return [[fn(j / (nv - 1), i / (nu - 1)) for i in range(nu)] for j in range(nv)]


def place(ob, center, normal, up=Vector((0, 0, 1))):
    """Pose un objet fait autour de l'origine (son devant vers −y) contre une surface de normale normal, en center."""
    yv = -normal.normalized()
    zv = (up - yv * up.dot(yv)).normalized()
    ob.matrix_world = Matrix.Translation(center) @ Matrix((yv.cross(zv), yv, zv)).transposed().to_4x4()
    apply_transform(ob)
    return ob


def ring_at(name, R, r, center, normal, mat, along=None, sx=1.0, segs=24, ring_segs=8):
    """Un anneau (monture de lunettes, maillon de chaîne) de rayon R autour de center, tourné vers normal ;
    along : la direction de sa longueur (sx : allongé de ce côté)."""
    ob = torus(name, R, r, (0, 0, 0), mat, scale=(sx, 1, 1), segs=segs, ring_segs=ring_segs)
    zv = normal.normalized()
    xv = along if along is not None else (Vector((1, 0, 0)) if abs(zv.x) < 0.9 else Vector((0, 1, 0)))
    xv = (xv - zv * xv.dot(zv)).normalized()
    ob.matrix_world = Matrix.Translation(center) @ Matrix((xv, zv.cross(xv), zv)).transposed().to_4x4()
    apply_transform(ob)
    return ob


def both(name, make, weights):
    """Le même morceau des deux côtés, réuni en un seul : make(sd, s) → objet ; weights(s) → la fonction de poids."""
    obs = [make(sd, s) for sd, s in ((1, 'L'), (-1, 'R'))]
    W = {s: weights(s) for s in ('L', 'R')}
    return add(join(name, obs), lambda co: W['L' if co.x > 0 else 'R'](co))


def leg_w(s):
    return chain_weights(chain(f'thigh.{s}', f'shin.{s}', f'foot.{s}'), 0.05)


def arm_w(s):
    return chain_weights(chain(f'shoulder.{s}', f'upperarm.{s}', f'forearm.{s}', f'hand.{s}'), 0.045)


def ankle_w(s):
    return chain_weights(chain(f'shin.{s}', f'foot.{s}'), 0.03)


def resample(path, radii, step):
    """Des points tous les step mètres le long d'une ligne : (centre, rayon, tangente)."""
    pts = [Vector(p) for p in path]
    cum = [0.0]
    for i in range(len(pts) - 1):
        cum.append(cum[-1] + (pts[i + 1] - pts[i]).length)
    n = max(2, int(math.ceil(cum[-1] / step)))
    out = []
    for k in range(n + 1):
        s = cum[-1] * k / n
        i = next((j for j in range(len(pts) - 1) if s <= cum[j + 1] + 1e-9), len(pts) - 2)
        u = (s - cum[i]) / max(1e-9, cum[i + 1] - cum[i])
        out.append((pts[i].lerp(pts[i + 1], u), radii[i] + (radii[i + 1] - radii[i]) * u, (pts[i + 1] - pts[i]).normalized()))
    return out


def link_chain(name, pts, R, r, mat, sx=1.4, closed=False):
    """Une chaîne : des maillons le long de la ligne pts, un sur deux tourné d'un quart de tour."""
    links = []
    n = len(pts) - (0 if closed else 1)
    for k in range(len(pts)):
        if not closed and k == len(pts) - 1:
            break
        a, b = pts[k], pts[(k + 1) % len(pts)]
        c, t = (a + b) / 2, (b - a).normalized()
        side = t.cross(Vector((0, 0, 1)))
        if side.length < 1e-3:
            side = t.cross(Vector((0, 1, 0)))
        nrm = side.normalized() if k % 2 else t.cross(side).normalized()
        links.append(ring_at(f'{name}{k}', R, r, c, nrm, mat, along=t, sx=sx, segs=10, ring_segs=4))
    return links


def even(pts, step, closed=False):
    """Des points régulièrement espacés le long d'une courbe."""
    P = list(pts) + ([pts[0]] if closed else [])
    return [c for c, _, _ in resample(P, [0.0] * len(P), step)][:-1 if closed else None]


# --- Le visage « sigma » ---
# le nez romain : une arête haute qui part d'entre les yeux, une bosse, le bout qui tombe ; il remplace le nez rond
bridge = spline([head_point(0.0, 0.17, -0.014)[0], head_point(0.0, 0.07, 0.022)[0], head_point(0.0, -0.02, 0.046)[0],
                 head_point(0.0, -0.1, 0.056)[0], head_point(0.0, -0.15, 0.04)[0]], 4)
add(join('nose_roman', [tube('noseridge', bridge, [0.016 + 0.012 * math.sin(math.pi * min(1.0, i / (len(bridge) - 1) * 1.15)) for i in range(len(bridge))],
                             M['Skin'], segs=12, step=0.01),
                        ball('nosetip', 0.024, tuple(head_point(0.0, -0.14, 0.036)[0]), M['Skin'], scale=(1.1, 1.0, 0.95), segs=14, rings=8),
                        ball('nostrilL', 0.016, tuple(head_point(0.075, -0.15, 0.006)[0]), M['Skin'], scale=(1, 0.8, 0.75), segs=14, rings=8),
                        ball('nostrilR', 0.016, tuple(head_point(-0.075, -0.15, 0.006)[0]), M['Skin'], scale=(1, 0.8, 0.75), segs=14, rings=8)]), 'head')
# la fossette du menton : un petit trait vertical
c0, c1 = head_point(0.0, -0.6, 0.002)[0], head_point(0.0, -0.86, 0.002)[0]
add(capsule('chin_cleft', tuple(c0), tuple(c1), 0.0042, 0.0042, M['Brow']), 'head')

# --- Les cheveux plaqués en arrière (le Boss) : le front dégagé, du volume sur le dessus, des traces de peigne ---
def slick_cap():
    ob = blob('hair_slick', HA + 0.026, HB + 0.026, HC + 0.03, 2.15, (0, 0.012, HEAD_C.z + 0.018), M['Hair'], segs=40, rings=26)
    apply_transform(ob)
    for v in ob.data.vertices:
        rel = v.co - HEAD_C
        az = abs(math.atan2(rel.x, -rel.y))                   # 0 devant, π derrière
        u = min(1.0, max(0.0, (az - 0.25) / 2.2))
        u = u * u * (3 - 2 * u)
        line = 0.15 - 0.33 * u                                # le front dégagé, les tempes, la nuque
        k = min(1.0, max(0.0, (line - rel.z) / 0.03))
        if k > 0:
            v.co = HEAD_C + rel * (1.0 - 0.16 * k)
        else:                                                 # le dessus, en avant : un peu de volume (la banane)
            front = max(0.0, 1.0 - az / 1.4) * max(0.0, min(1.0, (rel.z - 0.1) / 0.08))
            v.co = HEAD_C + rel * (1.0 + 0.09 * front)
    return ob


combs = []
for i, az in enumerate((-0.45, -0.15, 0.15, 0.45)):         # les traces du peigne, du front vers l'arrière
    pts = [head_point(az * (1 - 0.3 * k / 4), 0.62 + 0.25 * k, 0.034 + 0.012 * max(0.0, 1 - k / 2))[0] for k in range(5)]
    combs.append(tube(f'comb{i}', spline(pts, 3), [0.006] * 13, M['Brow'], segs=6, step=0.02))
for i, (az, el, k) in enumerate(((math.pi, -0.46, 1.0), (math.pi - 0.45, -0.43, 0.95), (math.pi + 0.45, -0.43, 0.95),
                                 (math.pi - 0.9, -0.33, 0.85), (math.pi + 0.9, -0.33, 0.85))):   # la nuque, nette et plaquée
    combs.append(lock(f'snape{i}', az, el, 0.085 * k, 0.018, 0.1 * k, out=0.008, tilt=-(az - math.pi) * 0.3, curve=0.5, taper=0.5, segs=12, rings=8))
for sd in (1, -1):                                            # les tempes, plaquées vers l'arrière
    combs.append(lock(f'stemple{sd}', sd * 1.3, 0.04, 0.06, 0.016, 0.11, out=0.007, tilt=sd * 1.0, curve=0.5, taper=0.55, segs=12, rings=8))
    combs.append(lock(f'sside{sd}', sd * 1.85, -0.12, 0.08, 0.017, 0.12, out=0.007, tilt=sd * 0.7, curve=0.5, taper=0.55, segs=12, rings=8))
add(join('hair_slick', [slick_cap()] + combs), 'head')

# --- Le bonnet (la doudoune) : il couvre le haut de la tête jusqu'au-dessus des sourcils, avec un revers ---
BEANIE_Z = HEAD_C.z + 0.085
add(join('acc_beanie', [dome('beaniedome', HA + 0.034, HB + 0.034, 0.3, BEANIE_Z, M['AccA']),
                        torus('beaniecuff', HA + 0.04, 0.038, (0, 0.01, BEANIE_Z + 0.032), M['AccA'],
                              scale=(1.0, (HB + 0.04) / (HA + 0.04), 0.95), segs=40)]), 'head')

# --- Les grosses lunettes rondes (premier de la classe) ---
glasses = []
for sd in (1, -1):
    p, d = head_point(sd * 0.56, 0.06, 0.04)
    glasses.append(ring_at(f'frame{sd}', 0.086, 0.011, p, d, M['Frame'], segs=24, ring_segs=6))
    t0, _ = head_point(sd * 0.87, 0.07, 0.034)
    t1, _ = head_point(sd * 1.5, 0.07, 0.008)
    glasses.append(capsule(f'temple{sd}', tuple(t0), tuple(t1), 0.0085, 0.0075, M['Frame']))
b0, _ = head_point(0.27, 0.1, 0.04)
b1, _ = head_point(-0.27, 0.1, 0.04)
glasses.append(capsule('gbridge', tuple(b0), tuple(b1), 0.009, 0.009, M['Frame']))
add(join('acc_glasses', glasses), 'head')

# --- Le sac à dos (premier de la classe) : on le voit bien de dos ---
BY = torso_pt(math.pi, 0.72).y
bag = [blob('bag', 0.165, 0.075, 0.172, 3.0, (0, BY + 0.068, 0.725), M['AccA']),
       blob('bagpocket', 0.115, 0.04, 0.075, 3.0, (0, BY + 0.138, 0.655), M['AccB']),
       torus('baghandle', 0.034, 0.009, (0, BY + 0.068, 0.895), M['AccB'], rot=(0, math.pi / 2, 0))]
for sd in (1, -1):
    strap = [torso_pt(sd * (math.pi - 0.42), 0.875, 0.014), torso_pt(sd * 1.95, 0.93, 0.014), torso_pt(sd * 1.2, 0.935, 0.014),
             torso_pt(sd * 0.68, 0.86, 0.012), torso_pt(sd * 0.62, 0.74, 0.012), torso_pt(sd * 0.95, 0.62, 0.014)]
    bag.append(tube(f'bagstrap{sd}', spline(strap, 4), [0.013] * 21, M['AccB'], segs=8, step=0.022))
add(join('acc_backpack', bag), TORSO)

# --- La banane (chaussettes-sandales) : devant, sur la ceinture ---
FZ = 0.597
fp = torso_pt(0.0, FZ)
fanny = [blob('fanny', 0.112, 0.05, 0.058, 2.8, (0, fp.y - 0.03, FZ - 0.006), M['AccA']),
         capsule('fannyzip', (-0.085, fp.y - 0.079, FZ + 0.018), (0.085, fp.y - 0.079, FZ + 0.018), 0.0045, mat=M['AccB']),
         torso_band('fannystrap', FZ - 0.012, FZ + 0.012, 0.006, M['AccB'])]
add(join('acc_fanny', fanny), TORSO)

# --- La ceinture (blouson cuir) : le t-shirt rentré dans le jean ---
BZ = 0.575
add(join('acc_belt', [torso_band('beltband', BZ - 0.017, BZ + 0.017, 0.006, M['Shoes']),
                      place(blob('buckle', 0.025, 0.006, 0.018, 4.0, (0, 0, 0), M['Chrome'], segs=12, rings=8), torso_pt(0.0, BZ, 0.012), torso_n(torso_pt(0.0, BZ)))]), TORSO)

# --- Les chaussettes (montantes, ou courtes) : leur hauteur se règle dans chars3d.js (elles sont « écrasées » au-dessus) ---
def leg_r(z):
    """Le rayon de la jambe (le tuyau leg.L/R) à la hauteur z, sous le genou."""
    return 0.045 + (0.052 - 0.045) * min(1.0, max(0.0, (z - 0.075) / (0.29 - 0.075)))


def sock(top, sd, s):
    zs = [0.05, (0.05 + top) / 2, top]
    return tube(f'sock{top}.{s}', [Vector((sd * 0.1, 0.0015 * (z > 0.06), z)) for z in zs], [leg_r(z) + 0.0045 for z in zs],
                M['White'], segs=16, step=0.01)


both('socks', lambda sd, s: sock(0.27, sd, s), leg_w)              # montantes (chaussettes-sandales)
both('socks_low', lambda sd, s: sock(0.17, sd, s), leg_w)          # courtes (sous un pantalon trop court)
HEM = 0.215                                                         # le bas du pantalon trop court
both('ankles', lambda sd, s: tube(f'ankle.{s}', [Vector((sd * 0.1, 0.0, 0.1)), Vector((sd * 0.1, 0.002, HEM))],
                                  [leg_r(0.1) + 0.0022, leg_r(HEM) + 0.0022], M['Skin'], segs=16, step=0.01, caps=(False, False)), leg_w)
TUCK = 0.585                                                        # le haut rentré dans le short ou le jean
add(shell('tuck', [[torso_pt(2 * math.pi * i / 55, 0.49 + (TUCK - 0.49) * j / 5, 0.0035) for i in range(56)] for j in range(6)],
          M['Shorts'], None, center=(0, 0.012, 0.54)), TORSO)


# --- Les chaussures : sandales (avec chaussettes blanches), baskets montantes, bottes, chaussures de ville ---
def sandal(sd, s):
    x = sd * 0.1
    return join(f'sandal.{s}', [blob(f'sockfoot.{s}', 0.058, 0.118, 0.047, 2.3, (x, -0.04, 0.052), M['White'], bend=0.2, segs=20, rings=12),
                                blob(f'sandsole.{s}', 0.07, 0.136, 0.017, 3.4, (x, -0.04, 0.015), M['Shoes'], segs=20, rings=12),
                                torus(f'strap1.{s}', 0.062, 0.012, (x, -0.1, 0.034), M['Shoes'], rot=(math.pi / 2, 0, 0), arc=math.pi, segs=12, ring_segs=6),
                                torus(f'strap2.{s}', 0.068, 0.012, (x, -0.025, 0.04), M['Shoes'], rot=(math.pi / 2, 0, 0), arc=math.pi, segs=12, ring_segs=6),
                                torus(f'strap3.{s}', 0.052, 0.01, (x, 0.012, 0.062), M['Shoes'], arc=math.pi * 0.8, arc0=math.pi * 0.1, segs=10, ring_segs=6)])


def hightop(sd, s):
    x = sd * 0.1
    laces = [capsule(f'lace{k}.{s}', (x - 0.026, -0.1 + 0.03 * k, 0.108 + 0.012 * k), (x + 0.026, -0.1 + 0.03 * k, 0.108 + 0.012 * k), 0.0055, mat=M['White'], segs=8, rings=6)
             for k in range(3)]
    return join(f'hightop.{s}', [blob(f'htshoe.{s}', 0.074, 0.132, 0.06, 2.3, (x, -0.035, 0.064), M['Shoes'], bend=0.25, segs=20, rings=12),
                                 blob(f'htsole.{s}', 0.08, 0.14, 0.025, 3.2, (x, -0.035, 0.022), M['Sole'], segs=20, rings=12),
                                 tube(f'htcollar.{s}', [(x, 0.004, 0.07), (x, 0.006, 0.18)], [0.068, 0.061], M['Shoes'], segs=18, step=0.02),
                                 torus(f'htpad.{s}', 0.06, 0.014, (x, 0.006, 0.18), M['Shoes'], segs=20)] + laces)


def boot(sd, s):
    x = sd * 0.1
    return join(f'boot.{s}', [blob(f'bootfoot.{s}', 0.071, 0.128, 0.056, 2.4, (x, -0.035, 0.062), M['Shoes'], bend=0.15, segs=20, rings=12),
                              blob(f'bootsole.{s}', 0.079, 0.139, 0.026, 3.4, (x, -0.035, 0.021), M['Dot'], segs=20, rings=12),
                              tube(f'bootshaft.{s}', [(x, 0.0, 0.06), (x, 0.004, 0.225)], [0.066, 0.06], M['Shoes'], segs=18, step=0.025),
                              torus(f'bootrim.{s}', 0.06, 0.01, (x, 0.004, 0.225), M['Shoes'], segs=20)])


def dress(sd, s):
    x = sd * 0.1
    return join(f'dress.{s}', [blob(f'dshoe.{s}', 0.061, 0.145, 0.043, 2.5, (x, -0.048, 0.05), M['Shoes'], bend=0.18, segs=20, rings=12),
                               blob(f'dsole.{s}', 0.065, 0.149, 0.012, 3.5, (x, -0.048, 0.012), M['Dot'], segs=20, rings=12),
                               blob(f'dheel.{s}', 0.025, 0.02, 0.011, 4.0, (x, 0.055, 0.014), M['Dot'], segs=12, rings=8)])


both('sandals', sandal, lambda s: one(f'foot.{s}'))
both('hightops', hightop, ankle_w)
both('boots', boot, ankle_w)
both('dress', dress, lambda s: one(f'foot.{s}'))

# --- Les poches cargo (streetwear) ---
both('acc_cargo', lambda sd, s: join(f'cargo.{s}', [blob(f'cpocket.{s}', 0.026, 0.07, 0.074, 3.2, (sd * 0.156, 0.002, 0.33), M['Legs'], segs=16, rings=10),
                                                     blob(f'cflap.{s}', 0.02, 0.074, 0.019, 3.2, (sd * 0.163, 0.002, 0.398), M['Legs'], segs=16, rings=8)]),
     lambda s: one(f'thigh.{s}'))


# --- Les cols : le col du polo (chaussettes-sandales), le col de chemise blanc sur le pull (premier de la classe) ---
def flat_collar(name, mat, phi0=0.13, drop=0.055, z_in=0.958, r_in=(0.082, 0.077), z_out=0.912, out=0.008, nv=6, nu=41):
    """Un col rabattu : il part du cou (un anneau) et se couche sur les épaules ; devant, ses deux pointes descendent."""
    def pt(v, uu):
        phi = phi0 + (2 * math.pi - 2 * phi0) * uu
        a = abs(((phi + math.pi) % (2 * math.pi)) - math.pi)          # 0 devant, π derrière
        tip = drop * max(0.0, 1.0 - a / 0.75) ** 1.5                   # les pointes, devant
        inner = Vector((r_in[0] * math.sin(phi), 0.012 - r_in[1] * math.cos(phi), z_in))
        outer = torso_pt(phi, z_out - tip, out + 0.004 * tip / max(drop, 1e-6))
        p = inner.lerp(outer, v)
        return p + torso_n(p) * (0.01 * math.sin(math.pi * v))       # le pli, un peu bombé
    return shell(name, grid(pt, nv, nu), mat, mat, gap=0.005, center=(0, 0.012, 0.8))


add(flat_collar('acc_collarflap', M['Stripe']), 'chest')
add(join('acc_placket', [place(ball(f'pbtn{k}', 0.011, (0, 0, 0), M['White'], scale=(1, 0.45, 1)), torso_pt(0.0, z, 0.004), torso_n(torso_pt(0.0, z)))
                         for k, z in enumerate((0.885, 0.845))]), 'chest')

# --- La veste de survêt' (survêt' trop petit) : col montant, fermeture éclair ; deux bandes le long des bras et des jambes ---
zip_pts = [Vector((0, 0.012 - 0.085, 0.99))] + [torso_pt(0.0, z, 0.005) for z in (0.93, 0.84, 0.74, 0.64, 0.545)]
zc = grid(lambda v, uu: Vector(((0.086 - 0.008 * v) * math.sin(2 * math.pi * uu), 0.012 - (0.081 - 0.008 * v) * math.cos(2 * math.pi * uu), 0.925 + 0.065 * v)), 4, 33)
add(join('acc_zip', [shell('zipcollar', zc, M['Shirt'], M['Shirt'], gap=0.006, center=(0, 0.012, 0.95)),
                     tube('zipline', spline(zip_pts, 3), [0.0055] * 16, M['Stripe'], segs=6, step=0.025),
                     place(blob('zippull', 0.006, 0.003, 0.012, 3.0, (0, 0, 0), M['Chrome'], segs=8, rings=6), Vector((0, 0.012 - 0.095, 0.955)), Vector((0, -1, 0)))]),
    chain_weights(chain('spine', 'chest', 'neck'), 0.04))


def limb_ribbon(name, path, radii, sd, th0, th1, z_min, out=0.004):
    """Une bande collée sur le côté extérieur d'un bras ou d'une jambe, de l'angle th0 à th1 autour du membre."""
    rows = []
    for c, r, t in resample(path, radii, 0.012):
        if c.z < z_min:
            continue
        o = Vector((sd, 0, 0))
        o = (o - t * o.dot(t)).normalized()
        b = t.cross(o)
        rows.append([c + (o * math.cos(th) + b * math.sin(th)) * (r + out) for th in (th0, (th0 + th1) / 2, th1)])
    return shell(name, rows, M['Stripe'], None, center=(0, 0.0, 0.6))


track = []
for sd, s in ((1, 'L'), (-1, 'R')):
    sho, elb, wri = J[f'sho.{s}'], J[f'elb.{s}'], J[f'wri.{s}']
    apath = [sho + (sho - elb).normalized() * 0.03, elb, wri + (wri - elb).normalized() * 0.004]
    lpath = [J[f'hip.{s}'] + Vector((0, 0, 0.03)), J[f'kne.{s}'], J[f'ank.{s}'] + Vector((0, 0, -0.01))]
    for k, (a0, a1) in enumerate(((-0.42, -0.2), (0.2, 0.42))):
        track.append(limb_ribbon(f'tarm{k}.{s}', apath, [0.059, 0.055, 0.05], sd, a0, a1, SLEEVE_END + 0.006))
        track.append(limb_ribbon(f'tleg{k}.{s}', lpath, [0.062, 0.052, 0.045], sd, a0, a1, HEM + 0.004))
TRACK_W = {s: (arm_w(s), leg_w(s)) for s in ('L', 'R')}
add(join('acc_track', track), lambda co: TRACK_W['L' if co.x > 0 else 'R'][0 if co.z > 0.6 else 1](co))

# --- Le sweat à capuche (streetwear) : la capuche baissée dans le dos, les cordons, la poche kangourou ---
hb = torso_pt(math.pi, 0.86)
roll = spline([Vector(p) for p in ((0.07, -0.075, 0.935), (0.118, 0.0, 0.95), (0.1, 0.095, 0.956), (0.0, 0.14, 0.958),
                                    (-0.1, 0.095, 0.956), (-0.118, 0.0, 0.95), (-0.07, -0.075, 0.935))], 4)
hoodie = [blob('hoodback', 0.15, 0.05, 0.125, 2.3, (0, hb.y + 0.035, 0.862), M['Shirt'], rot=(-0.42, 0, 0)),
          tube('hoodroll', roll, [0.026 + 0.022 * min(1.0, max(0.0, (p.y + 0.075) / 0.2)) for p in roll], M['Shirt'], segs=14, step=0.018)]
for sd in (1, -1):
    cord = [torso_pt(sd * 0.2, z, 0.012) for z in (0.925, 0.87, 0.81)]
    hoodie += [tube(f'cord{sd}', spline(cord, 3), [0.0065] * 7, M['Stripe'], segs=6, step=0.02),
               ball(f'aglet{sd}', 0.0105, tuple(cord[-1] + Vector((0, 0, -0.008))), M['Stripe'], scale=(1, 1, 1.4))]
hoodie.append(place(blob('kangaroo', 0.13, 0.02, 0.062, 3.2, (0, 0, 0), M['Shirt']), torso_pt(0.0, 0.645, 0.002), torso_n(torso_pt(0.0, 0.645))))
add(join('acc_hoodie', hoodie), TORSO)


# --- Les vestes : blouson de cuir (ouvert), doudoune (fermée, matelassée), costume (le col en V) ---
def jacket_shell(name, z0, z1, out_fn, gap_fn, nv=18, nu=44, lining=True):
    def pt(v, uu):
        z = z0 + (z1 - z0) * v
        g = gap_fn(z)
        return torso_pt(g + (2 * math.pi - 2 * g) * uu, z, out_fn(z))
    return shell(name, grid(pt, nv, nu), M['Jacket'], M['Jacket'] if lining else None, gap=0.006, center=(0, 0.012, 0.72))


def lapels(name, z0, z1, gap_fn, w_fn, out, nv=10):
    obs = []
    for sd in (1, -1):
        def pt(v, uu, sd=sd):
            z = z0 + (z1 - z0) * v
            return torso_pt(sd * (gap_fn(z) + max(0.02, w_fn(v)) * uu), z, out)
        obs.append(shell(f'{name}{sd}', grid(pt, nv, 4), M['Jacket'], M['Jacket'], gap=0.004, center=(0, 0.012, 0.72)))
    return obs


def smooth01(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


LEATHER_GAP = lambda z: 0.3 + 0.32 * smooth01((z - 0.72) / 0.2)
leather = [jacket_shell('jacketbody', 0.5, 0.935, lambda z: 0.019 + 0.01 * (1 - smooth01((z - 0.5) / 0.12)), LEATHER_GAP)]
leather += lapels('jlapel', 0.74, 0.93, LEATHER_GAP, lambda v: 0.06 + 0.34 * v, 0.027)
leather.append(flat_collar('jcollar', M['Jacket'], phi0=0.55, drop=0.0, z_in=0.962, r_in=(0.09, 0.085), z_out=0.905, out=0.03))
for sd in (1, -1):                                              # les fermetures éclair le long de l'ouverture
    zl = [torso_pt(sd * (LEATHER_GAP(z) + 0.012), z, 0.022) for z in (0.52, 0.6, 0.68, 0.74)]
    leather.append(tube(f'jzip{sd}', spline(zl, 3), [0.0045] * 10, M['Chrome'], segs=6, step=0.025))
add(join('acc_jacket', leather), TORSO)

PUFF_Z0, PUFF_Z1 = 0.5, 0.935
PUFF_OUT = lambda z: 0.034 + 0.02 * abs(math.sin(math.pi * 4 * (z - PUFF_Z0) / (PUFF_Z1 - PUFF_Z0))) ** 0.55
puffer = [jacket_shell('pufferbody', PUFF_Z0, PUFF_Z1, PUFF_OUT, lambda z: 0.0, nv=34, nu=40, lining=False),
          torus('puffcollar', 0.1, 0.04, (0, 0.012, 0.955), M['Jacket'], scale=(1.1, 1.0, 1.0), segs=32, ring_segs=10)]
puffer.append(tube('puffzip', [torso_pt(0.0, z, PUFF_OUT(z) + 0.003) for z in [0.51 + 0.43 * k / 24 for k in range(25)]] + [Vector((0, 0.012 - 0.142, 0.96))],
                   [0.0045] * 26, M['Chrome'], segs=6, step=0.025))
add(join('acc_puffer', puffer), TORSO)


def puff_sleeve(sd, s):
    sho, elb, wri = J[f'sho.{s}'], J[f'elb.{s}'], J[f'wri.{s}']
    path = [sho + (sho - elb).normalized() * 0.02, elb, wri + (wri - elb).normalized() * 0.006]
    pts = [c for c, _, _ in resample(path, [0, 0, 0], 0.036)]
    return tube(f'puffsleeve.{s}', pts, [0.078 if k % 2 else 0.067 for k in range(len(pts) - 1)] + [0.062], M['Jacket'], segs=18, step=0.008)


both('acc_puffsleeves', puff_sleeve, arm_w)

SUIT_GAP = lambda z: 0.0 if z < 0.735 else 0.5 * smooth01((z - 0.735) / 0.2)
suit = [jacket_shell('suitbody', 0.5, 0.935, lambda z: 0.017 + 0.006 * (1 - smooth01((z - 0.5) / 0.1)), SUIT_GAP)]
suit += lapels('slapel', 0.735, 0.93, SUIT_GAP, lambda v: 0.03 + 0.24 * v, 0.024)
suit.append(flat_collar('scollar', M['Jacket'], phi0=0.5, drop=0.0, z_in=0.958, r_in=(0.086, 0.081), z_out=0.91, out=0.026))
for z in (0.7, 0.635):
    suit.append(place(ball(f'sbtn{z}', 0.011, (0, 0, 0), M['Frame'], scale=(1, 0.45, 1)), torso_pt(0.0, z, 0.022), torso_n(torso_pt(0.0, z))))
suit.append(place(blob('psquare', 0.026, 0.007, 0.016, 2.6, (0, 0, 0), M['White']), torso_pt(0.62, 0.81, 0.024), torso_n(torso_pt(0.62, 0.81))))
add(join('acc_suit', suit), TORSO)
add(join('acc_turtleneck', [tube('tneck', [(0, 0.01, 0.87), (0, 0.01, 0.975)], [0.076, 0.07], M['Shirt'], segs=20, step=0.01),
                            torus('troll', 0.076, 0.021, (0, 0.01, 0.93), M['Shirt'], segs=28)]),
    chain_weights(chain('chest', 'neck'), 0.03))

# --- La chaîne de portefeuille (blouson cuir) : de la poche avant à la poche arrière, sur la hanche droite ---
wc = spline([torso_pt(-0.78, 0.565, 0.01), Vector((-0.205, -0.06, 0.45)), Vector((-0.212, 0.05, 0.435)), torso_pt(-(math.pi - 0.78), 0.55, 0.01)], 6)
add(join('acc_chain', link_chain('wlink', even(wc, 0.03), 0.015, 0.0036, M['Chrome'])), mix(one('thigh.R'), one('hips'), 0.44, 0.54))


# --- La grosse chaîne en or (doudoune), avec sa médaille ---
def gold_pt(a):
    z = 0.985 - 0.17 * max(0.0, math.cos(a)) ** 1.6
    ring = Vector((0.152 * math.sin(a), 0.012 - 0.15 * math.cos(a), z))
    if z > 0.93:
        return ring
    p = torso_pt(a, z, PUFF_OUT(z) + 0.016)
    return ring.lerp(p, smooth01((0.93 - z) / 0.04))


gpts = even([gold_pt(2 * math.pi * k / 96) for k in range(96)], 0.046, closed=True)
low = torso_pt(0.0, 0.79, PUFF_OUT(0.79) + 0.02)
add(join('acc_goldchain', link_chain('glink', gpts, 0.025, 0.0075, M['Gold'], closed=True)
         + [place(blob('medal', 0.04, 0.011, 0.04, 2.2, (0, 0, 0), M['Gold'], segs=16, rings=10), low + Vector((0, -0.004, -0.045)), torso_n(torso_pt(0.0, 0.75)))]), TORSO)

# --- La montre en or (le Boss), au poignet gauche ---
wl = J['wri.L']
add(join('acc_watch', [torus('watchband', 0.043, 0.011, tuple(wl + Vector((0, 0.003, 0.024))), M['Gold'], rot=(0, -0.17, 0), segs=16, ring_segs=6),
                       blob('watchface', 0.009, 0.024, 0.024, 2.2, tuple(wl + Vector((0.044, 0.003, 0.028))), M['Gold'], rot=(0, -0.17, 0), segs=14, rings=8),
                       blob('watchglass', 0.004, 0.018, 0.018, 2.2, tuple(wl + Vector((0.052, 0.003, 0.029))), M['White'], rot=(0, -0.17, 0), segs=12, rings=6)]), 'forearm.L')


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
