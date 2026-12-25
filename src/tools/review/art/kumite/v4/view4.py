# a look at a finished fighter in Blender, with the very pictures the game gets. shots: "yaw,centre y,height shown[,centre x];..." side by side in one jpg
import bpy, numpy as np, os
from PIL import Image
import look as L
def tex(nt, path, non=False): n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True); n.image.colorspace_settings.name = 'Non-Color' if non else 'sRGB'; return n
def material(name, pre, mat, hairtex, tint=(.05, .06, .2)):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; li = nt.links.new
    if mat in ('hair', 'lash'):
        t = tex(nt, hairtex); b.inputs['Base Color'].default_value = (*tint, 1) if mat == 'hair' else (.01, .008, .01, 1); b.inputs['Roughness'].default_value = .35; b.inputs['Anisotropic'].default_value = .7; li(t.outputs['Alpha'], b.inputs['Alpha']); return m
    if mat == 'glass': b.inputs['Alpha'].default_value = .25; b.inputs['Roughness'].default_value = .05; return m
    c, n, o = tex(nt, pre + '-c.webp'), tex(nt, pre + '-n.webp', 1), tex(nt, pre + '-m.webp', 1); li(c.outputs[0], b.inputs['Base Color']); s = nt.nodes.new('ShaderNodeSeparateColor'); li(o.outputs[0], s.inputs[0]); li(s.outputs[1], b.inputs['Roughness']); li(s.outputs[2], b.inputs['Metallic'])
    q = nt.nodes.new('ShaderNodeSeparateColor'); li(n.outputs[0], q.inputs[0]); k = nt.nodes.new('ShaderNodeCombineColor'); k.inputs[2].default_value = 1; li(q.outputs[0], k.inputs[0]); li(q.outputs[1], k.inputs[1]); nm = nt.nodes.new('ShaderNodeNormalMap'); li(k.outputs[0], nm.inputs['Color']); li(nm.outputs[0], b.inputs['Normal']); li(c.outputs[0], b.inputs['Emission Color']); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 5; li(q.outputs[2], mu.inputs[0]); li(mu.outputs[0], b.inputs['Emission Strength'])
    if mat == 'skin': b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (1.2, .4, .2)
    if mat == 'eye': b.inputs['Roughness'].default_value = .05; b.inputs['Coat Weight'].default_value = 1
    return m
def show(B, parts, out, id, path, shots=None, samples=20, w=420, h=800):
    from cast import CAST
    s = L.reset(); L.studio(); s.cycles.samples = samples; hairtex = '/home/user/home/media/kumite/hair.webp'; tint = CAST[id].get('tint', {'rin': (.10, .05, .30), 'ganji': (.012, .01, .012), 'suzu': (.02, .07, .3), 'sayo': (.08, .015, .1)}[id])
    M = {}
    for p in parts:
        k = (p.tex, p.mat); pre = f'{out}/{id}' + ('-h' if p.tex == 'h' else '')
        if k not in M: M[k] = material(str(k), pre, p.mat, hairtex, tint) if p.mat in ('hair', 'lash', 'glass') or os.path.exists(pre + '-c.webp') else L.clay()
        o = L.mesh(p.name, p.P, p.T, M[k]); u = o.data.uv_layers.new(name='uv'); u.data.foreach_set('uv', (p.UV[p.T.reshape(-1)] * [1, -1] + [0, 1]).ravel()); N = np.asarray(p.N)[p.T.reshape(-1)]; o.data.normals_split_custom_set([(float(a), float(-c), float(b)) for a, b, c in N])
    S = [tuple(float(x) for x in q.split(',')) for q in (shots or '25,98,210;-50,98,210;155,98,210').split(';')]; ims = []
    for i, q in enumerate(S): f = f'{path[:-4]}-{i}.jpg'; L.shot(f, q[0], q[1], q[2], w, h, cx=q[3] if len(q) > 3 else 0); ims.append(Image.open(f).convert('RGB'))
    o = Image.new('RGB', (w * len(ims), h)); [o.paste(x, (i * w, 0)) for i, x in enumerate(ims)]; o.save(path, quality=90); [os.remove(f'{path[:-4]}-{i}.jpg') for i in range(len(S))]
