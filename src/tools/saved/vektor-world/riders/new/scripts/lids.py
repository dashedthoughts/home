"""helmets for the game: three, near and road, origin = middle of the helmet, no weights (bone 4, head). Slots: 0 shell, 1 glass, 2 rim and inside, 3 light"""
import sys; sys.path.insert(0,'.'); import bpy, numpy as np, json, figure as F, drawing, helmet, look, rig, poses2
from game import glb,OUT; from scipy.spatial import cKDTree
def onside(H,f,u,x0=.0,x1=.14):
    lo=np.zeros_like(f); hi=np.full_like(f,x1)
    for _ in range(40): m=(lo+hi)/2; k=F.gauge(np.stack([m,u,-f],-1),H)<1; lo=np.where(k,m,lo); hi=np.where(k,hi,m)
    return np.stack([lo,u,-f],-1)
def around(H,path,phi):
    (f0,u0),(f1,u1)=path; lo=np.full_like(phi,.02); hi=np.full_like(phi,.3); at=lambda r:np.stack([r*np.sin(phi),u0+(u1-u0)*(np.minimum(r*np.cos(phi),.12)-f0)/(f1-f0),-r*np.cos(phi)],-1)
    for _ in range(40): m=(lo+hi)/2; k=F.gauge(at(m),H)<1; lo=np.where(k,m,lo); hi=np.where(k,hi,m)
    return at(lo)
res={}
for kind in ('DROP','VISOR','BLADE'):
    H=F.HELM[kind]; S=helmet.S[kind]; fine,fn,_,_,_=helmet.build(kind,360,240); kd=cKDTree(fine)
    for lod,nu,nv in (('near',82 if kind=='VISOR' else 88,40),('road',38 if kind=='VISOR' else 42,20)):
        P,_=F.helmet(nu,nv,kind); nr,_u=P.shape[:2]; keep=[i for i in range(nr) if i<nv or i in (nv+1,nv+3)]; P=P[keep]; X=P.reshape(-1,3); Q=look.grid(P); T=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]); inner=np.arange(len(X))>=nv*nu
        def nor(X,T,sink=0): _,j=kd.query(X); return fn[j]
        # the pole is one point
        C=np.stack([-X[:,2],X[:,1]],1); g=drawing.poly(C,S['glass'],np.array([1.,1.])); g=np.where(inner,.05,g); a=X[T]; T=T[np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)>1e-9]
        N=nor(X,T); fnn=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); T=T if (fnn*N[T[:,0]]).sum()>0 else T[:,::-1]
        rim=inner[T].any(1); Pg,Ng,Tg=drawing.cut(X,N,T[~rim],g); Ps,Ns,Ts=drawing.cut(X,N,T[~rim],-g); parts=[(Ps,Ns,Ts,0),(X,N,T[rim],2)]
        if S['sink']:
            e=np.sort(np.vstack([Tg[:,[0,1]],Tg[:,[1,2]],Tg[:,[2,0]]]),1); ue,c=np.unique(e,axis=0,return_counts=True); ue=ue[c==1]; Pd=Pg-Ng*S['sink']; k=len(Pg); wt=np.vstack([np.c_[ue[:,0],ue[:,1],ue[:,1]+k],np.c_[ue[:,0],ue[:,1]+k,ue[:,0]+k]]); 
            u=np.unique(ue); wall=(np.vstack([Pg,Pd]),np.vstack([Ng,Ng]),np.vstack([wt,wt[:,::-1]]),2); parts.append(wall); Pg=Pd
        parts.append((Pg,Ng,Tg,1)); lp=S['light']; wd=np.array(S['w'])*(1 if lod=='near' else 1.35); rib=[]
        if kind=='VISOR': phi=np.radians(np.linspace(-104,104,40 if lod=='near' else 18)); c=around(H,lp,phi); rib.append((c,np.full(len(c),wd[0])))
        else:
            pts=[];w=[]
            for i in range(len(lp)-1):
                m=(6 if lod=='near' else 3) if kind=='DROP' else (4 if lod=='near' else 2); t=np.linspace(0,1,m+1)[(0 if i==0 else 1):]; pts+=[(lp[i][0]+(lp[i+1][0]-lp[i][0])*q,lp[i][1]+(lp[i+1][1]-lp[i][1])*q) for q in t]; w+=[wd[i]+(wd[i+1]-wd[i])*q for q in t]
            pts=np.array(pts); c=onside(H,pts[:,0],pts[:,1]); rib+=[(c,np.array(w)),(c*[-1,1,1],np.array(w))]
        for c,w in rib:
            n=fn[kd.query(c)[1]]; t=np.gradient(c,axis=0); s=np.cross(n,t); s/=np.linalg.norm(s,axis=1,keepdims=True); up=.0006 if lod=='near' else .0016; L=np.stack([c-s*w[:,None],c+s*w[:,None]],1).reshape(-1,3)+np.repeat(n,2,0)*up; i=np.arange(len(c)-1)*2; f=np.vstack([np.c_[i,i+1,i+3],np.c_[i,i+3,i+2]]); nn=np.repeat(n,2,0); k=np.cross(L[f[:,1]]-L[f[:,0]],L[f[:,2]]-L[f[:,0]]); f=f if (k*nn[f[:,0]]).sum()>0 else f[:,::-1]; parts.append((L,nn,f,3))
        VP,VN,VS,VT=[],[],[],[]; o=0
        for p,n,t,s in parts: u,x=np.unique(t,return_inverse=True); VP.append(p[u]); VN.append(n[u]); VS.append(np.full(len(u),s,np.uint8)); VT.append(x.reshape(-1,3)+o); o+=len(u)
        VP,VN,VS,VT=map(np.concatenate,(VP,VN,VS,VT)); np.savez_compressed(OUT+f'helmet-{kind}-{lod}.npz',P=VP.astype(np.float32),N=VN.astype(np.float32),slot=VS,T=VT.astype(np.uint16)); json.dump(dict(P=np.round(VP,5).ravel().tolist(),N=np.round(VN,3).ravel().tolist(),slot=VS.tolist(),T=VT.ravel().tolist()),open(OUT+f'helmet-{kind}-{lod}.json','w'),separators=(',',':')); glb(OUT+f'helmet-{kind}-{lod}.glb',VP,VN,VT); res[kind,lod]=len(VT); print(kind,lod,len(VT),'triangles',np.round(np.ptp(VP,axis=0)*1000).tolist())
d=np.load('worn-male.npz'); F.HAND=F.handframe(d['V'].astype(float)); b=F.Body(poses2.GAME); R,o,t,s=b.B['head']; print('helmet centre in the rest pose',np.round(R@(np.array(look.HEAD)-o)+t,4), 'turn',np.round(R,3).tolist())
