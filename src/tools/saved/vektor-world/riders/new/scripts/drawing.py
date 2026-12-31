"""the light as one drawing, and the relief of the suit. All on the skin at rest, so that every pose carries it. A stroke: (chart, a, b, width). Charts: F front (x,y) B back (x,y) L leg (degrees, y) A arm (degrees, along 0-2: 0 shoulder, 1 elbow, 2 wrist). Degrees: 0 outside, 90 front, -90 back"""
import bpy, numpy as np, figure as F; from scipy.spatial import cKDTree; from mathutils.bvhtree import BVHTree; from mathutils import Vector
O=F.OLD; up=F.up; unit=F.unit
def legc(y): return np.interp(y,[.076,.30,.452,.60,.72,.835],[.181,.158,.137,.1155,.100,.094]),np.interp(y,[.0,.076,.30,.452,.60,.72,.835],[.03,.058,.055,.010,-.011,-.03,-.022])
AU=[unit(O['elbow']-O['shoulder']),unit(O['wrist']-O['elbow'])]; AL=[np.linalg.norm(O['elbow']-O['shoulder']),np.linalg.norm(O['wrist']-O['elbow'])]
def armframe(t):
    k=np.asarray(t)>=1; c=np.where(k[...,None],O['elbow']+(O['wrist']-O['elbow'])*(np.asarray(t)-1)[...,None],O['shoulder']+(O['elbow']-O['shoulder'])*np.asarray(t)[...,None]); w=up(.8,1.2,np.asarray(t))[...,None]; u=AU[0]*(1-w)+AU[1]*w; u=u/np.linalg.norm(u,axis=-1,keepdims=True)
    fr=np.array([0,0,-1.])-u*(-u[...,2:3]); fr=fr/np.linalg.norm(fr,axis=-1,keepdims=True); ou=np.cross(fr,u); ou=ou*np.sign(ou[...,0:1]); return c,u,ou,fr
class Skin:
    def __init__(s,V,N,Q): s.V=V.astype(float); s.N=N.astype(float); s.Q=Q; s.tree=BVHTree.FromPolygons(s.V.tolist(),Q.tolist()); s.r=s.V[:,0]>-.02; s.kd=cKDTree(s.V)
    def ray(s,o,d): h=s.tree.ray_cast(Vector(o),Vector(d)); return np.array(h[0]) if h[0] is not None else None
    def near(s,p): c,n,_,_=s.tree.find_nearest(Vector(p)); return np.array(c),np.array(n)
    def at(s,ch,a,b):
        if ch=='F': return s.ray((a,b,-1),(0,0,1))
        if ch=='B': return s.ray((a,b,1),(0,0,-1))
        if ch=='P': return s.near(a)[0]
        if ch=='T': r=np.radians(a); return s.ray((0,b,-.015),(np.sin(r),0,-np.cos(r)))
        if ch=='L': cx,cz=legc(b); r=np.radians(a); d=np.array([np.cos(r),0,-np.sin(r)]); c=np.array([cx,b,cz]); h=s.ray(c+d*.02,d); return h if h is not None else s.near(c+d*.06)[0]
        if ch=='A': c,u,ou,fr=armframe(np.float64(b)); r=np.radians(a); d=np.cos(r)*ou+np.sin(r)*fr; return s.ray(c+d*.25,-d)
    def curve(s,p,q,step=.003):
        P,R=s.at(*p[:3]),s.at(*q[:3]); n=max(2,int(np.linalg.norm(P-R)/step)); out=[]
        for t in np.linspace(0,1,n+1):
            x=s.at(p[0],p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t) if p[0]==q[0]!='P' else s.near(P+(R-P)*t)[0]; out.append(x)
        C=np.array(out); K=C.copy(); 
        for _ in range(3): K[1:-1]=(K[:-2]+2*K[1:-1]+K[2:])/4
        return K
def strokes(sk,todo,reach=.075,Pq=None,Nq=None):
    """signed distance (m) from every point of the skin to the drawing, minus = in the light. todo: lists of points, cap angles"""
    PV,PN=(sk.V,sk.N) if Pq is None else (Pq,Nq); kq=sk.kd if Pq is None else cKDTree(Pq); D=np.full(len(PV),.06)
    for st in todo:
        pts=st['p']; cur=[sk.curve(a,b) for a,b in zip(pts,pts[1:])]; T=[(unit(c[min(7,len(c)-1)]-c[0]),unit(c[-1]-c[-min(8,len(c))])) for c in cur]
        for i,c in enumerate(cur):
            w0,w1=pts[i][3]/2,pts[i+1][3]/2; t0,t1=T[i]; e=np.arange(1,14)[:,None]*.003; X=np.vstack([c[0]-t0*e[::-1],c,c[-1]+t1*e]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; W=np.r_[np.full(13,w0),w0+(w1-w0)*L/L[-1],np.full(13,w1)]; tg=np.gradient(X,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True)
            idx=np.unique(np.concatenate([np.array(k,int) for k in kq.query_ball_point(X[::4],reach)])).astype(int); p=PV[idx]; _,j=cKDTree(X).query(p); n=np.array([sk.near(x)[1] for x in X]); ok=(PN[idx]*n[j]).sum(1)>.25; idx,p,j=idx[ok],p[ok],j[ok]
            r=p-X[j]; r=r-(r*n[j]).sum(1,keepdims=True)*n[j]; al=(r*tg[j]).sum(1); q=np.sqrt(np.maximum((r*r).sum(1)-al**2,0)); q=np.where(np.linalg.norm(r,axis=1)>.05,.06,q); d=q-W[j]
            def side(K,t,cap): 
                nn=sk.near(K)[1]; m=F.axis(nn,cap)@t if cap else t; return (p-K)@unit(m)
            d=np.maximum(d,-side(c[0],t0,st.get('cap',(0,0))[0]) if i==0 else np.where(side(c[0],unit(T[i-1][1]+t0),0)<0,.06,-.06)); d=np.maximum(d,side(c[-1],t1,st.get('cap',(0,0))[1]) if i==len(cur)-1 else np.where(side(c[-1],unit(t1+T[i+1][0]),0)>0,.06,-.06)); D[idx]=np.minimum(D[idx],d)
    return D
def poly(U,pts,s):
    """signed distance to a closed outline on a chart, metres"""
    P=np.array(pts,float)*s; p=U*s; d=np.full(len(p),9.); ins=np.zeros(len(p),bool)
    for a,b in zip(P,np.roll(P,-1,0)):
        e=b-a; w=p-a; t=np.clip(w@e/(e@e),0,1); d=np.minimum(d,np.linalg.norm(w-t[:,None]*e,axis=1)); c=(a[1]>p[:,1])!=(b[1]>p[:,1]); ins^=c&(p[:,0]<(b[0]-a[0])*(p[:,1]-a[1])/(b[1]-a[1]+1e-12)+a[0])
    return np.where(ins,-d,d)
def line(U,pts,s):
    P=np.array(pts,float)*s; p=U*s; d=np.full(len(p),9.)
    for a,b in zip(P,P[1:]): e=b-a; w=p-a; t=np.clip(w@e/(e@e),0,1); d=np.minimum(d,np.linalg.norm(w-t[:,None]*e,axis=1))
    return d
def relief(V):
    A=np.abs(V[:,:1])*[1,0,0]+V*[0,1,1]; W=F.weights(A); arm=W['upper']+W['fore']+W['hand']; x,y,z=A.T; leg=(y<.90)&(arm<.5); tr=(y>=.86)&(arm<.96); ar=arm>=.22; n=len(V); pan=np.full(n,.05); zone=np.full(n,.05); seam=np.full(n,.05); uu=np.zeros(n); vv=y.copy(); D=np.degrees
    T=np.stack([D(np.arctan2(x,-(z+.015))),y],1); cx,cz=legc(y); ld=D(np.arctan2(-(z-cz),x-cx)); Lg=np.stack([ld,y],1); Li=np.stack([ld%360,y],1); s1=(A-O['shoulder'])@AU[0]/AL[0]; s2=1+(A-O['elbow'])@AU[1]/AL[1]; t=np.where(s1<1,s1,np.maximum(s2,1)); t=np.where((s1>=1)|(s2>1.0),np.maximum(s2,np.minimum(s1,1)),s1); c,u,ou,fr=armframe(t); r=A-c; Am=np.stack([D(np.arctan2((r*fr).sum(1),(r*ou).sum(1))),t],1); Ai=np.stack([Am[:,0]%360,t],1)
    sT,sL,sA=np.array([.0024,1]),np.array([.00125,1]),np.array([.0008,.27])
    def put(where,arr,val): arr[where]=np.minimum(arr[where],val[where])
    for q in ([(-9,1.375),(30,1.392),(52,1.368),(70,1.31),(64,1.215),(36,1.160),(-9,1.176)],[(-9,1.158),(30,1.142),(28,1.05),(20,.945),(-9,.925)],[(118,1.33),(146,1.385),(190,1.402),(190,1.13),(156,1.10),(140,1.19)],[(146,1.075),(190,1.105),(190,.99),(156,1.0)]): put(tr,pan,poly(T,q,sT))
    q=[(41,1.150),(62,1.205),(112,1.235),(136,1.16),(130,1.02),(50,.995),(37,1.06)]; put(tr,zone,poly(T,q,sT))
    put(tr,seam,line(T,[(0,.900),(24,.915),(52,.962),(110,.975),(150,.955),(180,.93)],sT)); put(tr,seam,line(T,[(-1,1.376),(-1,1.158)],sT)); put(tr,seam,line(T,[(78,1.33),(86,1.22),(88,1.0),(84,.93)],sT))
    put(tr,seam,line(T,[(-1,1.385),(26,1.392),(48,1.418),(80,1.432),(180,1.440)],np.array([.0012,1])))
    for q in ([(-44,.80),(46,.83),(76,.72),(82,.585),(56,.520),(-40,.53),(-56,.64)],[(58,.500),(122,.500),(134,.455),(112,.392),(68,.392),(46,.455)],[(52,.372),(128,.372),(116,.18),(64,.18)],[(-120,.375),(-60,.375),(-52,.29),(-128,.29)]): put(leg,pan,poly(Lg,q,sL))
    put(leg,pan,poly(Li,[(188,.875),(280,.885),(284,.800),(276,.752),(206,.757)],sL)); put(leg,zone,poly(Li,[(82,.70),(120,.74),(196,.735),(255,.715),(240,.55),(108,.53),(92,.58)],sL)); put(leg,zone,poly(Lg,[(-122,.505),(-58,.505),(-62,.41),(-118,.41)],sL)); put(leg&(y>.12),seam,np.abs(y-.332-.012*np.cos(np.radians(ld-90))))
    put(leg,seam,np.where(y<.05,np.abs(y-.002),.05))
    for q in ([(-60,.50),(-20,.62),(14,.62),(12,.96),(-52,.92)],[(-62,1.22),(44,1.16),(38,1.86),(-46,1.86)],[(-130,.86),(-58,.86),(-52,1.06),(-134,1.06)],[(-60,2.05),(50,2.05),(34,2.27),(-44,2.27)]): put(ar,pan,poly(Am,q,sA))
    put(ar,zone,poly(Ai,[(100,.30),(262,.30),(250,.80),(112,.80)],sA)); put(ar&(t>1.5),seam,np.abs(t-1.93)*.24)
    shell=np.full(n,.05); shell[ar]=np.minimum(poly(Am,[(-80,-.16),(76,-.16),(74,.20),(40,.40),(-36,.40),(-74,.22)],sA),poly(Am,[(-62,1.17),(72,1.13),(66,1.70),(34,1.84),(-32,1.84),(-54,1.70)],sA))[ar]; kn=np.full(n,.05); kn[ar]=poly(Am,[(-58,2.30),(44,2.30),(40,2.41),(-50,2.41)],sA)[ar]
    # the boot: a cap over the toes, a shell round the heel, a raised instep, a strap
    f=unit((.36,0,-.93)); fa=(A-[.181,0,.062])@f; fl=(A-[.181,0,.062])@np.array([-f[2],0,f[0]]); bt=leg&(y<.16); 
    put(bt&(y>.004),seam,np.abs(fa-.118-.9*np.abs(fl-.004)+.35*(y-.03))); put(bt&(y<.12),seam,np.abs(fa+.030-.55*(y-.02))); put(bt&(y>.035),pan,poly(np.stack([fl,fa-.35*(y-.06)],1),[(-.024,.020),(.028,.020),(.020,.105),(-.014,.105)],np.array([1,1]))); put(leg&(y<.2),seam,np.abs(y-.118-.10*np.clip(fa,-.05,.05)))
    boot=np.where(leg,y-.332-.012*np.cos(np.radians(ld-90)),.05)
    boot=np.where(ar&(t>1.5),np.minimum(boot,(1.93-t)*.24),boot) # the glove, from its cuff
    U=np.where((arm<.5)&(y>=.86),T[:,0]*.0024,np.where(ar,Ai[:,0]*.0008,Li[:,0]*.00125)); pan=np.minimum(pan,shell); return dict(shell=shell,kn=kn,boot=boot,pan=pan,zone=zone,seam=seam,uu=U,vv=np.where(ar,t*.27,y))
def cut(V,N,Q,d):
    """the net inside d<0, cut exactly on the line: new points as mixtures (a,b,t) of old ones, so that they bend with the skin"""
    T=Q if Q.shape[1]==3 else np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]); m=(d[T]<0); k=m.sum(1); keep=[T[k==3]]; ab=[]; tri=[]; n0=len(V); key={}
    def new(a,b): 
        i=(min(a,b),max(a,b))
        if i not in key: key[i]=n0+len(key)
        return key[i]
    out=T[k==3].tolist()
    for t,mm in zip(T[(k==1)|(k==2)].tolist(),m[(k==1)|(k==2)]):
        if mm.sum()==1: i=int(np.argmax(mm)); a,b,c=t[i],t[(i+1)%3],t[(i+2)%3]; out.append([a,new(a,b),new(a,c)])
        else: i=int(np.argmin(mm)); a,b,c=t[i],t[(i+1)%3],t[(i+2)%3]; p,q=new(a,b),new(a,c); out+=[[p,b,c],[p,c,q]]
    ab=np.array(list(key)); w=d[ab[:,0]]/(d[ab[:,0]]-d[ab[:,1]]); P=np.vstack([V,V[ab[:,0]]*(1-w)[:,None]+V[ab[:,1]]*w[:,None]]); M=np.vstack([N,N[ab[:,0]]*(1-w)[:,None]+N[ab[:,1]]*w[:,None]]); out=np.array(out); u,x=np.unique(out,return_inverse=True); return P[u],M[u],x.reshape(-1,3)
# ICE: from the collar outwards over the collarbone, straight down the front, out at the hip, down the outside of the leg, a kink at the knee, on to the boot
BL=[dict(p=[('F',.046,1.410,.018),('F',.104,1.343,.044),('F',.0945,1.262,.034)],cap=(0,38)),
 dict(p=[('F',.0938,1.256,.030),('F',.074,1.075,.0190),('F',.126,.975,.0185),('L',57,.865,.0175),('L',57,.505,.0140),('L',22,.430,.0135),('L',22,.250,.012),('L',36,.200,.011),('L',36,.125,.010),('P',(.238,.052,.000),0,.009),('P',(.268,.030,-.070),0,.006)],cap=(38,0))]
ARM=[dict(p=[('A',56,.16,.009),('A',50,.52,.0160),('A',22,.70,.0160),('A',22,.90,.012)],cap=(25,0)), dict(p=[('A',26,1.13,.012),('A',26,1.36,.0160),('A',50,1.48,.0145),('A',50,1.88,.008)],cap=(0,-25))]
BACK=[dict(p=[('B',.120,1.356,.032),('B',.062,1.278,.040),('B',.020,1.010,.013)],cap=(-20,0))]
FLANK=[dict(p=[('T',150,1.322,.012),('T',137,1.205,.0105),('T',97,1.110,.0170),('T',97,1.015,.0175),('T',80,.950,.0175),('L',57,.865,.0175)],cap=(20,0))]
HEEL=[dict(p=[('L',-62,.285,.010),('L',-58,.140,.010),('L',-40,.095,.008)],cap=(0,0))]
ICE=BL+ARM+BACK+FLANK+HEEL
# B: the broadest strokes, a hard V before and behind, broken once at the waist, shells and guards edged
RED=[dict(p=[('F',.142,1.368,.026),('F',.098,1.285,.056),('F',.034,1.128,.030)],cap=(0,0)),
 dict(p=[('F',.040,1.090,.022),('F',.074,1.030,.024),('F',.126,.965,.024),('L',57,.865,.022),('L',57,.530,.0185),('L',22,.445,.018),('L',22,.165,.012)],cap=(0,0)),
 dict(p=[('B',.146,1.372,.034),('B',.094,1.290,.054),('B',.026,1.118,.028)],cap=(0,0)),
 dict(p=[('T',137,1.205,.012),('T',100,1.128,.023)],cap=(0,20)), dict(p=[('T',98,1.088,.023),('T',98,1.015,.022),('T',80,.950,.021),('L',57,.865,.021)],cap=(20,0)),
 dict(p=[('A',50,.02,.012),('A',46,.34,.022),('A',14,.50,.020),('A',14,.86,.012)],cap=(0,0)), dict(p=[('A',60,1.20,.010),('A',56,1.66,.014),('A',28,1.82,.010)],cap=(0,0)), dict(p=[('A',-48,1.24,.009),('A',-44,1.66,.013),('A',-22,1.82,.009)],cap=(0,0)),
 dict(p=[('L',-62,.300,.014),('L',-58,.140,.013),('L',-40,.090,.009)],cap=(0,0))]
# C: one thin line each side from the ear to the heel; the arms dark but for the wrist
AMBER=[dict(p=[('F',.058,1.418,.0095),('F',.086,1.372,.0125),('F',.118,1.262,.0140),('T',62,1.150,.0140),('T',74,1.065,.0140),('T',74,.965,.0140),('L',34,.865,.0140),('L',14,.520,.0130),('L',2,.430,.0125),('L',2,.285,.0120),('L',-34,.170,.0105),('L',-52,.080,.0090),('P',(.200,.028,.110),0,.0070)],cap=(0,0)), dict(p=[('A',74,1.885,.0110),('A',-34,1.885,.0110)],cap=(0,0))]
# D: nearly dark
BLUE=[dict(p=[('F',.050,1.408,.013),('F',.088,1.362,.021)],cap=(0,25)), dict(p=[('B',.104,1.352,.021),('B',.070,1.292,.015)],cap=(-20,0)), dict(p=[('T',96,1.010,.014),('T',80,.950,.0165),('L',57,.880,.0150)],cap=(20,0)), dict(p=[('L',57,.545,.0130),('L',57,.505,.0140),('L',30,.440,.0120)],cap=(0,0)), dict(p=[('L',-58,.190,.0100),('L',-52,.120,.0100),('L',-40,.075,.0080)],cap=(0,0)), dict(p=[('A',50,1.70,.0110),('A',50,1.86,.0090)],cap=(0,0))]
def pair(ch,a,b,c,e,w,da,dy): return [dict(p=[(ch,a,b,w),(ch,c,e,w)],cap=(25,25)), dict(p=[(ch,a+da,b-dy,w),(ch,c+da,e-dy,w)],cap=(25,25))]
GREEN=pair('F',.052,1.392,.092,1.320,.0150,.030,-.008)+pair('T',104,1.170,104,1.080,.0130,-14,.030)+pair('T',98,1.010,90,.930,.0130,-14,.030)+pair('L',46,.760,46,.655,.0125,24,.030)+pair('L',44,.610,44,.520,.0120,24,.030)+pair('L',18,.390,18,.290,.0110,26,.026)+pair('L',18,.235,18,.150,.0100,26,.022)+pair('A',40,.30,40,.62,.0120,34,.10)+pair('A',34,1.34,34,1.64,.0110,38,.10)+pair('B',.108,1.352,.072,1.268,.0150,-.034,.012)
# one side only: from the left shoulder across the back to the right heel. Drawn as it is, no mirror
ROSE=dict(ALL=[dict(p=[('F',-.052,1.402,.014),('F',-.112,1.345,.026)],cap=(0,30)), dict(p=[('B',-.140,1.372,.022),('B',-.100,1.296,.036),('B',.040,1.100,.028),('T',118,1.010,.024),('L',4,.865,.0210),('L',4,.545,.0180),('L',-34,.440,.0165),('L',-54,.300,.0145),('L',-56,.130,.0110),('P',(.196,.045,.115),0,.0070)],cap=(0,0))])
WHO=dict(ICE=ICE,RED=RED,AMBER=AMBER,BLUE=BLUE,GREEN=GREEN,ROSE=ROSE)
