"""files for the game: game.py <body>. Rest pose, bone lengths and 25 bones of afoot.js/saddle.js. Metres, x his right, y up, -z ahead"""
import sys; sys.path.insert(0,'.'); import os, json, struct, base64, numpy as np, bpy, figure as F, look, poses2, rig, drawing, lie, helmet, maps
from scipy.spatial import cKDTree; from mathutils.bvhtree import BVHTree; from mathutils import Vector
OUT='../game/'; os.makedirs(OUT,exist_ok=True)
def pack(name,P,N,W,T,extra=None,uv=None):
    """as her-body.js: uint16 points, uint16 triangles, int16 x 16000, int8 normals, then slot, bone a, bone b, share of b in 255; uint16 index. And a glb with four bones a point"""
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); n=len(P); two=w[:,:2]/w[:,:2].sum(1,keepdims=True); slot=np.zeros(n,np.uint8) if extra is None else extra
    b=struct.pack('<HH',n,len(T))+np.round(P*16000).astype('<i2').tobytes()+np.round(N*127).astype('i1').tobytes()+np.stack([slot,o[:,0],o[:,1],np.round(two[:,1]*255)],1).astype(np.uint8).tobytes()+T.astype('<u2').tobytes(); b+=b'' if uv is None else np.stack([np.round(uv[:,0]*32768),np.round(uv[:,1]*65535)],1).astype('<u2').tobytes(); open(OUT+name+'.bin','wb').write(b); assert n<65536
    glb(OUT+name+'.glb',P,N,T,o,w,uv); return len(T)
def glb(path,P,N,T,J=None,W=None,uv=None):
    bins=[];acc=[];view=[];off=0
    def add(a,ct,ty,tg=None,mm=False):
        nonlocal off; r=a.tobytes(); r+=b'\0'*(-len(r)%4); view.append(dict(buffer=0,byteOffset=off,byteLength=len(r),**({'target':tg} if tg else {}))); off+=len(r); bins.append(r); d=dict(bufferView=len(view)-1,componentType=ct,count=len(a) if ty!='SCALAR' else a.size,type=ty)
        if mm: d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        acc.append(d); return len(acc)-1
    at=dict(POSITION=add(P.astype('<f4'),5126,'VEC3',34962,True),NORMAL=add(N.astype('<f4'),5126,'VEC3',34962)); j=dict(asset=dict(version='2.0'),scene=0,materials=[dict(name='SUIT')])
    if uv is not None: at['TEXCOORD_0']=add(uv.astype('<f4'),5126,'VEC2',34962)
    if J is not None:
        at.update(JOINTS_0=add(J.astype('u1'),5121,'VEC4',34962),WEIGHTS_0=add(W.astype('<f4'),5126,'VEC4',34962)); R=REST; hd=heads(); nodes=[dict(name=b,translation=[float(v) for v in hd[i]]) for i,b in enumerate(rig.BONES)]; ib=np.tile(np.eye(4,dtype='<f4'),(25,1,1)); ib[:,3,:3]=-np.array(hd); j.update(nodes=nodes+[dict(mesh=0,skin=0,name='body')],skins=[dict(joints=list(range(25)),inverseBindMatrices=add(ib.reshape(25,16),5126,'MAT4'))],scenes=[dict(nodes=list(range(26)))])
    else: j.update(nodes=[dict(mesh=0)],scenes=[dict(nodes=[0])])
    ix=add(T.astype('<u4').reshape(-1,1),5125,'SCALAR',34963); j['meshes']=[dict(primitives=[dict(attributes=at,indices=ix,material=0)])]; j.update(accessors=acc,bufferViews=view,buffers=[dict(byteLength=off)]); s=json.dumps(j,separators=(',',':')).encode(); s+=b' '*(-len(s)%4); B=b''.join(bins); open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(s)+len(B))+struct.pack('<II',len(s),0x4E4F534A)+s+struct.pack('<II',len(B),0x004E4942)+B)
REST=rig.REST
def heads():
    r=REST; m=dict(pelvis='root',waist='waist',chest='waist',neck='neck',head='neck',thigh='hip',knee='knee',shin='knee',hock='ankle',foot='ankle',toes='ball',upper='shoulder',elbow='elbow',fore='elbow',hand='wrist'); out=[]
    for b in rig.BONES: k,_,s=b.partition('.'); p=list(r[m[k]]); p[0]*=-1 if s=='L' else 1; out.append(p)
    return out
def few(P,Q,n,keep=None,sym=True):
    """collapse to n triangles; keep: points that should stay (0..1)"""
    me=bpy.data.meshes.new('d'); me.from_pydata(P.tolist(),[],Q.tolist()); o=bpy.data.objects.new('d',me); bpy.context.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=n/(len(Q)*(Q.shape[1]-2)); m.use_collapse_triangulate=True
    if sym: m.use_symmetry=True; m.symmetry_axis='X'
    if keep is not None: g=o.vertex_groups.new(name='k'); [g.add(np.where((keep>=a)&(keep<a+.1))[0].tolist(),float(a+.05),'REPLACE') for a in np.arange(0,1.01,.1)]; m.vertex_group='k'; m.vertex_group_factor=1.5; m.invert_vertex_group=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.empty(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',V); e.calc_loop_triangles(); T=np.empty(len(e.loop_triangles)*3,np.int32); e.loop_triangles.foreach_get('vertices',T); V=V.reshape(-1,3).astype(float); T=T.reshape(-1,3); bpy.data.objects.remove(o); return V,T
def strips(sk,todo,kd,W,V,Nrest,Vr,low,lift,step):
    """each stroke as a ribbon two points wide on the rest skin. returns P,N,W,T and the polyline"""
    PP,NN,WW,TT,lines=[],[],[],[],[]; tree=BVHTree.FromPolygons(low[0].tolist(),low[1].tolist()); n0=0
    for st in todo:
        pts=st['p']; cur=[sk.curve(a,b) for a,b in zip(pts,pts[1:])]; X=[];Wd=[];kink=[]
        for i,c in enumerate(cur):
            L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; m=max(1,int(np.ceil(L[-1]/step))); s=np.linspace(0,L[-1],m+1); c2=np.stack([np.interp(s,L,c[:,k]) for k in range(3)],1); w=np.interp(s,[0,L[-1]],[pts[i][3],pts[i+1][3]]); a=0 if i==0 else 1; X.extend(c2[a:]); Wd.extend(w[a:]); kink.append(len(X)-1)
        X=np.array(X); Wd=np.array(Wd); n=np.array([sk.near(x)[1] for x in X]); d=np.diff(X,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); 
        rows=[]
        for i in range(len(X)):
            a=d[max(i-1,0)]; b=d[min(i,len(d)-1)]; t=F.unit(a+b); s_=F.unit(np.cross(n[i],t)); mit=1/max(.55,np.linalg.norm(np.cross(np.cross(n[i],a),s_))*0+abs(np.dot(F.unit(np.cross(n[i],a)),s_))); cap=(st.get('cap',(0,0))[0] if i==0 else st.get('cap',(0,0))[1] if i==len(X)-1 else 0); t2=F.axis(n[i],cap)@s_; mit=mit if not cap else 1/np.cos(np.radians(cap)); rows.append((X[i]-t2*Wd[i]/2*mit,X[i],X[i]+t2*Wd[i]/2*mit) if WIDE(Wd.max()) else (X[i]-t2*Wd[i]/2*mit,X[i]+t2*Wd[i]/2*mit))
        E=np.array(rows); k=E.shape[1]; E=E.reshape(-1,3); q=[sk.near(x) for x in E]; E=np.array([a for a,_ in q]); En=np.array([b for _,b in q]); w=lie.share(kd,W,E); r,rn=rig.rest(E,En)
        Z=[]
        for p,m in zip(r,rn):
            h=tree.ray_cast(Vector(p+m*.02),Vector(-m),.05); off=lift if h[0] is None else max(np.dot(np.array(h[0])-p,m),0 if lift<.002 else -.004)+lift; Z.append(p+m*off)
        m=len(X); f=[]
        for i in range(m-1):
            for j in range(k-1): a=i*k+j; f+=[[a,a+1,a+k+1],[a,a+k+1,a+k]]
        f=np.array(f); Z=np.array(Z); fn=np.cross(Z[f[:,1]]-Z[f[:,0]],Z[f[:,2]]-Z[f[:,0]]); 
        if (fn*rn[f[:,0]]).sum()<0: f=f[:,::-1]
        PP.append(Z); NN.append(rn); WW.append(w); TT.append(f+n0); n0+=len(Z); c,cn=rig.rest(X,n); lines.append(dict(points=np.round(np.c_[c,Wd],4).tolist(),normals=np.round(cn,3).tolist(),kinks=[int(x) for x in kink[:-1]],caps=list(st.get('cap',(0,0)))))
    return np.vstack(PP),np.vstack(NN),np.vstack(WW),np.vstack(TT),lines
WIDE=lambda w:w>.030
def mirror(st): return dict(st,p=[((ch,a if ch=='P' else -a,b,w) if ch in 'FBT' else (ch,(-a[0],a[1],a[2]) if ch=='P' else a,b,w)) for ch,a,b,w in st['p']])
def flip(P,N,W,T,lines):
    ix=[rig.I[b.replace('.L','.#').replace('.R','.L').replace('.#','.R')] for b in rig.BONES]; m=np.array([-1,1,1]); l2=[dict(l,points=[[-p[0],*p[1:]] for p in l['points']],normals=[[-q[0],*q[1:]] for q in l['normals']],caps=[-c for c in l['caps']]) for l in lines]
    return np.vstack([P,P*m]),np.vstack([N,N*m]),np.vstack([W,W[:,ix]]),np.vstack([T,T[:,::-1]+len(P)]),lines+l2
if __name__=='__main__':
    body=sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); F.who(body); V,N,Q,W,kd=lie.skin(body); F.who(body); F.HAND=F.handframe(V); Vr,Nr=rig.rest(V,N); sk=drawing.Skin(V,N,Q); kr=cKDTree(Vr); rep={}
    # nobody looks under the helmet: the neck ends there
    top=V[:,1]<1.512; Qc=Q[top[Q].all(1)]; u,x=np.unique(Qc,return_inverse=True); Vc,Qc=Vr[u],x.reshape(-1,4); hand=(np.abs(V[u][:,0])>.33)&(V[u][:,1]<.88); foot=V[u][:,1]<.10; R=drawing.relief(V[u]); edge=np.exp(-(R['shell']/.007)**2); lod={}
    for name,n in (('near',29800),('road',10600)):
        keep=np.clip(.12+.55*hand*(1 if name=='near' else .3)+.25*foot+.35*edge,0,1); P,T=few(Vc,Qc,n,keep); D,j=kr.query(P,k=4); w=1/np.maximum(D,1e-5)**2; w/=w.sum(1,keepdims=True); No=np.einsum('nk,nkc->nc',w,Nr[j]); No/=np.linalg.norm(No,axis=1,keepdims=True); We=np.einsum('nk,nkb->nb',w,W[j]); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); 
        if (fn*No[T[:,0]]).sum()<0: T=T[:,::-1]
        lod[name]=(P,T,No,We); P0=np.einsum('nk,nkc->nc',w,V[j]); ix,uv,T2=maps.unwrap(P0,T); P2,N2,W2=P[ix],No[ix],We[ix]; rep[name]=pack(f'body-{body}-{name}',P2,N2,W2,T2,uv=uv); print('points with seams',len(P2)); print(body,name,rep[name],'points',len(P),'off the sculpt mm: median',round(np.median(D[:,0])*1000,2))
        np.savez_compressed(f'game-{body}-{name}.npz',P=P,T=T,N=No,W=We)
    pat={}
    for who,WH in drawing.WHO.items():
        rep[who]={}
        for name,lift,step in (('near',.0012,.012),('road',.0030,.022)):
            globals()['WIDE']=(lambda w:w>.030) if name=='near' else (lambda w:w>.040); r=strips(sk,WH['ALL'] if isinstance(WH,dict) else WH,kd,W,V,Nr,Vr,(lod[name][0],lod[name][1]),lift,step)
            if not isinstance(WH,dict): r=flip(*r)
            rep[who][name]=pack(f'light-{who}-{body}-{name}',r[0],r[1],r[2],r[3])
            np.savez_compressed(f'game-{body}-{name}-{who}.npz',P=r[0],N=r[1],W=r[2],T=r[3])
            if name=='near': pat[who]=r[4]
        print(who,rep[who])
    json.dump(dict(space='metres, game rest pose of afoot.js; x his right, y up, -z ahead',point='x, y, z, full width',body=body,patterns=pat),open(OUT+f'patterns-{body}.json','w'),separators=(',',':')); json.dump(rep,open(OUT+f'count-{body}.json','w'))
