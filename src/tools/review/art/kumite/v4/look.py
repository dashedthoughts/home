# quick clay pictures of points + faces with Blender's Cycles, for judging form. views: list of (yaw degrees, centre y, height shown)
import bpy, numpy as np, math
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.view_settings.view_transform = 'AgX'; return s
B = lambda p: (p[0], -p[2], p[1])  # game (x right, y up, z to the viewer) → Blender
def mesh(name, P, F, mat=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata([B(p) for p in P], [], [list(f) for f in F]); m.update(); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    if smooth: m.shade_smooth()
    if mat: m.materials.append(mat)
    return o
def clay(name='clay', c=(.42, .4, .42), rough=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; return m
def light(name, kind, loc, e, size=60, col=(1, 1, 1), at=(0, 0, 100)):
    l = bpy.data.lights.new(name, kind); l.energy = e; l.color = col
    if kind == 'AREA': l.size = size
    o = bpy.data.objects.new(name, l); o.location = loc; from mathutils import Vector; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def studio():
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .17, .22, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    light('key', 'AREA', (-170, -260, 290), 1.5e6, 120, (1, .95, .88)); light('rim', 'AREA', (220, 200, 230), 2e6, 100, (.7, .82, 1)); light('rim2', 'AREA', (-230, 170, 150), 9e5, 90, (1, .65, .5))
def shot(path, yaw, cy, h, w=600, hh=900, cx=0):
    s = bpy.context.scene; c = bpy.data.objects.get('cam')
    if not c: cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); s.collection.objects.link(c); s.camera = c
    c.data.lens = 85; c.data.sensor_fit = 'VERTICAL'; c.data.sensor_height = 24; d = h / 2 / math.tan(c.data.angle_y / 2) if False else h * 85 / 24; a = math.radians(yaw); c.location = (cx + math.sin(a) * d, -math.cos(a) * d, cy); c.rotation_euler = (math.pi / 2, 0, a); c.data.clip_end = 5000; s.render.resolution_x = w; s.render.resolution_y = hh; s.render.filepath = path; s.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
