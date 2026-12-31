"""Builds the rider's body in Blender from body.py, from nothing:
   blender -b --factory-startup --python tools/blender/rider/build.py -- <out folder> [step in mm, 8: only the start, each point ends on the solid itself]
Writes rider-near.glb and rider.blend. The solid becomes a fine mesh, that one an even net of squares of the wanted number, and each point of the net is set on the solid itself."""
import bpy, bmesh, numpy as np, os, sys, time; from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import body as B; from skin import skin
A = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(A[0]); STEP = float(A[1]) / 1000 if len(A) > 1 else 0.008; os.makedirs(OUT, exist_ok=True); T0 = time.time()
NEAR = dict(suit=3700, glove=760, boot=520)  # squares: the suit whole, glove and boot one side
COLOUR = dict(CLOTH=(0.035, 0.035, 0.04), RUBBER=(0.012, 0.012, 0.013))
blend = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)       # the game's space to Blender's: up is z there, forward is y
game = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
def ask(f, P): return np.concatenate([f(P[i:i + 60000].astype(np.float32)) for i in range(0, len(P), 60000)])
def slope(f, P, e=0.0012): return np.stack([ask(f, P + d) - ask(f, P - d) for d in np.eye(3, dtype=np.float32) * e], 1) / (2 * e)
def settle(f, P, rounds=4):
    """every point goes straight to the surface"""
    for _ in range(rounds): g = slope(f, P); n = np.maximum((g * g).sum(1, keepdims=True), 0.05); P = P - np.clip(ask(f, P)[:, None] * g / n, -0.006, 0.006)
    return P.astype(np.float32)
def fine(name, f, both):
    step = STEP * dict(suit=1, glove=0.36, boot=0.6)[name]; box = B.BOX if name != 'glove' else ((0.22, 0.41), (0.72, 1.03), (-0.11, 0.11)); box = box if name != 'boot' else ((0.03, 0.20), (-0.012, 0.345), (-0.245, 0.12)); F, at = B.field(f, step, box)
    if both:  # the other half is this one in a mirror
        k = int(round(-at[0] / step)); F = np.concatenate([F[:k:-1], F[k:]], 0); at = (-(len(F) // 2) * step, at[1], at[2])
    F = np.where(np.abs(F) < step * 0.2, np.where(F > 0, step, -step) * 0.2, F)  # no slivers; the points find the true place later
    P, T = skin(F, at, step); return P, T.tolist()
def put(name, P, faces, slot):
    me = bpy.data.meshes.new(name); me.from_pydata(blend(P).tolist(), [], faces); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); m = bpy.data.materials.get(slot) or bpy.data.materials.new(slot)
    m.use_nodes = True; s = m.node_tree.nodes['Principled BSDF'].inputs; s['Base Color'].default_value = (*COLOUR[slot], 1); s['Roughness'].default_value = 0.42 if slot == 'CLOTH' else 0.5; me.materials.append(m); return o
def points(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return game(a.reshape(-1, 3))
def mirror(o):
    """the right half counts: the left one is cut off and made again from it"""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True, dist=1e-5)
    rim = [v for v in bm.verts if v.is_boundary]; far = max(abs(v.co.x) for v in rim)
    for v in rim: v.co.x = 0
    bmesh.ops.remove_doubles(bm, verts=rim, dist=0.005); print(f'BUILT middle line: {len(rim)} points, the furthest was {far * 1000:.2f} mm away'); bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges[:])
    bmesh.ops.mirror(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], axis='X', merge_dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
bpy.ops.wm.read_factory_settings(use_empty=True); made = []; say = []
for name, (f, slot) in B.PARTS.items():
    both = name == 'suit'; P, faces = fine(name, f, both); o = put(name, P, faces, slot); t1 = time.time(); bpy.context.view_layer.objects.active = o; o.select_set(True); n0 = len(faces)
    keep = o.copy(); keep.data = o.data.copy(); keep.name = name + ' fine'; bpy.context.collection.objects.link(keep); keep.hide_render = True
    print(f'BUILT {name}: skin {len(faces)} triangles after {time.time() - T0:.1f} s', flush=True); o.data.transform(Matrix.Scale(10, 4)); got = bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=both, use_preserve_sharp=False, use_preserve_boundary=False, mode='FACES', target_faces=NEAR[name], seed=3); o.data.transform(Matrix.Scale(0.1, 4)); o.select_set(False)  # ten times as large for this step: it takes small triangles for faults
    if len(o.data.polygons) > NEAR[name] * 1.5: sys.exit(f'BUILT {name}: the net failed, {len(o.data.polygons)} faces')
    if both: mirror(o)
    P = settle(f, points(o.data)); 
    if both: P[np.abs(P[:, 0]) < 1.5e-3, 0] = 0
    g = slope(f, P); n = blend(g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)); o.data.vertices.foreach_set('co', blend(P).ravel()); o.data.update()
    if not both: # the other hand and foot
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.mirror(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], axis='X', merge_dist=-1); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); P = points(o.data); g = slope(f, P); n = blend(g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6))
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.use_auto_smooth = True; o.data.normals_split_custom_set_from_vertices(n.tolist()); o.data.update(); o.data.calc_loop_triangles()
    off = np.abs(ask(f, P)); bm = bmesh.new(); bm.from_mesh(o.data); open_ = sum(e.is_boundary for e in bm.edges); bad = sum(not e.is_manifold for e in bm.edges) - open_; KN = [type('p', (), dict(co=tuple(e.verts[0].co)))() for e in bm.edges if not e.is_manifold]; vol = bm.calc_volume(); bm.free()
    turned = float(np.mean([np.dot(np.array(p.normal), n[p.vertices[0]]) < 0 for p in o.data.polygons])); made.append(o); say.append((name, len(o.data.loop_triangles)))
    w = int(np.argmax(off)); print(f'BUILT {name}: worst point', P[w].round(3), 'more than 1 mm off:', int((off > 0.001).sum()), '| knots at', [tuple(np.round(game(np.array([v.co[:]], np.float32))[0], 3)) for v in KN][:6])
    print(f'BUILT {name}: fine {n0} faces, net {got} {len(o.data.polygons)} faces, {len(o.data.loop_triangles)} triangles, off the solid at most {off.max() * 1000:.2f} mm, open edges {open_}, knots {bad}, faces looking inwards {turned * 100:.1f} %, volume {vol * 1000:.1f} l, {time.time() - t1:.1f} s')
print('BUILT all', sum(n for _, n in say), 'triangles of 12000 allowed')
for o in bpy.data.objects: o.select_set(o in made)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'rider-near.glb'), export_format='GLB', use_selection=True, export_yup=True, export_apply=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'rider.blend'), compress=True)
print('BUILT', os.path.getsize(os.path.join(OUT, 'rider-near.glb')) // 1024, 'KB glb,', round(time.time() - T0, 1), 's')
