# godot/blender/runner.py — Le coureur (et les rivaux) en 3D : doux, coloré, grosse tête, visage visible de trois quarts.
# Lance : <python avec bpy> godot/blender/runner.py godot/assets/models/runner.glb
# Repère Blender : z vers le haut, le personnage regarde vers −y (son côté gauche est en +x). Unités : mètres.
# Les couleurs sont celles de la tenue « Classique » ; Godot recolore les autres tenues par nom de matériau.
# Morceaux à montrer ou cacher dans Godot (par nom) : acc_cap, acc_band, acc_wrist, stripe, bib, hair, hair_spiky,
# eyes_open, eyes_x (grillé), mouth_smile, mouth_o.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toolkit import (reset, material, blob, ball, capsule, cone, torus, box, join, armature, bind, bind_blend,
                     new_action, key_pose, finish_action, export_glb, apply_transform)
from mathutils import Vector, Matrix, Quaternion
import bmesh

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
}

# ---------- Proportions ----------
HEAD_C = Vector((0, 0.0, 1.2))      # centre de la tête
HA, HB, HC = 0.285, 0.265, 0.265     # demi-axes de la tête (x, y, z)
SH = 0.235                           # épaules (x)


def head_point(az, el, out=0.0):
    """Un point à la surface de la tête : az = 0 devant (−y), + vers sa gauche (+x) ; el = hauteur (rad)."""
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    t = (d.x ** 2 / HA ** 2 + d.y ** 2 / HB ** 2 + d.z ** 2 / HC ** 2) ** -0.5
    return HEAD_C + d * (t + out), d


# ---------- Squelette ----------
BONES = [('hips', (0, 0, 0.5), (0, 0, 0.62), None),
         ('spine', (0, 0, 0.62), (0, 0, 0.92), 'hips'),
         ('head', (0, 0, 0.92), (0, 0, 1.45), 'spine')]
for sd, s in ((1, 'L'), (-1, 'R')):
    BONES += [(f'upperarm.{s}', (sd * SH, 0.01, 0.9), (sd * 0.3, 0.02, 0.71), 'spine'),
              (f'forearm.{s}', (sd * 0.3, 0.02, 0.71), (sd * 0.32, 0.0, 0.53), f'upperarm.{s}'),
              (f'hand.{s}', (sd * 0.32, 0.0, 0.53), (sd * 0.325, -0.005, 0.44), f'forearm.{s}'),
              (f'thigh.{s}', (sd * 0.095, 0, 0.5), (sd * 0.1, 0, 0.3), 'hips'),
              (f'shin.{s}', (sd * 0.1, 0, 0.3), (sd * 0.1, 0, 0.09), f'thigh.{s}'),
              (f'foot.{s}', (sd * 0.1, 0, 0.09), (sd * 0.1, -0.14, 0.04), f'shin.{s}')]
ARM = armature('Coureur', BONES)

parts = []          # (objet, os) ou (objet, (os_a, os_b, z0, z1)) pour une jointure souple


def add(ob, bone):
    parts.append((ob, bone))
    return ob


# ---------- Jambes, baskets ----------
for sd, s in ((1, 'L'), (-1, 'R')):
    x = sd * 0.1
    add(capsule(f'leg.{s}', (x, 0, 0.1), (sd * 0.095, 0, 0.52), 0.05, 0.063, M['Legs']), (f'shin.{s}', f'thigh.{s}', 0.26, 0.36))
    shoe = blob(f'shoe.{s}', 0.072, 0.13, 0.058, 2.3, (x, -0.035, 0.062), M['Shoes'], bend=0.25)
    sole = blob(f'sole.{s}', 0.078, 0.137, 0.022, 3.2, (x, -0.035, 0.022), M['Sole'])
    tongue = blob(f'tongue.{s}', 0.045, 0.05, 0.03, 2.2, (x, -0.1, 0.1), M['Shoes'], rot=(0.5, 0, 0))
    add(join(f'shoes.{s}', [shoe, sole, tongue]), f'foot.{s}')

# ---------- Short ----------
add(blob('shorts', 0.215, 0.158, 0.105, 2.6, (0, 0.006, 0.505), M['Shorts']), 'hips')
for sd, s in ((1, 'L'), (-1, 'R')):
    add(blob(f'shortleg.{s}', 0.088, 0.088, 0.075, 2.4, (sd * 0.1, 0.004, 0.44), M['Shorts']), f'thigh.{s}')

# ---------- T-shirt, col, dossard, bande (tennis) ----------
torso = blob('shirt', 0.235, 0.168, 0.235, 2.5, (0, 0.012, 0.72), M['Shirt'], taper=-0.1, taper_y=-0.06)
add(torso, ('hips', 'spine', 0.56, 0.74))
add(torus('collar', 0.072, 0.022, (0, 0.012, 0.935), M['Shirt'], scale=(1.15, 1.0, 1.0)), 'spine')
add(box('bib', (0.19, 0.016, 0.15), (0, 0.178, 0.75), M['Bib'], bevel=0.02, rot=(-0.12, 0, 0)), 'spine')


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


add(band('stripe', 0.79, 0.85, 1.012, M['Stripe']), 'spine')

# ---------- Bras (souples au coude), manches, mains, poignets ----------
for sd, s in ((1, 'L'), (-1, 'R')):
    add(capsule(f'arm.{s}', (sd * 0.32, 0.0, 0.55), (sd * SH, 0.01, 0.9), 0.042, 0.05, M['Skin']), (f'forearm.{s}', f'upperarm.{s}', 0.66, 0.76))
    add(capsule(f'sleeve.{s}', (sd * (SH - 0.005), 0.012, 0.915), (sd * 0.278, 0.016, 0.785), 0.082, 0.072, M['Shirt']), f'upperarm.{s}')
    hand = ball(f'hand.{s}', 0.064, (sd * 0.326, -0.006, 0.49), M['Skin'], scale=(0.85, 0.8, 1.05))
    thumb = ball(f'thumb.{s}', 0.026, (sd * 0.3, -0.05, 0.51), M['Skin'], scale=(1, 1, 1.3))
    add(join(f'hands.{s}', [hand, thumb]), f'hand.{s}')
    add(torus(f'acc_wrist.{s}', 0.05, 0.02, (sd * 0.318, 0.004, 0.565), M['AccA']), f'forearm.{s}')

# ---------- Cou, tête, oreilles, visage ----------
add(capsule('neck', (0, 0.01, 0.88), (0, 0.01, 1.02), 0.058, 0.058, M['Skin']), 'head')
add(blob('head', HA, HB, HC, 2.15, tuple(HEAD_C), M['Skin'], segs=40, rings=24), 'head')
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
c0, d0 = head_point(2.75, 0.92, -0.01)
c1 = c0 + d0 * 0.07 + Vector((0, 0.03, 0.03))
c2 = c1 + Vector((0.0, -0.045, 0.045))
add(join('cowlick', [capsule('cowlick1', tuple(c0), tuple(c1), 0.034, 0.022, M['Hair']),
                     capsule('cowlick2', tuple(c1), tuple(c2), 0.022, 0.007, M['Hair'])]), 'head')   # à part : caché sous la casquette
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
visor = blob('visor', 0.15, 0.12, 0.02, 3.0, (0, -(HB + 0.12), CAP_Z - 0.005), M['AccB'], rot=(0.22, 0, 0))
button = ball('capbtn', 0.03, (0, 0.01, CAP_Z + 0.245), M['AccB'], scale=(1, 1, 0.6))
add(join('acc_cap', [cap_dome, cap_rim, visor, button]), 'head')

band_ring = torus('bandring', HA + 0.022, 0.032, (0, 0.006, HEAD_C.z + 0.1), M['AccA'], scale=(1.0, (HB + 0.022) / (HA + 0.022), 1.0), rot=(-0.12, 0, 0))
tail1 = capsule('bandtail1', (0.02, 0.29, HEAD_C.z + 0.11), (0.09, 0.36, HEAD_C.z - 0.02), 0.025, 0.02, M['AccA'])
tail2 = capsule('bandtail2', (-0.01, 0.29, HEAD_C.z + 0.11), (-0.05, 0.37, HEAD_C.z - 0.05), 0.025, 0.02, M['AccA'])
add(join('acc_band', [band_ring, tail1, tail2]), 'head')

# ---------- Tout attacher au squelette ----------
for ob, bone in parts:
    if isinstance(bone, tuple):
        bind_blend(ob, ARM, *bone)
    else:
        bind(ob, ARM, bone)

# ---------- Animations ----------
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def legs(lt, ls, rt, rs):
    return {'thigh.L': [(X, lt)], 'shin.L': [(X, ls)], 'thigh.R': [(X, rt)], 'shin.R': [(X, rs)]}


def arms(la, lf, ra, rf, out=0.14):
    return {'upperarm.L': [(Y, -out), (X, la)], 'forearm.L': [(X, lf)],
            'upperarm.R': [(Y, out), (X, ra)], 'forearm.R': [(X, rf)]}


def pose(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    return out


# Course : 16 images (0,67 s à 24 i/s ; Godot accélère selon la vitesse). Les bras ballottent en retard (souple).
act = new_action(ARM, 'run')
RUN = [  # image, jambes (cuisse G, tibia G, cuisse D, tibia D), bras (haut G, avant-bras G, haut D, avant-bras D), hanches (z), torsion
    (1, (-0.7, 0.2, 0.55, 0.95), (0.62, -1.0, -0.68, -1.45), 0.0, 0.1),
    (3, (-0.45, 0.15, 0.6, 1.25), (0.66, -1.2, -0.72, -1.25), 0.03, 0.08),
    (5, (0.05, 0.25, -0.15, 1.45), (0.2, -1.45, -0.25, -1.0), 0.06, 0.0),
    (7, (0.4, 0.55, -0.55, 0.6), (-0.4, -1.4, 0.38, -1.05), 0.03, -0.08),
    (9, (0.55, 0.95, -0.7, 0.2), (-0.68, -1.45, 0.62, -1.0), 0.0, -0.1),
    (11, (0.6, 1.25, -0.45, 0.15), (-0.72, -1.25, 0.66, -1.2), 0.03, -0.08),
    (13, (-0.15, 1.45, 0.05, 0.25), (-0.25, -1.0, 0.2, -1.45), 0.06, 0.0),
    (15, (-0.55, 0.6, 0.4, 0.55), (0.38, -1.05, -0.4, -1.4), 0.03, 0.08),
    (17, (-0.7, 0.2, 0.55, 0.95), (0.62, -1.0, -0.68, -1.45), 0.0, 0.1),
]
for f, lg, am, hz, tw in RUN:
    k = (f - 1) / 16 * 2 * math.pi
    head_bob = 0.05 * math.sin(k * 2 - 1.2)                    # la tête suit, en retard
    key_pose(ARM, f, pose(legs(*lg), arms(*am),
                          {'hips': [(Z, tw)], 'spine': [(X, 0.14), (Z, -tw * 1.4)], 'head': [(X, -0.1 + head_bob), (Z, tw * 0.6)]}),
             {'hips': (0, 0, hz - 0.015)})
finish_action(ARM, act)

# Au repos : il respire, les bras se balancent à peine (2 s)
act = new_action(ARM, 'idle')
for f in (1, 13, 25, 37, 49):
    k = (f - 1) / 48 * 2 * math.pi
    b = math.sin(k)
    key_pose(ARM, f, pose(arms(0.05 * b, -0.18, -0.05 * b, -0.18, 0.12 + 0.03 * b),
                          {'spine': [(X, 0.02 * b)], 'head': [(X, 0.03 * b), (Y, 0.02 * math.cos(k))]}),
             {'hips': (0, 0, 0.004 * b)})
finish_action(ARM, act)

# Figé (« statue ») : les bras en l'air, un genou levé. Immobile : rien ne bouge quand le soleil regarde.
act = new_action(ARM, 'freeze')
FREEZE = pose({'upperarm.L': [(Y, -2.25), (X, -0.2)], 'forearm.L': [(Y, 0.7)],
               'upperarm.R': [(Y, 2.25), (X, -0.2)], 'forearm.R': [(Y, -0.7)]},
              legs(0.05, 0.05, -0.85, 1.5), {'spine': [(X, 0.05), (Y, -0.06)], 'head': [(Y, 0.1), (X, -0.05)]})
for f in (1, 25):
    key_pose(ARM, f, FREEZE, {'hips': (0.02, 0, 0.0)})
finish_action(ARM, act)

# Grillé : sonné, il tangue, les bras ballants (1,33 s)
act = new_action(ARM, 'caught')
for f in (1, 9, 17, 25, 33):
    k = (f - 1) / 32 * 2 * math.pi
    s1, c1 = math.sin(k), math.cos(k)
    key_pose(ARM, f, pose(arms(0.1, -0.35, 0.1, -0.35, 0.45 + 0.12 * s1), legs(-0.28, 0.55, -0.28, 0.55),
                          {'spine': [(Y, 0.16 * s1), (X, 0.1)], 'head': [(Y, -0.22 * s1), (X, 0.18 + 0.06 * c1)]}),
             {'hips': (0.02 * s1, 0, -0.06)})
finish_action(ARM, act)

# Gagné : il saute les bras en l'air (0,83 s)
act = new_action(ARM, 'win')
WIN = [(1, 0.0, 0.0), (6, 0.22, 1.0), (11, 0.3, 0.6), (16, 0.08, -0.6), (21, 0.0, 0.0)]
for f, hz, w in WIN:
    tuck = max(0.0, hz / 0.3)
    key_pose(ARM, f, pose({'upperarm.L': [(Y, -2.55 - 0.15 * w)], 'forearm.L': [(Y, 0.35 + 0.2 * w)],
                           'upperarm.R': [(Y, 2.55 + 0.15 * w)], 'forearm.R': [(Y, -0.35 - 0.2 * w)]},
                          legs(-0.5 * tuck, 1.0 * tuck, -0.5 * tuck, 1.0 * tuck), {'head': [(X, -0.18)], 'spine': [(X, -0.06)]}),
             {'hips': (0, 0, hz)})
finish_action(ARM, act)

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
export_glb(os.path.abspath(OUT))
print('OK', OUT, len(parts), 'morceaux')
