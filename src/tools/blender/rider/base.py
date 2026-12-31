"""Takes the sculpted man out of the free body pack of Blender's own makers (CC0: https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.2.0.zip, 50 MB, not in this repository):
   blender -b --factory-startup --disable-autoexec <human_base_meshes_bundle.blend> --python base.py -- [woman] <out>/base.npz
Only his points and faces, in the game's space."""
import bpy, numpy as np, sys
o = bpy.data.objects[f"GEO-body_{'female' if 'woman' in sys.argv else 'male'}_realistic"]; o.modifiers[0].levels = 1; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3)
me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); np.savez_compressed(sys.argv[-1], P=np.stack([-a[:, 0], a[:, 2], a[:, 1]], 1), T=t.reshape(-1, 3)); print('BASE', len(a), 'points', len(t) // 3, 'triangles')
