"""Cloth falls on him: jacket, breeches, boots. Blender as a module (bpy). drape.py <work folder> <how fine, metres> <how much cloth there is to spare> <how stiff> <which: j b o>"""
import bpy, numpy as np, sys, time, bmesh
W=sys.argv[1]+'/'; d=np.load(W+'body.npz'); P,T=d['P'],d['T']; t0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def ob(name,P,F):
    m=bpy.data.meshes.new(name); m.from_pydata(P.tolist(),[],[tuple(map(int,f)) for f in F]); m.update(); o=bpy.data.objects.new(name,m); S.collection.objects.link(o); return o
def pad(L): k=max(map(len,L)); return np.array([list(f)+[-1]*(k-len(f)) for f in L])
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def pts(o): a=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def put(o,a): o.data.vertices.foreach_set('co',a.ravel()); o.data.update()
def ev(o): dg=bpy.context.evaluated_depsgraph_get(); m=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); return m
def polys(m): return [tuple(p.vertices) for p in m.polygons]
ss=lambda a,b,v: (lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
body=ob('body',P,T)
bm=bmesh.new(); bm.from_mesh(body.data); e=[x for x in bm.edges if x.is_boundary]; print('open edges',len(e)); bmesh.ops.holes_fill(bm,edges=e,sides=0); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(body.data); bm.free()
true=body
def shell(off,vox,smooth,name):
    o=true.copy(); o.data=RAW.copy(); o.name=name; S.collection.objects.link(o); act(o)
    for ty,kw in (('REMESH',dict(mode='VOXEL',voxel_size=vox)),('SMOOTH',dict(factor=.5,iterations=smooth)),('DISPLACE',dict(strength=off,mid_level=0)),('REMESH',dict(mode='VOXEL',voxel_size=vox)),('SMOOTH',dict(factor=.5,iterations=14))):
        m=o.modifiers.new(ty,ty); [setattr(m,k,v) for k,v in kw.items()]
    me=ev(o); o.modifiers.clear(); o.data=me; return o
def keep(o,f):
    a=pts(o); q=f(a); bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not q[v.index]],context='VERTS'); big=max((set(c) for c in islands(bm)),key=len); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in big],context='VERTS'); bm.to_mesh(o.data); bm.free()
def cut(o,co,no,q=None):
    a=pts(o); bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); g=[v for v in bm.verts if q is None or q[v.index]]; G=set(g); es=[e for e in bm.edges if e.verts[0] in G and e.verts[1] in G]; fs=[f for f in bm.faces if all(v in G for v in f.verts)]; bmesh.ops.bisect_plane(bm,geom=g+es+fs,dist=.0005,plane_co=co,plane_no=no,clear_outer=True); bm.to_mesh(o.data); bm.free()
def islands(bm):
    left=set(bm.verts)
    while left:
        st=[left.pop()]; c=list(st)
        while st:
            v=st.pop()
            for e in v.link_edges:
                w=e.other_vert(v)
                if w in left: left.discard(w); st.append(w); c.append(w)
        yield c
def group(o,n,w): g=o.vertex_groups.new(name=n); [g.add([i],float(x),'REPLACE') for i,x in enumerate(w) if x>.001]; return g
def cloth(o,pin,grow,lo,hi,frames,bend,stiff=18,mass=.35,g=1.):
    group(o,'pin',pin); group(o,'grow',grow); act(o); m=o.modifiers.new('cloth','CLOTH'); s=m.settings; s.quality=7; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.6; s.bending_stiffness=bend; s.tension_damping=s.compression_damping=12; s.shear_damping=8; s.bending_damping=1; s.vertex_group_mass='pin'; s.pin_stiffness=4; s.vertex_group_shrink='grow'; s.shrink_min=lo; s.shrink_max=hi; s.effector_weights.gravity=g; s.air_damping=3
    c=m.collision_settings; c.distance_min=.004; c.collision_quality=3; c.use_self_collision=True; c.self_distance_min=.003; m.point_cache.frame_start=1; m.point_cache.frame_end=frames
    for f in range(1,frames+1): S.frame_set(f)
    me=ev(o); o.modifiers.clear(); o.data=me; print(o.name,len(me.vertices),round(time.time()-t0)); S.frame_set(1)
RAW=body.data.copy()
# the body he is draped on, smooth, a little thicker
act(body); m_=body.modifiers.new('s','SMOOTH'); m_.factor=.5; m_.iterations=30; me_=ev(body); body.modifiers.clear(); body.data=me_
c=body.modifiers.new('c','COLLISION'); body.collision.thickness_outer=.005; body.collision.cloth_friction=12
def off(o,f):
    a=pts(o); n=np.empty(len(a)*3); o.data.vertices.foreach_get('normal',n); n=n.reshape(-1,3); k=f(a,n); put(o,a+n*k[:,None])
# jacket
j=shell(.0085,float(sys.argv[-4]),30,'jacket'); el=np.array([.262,-.03,1.153]); wr=np.array([.312,.01,.895]); ax=(wr-el)/np.linalg.norm(wr-el)
arm=lambda a:(np.abs(a[:,0])>.205)&(a[:,2]<1.22)
along=lambda a:(np.stack([np.abs(a[:,0]),a[:,1],a[:,2]],1)-el)@ax
off(j,lambda a,n:.0135*(1-.95*np.exp(-((np.abs(a[:,0])-.185)/.045)**2)*ss(1.42,1.36,a[:,2])*ss(1.12,1.2,a[:,2])))
keep(j,lambda a: np.where(arm(a),along(a)<.235,(a[:,2]>.885)&(a[:,2]<1.60)))
a=pts(j); A=arm(a); q=along(a); z=a[:,2]; r=np.hypot(a[:,0],a[:,1]); torso=~A
# skirt stands off, belt draws in
k=ss(1.0,.9,z)*torso; a[:,0]+=a[:,0]/r*.015*k; a[:,1]+=a[:,1]/r*.015*k; t_=np.arctan2(a[:,0],a[:,1]); rp=.0042*np.sin(t_*7+.8)+.003*np.sin(t_*12+2.1+z*14); a[:,0]+=a[:,0]/r*rp*k; a[:,1]+=a[:,1]/r*rp*k; b=np.exp(-((z-1.045)/.022)**2)*torso; a[:,0]-=a[:,0]/r*.011*b; a[:,1]-=a[:,1]/r*.011*b; e=np.exp(-((z-1.14)/.07)**2)*torso; a[:,0]+=a[:,0]/r*.004*e; a[:,1]+=a[:,1]/r*.008*e; q_=np.clip(along(a)/.3,-1,.9); cx=np.where(along(a)>0,.262+.05*q_/.9,.262-.08*-q_); k_=A*(.006*ss(1.42,1.3,z)+.011*ss(.06,.17,along(a))); s_=np.sign(a[:,0]); dx=a[:,0]-s_*cx; dy=a[:,1]+.012; l_=np.hypot(dx,dy).clip(.01); a[:,0]-=dx/l_*k_; a[:,1]-=dy/l_*k_; h=np.exp(-((np.abs(a[:,0])-.175)/.05)**2)*ss(1.40,1.47,z); a[:,2]+=.016*h; put(j,a)
pin=np.maximum.reduce([b>.55,torso&(z<1.05),torso&(z>1.535),A&(q>.215)]).astype(float)
x=np.abs(a[:,0]); el_=np.exp(-((a[:,2]-1.15)/.085)**2)*A; fore=A*ss(.05,.2,q); pit=np.exp(-((x-.18)/.05)**2-((z-1.33)/.08)**2); waist=torso*np.exp(-((z-1.13)/.055)**2)
grow=np.clip(.25+.75*el_+.55*fore+.6*pit+.75*waist-.25*ss(1.35,1.45,z)*(x<.2),0,1)
if 'j' in sys.argv[-1]: cloth(j,pin,grow,-.01,float(sys.argv[-3]),50,float(sys.argv[-2]),stiff=25,mass=.6); cut(j,(0,0,.915),(0,0,-1),~arm(pts(j))); [cut(j,tuple(el*[s_,1,1]+ax*[s_,1,1]*.215),tuple(ax*[s_,1,1]),(pts(j)[:,0]*s_>.2)&arm(pts(j))) for s_ in (1,-1)]; cut(j,(0,0,1.565),(0,0,1)); np.savez(W+'jacket.npz',P=pts(j),F=pad(polys(j.data)))
# breeches
b_=shell(.0085,float(sys.argv[-4]),30,'breeches'); off(b_,lambda a,n:.0145*(1-ss(.055,.02,np.abs(a[:,0]))*ss(.88,.84,a[:,2]))*(1-.9*ss(.2,.8,-n[:,0]*np.sign(a[:,0]))*ss(.86,.8,a[:,2])*ss(.6,.7,a[:,2])))
keep(b_,lambda a:(a[:,2]>.40)&(a[:,2]<1.03)&~((np.abs(a[:,0])>.2)&(a[:,2]<1.03)&(np.abs(a[:,0])>.2)))
a=pts(b_); z=a[:,2]; s=np.sign(a[:,0]); k=np.exp(-((z-.74)/.12)**2)*ss(.1,.17,np.abs(a[:,0])); a[:,0]+=s*.014*k; lx=s*(.1+(z-.505)*-.018); t=ss(.475,.45,z)*.012; dx,dy=a[:,0]-lx,a[:,1]-.01; l=np.hypot(dx,dy); a[:,0]-=dx/l*t; a[:,1]-=dy/l*t; put(b_,a)
pin=((z>.985)|(z<.455)).astype(float); grow=np.clip(.25+.75*np.exp(-((z-.53)/.07)**2)+.5*np.exp(-((z-.86)/.06)**2)*(a[:,1]>0),0,1)
if 'b' in sys.argv[-1]: cloth(b_,pin,grow,-.01,float(sys.argv[-3]),50,float(sys.argv[-2]),stiff=22,mass=.5,g=1.2); cut(b_,(0,0,.425),(0,0,-1)); cut(b_,(0,0,.965),(0,0,1)); np.savez(W+'breeches.npz',P=pts(b_),F=pad(polys(b_.data)))
if 'o' in sys.argv[-1]:
    o=shell(.011,.0095,14,'boots'); keep2=lambda a:(a[:,2]<.49)&(a[:,2]>-.02); a=pts(o); bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); q=keep2(a); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not q[v.index]],context='VERTS'); bm.to_mesh(o.data); bm.free()
    a=pts(o); z=a[:,2]; s=np.sign(a[:,0]); cx=s*(.106-.006*(z-.085)/.42); cy=-.014+.024*(z-.085)/.42; dx,dy=a[:,0]-cx,a[:,1]-cy; l=np.hypot(dx,dy); k=ss(.13,.3,z)*(.006+.007*ss(.38,.46,z)); a[:,0]+=dx/l*k; a[:,1]+=dy/l*k; put(o,a)
    pin=((z>.30)|(z<.05)).astype(float); grow=np.clip(np.exp(-((z-.13)/.06)**2)+.15,0,1); cloth(o,pin,grow,-.005,-.12,40,8,stiff=25,mass=.6); cut(o,(0,0,.014),(0,0,-1)); cut(o,(0,.05,.452),(0,-.10,1)); np.savez(W+'boots.npz',P=pts(o),F=pad(polys(o.data)))
print('done',round(time.time()-t0))
