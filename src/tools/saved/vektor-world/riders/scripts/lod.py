# lod.py <pose>: the dense solids -> the two sizes of the game. Hidden faces out, then collapse, normals from the dense skin
import sys; sys.path.insert(0,'.')
import bpy,bmesh,numpy as np,glob; from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree
pose=sys.argv[1]; LAY=('base','panel','plate','matt','gloss','pale'); D={}
for f in sorted(glob.glob(f'{pose}-solid*.npz')):
    d=np.load(f)
    for n in LAY:
        if len(d[n+'F']): D.setdefault(n,[]).append((d[n+'P'],d[n+'F'],d[n+'N'],d['ph'] if n=='base' else np.zeros(len(d[n+'P'])),d['m'] if n=='base' else np.zeros(len(d[n+'P']))))
M={}
for n,L in D.items():
    o=0; F=[]
    for p,f,*_ in L: F.append(f+o); o+=len(p)
    P,N,ph,m=[np.concatenate([l[i] for l in L]) for i in (0,2,3,4)]; F=np.concatenate(F)
    _,i,inv=np.unique(np.round(P*5).astype(np.int64),axis=0,return_index=True,return_inverse=True); M[n]=[P[i],inv.reshape(-1)[F],N[i],ph[i],m[i]]
M0={n:[q[0],q[1],q[2]] for n,q in M.items()}
T={n:BVHTree.FromPolygons(P[:].tolist(),F.tolist()) for n,(P,F,*_) in M.items()}
for n,q in M.items():
    P,F,N=q[:3]; c=P[F].mean(1); nn=N[F].mean(1); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9; hid=np.zeros(len(F),bool)
    for m,t in T.items():
        if m==n: continue
        Fn=M0[m][2][M0[m][1]].mean(1); s=1
        for i in np.where(~hid)[0]:
            h=t.ray_cast((c[i]+nn[i]*.3).tolist(),nn[i].tolist(),60)
            if h[0] is not None and h[3]>5 and (Fn[h[2]]@nn[i])*s>0: hid[i]=True
    q[1]=F[~hid]; print(n,len(F),'seen',(~hid).sum())
A={n:np.linalg.norm(np.cross(P[F[:,2]]-P[F[:,0]],P[F[:,3]]-P[F[:,1]]),axis=1).sum() for n,(P,F,*_) in M.items()}; W=dict(base=.7,panel=1,plate=1.35,matt=.9,gloss=1.8,pale=2.2)
tot=sum(A[n]*W[n] for n in A)
import time; LOG=open("lod.log","w"); print("cull",time.process_time(),{n:len(q[1]) for n,q in M.items()},file=LOG,flush=True)
for name,B in (('lobby',34000),('road',9900)):
    out={}; total=0
    for n,(P,F,N,ph,m) in M.items():
        # crumbs, doubled and folded faces out: they cost triangles and hang the collapse
        sF=np.sort(F,1); F=F[(sF[:,0]!=sF[:,1])&(sF[:,1]!=sF[:,2])&(sF[:,2]!=sF[:,3])]; F=F[np.unique(np.sort(F,1),axis=0,return_index=True)[1]]
        lab=np.arange(len(P))
        while True:
            b=lab.copy(); q_=lab[F].min(1); [np.minimum.at(lab,F[:,c_],q_) for c_ in range(4)]; lab=lab[lab]
            if (b==lab).all(): break
        cnt=np.bincount(lab[F[:,0]],minlength=len(P)); F=F[cnt[lab[F[:,0]]]>(12 if n in('gloss','pale') else 60)]; nf=2*len(F)
        u,x=np.unique(F,return_inverse=True); me=bpy.data.meshes.new(n); me.from_pydata(P[u].tolist(),[],x.reshape(-1,4).tolist()); ob=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(ob)
        t=B*A[n]*W[n]/tot; c=nf; de=ob.modifiers.new('d','DECIMATE'); de.ratio=min(1,t/c); de.use_collapse_triangulate=True
        e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([v.co for v in e.vertices]); e.calc_loop_triangles(); G=np.array([l.vertices for l in e.loop_triangles]); k=KDTree(len(u))
        print(n,'dec',time.process_time(),len(G),file=LOG,flush=True)
        for i,p in enumerate(P[u]): k.insert(p,i)
        k.balance(); near=np.array([k.find(p)[1] for p in V]); Fn=np.cross(V[G[:,1]]-V[G[:,0]],V[G[:,2]]-V[G[:,0]]); ar=np.linalg.norm(Fn,axis=1); u_=Fn/(ar[:,None]+1e-9)
        # normals: every corner takes the big planes that meet there within 38 degrees, so plates stay flat and bevels carry the turn
        C=[[] for _ in V]; [C[v].append(f) for f,t3 in enumerate(G) for v in t3]; P2=V[G].reshape(-1,3); N2=np.zeros((len(P2),3))
        for f,t3 in enumerate(G):
            for j,v in enumerate(t3): z=[g for g in C[v] if u_[g]@u_[f]>.79]; N2[f*3+j]=(Fn[z]*ar[z][:,None]**.5).sum(0) if z else Fn[f]
        print(n,'norm',time.process_time(),file=LOG,flush=True)
        N2/=np.linalg.norm(N2,axis=1)[:,None]+1e-9; near=near[G.reshape(-1)]; out[n+'P']=P2; out[n+'F']=np.arange(len(P2)).reshape(-1,3); out[n+'N']=N2; total+=len(G)
        if n=='base': out['ph']=ph[u][near]; out['m']=m[u][near]
        bpy.data.objects.remove(ob)
    np.savez(f'{pose}-{name}.npz',**out); print(name,total,{n:len(out[n+'F']) for n in M})
