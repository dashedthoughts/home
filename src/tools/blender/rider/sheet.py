"""pictures side by side: blender -b --factory-startup --python sheet.py -- <out.webp> <columns> <width of one> <pictures ...>"""
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; out, cols, w = a[0], int(a[1]), int(a[2]); G = []
for f in a[3:]: i = bpy.data.images.load(f); i.scale(w, round(w * i.size[1] / i.size[0])); p = np.empty(len(i.pixels), np.float32); i.pixels.foreach_get(p); G.append(p.reshape(i.size[1], i.size[0], 4))
while len(G) % cols: G.append(np.zeros_like(G[0]))
P = np.concatenate([np.concatenate(G[k:k + cols], 1) for k in range(0, len(G), cols)][::-1], 0); o = bpy.data.images.new('sheet', P.shape[1], P.shape[0]); o.pixels.foreach_set(P.ravel()); s = bpy.context.scene; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.quality = 82; s.view_settings.view_transform = 'Standard'; o.save_render(out); print('SHEET', o.size[:])
