# godot/blender/toolkit.py — Les outils communs pour fabriquer les modèles 3D dans Blender (bpy), sans souris.
# Toutes les formes sont « douces » : des ellipsoïdes arrondis (superellipsoïdes), des gélules, des sphères,
# lissées et sans arêtes vives. Les couleurs sont données en '#RRGGBB' (sRGB) et converties pour Blender.
# Un personnage = des morceaux (un objet par morceau), chacun attaché à un os du squelette (poids 1 : rigide).
# Export : glTF binaire (.glb), lu directement par Godot.
import math
import bpy
import bmesh
from mathutils import Vector, Matrix, Quaternion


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
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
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
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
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
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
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
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r0, radius2=max(r1, 1e-4), depth=axis.length)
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
    track = arm.animation_data.nla_tracks.new()
    track.name = act.name
    start = int(min((kp.co.x for fc in fcurves for kp in fc.keyframe_points), default=1))
    track.strips.new(act.name, start, act)
    arm.animation_data.action = None
    act.use_fake_user = True


def export_glb(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True,
                              export_animations=True, export_animation_mode='NLA_TRACKS', export_skins=True,
                              export_morph=False, export_optimize_animation_size=True, export_force_sampling=True)
