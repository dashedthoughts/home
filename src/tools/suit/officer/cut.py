"""What fell is cut into few triangles, laid out flat, and the relief and the shade of the fine one baked onto it: cut.py <work folder>, with nobake at the end for the cut alone"""
import bpy, bmesh, numpy as np, sys, time, math
from mathutils.bvhtree import BVHTree; from mathutils import Vector
from scipy.spatial import cKDTree
W=sys.argv[1]+'/'; t0=time.time(); SIZE=2048; PI=math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; bpy.context.preferences.filepaths.save_version=0
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1)); bell=lambda v,a,w:np.exp(-((np.asarray(v)-a)/w)**2)
body=np.load(W+'body.npz'); BP,BT,BW=body['P'],body['T'],body['W']; tree=cKDTree(BP)
def ob(name,P,F):
    m=bpy.data.meshes.new(name); m.from_pydata(np.asarray(P,float).tolist(),[],[tuple(dict.fromkeys(int(i) for i in f if i>=0)) for f in F]); m.update(); o=bpy.data.objects.new(name,m); S.collection.objects.link(o); return o
def act(*o): bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; bpy.context.view_layer.objects.active=o[-1]
def pts(o): a=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def put(o,a): o.data.vertices.foreach_set('co',np.asarray(a).ravel()); o.data.update()
def done(o): dg=bpy.context.evaluated_depsgraph_get(); m=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=m; return o
def mod(o,ty,**k): m=o.modifiers.new(ty,ty); [setattr(m,a,b) for a,b in k.items()]; return done(o)
def copy(o,n): c=o.copy(); c.data=o.data.copy(); c.name=n; S.collection.objects.link(c); return c
def bm_(o,f): bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); r=f(bm); bm.to_mesh(o.data); bm.free(); o.data.update(); return r
def smooth(o): o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
def rim(o,t=.004,deep=.014): # an edge turned in, so that cloth and leather have a thickness
    def f(bm):
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.normal_update(); E=[e for e in bm.edges if e.is_boundary]; n={v:v.normal.copy() for e in E for v in e.verts}; way={}
        for e in E:
            fc=e.link_faces[0]; m=fc.calc_center_median(); mid=(e.verts[0].co+e.verts[1].co)/2
            for v in e.verts: way[v]=way.get(v,Vector())+(m-mid).normalized()
        for a,b in ((t,0),(t*.5,deep)):
            r=bmesh.ops.extrude_edge_only(bm,edges=E); V=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]; E=[g for g in r['geom'] if isinstance(g,bmesh.types.BMEdge) and g.verts[0] in V and g.verts[1] in V]
            old={tuple(v.co):v for v in n}; nn={};ww={}
            for v in V: q=old[tuple(v.co)]; nn[v]=n[q]; ww[v]=way[q]; 
            for v in V: v.co=v.co-nn[v]*a+ww[v].normalized()*b
            n,way=nn,ww
    bm_(o,f)
# ------------------------------------------------ the clothes, as they fell
el=np.array([.262,-.03,1.153]); wr=np.array([.312,.01,.895]); ax=(wr-el)/np.linalg.norm(wr-el); mir=lambda a:np.stack([np.abs(a[:,0]),a[:,1],a[:,2]],1)
soft=[]
def tucked(a): k=ss(.895,.935,a[:,2])*.017; r=np.hypot(a[:,0],a[:,1]+.01); a=a.copy(); a[:,0]-=a[:,0]/r*k; a[:,1]-=(a[:,1]+.01)/r*k; return a # its waist goes under the jacket
def garment(n,tris):
    d=np.load(W+n+'.npz'); o=ob(n,tucked(d['P']) if n=='breeches' else d['P'],d['F']); bm_(o,lambda bm:bmesh.ops.recalc_face_normals(bm,faces=bm.faces)); bm_(o,lambda bm:bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0012)); rim(o,*(dict(jacket=(.004,.012),breeches=(.003,.01),boots=(.0045,.02))[n])); mod(o,'SMOOTH',factor=.4,iterations=1); hi=mod(copy(o,n+' high'),'SUBSURF',levels=2,render_levels=2); smooth(hi); mod(o,'TRIANGULATE'); mod(o,'DECIMATE',ratio=tris/len(o.data.polygons)); soft.append((o,hi)); return o,hi
jacket,jh=garment('jacket',2650); breech,bh=garment('breeches',1330); boots,oh=garment('boots',1080)
# his hands: turned at the forearm, so that the palms look at him, the glove a little thicker than the skin
along=lambda a:(mir(a)-el)@ax
def roll(a,sgn):
    k=ss(.16,.27,along(a))*PI/2*.92; X=ax*[sgn,1,1]; c=wr*[sgn,1,1]; p=a-c; co,si=np.cos(k)[:,None],np.sin(k*sgn)[:,None]; return c+p*co+np.cross(X,p)*si+X*(p@X)[:,None]*(1-co)
for s in (1,-1):
    q=(BP[:,0]*s>.2)&(along(BP)>.243)&(BP[:,2]<1)&(BP[:,2]>.7); T=BT[q[BT].all(1)]; u=np.unique(T); to=np.zeros(len(BP),int); to[u]=np.arange(len(u)); o=ob(f'hand {s}',roll(BP[u],s),to[T]); bm_(o,lambda bm:bmesh.ops.recalc_face_normals(bm,faces=bm.faces)); mod(o,'DISPLACE',strength=.0018,mid_level=0); h=mod(copy(o,o.name+' high'),'SUBSURF',levels=1,render_levels=1); smooth(h); mod(o,'DECIMATE',ratio=740/len(o.data.polygons)); soft.append((o,h))
# ------------------------------------------------ charts
def charts(o,cls):
    me=o.data; C=np.array([p.center for p in me.polygons]); N=np.array([p.normal for p in me.polygons]); k=cls(C,N); 
    nb={}
    for p in me.polygons:
        for e in p.edge_keys: nb.setdefault(e,[]).append(p.index)
    for _ in range(6): # no islands of a few faces
        v=[[] for _ in k]; [(v[a].append(k[b]),v[b].append(k[a])) for a,b in (x for x in nb.values() if len(x)==2)]; k=np.array([max(set(x),key=x.count) if len(x)>1 and x.count(k[i])<len(x)/2 else k[i] for i,x in enumerate(v)])
    for e in me.edges: f=nb.get(e.key,[]); e.use_seam=bool(len(f)==2 and k[f[0]]!=k[f[1]])
armY=lambda z:np.interp(z,[.895,1.153,1.43],[.01,-.03,-.014])
def cj(C,N): arm=np.abs(C[:,0])>.2; return np.where(arm,2+(C[:,1]>armY(C[:,2]))+2*(C[:,0]>0),C[:,1]>-.005)
def cb(C,N): return (C[:,1]>.034)*1+2*(C[:,0]>0)
def co(C,N): y=np.where(C[:,2]>.11,-.005,-.0); foot=(C[:,2]<.105)&(C[:,1]>.03); return np.where(foot,2+(np.abs(C[:,0])>.118),(np.abs(C[:,0])>.112)*1)+4*(C[:,0]>0)
def ch(C,N): return (N@np.array([1,0,0])>0)*1
charts(jacket,cj); charts(breech,cb); charts(boots,co); [charts(o,ch) for o,_ in soft[3:]]
for o,_ in soft:
    act(o); smooth(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
act(*[o for o,_ in soft]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.003,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
print('uv',round(time.time()-t0),[(o.name,len(o.data.polygons)) for o,_ in soft])
bpy.ops.wm.save_as_mainfile(filepath=W+'cop.blend')
# ------------------------------------------------ the relief
if 'nobake' not in sys.argv:
    im=bpy.data.images.new('n',SIZE,SIZE,float_buffer=True); im.colorspace_settings.name='Non-Color'; im.generated_color=(.5,.5,1,0)
    def mat(o):
        m=bpy.data.materials.new('b'); m.use_nodes=True; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.nodes.active=t; o.data.materials.clear(); o.data.materials.append(m)
    S.cycles.samples=1; b=S.render.bake; b.use_selected_to_active=True; b.cage_extrusion=.008; b.max_ray_distance=.02; b.margin=6; b.use_clear=False
    for o,h in soft:
        mat(o); [x.hide_set(False) for x in (o,h)]; act(h,o); bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT',use_clear=False,margin=6); print('bake',o.name,round(time.time()-t0),flush=True)
    a=np.empty(SIZE*SIZE*4,np.float32); im.pixels.foreach_get(a); np.save(W+'normal.npy',a.reshape(SIZE,SIZE,4)[...,:3].astype(np.float16))
    S.cycles.samples=40; S.world=bpy.data.worlds.new('w'); S.world.light_settings.distance=.35
    a2=np.ones(SIZE*SIZE*4,np.float32); im.pixels.foreach_set(a2)
    for o,h in soft:
        for x,_ in soft: x.hide_render=x is not o; _.hide_render=False
        act(h,o); bpy.ops.object.bake(type='AO',use_clear=False,margin=6); print('ao',o.name,round(time.time()-t0),flush=True)
    im.pixels.foreach_get(a); np.save(W+'ao.npy',a.reshape(SIZE,SIZE,4)[...,0].astype(np.float16))
print('end',round(time.time()-t0))
