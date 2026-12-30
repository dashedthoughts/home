"""Does Blender work here from the command line? A cube of one metre as .glb, and one small picture drawn by Cycles.
   blender -b --factory-startup --python tools/blender/probe.py -- <out folder>
Blender counts up as z and forward as y; the export turns that into the game's own: up is y, forward is -z, metres."""
import bpy, json, os, struct, sys, time
out = os.path.abspath(sys.argv[sys.argv.index('--') + 1]); os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5)); cube = bpy.context.object; cube.name = 'cube'
m = bpy.data.materials.new('PAINT'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.7, 0.03, 0.03, 1); cube.data.materials.append(m)
f = os.path.join(out, 'cube.glb'); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_yup=True, export_apply=True)
raw = open(f, 'rb').read(); j = json.loads(raw[20:20 + struct.unpack('<I', raw[12:16])[0]]); a = j['accessors'][j['meshes'][0]['primitives'][0]['attributes']['POSITION']]
print('PROBE blender', bpy.app.version_string, '| glb', len(raw), 'bytes, from', a['min'], 'to', a['max'], '| materials', [x['name'] for x in j['materials']])
s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; used = 'CPU'
for kind in ('OPTIX', 'CUDA'):
    try: p.compute_device_type = kind
    except TypeError: continue
    p.get_devices(); mine = [d for d in p.devices if d.type == kind]
    if mine:
        for d in p.devices: d.use = d.type == kind
        s.cycles.device = 'GPU'; used = f'{kind} {mine[0].name}'; break
bpy.ops.object.light_add(type='SUN', rotation=(0.8, 0.2, 0.5)); bpy.context.object.data.energy = 3
bpy.ops.object.camera_add(location=(2.4, -2.6, 1.9), rotation=(1.18, 0, 0.745)); s.camera = bpy.context.object
s.render.resolution_x, s.render.resolution_y, s.cycles.samples = 960, 600, 64; s.render.image_settings.file_format = 'JPEG'; s.render.filepath = os.path.join(out, 'cube.jpg')
t = time.time(); bpy.ops.render.render(write_still=True); print('PROBE picture by', used, 'in', round(time.time() - t, 1), 's')
