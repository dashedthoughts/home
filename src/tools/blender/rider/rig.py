"""The skeleton goes into the file: blender -b <out>/rider.blend --python rig.py -- <out file.glb>. One skinned mesh, one part for each slot, 25 bones with the names and the order of BLENDER.md, each lying on its joint and none hanging from another: the game turns every bone by itself"""
import bpy, os, sys, numpy as np; from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import body as B; from weights import weights, borrow, BONES
OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1]); J = B.J; S = bpy.context.scene; game = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); at = lambda p: Vector((float(p[0]), -float(p[2]), float(p[1])))
HOLD = dict(pelvis='root', waist='waist', chest='waist', neck='neck', head='neck', thigh='hip', knee='knee', shin='knee', hock='ankle', foot='ankle', toes='ball', upper='shoulder', elbow='elbow', fore='elbow', hand='wrist')
arm = bpy.data.armatures.new('rider'); rig = bpy.data.objects.new('rider', arm); S.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n in BONES: k, _, s = n.partition('.'); p = np.array(J[HOLD[k]], np.float64); p[0] *= -1 if s == 'L' else 1; b = arm.edit_bones.new(n); b.head = at(p); b.tail = b.head + Vector((0, 0, 0.05)); b.roll = 0
bpy.ops.object.mode_set(mode='OBJECT'); parts = []; SUIT = None
for n in ('suit', 'glove', 'boot', 'pipe'):
    if n not in bpy.data.objects: continue
    o = bpy.data.objects[n]; a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); P = game(a.reshape(-1, 3)); W = weights(P, [tuple(p.vertices) for p in o.data.polygons], n) if n != 'pipe' else borrow(P, *SUIT); SUIT = (P, [tuple(p.vertices) for p in o.data.polygons], W) if n == 'suit' else SUIT; parts.append(o)
    for k, b in enumerate(BONES):
        g = o.vertex_groups.new(name=b)
        for i in np.nonzero(W[:, k])[0]: g.add([int(i)], float(W[i, k]), 'REPLACE')
for o in bpy.data.objects: o.select_set(o in parts)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); m = parts[0]; m.name = m.data.name = 'body'; m.parent = rig; mod = m.modifiers.new('rider', 'ARMATURE'); mod.object = rig; rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_all_influences=False, export_animations=False, export_def_bones=False); print('RIG', os.path.getsize(OUT) // 1024, 'KB')
