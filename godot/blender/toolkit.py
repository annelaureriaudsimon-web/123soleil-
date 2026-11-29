# godot/blender/toolkit.py — Les outils communs pour fabriquer les modèles 3D dans Blender (bpy), sans souris.
# Toutes les formes sont « douces » : des ellipsoïdes arrondis (superellipsoïdes), des gélules, des sphères,
# lissées et sans arêtes vives. Les couleurs sont données en '#RRGGBB' (sRGB) et converties pour Blender.
# Un personnage = des morceaux (un objet par morceau), chacun attaché à un os du squelette (poids 1 : rigide).
# Export : glTF binaire (.glb), lu directement par Godot.
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Quaternion

# Le niveau de détail : 1 pour Godot ; RUNNER_LOD=0.6 pour la version web (moins de facettes, même forme)
LOD = float(os.environ.get('RUNNER_LOD', '1'))


def _n(k, lo=6):
    """Un nombre de segments, réduit selon le niveau de détail."""
    return max(lo, int(round(k * LOD)))


def reset():
    """Une scène vide (on repart de zéro à chaque fabrication : le résultat ne dépend que du script)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24


def lin(hexcol):
    """'#RRGGBB' (sRGB) → (r, g, b) linéaire, comme Blender et glTF l'attendent."""
    h = hexcol.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def material(name, hexcol, rough=0.6, metal=0.0, emit=None, emit_k=0.0):
    """Un matériau simple (Principled BSDF). Le nom compte : Godot recolore les tenues par nom de matériau."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    nodes = m.node_tree.nodes
    b = nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*lin(hexcol), 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(emit), 1.0)
        b.inputs['Emission Strength'].default_value = emit_k
    m.diffuse_color = (*lin(hexcol), 1.0)
    return m


def _obj(name, bm, mat=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    if mat is not None:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def blob(name, a, b, c, p=2.6, loc=(0, 0, 0), mat=None, segs=28, rings=16, taper=0.0, taper_y=0.0, bend=0.0, rot=None):
    """Ellipsoïde arrondi : demi-axes a (x), b (y), c (z) ; p = 2 : ellipsoïde, p plus grand : plus « boîte ».
    taper : s'élargit vers le haut (x), taper_y : pareil en profondeur ; bend : se courbe vers l'avant (−y) en haut."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=_n(segs, 8), v_segments=_n(rings, 6), radius=1.0)
    for v in bm.verts:
        d = v.co.normalized()
        t = (abs(d.x / a) ** p + abs(d.y / b) ** p + abs(d.z / c) ** p) ** (-1.0 / p)
        co = d * t
        u = co.z / c
        co.x *= 1.0 + taper * u
        co.y *= 1.0 + taper_y * u
        co.y -= bend * u * u * c
        v.co = co
    ob = _obj(name, bm, mat)
    ob.location = loc
    if rot:
        ob.rotation_euler = rot
    return ob


def ball(name, r, loc=(0, 0, 0), mat=None, scale=(1, 1, 1), segs=20, rings=12, rot=None):
    """Une sphère (étirée si scale)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=_n(segs, 8), v_segments=_n(rings, 6), radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    ob = _obj(name, bm, mat)
    ob.location = loc
    if rot:
        ob.rotation_euler = rot
    return ob


def capsule(name, p0, p1, r0, r1=None, mat=None, segs=16, rings=10):
    """Une gélule de p0 à p1, rayon r0 au bout p0 et r1 au bout p1 (bras, jambes, rayons…)."""
    r1 = r0 if r1 is None else r1
    p0, p1 = Vector(p0), Vector(p1)
    axis = p1 - p0
    L = axis.length
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=_n(segs, 8), v_segments=_n(rings, 6), radius=1.0)
    for v in bm.verts:
        z = v.co.z
        r = r1 if z > 1e-6 else r0
        v.co = Vector((v.co.x * r, v.co.y * r, z * r + (L if z > 1e-6 else 0.0)))
    ob = _obj(name, bm, mat)
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(axis.normalized())
    ob.location = p0
    return ob


def cone(name, p0, p1, r0, r1=0.0, mat=None, segs=14, smooth=True):
    """Un cône (ou tronc de cône) de p0 à p1, bouts fermés."""
    p0, p1 = Vector(p0), Vector(p1)
    axis = p1 - p0
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=_n(segs, 6), radius1=r0, radius2=max(r1, 1e-4), depth=axis.length)
    for v in bm.verts:
        v.co.z += axis.length / 2
    ob = _obj(name, bm, mat, smooth)
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(axis.normalized())
    ob.location = p0
    return ob


def torus(name, R, r, loc=(0, 0, 0), mat=None, rot=None, scale=(1, 1, 1), segs=32, ring_segs=10, arc=2 * math.pi, arc0=0.0):
    """Un anneau (bandeau, pneu…) : rayon R, épaisseur r ; arc < 2π : un morceau d'anneau."""
    bm = bmesh.new()
    segs, ring_segs = _n(segs, 8), _n(ring_segs, 6)
    full = arc >= 2 * math.pi - 1e-6
    n = segs if full else segs + 1
    rings = []
    for i in range(n):
        a = arc0 + arc * i / segs
        ring = []
        for j in range(ring_segs):
            b = 2 * math.pi * j / ring_segs
            x = (R + r * math.cos(b)) * math.cos(a)
            y = (R + r * math.cos(b)) * math.sin(a)
            z = r * math.sin(b)
            ring.append(bm.verts.new((x * scale[0], y * scale[1], z * scale[2])))
        rings.append(ring)
    for i in range(segs if full else segs):
        r0, r1 = rings[i], rings[(i + 1) % n]
        for j in range(ring_segs):
            bm.faces.new((r0[j], r0[(j + 1) % ring_segs], r1[(j + 1) % ring_segs], r1[j]))
    if not full:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _obj(name, bm, mat)
    ob.location = loc
    if rot:
        ob.rotation_euler = rot
    return ob


def box(name, size, loc=(0, 0, 0), mat=None, bevel=0.0, rot=None):
    """Une boîte (arrondie si bevel > 0)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=bevel, segments=4, profile=0.5, affect='EDGES')
    ob = _obj(name, bm, mat, smooth=bevel > 0)
    ob.location = loc
    if rot:
        ob.rotation_euler = rot
    return ob


def apply_transform(ob):
    """Fige position, rotation et échelle dans les sommets (l'objet revient à l'origine)."""
    ob.data.transform(ob.matrix_basis)
    ob.matrix_basis = Matrix.Identity(4)


def join(name, objs):
    """Réunit plusieurs objets en un seul (moins d'objets = plus rapide à dessiner dans Godot)."""
    objs = [o for o in objs if o is not None]
    for o in objs:
        apply_transform(o)
    bm = bmesh.new()
    mats = []
    for o in objs:
        me = o.data
        index_map = []
        for m in me.materials:
            if m not in mats:
                mats.append(m)
            index_map.append(mats.index(m))
        tmp = bmesh.new()
        tmp.from_mesh(me)
        for f in tmp.faces:
            f.material_index = index_map[f.material_index] if index_map else 0
        me2 = bpy.data.meshes.new('tmp')
        tmp.to_mesh(me2)
        tmp.free()
        bm.from_mesh(me2)
        bpy.data.meshes.remove(me2)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    for o in objs:
        bpy.data.objects.remove(o, do_unlink=True)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# ---------- Squelette ----------
def armature(name, bones):
    """bones : liste de (nom, tête, queue, parent). Renvoie l'objet squelette."""
    arm = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for bname, head, tail, parent in bones:
        b = arm.edit_bones.new(bname)
        b.head, b.tail = head, tail
        b.roll = 0.0
        if parent:
            b.parent = eb[parent]
        eb[bname] = b
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def bind(ob, arm, bone):
    """Attache un morceau à un os (poids 1 : il suit l'os sans se déformer)."""
    apply_transform(ob)
    vg = ob.vertex_groups.new(name=bone)
    vg.add(list(range(len(ob.data.vertices))), 1.0, 'REPLACE')
    mod = ob.modifiers.new('Squelette', 'ARMATURE')
    mod.object = arm
    ob.parent = arm


def bind_blend(ob, arm, bone_a, bone_b, z0, z1):
    """Attache un morceau à deux os, en fondu de z0 (bone_a) à z1 (bone_b) : une jointure souple (coude, genou)."""
    apply_transform(ob)
    ga = ob.vertex_groups.new(name=bone_a)
    gb = ob.vertex_groups.new(name=bone_b)
    for v in ob.data.vertices:
        u = min(1.0, max(0.0, (v.co.z - z0) / (z1 - z0)))
        u = u * u * (3 - 2 * u)
        if 1 - u > 1e-3:
            ga.add([v.index], 1 - u, 'REPLACE')
        if u > 1e-3:
            gb.add([v.index], u, 'REPLACE')
    mod = ob.modifiers.new('Squelette', 'ARMATURE')
    mod.object = arm
    ob.parent = arm


# ---------- Animations ----------
def _rest3(arm, bone):
    return arm.data.bones[bone].matrix_local.to_3x3()


def rot_world(arm, bone, axis, angle):
    """Une rotation exprimée dans le repère du squelette au repos (x : côté, y : arrière, z : haut) → quaternion d'os."""
    M = _rest3(arm, bone)
    R = Matrix.Rotation(angle, 3, axis)
    return (M.inverted() @ R @ M).to_quaternion()


def compose(arm, bone, rots):
    """Plusieurs rotations (axe, angle), appliquées dans l'ordre."""
    q = Quaternion()
    for axis, angle in rots:
        q = rot_world(arm, bone, axis, angle) @ q
    return q


def new_action(arm, name):
    """Une animation vide pour ce squelette (elle sera rangée dans une piste NLA pour l'export)."""
    act = bpy.data.actions.new(name)
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = act
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return act


def key_pose(arm, frame, pose, loc=None, loc_bones=('hips',)):
    """pose : {os: [(axe, angle), …]} (tous les os sont enregistrés : un os absent revient au repos) ;
    loc : {os: (x, y, z)} déplacement en repère squelette (seulement pour loc_bones, par défaut les hanches)."""
    loc = loc or {}
    for pb in arm.pose.bones:
        rots = pose.get(pb.name, [])
        pb.rotation_quaternion = compose(arm, pb.name, rots) if rots else Quaternion()
        pb.keyframe_insert('rotation_quaternion', frame=frame)
        if pb.name in loc_bones:
            M = _rest3(arm, pb.name)
            pb.location = M.inverted() @ Vector(loc.get(pb.name, (0, 0, 0)))
            pb.keyframe_insert('location', frame=frame)


def finish_action(arm, act, cyclic=True):
    """Lisse les courbes, rend la boucle parfaite, range l'animation dans une piste NLA (une piste = une animation)."""
    fcurves = []
    try:
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    fcurves.extend(bag.fcurves)
    except AttributeError:
        fcurves = list(getattr(act, 'fcurves', []))
    for fc in fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'
            kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'
        if cyclic:
            fc.modifiers.new('CYCLES')
        fc.update()                           # poignées recalculées en tenant compte de la boucle (pas d'à-coup au raccord)
    track = arm.animation_data.nla_tracks.new()
    track.name = act.name
    start = int(min((kp.co.x for fc in fcurves for kp in fc.keyframe_points), default=1))
    end = int(max((kp.co.x for fc in fcurves for kp in fc.keyframe_points), default=start + 1))
    strip = track.strips.new(act.name, start, act)
    # Une boucle va de la 1re à la dernière clé (qui est la même pose) : sans ça, Blender exporte une image de plus
    # et Godot fait un petit saut en arrière à chaque tour (un à-coup que la physique souple amplifie).
    strip.action_frame_start, strip.action_frame_end = start, end
    arm.animation_data.action = None
    act.use_fake_user = True


def export_glb(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True,
                              export_animations=True, export_animation_mode='NLA_TRACKS', export_skins=True,
                              export_morph=False, export_optimize_animation_size=True, export_force_sampling=True,
                              export_anim_slide_to_zero=True)   # l'image 1 tombe à 0 s : pas de pose tenue au début de chaque tour


# ---------- Membres souples (v2) ----------
def _smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def tube(name, pts, radii, mat=None, segs=18, step=0.01, caps=(True, True)):
    """Un tuyau lisse le long d'une ligne (bras, jambe, cou) : beaucoup d'anneaux, pour qu'il se plie en douceur.
    pts : les points de passage ; radii : le rayon à chaque point ; caps : bouts arrondis (début, fin)."""
    pts = [Vector(p) for p in pts]
    segs, step = _n(segs, 8), step / max(0.3, LOD)
    cum = [0.0]
    for i in range(len(pts) - 1):
        cum.append(cum[-1] + (pts[i + 1] - pts[i]).length)
    total = cum[-1]

    def at(s):
        for i in range(len(pts) - 1):
            if s <= cum[i + 1] + 1e-9 or i == len(pts) - 2:
                u = min(1.0, max(0.0, (s - cum[i]) / max(1e-9, cum[i + 1] - cum[i])))
                return pts[i].lerp(pts[i + 1], u), radii[i] + (radii[i + 1] - radii[i]) * u
        return pts[-1], radii[-1]

    n = max(2, int(math.ceil(total / step)))
    rings = []                                       # (centre, rayon, tangente)
    for k in range(n + 1):
        s = total * k / n
        c, r = at(s)
        c0, _ = at(max(0.0, s - 0.02))
        c1, _ = at(min(total, s + 0.02))
        rings.append((c, r, (c1 - c0).normalized()))
    ref = Vector((1, 0, 0)) if abs(rings[0][2].x) < 0.9 else Vector((0, 1, 0))
    bm = bmesh.new()
    loops = []

    def ring_verts(c, r, t, sc=1.0, off=0.0):
        a = (ref - t * ref.dot(t)).normalized()
        b = t.cross(a)
        return [bm.verts.new(c + t * off + (a * math.cos(2 * math.pi * j / segs) + b * math.sin(2 * math.pi * j / segs)) * r * sc)
                for j in range(segs)]

    c, r, t = rings[0]
    if caps[0]:
        for k in (4, 3, 2, 1):                       # le bout arrondi du début (une demi-sphère)
            th = k / 5 * math.pi / 2
            loops.append(ring_verts(c, r, t, math.cos(th), -r * math.sin(th)))
    for c, r, t in rings:
        loops.append(ring_verts(c, r, t))
    c, r, t = rings[-1]
    if caps[1]:
        for k in (1, 2, 3, 4):
            th = k / 5 * math.pi / 2
            loops.append(ring_verts(c, r, t, math.cos(th), r * math.sin(th)))
    for i in range(len(loops) - 1):
        A, B = loops[i], loops[i + 1]
        for j in range(segs):
            bm.faces.new((A[j], A[(j + 1) % segs], B[(j + 1) % segs], B[j]))
    for loop, sign in ((loops[0], -1), (loops[-1], 1)):   # les pôles
        cen = sum((v.co for v in loop), Vector()) / segs
        tt = rings[0][2] if sign < 0 else rings[-1][2]
        rr = rings[0][1] if sign < 0 else rings[-1][1]
        pole = bm.verts.new(cen + tt * sign * rr * 0.12)
        for j in range(segs):
            f = (loop[j], loop[(j + 1) % segs], pole) if sign > 0 else (loop[(j + 1) % segs], loop[j], pole)
            bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, mat)


def bind_weights(ob, arm, fn):
    """Attache un morceau avec des poids calculés pour chaque sommet : fn(position) → {os: poids}."""
    apply_transform(ob)
    groups = {}
    for v in ob.data.vertices:
        ws = fn(v.co)
        tot = sum(ws.values())
        for b, w in ws.items():
            if w / tot > 1e-3:
                if b not in groups:
                    groups[b] = ob.vertex_groups.new(name=b)
                groups[b].add([v.index], w / tot, 'REPLACE')
    mod = ob.modifiers.new('Squelette', 'ARMATURE')
    mod.object = arm
    ob.parent = arm


def chain_weights(chain, blend=0.04):
    """Des poids lisses le long d'une chaîne d'os [(os, tête, queue), …] : à chaque jointure, un fondu de ±blend m.
    Renvoie la fonction pour bind_weights."""
    segs = [(name, Vector(h), Vector(t)) for name, h, t in chain]
    lens = [(t - h).length for _, h, t in segs]
    cum = [0.0]
    for L in lens:
        cum.append(cum[-1] + L)

    def fn(co):
        best = None
        for i, (_, h, t) in enumerate(segs):
            d = t - h
            L2 = d.length_squared
            u = max(0.0, min(1.0, (co - h).dot(d) / L2)) if L2 > 0 else 0.0
            dist = (co - (h + d * u)).length
            if best is None or dist < best[0] - 1e-9:
                best = (dist, cum[i] + u * lens[i])
        s = best[1]
        out = {}
        for i, (name, _, _) in enumerate(segs):
            a = 1.0 if i == 0 else _smooth((s - cum[i]) / (2 * blend) + 0.5)
            b = 1.0 if i == len(segs) - 1 else 1.0 - _smooth((s - cum[i + 1]) / (2 * blend) + 0.5)
            w = min(a, b)
            if w > 0:
                out[name] = out.get(name, 0.0) + w
        return out or {segs[0][0]: 1.0}
    return fn
