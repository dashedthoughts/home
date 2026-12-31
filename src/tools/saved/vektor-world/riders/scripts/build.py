import math,numpy as np,bpy
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.geometry import delaunay_2d_cdt
import importlib,shape; from shape import *
ROW=np.array(ROWS,float); N=len(ROW)
# row spline, mirrored over the pole so the crown is round
tab=[]
def mir(c,odd): return np.concatenate([[ (-1 if odd else 1)*c[1],(-1 if odd else 1)*c[0]],[0 if odd else TOP],c,[2*c[-1]-c[-2]]]) if odd is not None else np.concatenate([[c[1],c[0]],[c[0]],c,[c[-1]]])
YS=mir(ROW[:,0],False); FS,RS,WS=[mir(ROW[:,k],True) for k in (1,2,3)]; N1,N2=[mir(ROW[:,k],None) for k in (4,5)]
def cr(A,s):
    s=np.clip(s,0,N-1e-6); i=np.floor(s).astype(int); t=s-i; j=i+2; a,b,c,d=A[j-1],A[j],A[j+1],A[np.minimum(j+2,len(A)-1)]
    return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
def Sf(az,s): # az 0 = ahead, 90 = right ear; s = 0 pole .. N
    c,sn=np.cos(az),np.sin(az); front=c>=0; X=np.where(front,cr(FS,s),cr(RS,s)); n=np.where(front,cr(N1,s),cr(N2,s)); W=cr(WS,s); r=((np.abs(sn)/np.maximum(W,1e-6))**n+(np.abs(c)/np.maximum(X,1e-6))**n)**(-1/n)
    return np.stack([r*sn,r*c,cr(YS,s)],-1) # x, f, y
def ch(az,s): return np.stack([s*np.sin(az),s*np.cos(az)],-1)
def un(u): return np.arctan2(u[...,0],u[...,1]),np.hypot(u[...,0],u[...,1])
def pt(u): return Sf(*un(np.asarray(u,float)))
def nor(u):
    u=np.asarray(u,float); h=.02; a=pt(u+[h,0])-pt(u-[h,0]); b=pt(u+[0,h])-pt(u-[0,h]); n=np.cross(a,b); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-12; q=pt(u); s=np.sign((n*q).sum(-1)); return n*s[...,None]
# look up places: a dense table per view, then a few steps of refinement
A,Q=np.meshgrid(np.linspace(0,math.pi,361),np.linspace(.02,N-.02,361)); UV=ch(A.ravel(),Q.ravel()); XYZ=pt(UV)
AX={'S':(1,2),'F':(0,2),'B':(0,2),'T':(0,1)}; TREE={}
def tree(v):
    if v not in TREE:
        k=AX.get(v); m=np.ones(len(UV),bool)
        if v=='F': m=XYZ[:,1]>=0
        if v=='B': m=XYZ[:,1]<=0
        if v=='T': m=nor(UV)[:,2]>.05
        idx=np.nonzero(m)[0]; t=KDTree(len(idx))
        for i in idx: t.insert((*XYZ[i,k],0) if k else tuple(XYZ[i]),int(i))
        t.balance(); TREE[v]=t
    return TREE[v]
def place(p):
    v,*c=p; c=[float(q) for q in c]
    if v in 'CR':
        a=0 if v=='C' else math.pi; lo,hi=.5,N-.01
        for _ in range(40):
            m=(lo+hi)/2
            if Sf(a,np.array(m))[2]>c[0]: lo=m
            else: hi=m
        return ch(a,lo)
    if v=='M': return min((ch(0 if c[0]>=0 else math.pi,s) for s in np.linspace(0,4,2000)),key=lambda u:abs(pt(u)[1]-c[0]))
    k=AX[v]; _,i,_=tree(v).find((*c[:2],0)); u=UV[i].copy(); t=np.array(c[:2])
    for _ in range(6):
        h=.01; J=np.stack([(pt(u+d)-pt(u-d))[list(k)]/(2*h) for d in ([h,0],[0,h])],1); r=t-pt(u)[list(k)]
        if abs(np.linalg.det(J))<.5: break
        du=np.linalg.solve(J,r); l=np.linalg.norm(du); du*=min(1,.15/max(l,1e-9)); u=u+du
        if np.linalg.norm(du)<1e-5: break
    if u[0]<0: u[0]=0
    return u
def near(q,u): # the place on the slices nearest to a point q, starting from u
    for _ in range(5):
        h=.01; J=np.stack([(pt(u+d)-pt(u-d))/(2*h) for d in ([h,0],[0,h])],1); du=np.linalg.lstsq(J,q-pt(u),rcond=None)[0]; l=np.linalg.norm(du); u=u+du*min(1,.2/max(l,1e-9))
    return u
def path(ps,step,close=False):
    """a line over the surface through places, evenly divided; returns chart points and which are corners"""
    U=[place(p) for p in ps]; out=[];cor=[]; n=len(ps); 
    for i in range(n if close else n-1):
        a,b=U[i],U[(i+1)%n]; pa,pb=ps[i],ps[(i+1)%n]; d=np.linalg.norm(pt(a)-pt(b)); k=max(1,int(round(d/step))); mid=abs(a[0])<1e-9 and abs(b[0])<1e-9
        out.append(a);cor.append(True)
        for j in range(1,k):
            t=j/k
            if pa[0]==pb[0] and pa[0] in 'SFBT': u=place((pa[0],*[x+(y-x)*t for x,y in zip(pa[1:3],pb[1:3])]))
            else:
                u=a+(b-a)*t; q=pt(a)+(pt(b)-pt(a))*t; nn=nor(u); u=near(q+nn*np.dot(pt(u)-q,nn),u)
                if mid: u=(a+(b-a)*t)
            if mid: u[0]=0
            out.append(u);cor.append(False)
    if not close: out.append(U[-1]);cor.append(True)
    return np.array(out),np.array(cor)
def inpoly(P,V):
    x,y=P[:,0],P[:,1]; r=np.zeros(len(P),bool); a=V; b=np.roll(V,-1,0)
    for (x0,y0),(x1,y1) in zip(a,b):
        c=((y0>y)!=(y1>y)); r^=c&(x<(x1-x0)*(y-y0)/((y1-y0) if y1!=y0 else 1e-12)+x0)
    return r
def rolled(U): # directions pointing inwards along the surface, for a closed line; on the middle line nothing moves sideways
    p=pt(U); n=nor(U); area=.5*np.sum(U[:,0]*np.roll(U[:,1],-1)-np.roll(U[:,0],-1)*U[:,1]); sg=1 if area>0 else -1
    m=np.abs(U[:,0])<1e-7; f=np.roll(p,-1,0)-p; b=p-np.roll(p,1,0); f/=np.linalg.norm(f,axis=1,keepdims=True)+1e-9; b/=np.linalg.norm(b,axis=1,keepdims=True)+1e-9
    # does the chart turn the hand round?
    out=[]
    for i in range(len(U)):
        def side(t): return np.cross(n[i],t)
        A_,B_=side(b[i]),side(f[i])
        mp,mn=m[i],m[(i+1)%len(U)]; mb=m[i-1]
        if m[i] and mn and not mb: v=A_
        elif m[i] and mb and not mn: v=B_
        elif m[i] and mb and mn: v=np.zeros(3)
        else:
            v=A_+B_; l=np.linalg.norm(v); v=v/l; v=v/max(.5,np.dot(v,A_))
        if m[i]: v=v*[0,1,1]
        out.append(v)
    out=np.array(out); test=[i for i in range(len(U)) if not m[i]][0]; u=near(p[test]+out[test]*1.0,U[test]); ok=inpoly(np.array([u]),U)[0]
    return out if ok else -out
class Mesh:
    def __init__(s): s.v=[];s.n=[];s.f=[];s.m=[];s.k={}
    def add(s,V,Nn,F,mat):
        o=len(s.v); s.v+=[tuple(x) for x in V]; s.n+=[tuple(x) for x in Nn]; s.f+=[tuple(int(i)+o for i in t) for t in F]; s.m+=[mat]*len(F); s.k[mat]=s.k.get(mat,0)+len(F)
def seg_d(p,poly):
    a,b=poly[:-1],poly[1:]; ab=b-a; t=np.clip(((p[:,None]-a)*ab).sum(-1)/(ab*ab).sum(-1),0,1); return np.linalg.norm(p[:,None]-(a+ab*t[...,None]),axis=-1).min(1)
HI={}
def plate(M,name,d,step,inner,low=-3,bev=1.3):
    low=d.get('low',low); bev,drop=d.get('bev',(bev,.8))
    U,_=path(d['edge'],step,True); H=path(d['hole'],step,True)[0] if 'hole' in d else None
    R=None
    if 'ridge' in d: Ur,_=path(d['ridge'][0],step); R=pt(Ur)
    def high(u):
        p=pt(u); e=np.full(len(u),float(d['e']))
        if R is not None: e+=d['ridge'][1]*(1-np.minimum(1,seg_d(p,R)/d['ridge'][2]))
        if 'kick' in d: a,b,h=d['kick']; t=np.clip((p[:,1]-a)/(b-a),0,1); e+=h*t*t
        if 'nose' in d: a,b,h=d['nose']; t=np.clip((p[:,1]-a)/(b-a),0,1); e-=h*t
        if 'lean' in d: a,b,h=d['lean']; t=np.clip((p[:,2]-a)/(b-a),0,1); e-=h*t
        return e
    HI[name]=high
    def skin(u,e): return pt(u)+nor(u)*e[:,None]
    loops=[(U,rolled(U))]+([(H,-rolled(H))] if H is not None else [])
    pts=[];cons=[];rim=[]
    for L_,ins in loops:
        inn=np.array([near(p+v*bev,u) for p,v,u in zip(pt(L_),ins,L_)]); inn[np.abs(L_[:,0])<1e-7,0]=0; k=len(pts); pts+=list(inn); n=len(inn); cons+=[(k+i,k+(i+1)%n) for i in range(n)]; rim.append((L_,ins,inn))
    outer=rim[0][2]
    if R is not None:
        ok=inpoly(Ur,outer); k=len(pts); pts+=list(Ur); cons+=[(k+i,k+i+1) for i in range(len(Ur)-1)]
    # points inside, on rings of nearly equal distance
    fixed=pt(np.array(pts)); cand=[]
    for s in np.arange(0.35,N,inner/24.):
        c=pt(ch(np.linspace(0,math.pi,60),np.full(60,s))); l=np.linalg.norm(np.diff(c,axis=0),axis=1).sum(); k=max(2,int(l/inner)); cand+=list(ch((np.arange(k+1)+0)/k*math.pi,np.full(k+1,s)))
    cand=np.array(cand); keep=inpoly(np.where(np.abs(cand[:,:1])<1e-6,[[1e-6,0]],0)+cand,outer)
    if H is not None: keep&=~inpoly(cand,rim[1][2])
    cand=cand[keep]; 
    if len(cand): cp=pt(cand); dd=np.min(np.linalg.norm(cp[:,None]-fixed[None],axis=-1),1); cand=cand[dd>inner*.55]
    P2=np.array(pts+[c for c in cand]); r=delaunay_2d_cdt([Vector(p) for p in P2],cons,[],0,1e-7); V=np.array([tuple(p) for p in r[0]]); T=[f for f in r[2]]
    c=np.array([V[list(f)].mean(0) for f in T]); keep=inpoly(c,outer)
    if H is not None: keep&=~inpoly(c,rim[1][2])
    T=[f for f,k in zip(T,keep) if k]; V[np.abs(V[:,0])<1e-6,0]=0; e=high(V); X=skin(V,e)
    # every corner has the slope of its own side of the ridge
    VV=[];NN=[];FF=[]
    for f in T:
        f=list(f); a,b,c_=X[f]; g=np.cross(b-a,c_-a); base=nor(V[f]); 
        if np.dot(g,base[0])<0: f=[f[0],f[2],f[1]]; base=base[[0,2,1]]
        cen=V[f].mean(0); w=V[f]+(cen-V[f])*.12; h=.02; q=np.concatenate([w,w+[h,0],w+[0,h]]); E=high(q); PQ=pt(q); nw=[]
        for i in range(3):
            du,dv=PQ[3+i]-PQ[i],PQ[6+i]-PQ[i]; Jm=np.stack([du,dv]); gr=np.linalg.lstsq(Jm,np.array([E[3+i]-E[i],E[6+i]-E[i]]),rcond=None)[0]; v=base[i]-gr; nw.append(v/np.linalg.norm(v))
        o=len(VV); VV+=[X[i] for i in f]; NN+=nw; FF.append((o,o+1,o+2))
    M.add(VV,NN,FF,d['mat'])
    for L_,ins,inn in rim: # broken edge and wall
        n=len(L_); ei=high(inn); eo=high(L_); nn=nor(L_); a=skin(inn,ei); b=skin(L_,eo-drop); lo=skin(L_,np.full(n,float(low))); mid=nn-ins; mid/=np.linalg.norm(mid,axis=1,keepdims=True); m=np.abs(L_[:,0])<1e-7; F=[]
        for i in range(n):
            j=(i+1)%n
            if m[i] and m[j]: continue
            F+=[(i,j,n+j),(i,n+j,n+i),(n+i,n+j,2*n+j),(n+i,2*n+j,2*n+i)]
        out=-ins; ln=np.linalg.norm(out,axis=1,keepdims=True); out=out/np.maximum(ln,1e-6); W=np.concatenate([a,b,lo]); nr=np.concatenate([nor(inn),mid,out]); G=[]
        for t in F: g=np.cross(W[t[1]]-W[t[0]],W[t[2]]-W[t[0]]); G.append(t if np.dot(g,nr[list(t)].sum(0))>=0 else (t[0],t[2],t[1]))
        q=lambda w:[t for t in G if (max(t)<2*n)==w]; M.add(W,nr,q(True),d['mat'] if d['mat']=='glass' else 'edge'); M.add(W,nr,q(False),d['mat'])
def ribbon(M,d,step,mat,flat=False):
    U,_=path(d['path'],step); p=pt(U); n=nor(U); t=np.gradient(p,axis=0); s=np.cross(n,t); s/=np.linalg.norm(s,axis=1,keepdims=True); k=len(p); w=np.linspace(*d['w'],k)[:,None]/2
    for i in range(1,k-1): # corners keep their width
        a=p[i]-p[i-1]; a/=np.linalg.norm(a); b=p[i+1]-p[i]; b/=np.linalg.norm(b); w[i]/=max(.6,math.sqrt((1+np.dot(a,b))/2))
    X=[];NN=[]; up=HI[d['on']](U)[:,None] if 'on' in d else 0
    cols=[(-1,d['e']-.5),(-.6,d['e']),(.6,d['e']),(1,d['e']-.5)] if not flat else [(-1,d['e']),(1,d['e'])]
    for c,e in cols: X.append(p+s*w*c+n*(e+up)); NN.append(n+s*c*(.5 if not flat else 0))
    X=np.concatenate(X); NN=np.concatenate(NN); NN/=np.linalg.norm(NN,axis=1,keepdims=True); F=[]
    for c in range(len(cols)-1):
        for i in range(k-1): a,b=c*k+i,(c+1)*k+i; F+=[(a,b,b+1),(a,b+1,a+1)]
    F=[t if np.dot(np.cross(X[t[1]]-X[t[0]],X[t[2]]-X[t[0]]),NN[t[0]])>0 else (t[0],t[2],t[1]) for t in F]; M.add(X,NN,F,mat)
def chin(M,ch_=1.4,fine=True):
    """flat planes; every inner edge is broken 1.4 mm"""
    g=[[ (lambda u:pt(u)+nor(u)*q[-1])(place(q[:-1])) for q in r] for r in CHIN]; inn=[]; 
    g.append([ (lambda u:pt(u)-nor(u)*3)(place(q[:-1])) for q in CHIN[2]]); g.insert(0,[ (lambda u:pt(u)-nor(u)*3)(place(q[:-1])) for q in CHIN[0]]); G=np.array(g); nr,nc=G.shape[:2]; G[:,0,1:]=G[:,1,1:] # the middle plane is flat from side to side
   
    end=np.array([(lambda u:pt(u)-nor(u)*3)(place(r[-1][:-1])) for r in CHIN]); tri=[]
    def quad(a,b,c,d):
        # inset by the chamfer, so that the planes stay flat and the edges get their own strip
        q=np.array([a,b,c,d]); m=q.mean(0); n=np.cross(c-a,d-b); n/=np.linalg.norm(n); n=n if np.dot(n,m)>0 or abs(np.dot(n,m))<1 else -n; return q,n
    qs={}
    for r in range(nr-1):
        for c in range(nc-1): qs[r,c]=quad(G[r,c],G[r,c+1],G[r+1,c+1],G[r+1,c])
    # corner points of every plane, drawn in
    ins={}
    for k,(q,n) in qs.items():
        o=[]
        for i in range(4):
            a,b,c=q[i-1],q[i],q[(i+1)%4]; u=(a-b)/max(1e-6,np.linalg.norm(a-b)); v=(c-b)/max(1e-6,np.linalg.norm(c-b)); s=np.linalg.norm(np.cross(u,v)); p=b+(u+v)*ch_/max(.4,s)
            if abs(b[0])<1e-6: p=b+(v if abs(c[0])>1e-6 and i in(3,) else u if abs(a[0])>1e-6 else v)*0; p=b+ (np.array([0,0,0]) if True else 0); oth=a if abs(a[0])<1e-6 else c; w=oth-b; p=b+w/np.linalg.norm(w)*ch_*1.0
            o.append(p)
        ins[k]=np.array(o)
    for k,(q,n) in qs.items(): M.add(ins[k],[n]*4,[(0,1,2),(0,2,3)] if np.dot(np.cross(ins[k][1]-ins[k][0],ins[k][2]-ins[k][0]),n)>0 else [(0,2,1),(0,3,2)],'chin')
    def strip(p,n):
        t=[(0,1,2),(0,2,3)]; p=np.array(p); 
        M.add(p,n,t if np.dot(np.cross(p[1]-p[0],p[2]-p[0]),sum(n))>0 else [(0,2,1),(0,3,2)],'chin')
    for r in range(nr-1):
        for c in range(nc-2): A_,B_=ins[r,c],ins[r,c+1]; na,nb=qs[r,c][1],qs[r,c+1][1]; strip([A_[1],B_[0],B_[3],A_[2]],[na,nb,nb,na])
    for c in range(nc-1):
        for r in range(nr-2): A_,B_=ins[r,c],ins[r+1,c]; na,nb=qs[r,c][1],qs[r+1,c][1]; strip([A_[3],A_[2],B_[1],B_[0]],[na,na,nb,nb])
    for r in range(nr-2):
        for c in range(nc-2):
            ks=[(r,c),(r,c+1),(r+1,c+1),(r+1,c)]; strip([ins[ks[0]][2],ins[ks[1]][3],ins[ks[2]][0],ins[ks[3]][1]],[qs[k][1] for k in ks])
    E=[G[0][-1],*[G[i][-1] for i in range(1,nr-1)],G[-1][-1]]; W=[*G[1:-1,-1],*end]; k=len(end); F=[]
    n=np.array(W[0])*0+[.2,-1,-.1]; n/=np.linalg.norm(n)
    for i in range(k-1): F+=[(i,i+1,k+i+1),(i,k+i+1,k+i)]
    F=[t if np.dot(np.cross(W[t[1]]-W[t[0]],W[t[2]]-W[t[0]]),n)>0 else (t[0],t[2],t[1]) for t in F]; M.add(W,[n]*len(W),F,'chin')
def core(M,step):
    """what shows in the gaps: a dark skin 3 mm down, to the rim, and the way in round the neck"""
    Ue,_=path(RIM,step); U=[];az=np.linspace(0,math.pi,max(12,int(300/step))); ea,es=un(Ue); o=np.argsort(ea); s1=np.interp(az,ea[o],es[o]); ks=np.linspace(0,1,max(8,int(230/step))); 
    V=[];Nn=[];F=[]; k=len(az)
    for q in ks: u=ch(az,q*s1); V+=list(pt(u)-nor(u)*3 if q else np.repeat(pt(u[:1])-[[0,0,3]],k,0)); Nn+=list(nor(u) if q else np.repeat([[0,0,1.]],k,0))
    u=ch(az,s1); c=pt(u); n=nor(u); V+=list(c-n*3.0); Nn+=list(n*.3+[0,0,-1]); V+=list(c*[.84,.86,1]+[0,0,3]); Nn+=list(-n*.3+[0,0,-1]); V+=list(c*[.74,.76,1]+[0,0,34]); Nn+=list(-n)
    R=len(V)//k; allu=np.concatenate([ch(az,q*s1) for q in ks]); hid=np.zeros(len(allu),bool); E_=[path(d['edge'],step,True)[0] for d in P.values()]; hid=[inpoly(allu+[[1e-6,0]],q) for q in E_]
    for r in range(R-1):
        if r==len(ks)-1: continue
        for i in range(k-1):
            a,b=r*k+i,(r+1)*k+i
            if r+1<len(ks) and any(q[[a,a+1,b,b+1]].all() for q in hid): continue
            F+=[(a,b,b+1),(a,b+1,a+1)]
    F=[t if np.dot(np.cross(np.array(V[t[1]])-V[t[0]],np.array(V[t[2]])-V[t[0]]),Nn[t[1]])>=0 else (t[0],t[2],t[1]) for t in F if np.linalg.norm(np.cross(np.array(V[t[1]])-V[t[0]],np.array(V[t[2]])-V[t[0]]))>1e-6]; M.add(V,Nn,F,'core')
def road(): return helmet(17,27,16,28,True,road=True)
def helmet(step=7,inner=10,lines=6,corestep=9,flat=False,road=False):
    M=Mesh(); core(M,corestep)
    for k,d in P.items(): plate(M,k,d,step,inner)
    chin(M)
    for k,d in PALE.items():
        if not(road and k=='bolt'): ribbon(M,d,lines,'pale',flat)
    ribbon(M,SLOT_,lines,'glass',True)
    for k,d in L.items(): ribbon(M,dict(d,w=tuple(max(x,3.2) for x in d['w'])) if road else d,lines,'light',flat)
    for k,d in ({} if road else SLIT).items(): ribbon(M,d,9,'core',True)
    n=len(M.v); half=len(M.f); V=np.array(M.v); NN=np.array(M.n); V2=V*[-1,1,1]; N2=NN*[-1,1,1]; M.v=np.concatenate([V,V2]); M.n=np.concatenate([NN,N2]); M.f=M.f+[(a+n,c+n,b+n) for a,b,c in M.f]; M.m=M.m*2; M.tris=len(M.f); M.by={k:2*v for k,v in M.k.items()}; return M
