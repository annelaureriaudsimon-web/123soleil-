# godot/blender/cour.py — Le décor du monde 1, « La cour de récré », en 3D douce et colorée.
# Lance : <python avec bpy> godot/blender/cour.py godot/assets/models/cour.glb
# Chaque objet est un décor à part (Godot les copie et les pose le long du chemin) :
# tree_round, tree_tall, bush, bench, fence, hoop, school, hill, cloud, arch, flowers.
# Les objets sont rangés côte à côte dans Blender (x) ; Godot remet chacun à l'origine.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toolkit import reset, material, blob, ball, capsule, cone, torus, box, join, export_glb
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else 'cour.glb'
reset()

M = {
    'Leaf1': material('Leaf1', '#7BC950', 0.8), 'Leaf2': material('Leaf2', '#5DAE3F', 0.8), 'Leaf3': material('Leaf3', '#9BDB6A', 0.8),
    'Trunk': material('Trunk', '#8A5A3B', 0.8), 'Wood': material('Wood', '#E0A060', 0.7), 'WoodDark': material('WoodDark', '#9C6438', 0.7),
    'White': material('White', '#FFF8EE', 0.6), 'Metal': material('Metal', '#5B6478', 0.4), 'Red': material('Red', '#EF476F', 0.6),
    'Orange': material('Orange', '#FF8C42', 0.5), 'Wall': material('Wall', '#FFE3B8', 0.8), 'Roof': material('Roof', '#E2574C', 0.7),
    'Window': material('Window', '#8ED6F5', 0.2), 'Door': material('Door', '#4FA3D9', 0.6), 'Cloud': material('Cloud', '#FFFFFF', 0.9),
    'Hill': material('Hill', '#8FD16A', 0.9), 'Dark': material('Dark', '#2B2D42', 0.6), 'Yellow': material('Yellow', '#FFD166', 0.6),
    'Pink': material('Pink', '#FF8FB1', 0.7), 'Purple': material('Purple', '#B388EB', 0.7),
}
X0 = [0.0]


def slot(w):
    """La place de l'objet suivant (rangés côte à côte, pour qu'on les voie tous dans Blender)."""
    x = X0[0]
    X0[0] += w
    return x


def tree_round():
    x = slot(4)
    parts = [capsule('trunk', (x, 0, 0), (x + 0.05, 0.02, 1.6), 0.16, 0.11, M['Trunk']),
             capsule('branch', (x + 0.03, 0.01, 1.2), (x + 0.4, 0.05, 1.7), 0.07, 0.05, M['Trunk'])]
    for i, (dx, dy, dz, r, m) in enumerate([(0, 0, 2.3, 0.95, 'Leaf1'), (0.6, 0.1, 2.0, 0.65, 'Leaf2'), (-0.55, -0.1, 2.05, 0.7, 'Leaf2'),
                                             (0.15, 0.4, 2.75, 0.6, 'Leaf3'), (-0.2, -0.35, 2.6, 0.55, 'Leaf1')]):
        parts.append(blob(f'leaf{i}', r, r * 0.95, r * 0.88, 2.0, (x + dx, dy, dz), M[m]))
    return join('tree_round', parts)


def tree_tall():
    x = slot(3)
    parts = [capsule('trunk2', (x, 0, 0), (x, 0, 1.2), 0.12, 0.09, M['Trunk']),
             blob('crown2', 0.6, 0.6, 1.5, 2.0, (x, 0, 2.5), M['Leaf2']),
             blob('crown2b', 0.42, 0.42, 1.0, 2.0, (x + 0.12, -0.18, 2.9), M['Leaf1'])]
    return join('tree_tall', parts)


def bush():
    x = slot(2.5)
    parts = [blob('b1', 0.55, 0.5, 0.42, 2.0, (x, 0, 0.32), M['Leaf2']), blob('b2', 0.42, 0.4, 0.36, 2.0, (x + 0.5, 0.05, 0.28), M['Leaf1']),
             blob('b3', 0.38, 0.36, 0.33, 2.0, (x - 0.45, -0.05, 0.26), M['Leaf3'])]
    for i in range(5):
        a = i * 1.3
        parts.append(ball(f'fl{i}', 0.06, (x + math.cos(a) * 0.45, -0.32 + math.sin(a) * 0.1, 0.45 + (i % 2) * 0.12), M['Pink' if i % 2 else 'Yellow']))
    return join('bush', parts)


def bench():
    x = slot(3)
    parts = []
    for i in range(3):
        parts.append(box(f'seat{i}', (1.8, 0.14, 0.06), (x, -0.16 + i * 0.16, 0.5), M['Wood'], bevel=0.025))
    for i in range(2):
        parts.append(box(f'back{i}', (1.8, 0.06, 0.13), (x, 0.24, 0.72 + i * 0.18), M['Wood'], bevel=0.025, rot=(0.12, 0, 0)))
    for sx in (-0.75, 0.75):
        parts.append(box(f'legf{sx}', (0.08, 0.08, 0.5), (x + sx, -0.2, 0.25), M['Metal'], bevel=0.02))
        parts.append(box(f'legb{sx}', (0.08, 0.08, 0.95), (x + sx, 0.25, 0.47), M['Metal'], bevel=0.02))
        parts.append(box(f'arm{sx}', (0.08, 0.5, 0.06), (x + sx, 0.02, 0.62), M['Metal'], bevel=0.02))
    return join('bench', parts)


def fence():
    x = slot(2.5)
    parts = []
    for i in range(5):
        px = x - 0.8 + i * 0.4
        parts.append(box(f'post{i}', (0.12, 0.06, 0.8), (px, 0, 0.4), M['White'], bevel=0.02))
        parts.append(cone(f'tip{i}', (px, 0, 0.8), (px, 0, 0.95), 0.085, 0.0, M['White'], segs=4, smooth=False))
    for z in (0.25, 0.6):
        parts.append(box(f'rail{z}', (2.0, 0.05, 0.09), (x, 0.05, z), M['White'], bevel=0.015))
    return join('fence', parts)


def hoop():
    x = slot(3)
    parts = [capsule('pole', (x, 0.4, 0), (x, 0.4, 3.0), 0.07, 0.06, M['Metal']),
             capsule('armh', (x, 0.4, 2.85), (x, 0.0, 2.85), 0.05, 0.05, M['Metal']),
             box('board', (1.2, 0.06, 0.8), (x, -0.03, 3.0), M['White'], bevel=0.04),
             box('square', (0.45, 0.02, 0.34), (x, -0.065, 2.92), M['Red'], bevel=0.01),
             torus('ring', 0.22, 0.025, (x, -0.3, 2.68), M['Orange'])]
    return join('hoop', parts)


def school():
    x = slot(14)
    parts = [box('wall', (10, 3.5, 4), (x, 0, 2), M['Wall'], bevel=0.12),
             box('wall2', (3.6, 3.4, 6.2), (x, -0.06, 3.1), M['Wall'], bevel=0.12)]
    parts.append(blob('roofb', 5.5, 2.0, 0.9, 3.4, (x, 0, 4.25), M['Roof'], taper=-0.5, taper_y=-0.6))   # les toits, arrondis
    parts.append(blob('roofc', 2.1, 1.9, 1.4, 3.0, (x, -0.06, 6.6), M['Roof'], taper=-0.7, taper_y=-0.7))
    for i in range(6):
        wx = x - 4.2 + i * 1.68
        if abs(wx - x) < 1.0:
            continue
        for wz in (1.4, 2.9):
            parts.append(box(f'win{i}{wz}', (0.95, 0.12, 0.85), (wx, -1.75, wz), M['Window'], bevel=0.08))
            parts.append(box(f'wfr{i}{wz}', (1.08, 0.08, 0.98), (wx, -1.7, wz), M['White'], bevel=0.08))
    parts.append(box('door', (1.3, 0.14, 2.0), (x, -1.78, 1.0), M['Door'], bevel=0.1))
    parts.append(ball('clock', 0.55, (x, -1.78, 5.0), M['White'], scale=(1, 0.2, 1)))
    parts.append(torus('clockr', 0.55, 0.06, (x, -1.82, 5.0), M['Red'], rot=(math.pi / 2, 0, 0)))
    parts.append(capsule('hand1', (x, -1.9, 5.0), (x, -1.9, 5.35), 0.035, 0.03, M['Dark']))
    parts.append(capsule('hand2', (x, -1.9, 5.0), (x + 0.25, -1.9, 5.0), 0.035, 0.03, M['Dark']))
    return join('school', parts)


def hill():
    x = slot(22)
    return join('hill', [blob('hill1', 10, 7, 4, 2.0, (x, 0, 0), M['Hill'])])


def cloud():
    x = slot(6)
    parts = []
    for i, (dx, dz, r) in enumerate([(0, 0.2, 1.1), (1.1, 0, 0.8), (-1.1, 0, 0.85), (0.5, 0.75, 0.75), (-0.5, 0.6, 0.7)]):
        parts.append(blob(f'c{i}', r, r * 0.8, r * 0.75, 2.0, (x + dx, 0, dz), M['Cloud']))
    return join('cloud', parts)


def arch():
    """L'arche d'arrivée : deux poteaux, une banderole à damier."""
    x = slot(8)
    parts = []
    for sx in (-2.6, 2.6):
        parts.append(capsule(f'post{sx}', (x + sx, 0, 0), (x + sx, 0, 3.3), 0.14, 0.12, M['White']))
        for k in range(4):
            parts.append(torus(f'stripe{sx}{k}', 0.135, 0.03, (x + sx, 0, 0.5 + k * 0.75), M['Red']))
        parts.append(ball(f'knob{sx}', 0.2, (x + sx, 0, 3.4), M['Yellow']))
    parts.append(box('banner', (5.4, 0.12, 0.7), (x, 0, 3.0), M['White'], bevel=0.06))
    for i in range(12):
        for j in range(2):
            if (i + j) % 2 == 0:
                parts.append(box(f'chk{i}{j}', (0.42, 0.04, 0.3), (x - 2.31 + i * 0.42, -0.07, 2.84 + j * 0.31), M['Dark']))
    return join('arch', parts)


def flowers():
    x = slot(2)
    parts = []
    for i in range(6):
        a = i * 1.9
        px, py = x + math.cos(a) * 0.35, math.sin(a) * 0.35
        parts.append(capsule(f'stem{i}', (px, py, 0), (px, py, 0.25), 0.015, 0.012, M['Leaf2']))
        col = ['Pink', 'Yellow', 'Purple', 'White'][i % 4]
        for k in range(5):
            b = k * 2 * math.pi / 5
            parts.append(ball(f'pet{i}{k}', 0.035, (px + math.cos(b) * 0.04, py + math.sin(b) * 0.04, 0.27), M[col], scale=(1, 1, 0.5)))
        parts.append(ball(f'ctr{i}', 0.025, (px, py, 0.285), M['Yellow' if col != 'Yellow' else 'Orange']))
    return join('flowers', parts)


for f in (tree_round, tree_tall, bush, bench, fence, hoop, school, hill, cloud, arch, flowers):
    ob = f()
    # chaque objet a son origine à ses pieds (x local) : on le recentre
    xs = [v.co.x for v in ob.data.vertices]
    cx = (min(xs) + max(xs)) / 2
    for v in ob.data.vertices:
        v.co.x -= cx
    ob.location.x = cx

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
export_glb(os.path.abspath(OUT))
print('OK', OUT)
