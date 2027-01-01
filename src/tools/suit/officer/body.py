"""The riders' body as Blender wants it (x, -z, y), points that lie on each other made one: body.py <src/game/render/suit> <work folder>"""
import re,json,base64,zlib,sys,numpy as np,io
def mod(f): t=open(sys.argv[1]+'/'+f).read(); return json.loads(t[t.index('export default ')+15:].rstrip().rstrip(';'))
def inf(s): return zlib.decompress(base64.b64decode(s),-15)
def mesh(u):
    n=int.from_bytes(u[0:2],'little'); t=int.from_bytes(u[2:4],'little')*3; h=u[4]; at=5; u=np.frombuffer(u,np.uint8)
    def raw(c):
        nonlocal at; o=u[at:at+c].astype(np.int64)|(u[at+c:at+2*c].astype(np.int64)<<8); at+=2*c; return o
    def sums(w): r=raw(n*w).reshape(w,n).T; z=np.where(r&1,-((r+1)>>1),r>>1); return np.cumsum(z,0)
    P=sums(3)/8000; O=sums(2)/127; x,y=O[:,0].copy(),O[:,1].copy(); z=1-abs(x)-abs(y); k=np.maximum(0,-z); x+=np.where(x<0,k,-k); y+=np.where(y<0,k,-k); N=np.stack([x,y,z],1); N/=np.linalg.norm(N,axis=1,keepdims=True)
    slot=None
    if h&1: slot=u[at:at+n].copy(); at+=n
    bones=None
    if h&2: bones=u[at:at+3*n].reshape(3,n).T.copy(); at+=3*n
    uv=None
    if h&4: uv=sums(2)/[4096,8192]
    I=raw(t); out=np.zeros(t,int); hi=0
    for i,v in enumerate(I.tolist()):
        out[i]=hi-v
        if out[i]==hi: hi+=1
    return dict(P=P,N=N,slot=slot,bones=bones,uv=uv,T=out.reshape(-1,3))

m=mesh(inf(mod('you-near.js')['body']['man']['near'])); P=m['P']; k=np.round(P*8000).astype(int); u,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel()
Q=np.zeros((len(u),3)); Q[inv]=P; W=np.zeros((len(u),25)); b=m['bones']; w=b[:,2]/64; W[inv]=0; W[inv,b[:,0]]=1-w; W[inv,b[:,1]]+=np.where(b[:,1]!=b[:,0],w,0); T=inv[m['T']]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
W/=W.sum(1,keepdims=True); np.savez(sys.argv[2]+'/body.npz',P=np.stack([Q[:,0],-Q[:,2],Q[:,1]],1),T=T,W=W); print(len(u),len(T))
