# Concept figure as solids. Space of the game: metres, x right, y up, -z ahead. Everything typed in millimetres.
import numpy as np
F=np.float32; mm=.001
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def unit(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def curve(rows,n=300):
    R=np.asarray(rows,float); t=R[:,0]; T=np.linspace(t[0],t[-1],n); m=np.gradient(R,t,axis=0); i=np.clip(np.searchsorted(t,T,'right')-1,0,len(t)-2); h=t[i+1]-t[i]; s=((T-t[i])/h)[:,None]; h=h[:,None]
    V=(1+2*s)*(1-s)**2*R[i]+s*(1-s)**2*h*m[i]+s*s*(3-2*s)*R[i+1]+s*s*(s-1)*h*m[i+1]; V[:,0]=T; return V
def loft(s,u,v,C,sq=2.2):
    """C: s, +u, -u, +v, -v, middle v, middle u"""
    g=lambda i:np.interp(s,C[:,0],C[:,i]).astype(F); u=u-g(6); v=v-g(5); a=np.where(u>0,g(1),g(2)); b=np.where(v>0,g(3),g(4)); q=np.hypot(u,v); r=np.maximum((np.abs(u)/a)**sq+(np.abs(v)/b)**sq,1e-9)**(1/sq); d=np.where(q<1e-3,-np.minimum(a,b),q*(1-1/r)); d*=np.where(r>.3,1,1)
    e=np.maximum(C[0,0]-s,s-C[-1,0]); return np.where(e>0,np.hypot(np.maximum(d,0),e),np.maximum(d,e))
def egg(p,c,r,turn=None):
    d=p-np.asarray(c,F)
    if turn is not None: d=d@turn.astype(F)
    r=np.asarray(r,F); a=np.linalg.norm(d/r,axis=1); b=np.linalg.norm(d/(r*r),axis=1); return a*(a-1)/np.maximum(b,1e-6)
def rot(x=0,y=0,z=0):
    x,y,z=np.radians([x,y,z]); cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z); return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def rod(p,a,b,ra,rb): a,b=np.asarray(a,F),np.asarray(b,F); d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); return np.linalg.norm(p-a-t[:,None]*d,axis=1)-(ra+(rb-ra)*t)
def chain(p,Q,k=6):
    o=None
    for a,b in zip(Q,Q[1:]): d=rod(p,a[:3],b[:3],a[3],b[3]); o=d if o is None else smin(o,d,k)
    return o
def poly(x,y,Q,r=0):
    """signed distance to a closed outline, minus = inside; r rounds its corners"""
    Q=np.asarray(Q,F); d=np.full(len(x),1e9,F); ins=np.zeros(len(x),bool); n=len(Q)
    for i in range(n):
        a,b=Q[i],Q[(i+1)%n]; ex,ey=b-a; wx,wy=x-a[0],y-a[1]; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9),0,1); d=np.minimum(d,np.hypot(wx-ex*t,wy-ey*t)); c=(a[1]<=y)!=(b[1]<=y); k=c&((x-a[0])<ex*(y-a[1])/(ey if abs(ey)>1e-9 else 1e-9)); ins^=k
    return np.where(ins,-d,d)-0*r
def way(x,y,Q):
    d=np.full(len(x),1e9,F)
    for a,b in zip(Q,Q[1:]):
        ex,ey=b[0]-a[0],b[1]-a[1]; wx,wy=x-a[0],y-a[1]; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9),0,1); d=np.minimum(d,np.hypot(wx-ex*t,wy-ey*t))
    return d
# ------------------------------------------------- the man of 1.86 m, millimetres
#        s over the hip, half width x2, front, back, middle to the front, middle aside
TRUNK=[(-95,66,66,58,66,0,0),(-60,122,122,84,92,0,0),(-20,156,156,98,108,0,0),(20,164,164,98,110,2,0),(70,158,158,95,100,6,0),(110,150,150,91,91,9,0),(150,146,146,91,88,10,0),(200,151,151,98,92,6,0),(260,164,164,112,96,1,0),(320,183,183,120,104,-3,0),(380,197,197,123,110,-6,0),(430,200,200,119,112,-8,0),(480,186,186,104,108,-9,0),(520,150,150,90,104,-8,0),(552,104,104,78,90,-4,0),(585,70,70,67,74,2,0),(620,63,63,65,67,8,0),(690,62,62,64,64,14,0)]
UPPER=[(-30,52,50,52,56,0,0),(0,62,56,60,64,0,0),(60,66,52,62,64,0,0),(120,56,47,59,58,0,0),(190,49,44,55,54,0,0),(250,45,43,46,50,0,0),(300,45,43,41,47,0,0),(326,41,39,37,41,0,0)]
FORE=[(-22,41,40,38,43,0,0),(20,51,45,48,48,0,0),(60,57,46,51,48,0,0),(120,50,41,45,44,0,0),(180,40,34,38,37,0,0),(230,33,29,34,33,0,0),(270,30,28,33,32,0,0)]
THIGH=[(-50,74,62,70,80,0,0),(0,92,82,90,98,0,0),(60,97,82,98,98,0,0),(130,94,77,98,93,0,0),(220,86,69,91,84,0,0),(310,73,61,78,72,0,0),(380,63,56,64,62,0,0),(451,58,54,56,57,0,0),(488,52,48,48,50,0,0)]
SHIN=[(-34,49,47,46,50,0,0),(0,54,51,50,55,0,0),(50,54,49,48,62,0,0),(110,56,50,46,72,0,0),(160,54,48,44,71,0,0),(230,47,42,40,58,0,0),(300,40,36,36,46,0,0),(360,36,33,35,42,0,0),(425,36,34,37,44,0,0)]
#      along the foot from the ankle to the front: out, in, up, down(from the middle line), middle height over the sole, middle aside
FOOT=[(-78,24,26,38,38,42,-5),(-64,34,36,52,42,46,-5),(-10,38,39,62,48,50,-4),(45,38,37,47,42,44,0),(100,45,41,35,34,36,4),(150,46,41,28,28,30,6),(184,38,36,23,22,25,6),(200,28,27,16,16,21,5)]
_k=dict(UPPER=289/300,FORE=266/267,THIGH=440/451,SHIN=421/433)
CUR={k:curve([(r[0]*_k.get(k,1),*r[1:]) for r in v]) for k,v in dict(TRUNK=TRUNK,UPPER=UPPER,FORE=FORE,THIGH=THIGH,SHIN=SHIN).items()}
FC=curve([(a,b,c,d,e,f,g) for a,b,c,d,e,f,g in FOOT])
RAD=dict(upper=55,fore=46,thigh=85,shin=58)
LEN=dict(upper=289,fore=266,thigh=440,shin=421); ANK=85
class Man:
    """pose: spine = list of (s, lean forward deg); at = hip middle; sides: R and L, each written as if it were the right one: hip and shoulder come from the trunk; hand target or directions"""
    def __init__(o,pose):
        o.p=pose; S=np.linspace(-140,760,181); th=np.radians(np.interp(S,*zip(*pose['spine']))); k=np.ones(9)/9; th=np.convolve(np.pad(th,4,'edge'),k,'valid'); yaw=np.radians(pose.get('yaw',0)); ro=np.radians(np.interp(S,*zip(*pose.get('roll',[(0,0),(1,0)]))))
        T=np.stack([np.sin(ro)*np.cos(th),np.cos(ro)*np.cos(th),-np.sin(th)],1); Fr=np.stack([0*th,-np.sin(th),-np.cos(th)],1); Fr=Fr-(Fr*T).sum(1,keepdims=True)*T; Fr/=np.linalg.norm(Fr,axis=1,keepdims=True); i0=np.argmin(abs(S)); d=S[1]-S[0]
        C=np.concatenate([np.zeros((1,3)),np.cumsum((T[1:]+T[:-1])/2*d,0)]); C=C-C[i0]+np.asarray(pose['at'],float)*1000; X=np.cross(T,Fr)*1.0; X=np.cross(Fr,T); X=np.where(X[:,:1]<0,-X,X)
        o.S,o.C,o.T,o.Fr,o.X=S,C,T,Fr,X; o.sides={}
        for n,sg in (('R',1),('L',-1)): o.sides[n]=o.limb(pose[n],sg)
        hd=pose['head']; o.head=(o.C[-1] if 'pos' not in hd else np.asarray(hd['pos'])*1000, rot(*hd.get('turn',(0,0,0))))
    def on(o,s,x=0,v=0,sg=1):
        i=lambda A:np.array([np.interp(s,o.S,A[:,k]) for k in range(3)]); p=i(o.C)+i(o.X)*x*sg+i(o.Fr)*v; return p*np.array([sg,1,1])
    def limb(o,q,sg):
        L={}; m=np.array([sg,1,1])
        def ik(a,b,la,lb,h):
            d=b-a; D=np.linalg.norm(d); D2=min(D,(la+lb)*.9995); u=d/D; f=(la*la-lb*lb+D2*D2)/(2*D2); g=np.sqrt(max(0,la*la-f*f)); h=np.asarray(h,float); k=unit(h-u*(h@u)); return a+u*f+k*g, a+u*D2
        hip=np.asarray(q['hipj'],float)*1000 if 'hipj' in q else o.on(0,92,0,sg); sh=o.on(*q.get('sh',(500,190,4)),sg) if 'shj' not in q else np.asarray(q['shj'],float)*1000
        ank=np.asarray(q['ankle'],float)*1000; kn,ank=ik(hip,ank,LEN['thigh'],LEN['shin'],q['knee']); 
        wr=np.asarray(q['wrist'],float)*1000; el,wr=ik(sh,wr,LEN['upper'],LEN['fore'],q['elbow'])
        def fr(a,b,f): w=unit(b-a); f=np.asarray(f,float); f=unit(f-w*(f@w)); return a,w,f,np.cross(w,f)
        bend=lambda a,b,c:unit((b-a)/np.linalg.norm(b-a)-(c-b)/np.linalg.norm(c-b)+1e-6)
        kf=q.get('kneef'); kf=bend(hip,kn,ank) if kf is None else np.asarray(kf,float); L['thigh']=fr(hip,kn,kf); L['shin']=fr(kn,ank,kf if q.get('kneef') is not None else kf)
        af=np.asarray(q['armf'],float) if 'armf' in q else -bend(sh,el,wr); L['upper']=fr(sh,el,af); L['fore']=fr(el,wr,np.asarray(q.get('foref',af),float))
        Tm=np.array([np.interp(490,o.S,o.T[:,k]) for k in range(3)])*m; Xm=np.array([np.interp(490,o.S,o.X[:,k]) for k in range(3)])*m*sg; ca=unit(Tm*q.get('capk',.5)-unit(el-sh)*(1-q.get('capk',.5))); cl=unit(Xm-ca*(Xm@ca)); cf=np.cross(ca,cl); L['cap']=(sh,ca,cf,cl)
        t=unit(q['toe']); up=np.asarray(q.get('up',(0,1,0)),float); up=unit(up-t*(up@t)); L['foot']=(ank,t,up,np.cross(t,up)) # along, up, outside
        hy,hz=unit(q['handy']),np.asarray(q['handz'],float); hz=unit(hz-hy*(hz@hy)); L['hand']=(wr,hy,hz,np.cross(hz,hy)); L['grip']=q.get('grip',False)
        kb=unit(np.asarray(q['kneef'],float)) if 'kneef' in q else bend(hip,kn,ank); al=unit((ank-hip)-kb*((ank-hip)@kb)); L['kneecap']=(kn,al,kb,np.cross(al,kb)); eb=bend(sh,el,wr); al=unit((wr-sh)-eb*((wr-sh)@eb)); L['elbowcap']=(el,al,eb,np.cross(al,eb)); return L
def ask(man,P,want=False):
    """P in millimetres. returns the skin distance, and for each region its own distance and local places"""
    P=P.astype(F); N=len(P); Rg={}; 
    # trunk
    k=np.arange(0,181,6); C=man.C[k].astype(F); best=np.zeros(N,int); bd=np.full(N,1e18,F)
    for j,c in enumerate(C):
        if not(-140<=man.S[k[j]]<=720): continue
        d=((P-c)**2).sum(1); m=d<bd; bd[m]=d[m]; best[m]=j
    s=man.S[k[best]].astype(F); I=lambda A,s:np.stack([np.interp(s,man.S,A[:,j]) for j in range(3)],1).astype(F)
    for _ in range(3): s=np.clip(s+((P-I(man.C,s))*I(man.T,s)).sum(1),-140,760)
    q=P-I(man.C,s); x=(q*I(man.X,s)).sum(1); v=(q*I(man.Fr,s)).sum(1); ax=np.abs(x); L=np.stack([ax,s,v],1)
    d=loft(s,x,v,CUR['TRUNK'],2.35)
    d=smin(d,egg(L,(84,428,78),(96,74,40),rot(8,14,10)),26)                       # breast
    d=smin(d,egg(L,(148,350,-34),(48,140,66),rot(0,0,-9)),34)                       # the broad back muscle down to the ribs
    d=smin(d,egg(L,(94,440,-84),(70,88,42),rot(-6,-10,10)),30)                     # shoulder blade
    d=smin(d,chain(L,[(18,610,-26,34),(80,572,-26,38),(150,548,-10,42),(196,532,0,42)],20),30)  # neck to shoulder
    d=smin(d,chain(L,[(34,60,-72,26),(35,180,-66,30),(38,300,-84,30)],10),22)      # cords beside the spine
    d=smax(d,-chain(L,[(0,80,-124,15),(0,200,-112,14),(0,380,-140,14)],10),26)     # furrow
    d=smax(d,-chain(L,[(0,330,136,9),(0,470,134,9)],10),18)                         # between the breasts
    d=smin(d,rod(L,(0,-22,-26),(70,-26,-24),86,82),36)                               # the seat is one flat cushion of cloth, no cleft
    T=d; Rg['trunk']=(d,x,s,v); D=d
    for n,sg in (('R',1),('L',-1)):
        A=P*np.array([sg,1,1],F); LL=man.sides[n]; side=x*sg; sd={}
        def loc(name): a,w,f,u=LL[name]; r=A-a.astype(F); return r@w.astype(F),r@f.astype(F),r@u.astype(F)
        s1,v1,u1=loc('thigh'); d=loft(s1,u1,v1,CUR['THIGH'],2.15); l=np.stack([u1,s1,v1],1)
        d=smin(d,egg(l,(-34,382,34),(30,62,34),rot(0,0,-8)),20); d=smin(d,egg(l,(38,350,34),(30,80,32),rot(0,0,6)),22) # over the knee, both sides
        hp=man.on(-6,86,-40,sg).astype(F); lo=(LL['thigh'][0]+LL['thigh'][1]*96-LL['thigh'][2]*22).astype(F); g=rod(A,hp,lo,77,73); d=smin(d,g,34)  # the seat: one muscle from the pelvis into the thigh, whatever the bend
        sd['thigh']=(d,u1,s1,v1)
        s2,v2,u2=loc('shin'); d=loft(s2,u2,v2,CUR['SHIN'],2.15); l=np.stack([u2,s2,v2],1); d=smin(d,egg(l,(0,-6,34),(38,46,26)),18); d=smin(d,egg(l,(26,120,-44),(32,86,32)),16); d=smin(d,egg(l,(-24,128,-44),(30,92,32)),16); sd['shin']=(d,u2,s2,v2)
        s3,v3,u3=loc('foot'); d=loft(s3,u3,v3+ANK,FC,2.5); d=smin(d,chain(np.stack([u3,s3,v3],1),[(0,2,70,41),(0,-2,0,42)],8),24); sd['foot']=(d,u3,s3,v3+ANK)
        s4,v4,u4=loc('upper'); d=loft(s4,u4,v4,CUR['UPPER'],2.15); l=np.stack([u4,s4,v4],1); d=smin(d,egg(l,(6,24,0),(58,90,68),rot(0,0,4)),26); d=smin(d,egg(l,(0,165,24),(38,82,36)),18); d=smin(d,egg(l,(6,140,-26),(38,90,36)),18); sd['upper']=(d,u4,s4,v4)
        s5,v5,u5=loc('fore'); d=loft(s5,u5,v5,CUR['FORE'],2.15); l=np.stack([u5,s5,v5],1); d=smin(d,egg(l,(0,2,-22),(30,42,26)),16); sd['fore']=(d,u5,s5,v5)
        a,w,f,u=LL['hand']; r=A-a.astype(F); hs,hv,hu=r@w.astype(F),r@f.astype(F),r@u.astype(F); l=np.stack([hu,hs,hv],1); near=np.linalg.norm(l-np.array([0,80,0],F),axis=1)<190; e=np.full(N,1e3,F)
        if near.any(): e[near]=hand(l[near],LL['grip'])
        sd['hand']=(e,hv,hs,hu)
        for cp,rr in (('kneecap',150),('elbowcap',120),('cap',160)): a_,w_,f_,u_=LL[cp]; r=A-a_.astype(F); sd[cp]=(np.linalg.norm(r,axis=1)+400,r@u_.astype(F),r@w_.astype(F),r@f_.astype(F))
        leg=smin(sd['thigh'][0],sd['shin'][0],16); leg=smin(leg,sd['foot'][0],10); arm=smin(sd['upper'][0],sd['fore'][0],14); arm=smin(arm,e,10)
        D=smin(D,leg,46); D=smin(D,arm,26)
        for k_ in sd: Rg[k_+n]=sd[k_]
    return D,Rg
def hand(p,grip):
    """p: x = towards the thumb, y = along to the fingertips, z = to the back of the hand"""
    fx=[30,9.5,-11,-30]; ln=[(44,27,23),(49,31,24),(45,29,23),(36,22,21)]; r=[10.8,11,10.8,9.8]
    palm=np.minimum(rod(p,(14,20,0),(24,84,0),19,13),1e3)
    for a,b in (((0,14,0),(8,88,1)),((-10,16,0),(-12,86,0)),((-14,22,0),(-29,78,-1))): palm=smin(palm,rod(p,a,b,18,12.6),10)
    palm=smin(palm,egg(p,(25,42,-13),(18,34,15),rot(0,0,-14)),10); palm=smin(palm,egg(p,(-22,44,-11),(14,34,13)),10)
    F4=None
    bend=(68,86,52) if grip else (14,22,16)
    for i in range(4):
        q=np.array([fx[i]*1.0,86 if i<3 else 80,1.]); a=0; Q=[(*q,r[i]+.8)]
        for L_,b in zip(ln[i],bend): a+=np.radians(b+(0 if grip else (3-i)*-3+i*4)); q=q+np.array([0 if grip else fx[i]*.03,np.cos(a)*L_,-np.sin(a)*L_]); Q.append((*q,r[i]-(.4*len(Q))))
        c=chain(p,Q,2.5); F4=c if F4 is None else smin(F4,c,1.6)
    th=[(20,18,-6,17),(40,48,-14,14.5),(46,80,-24,12.4),(30,104,-38,11)] if grip else [(20,18,-6,17),(43,50,-12,14),(52,84,-18,12.2),(50,112,-26,10.6)]
    return smin(smin(palm,F4,6),chain(p,th,5),7)
def chart(kind,r,Rad=1):
    """kind: 'front','back','side' of the trunk or 'round' of a limb -> the two typed coordinates, plus how far beyond this chart"""
    d,u,s,v=r
    if kind=='front': return np.abs(u),s,np.where(s>512,-v-6,8-v)
    if kind=='back': return np.abs(u),s,np.where(s>512,v+16,v+8)
    if kind=='side': return v,s,60-np.abs(u)
    if kind=='out': return v,s,-6-u
    if kind=='profile': return s,v,np.full(len(s),-99.,F)
    if kind=='cap': return s,u,14-v
    if kind=='hand': return v,s,4-u
    return s,np.arctan2(u,v)*Rad,np.full(len(s),-99.,F)
# ------------------------------------------------- grid and skin
def nets(f,box,h,coarse=16,band=30,tile=None):
    """dense grids of the solids, filled only near a skin. tile=(k,n): one slice of the height"""
    lo,hi=np.array(box[0],float),np.array(box[1],float); n=np.ceil((hi-lo)/h).astype(int)+1
    if tile: k,m=tile; e=np.linspace(0,n[1]-1,m+1).astype(int); a,b=max(0,e[k]-5),min(n[1],e[k+1]+7); lo=lo+np.array([0,a*h,0]); n[1]=b-a
    def blocks(pos,c): o=np.stack(np.meshgrid(*[np.arange(c)]*3,indexing='ij'),-1).reshape(-1,3); return pos[:,None]*c+o[None]
    def run(J,off,sc): return np.concatenate([f((lo+(J[i:i+300000]+off)*sc).astype(F)) for i in range(0,len(J),300000)])
    c1=max(2,int(round(7/h))); c0=c1*3; g0=(n//c0)+1; A=np.stack(np.meshgrid(*[np.arange(m) for m in g0],indexing='ij'),-1).reshape(-1,3); V=run(A,.5,c0*h); big=np.zeros(tuple(g0)+(V.shape[1],),F); big[A[:,0],A[:,1],A[:,2]]=V; keep=A[np.abs(V).min(1)<c0*h*.95+4]
    g1=(n//c1)+1; B=blocks(keep,3).reshape(-1,3); B=B[(B<g1).all(1)]; W=run(B,.5,c1*h); K=W.shape[1]; mid=np.repeat(np.repeat(np.repeat(big,3,0),3,1),3,2)[:g1[0],:g1[1],:g1[2]].copy(); mid[B[:,0],B[:,1],B[:,2]]=W; B=B[np.abs(W).min(1)<c1*h*.87+2.2*h]
    I=blocks(B,c1).reshape(-1,3); I=I[(I<n).all(1)]; out=[]
    for k in range(K): out.append(np.repeat(np.repeat(np.repeat(np.where(mid[...,k]<0,-1e3,1e3).astype(F),c1,0),c1,1),c1,2)[:n[0],:n[1],:n[2]].copy())
    X=run(I,0,h)
    for k in range(K): out[k][I[:,0],I[:,1],I[:,2]]=X[:,k]
    return out,lo,h
def skin(G,lo,h):
    S=G<0; n=G.shape; idx=np.full(tuple(m-1 for m in n),-1,np.int64); a=np.zeros(tuple(m-1 for m in n),np.int8); cor=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)]; sl=lambda c:tuple(slice(c[q],n[q]-1+c[q]) for q in range(3))
    for c in cor: a+=S[sl(c)]
    M=(a>0)&(a<8); I=np.argwhere(M); idx[M]=np.arange(len(I)); acc=np.zeros((len(I),3)); cnt=np.zeros(len(I)); val={c:G[I[:,0]+c[0],I[:,1]+c[1],I[:,2]+c[2]].astype(float) for c in cor}
    for x in cor:
        for ax in range(3):
            if x[ax]: continue
            y=tuple(1 if q==ax else x[q] for q in range(3)); A,B=val[x],val[y]; m=(A<0)!=(B<0); t=np.where(m,A/np.where(m,A-B,1),0); t=np.clip(t,0,1); p=np.array(x,float)[None]+t[:,None]*np.eye(3)[ax]; acc+=np.where(m[:,None],p,0); cnt+=m
    V=lo+(I+acc/np.maximum(cnt,1)[:,None])*h; Fs=[]
    for ax in range(3):
        b,c=(ax+1)%3,(ax+2)%3; s0=[slice(None)]*3; s1=[slice(None)]*3; s0[ax]=slice(0,-1); s1[ax]=slice(1,None); A,B=S[tuple(s0)],S[tuple(s1)]; E=np.argwhere(A!=B); fl=A[E[:,0],E[:,1],E[:,2]]; ok=(E[:,b]>0)&(E[:,c]>0)&(E[:,b]<n[b]-1)&(E[:,c]<n[c]-1); E,fl=E[ok],fl[ok]
        q=[]
        for db,dc in((1,1),(0,1),(0,0),(1,0)): e=E.copy(); e[:,b]-=db; e[:,c]-=dc; q.append(idx[e[:,0],e[:,1],e[:,2]])
        q=np.stack(q,1); q[~fl]=q[~fl][:,::-1]; Fs.append(q)
    return V.astype(F),np.concatenate(Fs)
