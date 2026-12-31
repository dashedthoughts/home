"""Pictures of the rider to judge him by, drawn on the graphics card (only between 23:00 and 06:30 IST):
   blender -b <out>/rider.blend --python tools/blender/rider/look.py -- <out> <helmet.json or -> [clay|leather] [names, comma] [dry: set up everything, draw nothing]
The game's own helmet stands on his neck only for the picture (helmet.mjs writes it)."""
import bpy, json, math, os, sys, time; from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:] + [''] * 5; OUT, HELM, KIND, ONLY, DRY = os.path.abspath(A[0]), A[1], A[2] or 'clay', [n for n in A[3].split(',') if n], 'dry' in A; S = bpy.context.scene; T0 = time.time()
at = lambda x, y, z: Vector((x, -z, y))  # the game's space to Blender's
def slot(name, col, rough, coat=0.0): m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; s = m.node_tree.nodes['Principled BSDF'].inputs; s['Base Color'].default_value = (*col, 1); s['Roughness'].default_value = rough; s['Coat Weight'].default_value = coat; return m
if KIND == 'clay': slot('CLOTH', (0.36, 0.35, 0.34), 0.55); slot('RUBBER', (0.16, 0.16, 0.17), 0.55)
elif KIND == 'leather' and 'PAINT' not in bpy.data.materials: slot('CLOTH', (0.03, 0.03, 0.034), 0.38); slot('RUBBER', (0.012, 0.012, 0.013), 0.5)
if HELM not in ('', '-'):
    H = json.load(open(HELM)); p = H['p']; me = bpy.data.meshes.new('helmet'); me.from_pydata([at(*p[i:i + 3]) for i in range(0, len(p), 3)], [], [H['i'][i:i + 3] for i in range(0, len(H['i']), 3)]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('helmet', me); o.data.materials.append(slot('HELMET', (0.42, 0.41, 0.4) if KIND == 'clay' else (0.02, 0.02, 0.022) if KIND == 'close' else (0.42, 0.41, 0.4), 0.35, 0.5)); S.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(slot('FLOOR', (0.2, 0.2, 0.21), 0.7))
W = S.world or bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0.055, 0.06, 0.07, 1)
def lamp(p, size, power, col=(1, 1, 1)): l = bpy.data.lights.new('l', 'AREA'); l.size, l.energy, l.color = size, power, col; o = bpy.data.objects.new('l', l); o.location = at(*p); o.rotation_euler = (at(0, 1.0, 0) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
lamp((-2.6, 2.9, -2.4), 1.2, 170); lamp((3.0, 2.4, 1.2), 1.0, 110, (0.92, 0.96, 1)); lamp((-1.6, 2.6, 3.0), 1.0, 150, (1, 0.97, 0.93)); lamp((0.6, 3.6, 0.4), 0.8, 60)
#            the lens stands at           looks at          height of the picture there, m
VIEWS = dict(side=((8, 1.0, 0), (0, 0.93, 0), 2.0), behind=((0, 1.0, 8), (0, 0.93, 0), 2.0), front=((-4.6, 1.5, -6.4), (0, 0.93, 0), 2.0), game=((0, 2.2, 6), (0, 0.95, 0), 2.1),
             ahead=((0, 1.0, -8), (0, 0.93, 0), 2.0), back=((1.6, 1.75, 2.6), (0, 1.28, 0.03), 0.85), hand=((-0.35, 0.95, -0.55), (0.318, 0.80, -0.016), 0.24), fist=((1.0, 0.98, -0.45), (0.318, 0.80, -0.016), 0.24), boots=((-0.9, 0.55, -1.1), (0.02, 0.16, -0.06), 0.55), top=((0.0, 5.0, 0.6), (0, 1.3, 0.03), 0.9))
S.render.engine = 'CYCLES'; P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
for d in P.devices: d.use = d.type == 'OPTIX'
S.cycles.device = 'GPU'; S.cycles.samples = 48; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 900, 1200; S.view_settings.view_transform = 'Filmic'; S.view_settings.look = 'Medium High Contrast'; S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.quality = 82
for n, (p, q, high) in VIEWS.items():
    if ONLY and n not in ONLY: continue
    c = bpy.data.cameras.new(n); o = bpy.data.objects.new('lens ' + n, c); S.collection.objects.link(o); o.location = at(*p); d = at(*q) - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.angle = 2 * math.atan(high / 2 / d.length); S.camera = o; S.render.filepath = os.path.join(OUT, f'{KIND}-{n}.webp')
    if DRY: print('LOOK would draw', n, [round(v, 2) for v in o.location], f'{math.degrees(c.angle):.1f} degrees'); continue
    bpy.ops.render.render(write_still=True); print('LOOK', n, round(time.time() - T0, 1), 's', flush=True)
