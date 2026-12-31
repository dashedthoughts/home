"""The five postures on the game's machine: blender -b <out>/rider.blend --python ride.py -- <out> <poses.json> <helmet.json> [names] [views] [clay|leather]"""
import bpy, json, math, os, sys, time, numpy as np; from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from weights import weights, bend, borrow, BONES
A = sys.argv[sys.argv.index('--') + 1:] + [''] * 6; OUT = os.path.abspath(A[0]); D = json.load(open(A[1])); H = json.load(open(A[2])); NAMES = [n for n in A[3].split(',') if n]; ONLY = [n for n in A[4].split(',') if n]; KIND = A[5] or 'clay'
T0 = time.time(); S = bpy.context.scene; blend = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); game = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
def slot(name, col, rough, coat=0.0): m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; s = m.node_tree.nodes['Principled BSDF'].inputs; s['Base Color'].default_value = (*col, 1); s['Roughness'].default_value = rough; s['Coat Weight'].default_value = coat; return m
clay = KIND == 'clay'
if KIND != 'close' and 'PAINT' not in bpy.data.materials: slot('CLOTH', (0.42, 0.41, 0.39) if clay else (0.03, 0.03, 0.034), 0.5 if clay else 0.38); slot('RUBBER', (0.17, 0.17, 0.18) if clay else (0.012, 0.012, 0.013), 0.5)
helm, mach, floor = slot('HELMET', (0.02, 0.02, 0.022) if KIND == 'close' else (0.42, 0.41, 0.4), 0.35, 0.5), slot('MACHINE', (0.05, 0.06, 0.08) if KIND == 'clay' else (0.30, 0.31, 0.33), 0.45), slot('FLOOR', (0.2, 0.2, 0.21), 0.7)
def put(name, P, F, mat): me = bpy.data.meshes.new(name); me.from_pydata(blend(P).tolist(), [], F); [me.materials.append(m) for m in (mat[0] if isinstance(mat, tuple) else [mat])]; me.polygons.foreach_set('material_index', mat[1] if isinstance(mat, tuple) else [0] * len(F)); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.use_auto_smooth = True; me.auto_smooth_angle = 1.2; o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
SRC = {}
for n in [n for n in ('suit', 'glove', 'boot', 'pipe') if n in bpy.data.objects]: o = bpy.data.objects[n]; me = o.data; a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); P = game(a.reshape(-1, 3)); F = [tuple(p.vertices) for p in me.polygons]; W = weights(P, F, n) if n != 'pipe' else borrow(P, *SRC['suit'][:3]); SRC[n] = (P, F, W, (list(me.materials), [p.material_index for p in me.polygons])); o.hide_render = True; print(f'RIDE {n}: points {len(P)}, most bones on one {int((W > 0).sum(1).max())}, sums off by {abs(W.sum(1) - 1).max():.1e}, left against right {abs(np.sort(W[P[:, 0] > 1e-4].sum(0))[-1] / max(np.sort(W[P[:, 0] < -1e-4].sum(0))[-1], 1e-9) - 1):.3f}')
for o in bpy.data.objects:
    if o.name.endswith('fine'): o.hide_render = True
hp = np.array(H['p'], np.float64).reshape(-1, 3); hf = np.array(H['i']).reshape(-1, 3).tolist()
bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(floor)
W_ = S.world or bpy.data.worlds.new('w'); S.world = W_; W_.use_nodes = True; W_.node_tree.nodes['Background'].inputs[0].default_value = (0.055, 0.06, 0.07, 1); at = lambda x, y, z: Vector((x, -z, y))
def lamp(p, size, power): l = bpy.data.lights.new('l', 'AREA'); l.size, l.energy = size, power; o = bpy.data.objects.new('l', l); o.location = at(*p); o.rotation_euler = (at(0, 0.9, 0) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
lamp((-2.6, 2.9, -2.4), 1.2, 190); lamp((3.0, 2.4, 1.2), 1.0, 130); lamp((-1.6, 2.6, 3.0), 1.0, 170); lamp((0.6, 3.6, 0.4), 0.8, 70)
S.render.engine = 'CYCLES'; C = bpy.context.preferences.addons['cycles'].preferences; C.compute_device_type = 'OPTIX'; C.get_devices()
for d in C.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.use_persistent_data = True; S.render.resolution_x, S.render.resolution_y = 760, 760; S.view_settings.view_transform = 'Filmic'; S.view_settings.look = 'Medium High Contrast'; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 88
VIEWS = dict(side=((7, 0.9, 0.0), 0.0), behind=((0.0, 1.1, 7), 0.0), front=((-4.2, 1.3, -5.6), 0.0), game=((0, 2.2, 6), 0.0))
for Q in D['P']:
    if NAMES and Q['name'] not in NAMES: continue
    M = np.array(Q['M']).reshape(25, 4, 4).transpose(0, 2, 1); G = np.array(Q['W']).reshape(4, 4).T; made = []; go = lambda P: (np.concatenate([P, np.ones((len(P), 1))], 1) @ G.T)[:, :3]; allp = []
    for n, (P, F, W, mat) in SRC.items(): q = go(bend(P, W, M)); allp.append(q); made.append(put(n + '.' + Q['name'], q, F, mat))
    made.append(put('helmet.' + Q['name'], go((np.concatenate([hp, np.ones((len(hp), 1))], 1) @ M[4].T)[:, :3]), hf, helm)); allp = np.concatenate(allp)
    if Q['bike']:
        for k, b in enumerate(D['parts']): made.append(put(f'machine{k}', go(np.array(b['p'], np.float64).reshape(-1, 3)), np.array(b['i']).reshape(-1, 3).tolist(), mach))
    lo, hi = allp.min(0), allp.max(0); mid = (lo + hi) / 2; mid[1] = max(0.75, mid[1] - 0.12) if Q['bike'] else 0.92; print('RIDE', Q['name'], 'lowest', round(float(lo[1]), 3), 'highest', round(float(hi[1]), 3))
    for n, (p, _) in VIEWS.items():
        if ONLY and n not in ONLY: continue
        c = bpy.data.cameras.new(n); o = bpy.data.objects.new('lens', c); S.collection.objects.link(o); p = ((-p[0], *p[1:]) if Q['name'] == 'lean' and n == 'side' else p); o.location = at(p[0] + mid[0], p[1], p[2] + mid[2] * (n != 'game')); d = at(*mid) - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); c.angle = 2 * math.atan((1.9 if Q['bike'] else 2.05) / 2 / d.length); S.camera = o; S.render.filepath = os.path.join(OUT, f'ride-{Q["name"]}-{n}.jpg'); bpy.ops.render.render(write_still=True)
    for o in made: bpy.data.objects.remove(o)
print('RIDE done', round(time.time() - T0, 1), 's')
