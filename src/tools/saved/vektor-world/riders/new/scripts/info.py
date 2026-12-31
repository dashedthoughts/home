import bpy,sys,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/user/home/src/tools/blender/out/rider-near.glb')
for o in bpy.data.objects:
    print(o.name,o.type,o.parent and o.parent.name,o.matrix_world.translation, o.dimensions)
    if o.type=='MESH':
        me=o.data; print(len(me.vertices),len(me.polygons),[m.name for m in me.materials],[a.name+a.domain+a.data_type for a in me.attributes],[g.name for g in o.vertex_groups]); 
        c=np.array([p.material_index for p in me.polygons]); print(np.bincount(c))
    if o.type=='ARMATURE':
        for b in o.data.bones: print(b.name,b.parent and b.parent.name,tuple(round(x,3) for x in o.matrix_world@b.head_local),tuple(round(x,3) for x in o.matrix_world@b.tail_local))
