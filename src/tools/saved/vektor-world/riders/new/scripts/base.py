import bpy,sys,numpy as np
bpy.ops.wm.open_mainfile(filepath='/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/new/w/src/human_base_meshes_bundle.blend',use_scripts=False)
for k in ('male','female'):
    o=bpy.data.objects[f'GEO-body_{k}_realistic']; print(k,[(m.name,m.type,getattr(m,'levels',None),getattr(m,'total_levels',None)) for m in o.modifiers],len(o.data.vertices))
    o.modifiers[0].levels=min(2,getattr(o.modifiers[0],'total_levels',2)); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); a=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',a); a=a.reshape(-1,3)
    me.calc_loop_triangles(); t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',t)
    P=np.stack([-a[:,0],a[:,2],a[:,1]],1); np.savez_compressed(f'base-{k}.npz',P=P,T=t.reshape(-1,3)); print(k,len(P),len(t)//3,P.min(0),P.max(0))
