import sys; sys.path.insert(0,'.'); import numpy as np, drawing as D, time; t=time.time(); body=sys.argv[1]; D.F.who(body)
d=np.load(f'suit-{body}.npz'); V,N,Q=d['V'].astype(float),d['N'].astype(float),d['Q']; R=D.relief(V)
# the two thin shells and the knuckles are real: a chamfer of 5 mm and a flat top
ramp=lambda s,w:np.clip(-s/w,0,1); V=V+N*(ramp(R['shell'],.0055)*.0050+ramp(R['kn'],.004)*.0025)[:,None]
f=V[Q]; k=np.cross(f[:,2]-f[:,0],f[:,3]-f[:,1]); M=np.zeros_like(V); [np.add.at(M,Q[:,i],k) for i in range(4)]; M/=np.linalg.norm(M,axis=1,keepdims=True)+1e-12; M*=np.sign((M*N).sum(1).mean()); N=np.where(((np.abs(R['shell'])<.012)|(np.abs(R['kn'])<.01))[:,None],M,N); np.savez_compressed(f'worn-{body}.npz',V=V.astype(np.float32),N=N.astype(np.float32),Q=Q)
sk=D.Skin(V,N,Q)
def dist(P,Nn,todo): # drawn on the right half; the left is its mirror
    s=np.where(P[:,0]<0,-1.,1.)[:,None]; m=np.hstack([s,s*0+1,s*0+1]); return s[:,0],D.strokes(sk,todo,Pq=P*m,Nq=Nn*m)
def drawn(P,Nn,who):
    W=D.WHO[who]
    if 'ALL' in W: return D.strokes(sk,W['ALL'],Pq=P,Nq=Nn)
    W=W if isinstance(W,dict) else dict(R=W,L=W); s,a=dist(P,Nn,W['R']); b=a if W['L'] is W['R'] else dist(P,Nn,W['L'])[1]; return np.where(s>0,a,b)
for who in sys.argv[2:]:
    a=drawn(V,N,who); T=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]); T=T[(np.abs(a[T]).min(1)<.0045)|(a[T]<0).any(1)]; u,x=np.unique(T,return_inverse=True); P,Nn,T=V[u],N[u],x.reshape(-1,3)
    e=np.sort(np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); ue,ie=np.unique(e,axis=0,return_inverse=True); k=len(T); ie=ie.ravel(); m=[ie[:k]+len(P),ie[k:2*k]+len(P),ie[2*k:]+len(P)]; P=np.vstack([P,(P[ue[:,0]]+P[ue[:,1]])/2]); Nn=np.vstack([Nn,Nn[ue[:,0]]+Nn[ue[:,1]]]); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True); T=np.vstack([np.stack([T[:,0],m[0],m[2]],1),np.stack([T[:,1],m[1],m[0]],1),np.stack([T[:,2],m[2],m[1]],1),np.stack(m,1)])
    P,M,T=D.cut(P,Nn,T,drawn(P,Nn,who)); np.savez_compressed(f'light-{body}-{who}.npz',P=P,N=M,T=T,d=a,**{k:v for k,v in R.items() if k not in('shell','kn')}); print('drawing',who,len(T),round(time.time()-t,1),'s')
