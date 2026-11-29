# godot/blender/sun.py — Le soleil en 3D : une grosse tête ronde avec un visage, l'épi de cheveux derrière, et ses rayons.
# Lance : <python avec bpy> godot/blender/sun.py godot/assets/models/sun.glb
# Rayon 1 m (Godot l'agrandit). Le visage regarde vers −y (Blender), donc vers +Z dans Godot.
# Morceaux que Godot anime (par nom) : head (tout ce qui tourne avec la tête), rays (ne tournent pas avec la tête),
# brow_L, brow_R (sourcils), lid_L, lid_R (paupières, à agrandir vers le bas), pupils (les pupilles, pour les rendre
# rouges), mouth_smile, mouth_open (« SOLEIL ! »), mouth_angry, mouth_laugh.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toolkit import reset, material, blob, ball, capsule, cone, torus, join, export_glb, apply_transform
from mathutils import Vector
import bmesh                     # (après toolkit : bmesh vient avec bpy)

OUT = sys.argv[1] if len(sys.argv) > 1 else 'sun.glb'
reset()

M = {
    'SunBody': material('SunBody', '#FFC93C', 0.5),
    'SunRay': material('SunRay', '#FFB020', 0.5),
    'SunRay2': material('SunRay2', '#FF9A1F', 0.5),
    'SunCheek': material('SunCheek', '#FF8A5B', 0.7),
    'SunLine': material('SunLine', '#E8890C', 0.6),
    'Eye': material('Eye', '#FFFFFF', 0.25),
    'Pupil': material('Pupil', '#3A2416', 0.2),
    'Shine': material('Shine', '#FFFFFF', 0.1),
    'Mouth': material('Mouth', '#9C3A1E', 0.5),
    'Tongue': material('Tongue', '#FF6F61', 0.6),
    'Brow': material('Brow', '#C2580E', 0.55),
}
R = 1.0


def surf(az, el, out=0.0):
    """Un point à la surface : az = 0 devant (−y), + vers la gauche du soleil (+x) ; el = hauteur (rad)."""
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    return d * (R + out), d


head = [ball('sunball', R, (0, 0, 0), M['SunBody'], segs=48, rings=28)]

# Les yeux (grands, gentils) et leurs reflets
for sd, s in ((1, 'L'), (-1, 'R')):
    az = sd * 0.36
    p, d = surf(az, 0.14, -0.06)
    head.append(ball(f'eyew_{s}', 0.24, tuple(p), M['Eye'], scale=(0.8, 0.42, 1.08), rot=(0, 0, az)))
    pp, _ = surf(az * 0.92, 0.1, 0.02)
    pup = ball(f'pupil_{s}', 0.14, tuple(pp), M['Pupil'], scale=(0.82, 0.4, 1.12), rot=(0, 0, az))
    sp, _ = surf(az * 0.8, 0.2, 0.08)
    shine = ball(f'shine_{s}', 0.045, tuple(sp), M['Shine'], scale=(1, 0.6, 1), rot=(0, 0, az))
    sp2, _ = surf(az * 1.0, 0.05, 0.085)
    shine2 = ball(f'shine2_{s}', 0.022, tuple(sp2), M['Shine'], scale=(1, 0.6, 1), rot=(0, 0, az))
    head.append(join(f'pupils_{s}', [pup]))
    head.append(join(f'shines_{s}', [shine, shine2]))
    cp, _ = surf(sd * 0.62, -0.18, -0.02)
    head.append(ball(f'cheek_{s}', 0.17, tuple(cp), M['SunCheek'], scale=(0.5, 0.9, 0.62), rot=(0, 0, sd * 0.62)))

# Le nez (petit) et les bouches (Godot n'en montre qu'une)
np_, _ = surf(0.0, -0.06, 0.02)
head.append(ball('nose', 0.09, tuple(np_), M['SunBody'], scale=(1.1, 0.8, 0.85)))
mp, _ = surf(0.0, -0.36, -0.01)


def half_ball(name, r, loc, mat, scale):
    """Une demi-boule (le haut coupé) : de face, un « D » couché — la bouche qui rit aux éclats."""
    ob = ball(name, r, (0, 0, 0), mat, scale=scale, segs=28, rings=16)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 1e-4], context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    ob.location = loc
    return ob


mouths = {
    'mouth_smile': torus('mouth_smile', 0.2, 0.04, tuple(mp + Vector((0, 0, 0.1))), M['Mouth'], rot=(math.pi / 2, 0, 0), arc=math.pi * 0.72, arc0=math.pi * 1.14),
    'mouth_open': join('mouth_open', [ball('mo', 0.17, tuple(mp), M['Mouth'], scale=(1.0, 0.45, 1.05)),
                                      ball('mt', 0.09, tuple(mp + Vector((0, -0.04, -0.08))), M['Tongue'], scale=(1.0, 0.45, 0.6))]),
    'mouth_angry': torus('mouth_angry', 0.17, 0.04, tuple(mp + Vector((0, 0, -0.09))), M['Mouth'], rot=(math.pi / 2, 0, 0), arc=math.pi * 0.62, arc0=math.pi * 0.19),
    'mouth_laugh': join('mouth_laugh', [half_ball('ml', 0.24, tuple(mp + Vector((0, 0, 0.1))), M['Mouth'], (1.0, 0.42, 0.95)),
                                        half_ball('mlt', 0.13, tuple(mp + Vector((0, -0.045, -0.02))), M['Tongue'], (1.0, 0.45, 0.62))]),
}

# L'épi (la mèche en spirale) derrière la tête : on le voit quand il a le dos tourné
swirl = []
for i in range(3):
    rr = 0.12 + i * 0.1
    p, d = surf(math.pi, 0.25, -0.012)
    swirl.append(torus(f'swirl{i}', rr, 0.028, tuple(p), M['SunLine'], rot=(math.pi / 2, 0, 0), arc=math.pi * 1.3, arc0=i * 1.1))
tip, _ = surf(math.pi, 0.7, 0.0)
swirl.append(cone('tuft', tuple(tip * 0.98), tuple(tip * 1.12 + Vector((0, 0.12, 0.08))), 0.08, 0.0, M['SunLine']))

head_obj = join('head', head + swirl)
parts = [head_obj]
for name, ob in mouths.items():
    apply_transform(ob)
    parts.append(ob)

# Sourcils et paupières : à part (Godot les bouge). Chaque objet garde son centre à son pivot.
for sd, s in ((1, 'L'), (-1, 'R')):
    az = sd * 0.36
    b0, _ = surf(az - sd * 0.16, 0.5, 0.03)
    b1, _ = surf(az + sd * 0.16, 0.55, 0.03)
    mid = (b0 + b1) / 2
    brow = capsule(f'brow_{s}', tuple(b0 - mid), tuple(b1 - mid), 0.05, 0.04, M['Brow'])
    apply_transform(brow)
    brow.location = mid
    parts.append(brow)
    lp, _ = surf(az, 0.4, -0.02)
    lid = ball(f'lid_{s}', 0.26, (0, 0, -0.13), M['SunBody'], scale=(0.86, 0.5, 0.5), rot=(0, 0, az))
    apply_transform(lid)
    lid.location = lp
    parts.append(lid)

# Les rayons : 12 pointes douces, une longue, une courte, en deux tons (dans le plan du visage)
rays = []
for i in range(12):
    a = i * 2 * math.pi / 12 + math.pi / 12
    ln = 0.62 if i % 2 == 0 else 0.45
    base = Vector((math.cos(a), 0.15, math.sin(a))) * 0.86
    tipv = Vector((math.cos(a), 0.15, math.sin(a))) * (R + ln)
    rays.append(cone(f'ray{i}', tuple(base), tuple(tipv), 0.2 if i % 2 == 0 else 0.16, 0.025, M['SunRay'] if i % 2 == 0 else M['SunRay2'], segs=16))
parts.append(join('rays', rays))

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
export_glb(os.path.abspath(OUT))
print('OK', OUT)
