"""The hard things on him (helmet, belt, holster, radio, gauntlets, soles, lamp), which bone each point hangs on, and where no light gets: dress.py <work folder>"""
import bpy, bmesh, numpy as np, sys, time, math, json
from mathutils.bvhtree import BVHTree; from mathutils import Vector, Matrix
from scipy.spatial import cKDTree; from scipy import ndimage as ndi
W=sys.argv[1]+'/'; t0=time.time(); SIZE=2048; PI=math.pi
bpy.ops.wm.open_mainfile(filepath=W+'cop.blend'); S=bpy.context.scene; O=bpy.data.objects
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1)); bell=lambda v,a,w:np.exp(-((np.asarray(v)-a)/w)**2); unit=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True).clip(1e-9)
body=np.load(W+'body.npz'); BP,BT,BW=body['P'],body['T'],body['W']; tree=cKDTree(BP); el=np.array([.262,-.03,1.153]); wr=np.array([.312,.01,.895]); ax=unit(wr-el); sh=np.array([.182,-.014,1.43]); mir=lambda a:np.stack([np.abs(a[:,0]),a[:,1],a[:,2]],1); along=lambda a:(mir(a)-el)@ax
# slots of vehicles.js: what each is on him, officer.js has the colours
CLOTH,WHITE,NAVY,DARK,LEATHER,METAL,VISOR,LAMP,SCARF,SOLE,RED=7,0,1,2,3,4,9,5,8,6,11
def bvh(o): d=o.data; return BVHTree.FromPolygons([v.co[:] for v in d.vertices],[tuple(p.vertices) for p in d.polygons])
SUR={k:bvh(O[k+' high']) for k in ('jacket','breeches','boots')}
def hit(k,p,d,far=.4): h=SUR[k].ray_cast(Vector(p),Vector(d),far); return (np.array(h[0]),np.array(h[1])) if h[0] else (None,None)
def near(k,p): h=SUR[k].find_nearest(Vector(p)); return np.array(h[0]),np.array(h[1])
class Set:
    def __init__(s): s.P=[];s.F=[];s.S=[];s.B=[];s.n=0;s.only=[]
    def add(s,P,F,slot,bone,only=0): # bone: number, or 'body' = as the body near it, or an array of 25 shares
        P=np.asarray(P,float); s.P.append(P); s.F+= [tuple(int(i)+s.n for i in f) for f in F]; s.S+=[slot]*len(F); s.only+=[only]*len(F); s.B.append(share(P,bone)); s.n+=len(P)
def share(P,bone):
    if isinstance(bone,int): w=np.zeros((len(P),25)); w[:,bone]=1; return w
    if isinstance(bone,str): d,i=tree.query(P,k=8); q=1/(d+.004)**2; return (BW[i]*q[...,None]).sum(1)/q.sum(1)[:,None]
    return bone
grid=lambda n,m,wrap=False,wrapu=False:[(i*m+j,i*m+(j+1)%m,((i+1)%n)*m+(j+1)%m,((i+1)%n)*m+j) for i in range(n if wrapu else n-1) for j in range(m if wrap else m-1)]
def box(M,c,s,slot,bone,bev=.004,seg=2,R=None,taper=None,only=0):
    seg=max(1,seg-1)
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); [setattr(v,'co',Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))) for v in bm.verts]
    if taper: [setattr(v,'co',Vector((v.co.x*(taper if v.co.z<0 else 1),v.co.y*(taper if v.co.z<0 else 1),v.co.z))) for v in bm.verts]
    if HI or min(s)>.02: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,profile=.5,affect='EDGES'); bm.verts.index_update(); P=np.array([v.co[:] for v in bm.verts]); F=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); P=P@np.array(R).T if R is not None else P; M.add(P+c,F,slot,bone,only)
def tube(M,path,r,slot,bone,m=8,cap=True,only=0,flat=None):
    if not HI and slot==METAL and bone!=24: return
    path=np.asarray(path,float); n=len(path); r=np.broadcast_to(r,(n,)); T=unit(np.gradient(path,axis=0)); u=unit(np.cross(T[0],[0,0,1] if abs(T[0][2])<.9 else [0,1,0])); P=[]
    for i in range(n): u=unit(u-T[i]*(u@T[i])); v=np.cross(T[i],u); a=np.arange(m)/m*2*PI; P.append(path[i]+r[i]*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*v))
    F=grid(n,m,True); P=np.concatenate(P)
    if cap: F+= [tuple(range(m))[::-1],tuple(range((n-1)*m,n*m))]
    M.add(P,F,slot,bone,only)
def strip(M,C,N,half,thick,slot,bone,closed=False,plain=False):
    """a strap: along points C with the way N off the cloth, half its width along U = T x N, rounded edges"""
    C,N=np.asarray(C,float),unit(np.asarray(N,float)); C=C if HI else C+N*.0035; T=np.roll(C,-1,0)-np.roll(C,1,0) if closed else np.gradient(C,axis=0); T=unit(T); U=unit(np.cross(T,N)); half=np.broadcast_to(half,(len(C),)); e=min(.0025,thick*.45)
    prof=[(-1,0,-.002),(-1,0,thick-e),(-1,e,thick),(1,-e,thick),(1,0,thick-e),(1,0,-.002)]; prof=[(-1,0,-.002),(-1,e*.6,thick),(1,-e*.6,thick),(1,0,-.002)] if plain or not HI else prof; P=np.stack([C+U*(s*half+k)[:,None]+N*h for s,k,h in prof],1); n,m=len(C),len(prof); F=grid(n,m,False,closed); M.add(P.reshape(-1,3),F,slot,bone)
def flap(M,k,corner,thick,slot,bone,n=7,m=5,d=(0,-1,0),pt=0,only=0):
    """a piece of leather laid on the cloth. corner: four points in front of it, as one looks at it: upper left, upper right, lower right, lower left. pt: how far its lower edge comes to a point"""
    a,b,c,e=map(np.array,corner); I=np.r_[0,np.linspace(0,1,n),1]; J=np.r_[0,np.linspace(0,1,m),1]; P=[];
    for ii,i in enumerate(I):
        for jj,j in enumerate(J):
            p=a*(1-i)*(1-j)+b*(1-i)*j+c*i*j+e*i*(1-j)+np.array([0,0,-pt*i*(1-abs(2*j-1))]); q,nn=hit(k,p,d)
            if q is None: q,nn=near(k,p)
            ed=ii in(0,n+1) or jj in(0,m+1); P.append(q-np.array(d)*(-.003 if ed else thick)*1.0)
    M.add(P,grid(n+2,m+2),slot,bone,only)
def helmet(M,hi):
    C=np.array([0,.046,1.664]); A,Bf,Bb,H=.1195,.140,.139,.131; B4=4
    def at(th,f,o=0): # th: round him, 0 = ahead; f: 0 crown, 1 the middle of his head, 2 the lower edge
        r=np.where(f<1,np.sin(np.minimum(f,1)*PI/2),1-.115*np.clip(f-1,0,2)**2); z=np.where(f<1,H*np.cos(np.minimum(f,1)*PI/2),-.114*(f-1)); y=np.cos(th); ear=.005*bell(np.abs(th),PI/2,.5)*bell(f,1.25,.5); w=A+ear
        ex=2.25; c,s=np.cos(th),np.sin(th); k=(np.abs(c)**ex+np.abs(s)**ex)**(-1/ex); return C+np.stack([(w+o)*r*k*s,(np.where(y>0,Bf,Bb)+o)*r*k*c,z+o*np.cos(np.minimum(f,1.4)*PI/2)],-1)
    def end(th): a=np.abs(th); return .84+(1.93-.84)*ss(.86,1.16,a)-.10*ss(2.2,PI,a)
    n=40 if hi else 20; base=np.linspace(0,1,n//2,endpoint=False); th=base*PI; w=np.cumsum(1+1.6*bell(th,1.2,.3)); th=(w-w[0])/(w[-1]-w[0]+1)*PI; th=np.r_[th,2*PI-th[1:][::-1],PI]; th=np.sort(np.where(th>PI,th-2*PI,th)); n=len(th); m=12 if hi else 7; t=np.linspace(0.0,1,m)
    ridge=lambda p:p
    P=[];
    for j in t: f=end(th)*j; q=at(th,np.maximum(f,.001)); P.append(q)
    e=end(th); P.append(at(th,e+.004,-.003)); 
    P=np.array(P); F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)]; M.add(P.reshape(-1,3),F,WHITE,B4)
    # the rubber round its edge, and the dark lining behind it
    R=at(th,e,-.004); k=5; Tn=unit(np.roll(R,-1,0)-np.roll(R,1,0)); No=unit(R-C); U=np.cross(Tn,No); a=np.arange(k)/k*2*PI; Q=(R[:,None]+.0062*(np.cos(a)[None,:,None]*No[:,None]+np.sin(a)[None,:,None]*U[:,None])); M.add(Q.reshape(-1,3),grid(n,k,True,True),DARK,B4)
    L=np.array([at(th,np.minimum(e,2.)*1.0,-.006),at(th,np.minimum(e+.0,1.9),-.022),at(th,np.full(n,.6),-.03)]); M.add(L.reshape(-1,3),[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(2) for j in range(n)],DARK,B4)
    # a navy line round the shell, a little proud of it
    q=[i for i in range(n) if abs(th[i])>1.34]; order=[i for i in q if th[i]>0]+[i for i in q if th[i]<0]; 
    G=np.array([[at(th[i:i+1],np.array([f]),o)[0] for f,o in ((1.40,-.001),(1.41,.0016),(1.55,.0016),(1.56,-.001))] for i in order]); M.add(G.reshape(-1,3),grid(len(order),4),NAVY,B4)
    # two low ribs from the brow over the crown to the neck
    for s in (-1,1):
        f0=math.asin(.0315/A)*2/PI+.004; fs=np.r_[np.linspace(.66,f0,11 if hi else 6),np.linspace(f0,1.12,13 if hi else 7)[1:]]; c=[]
        for i,f in enumerate(fs): sn=min(1,.0315/(A*min(1,math.sin(min(f,1)*PI/2)))); t_=math.asin(sn); t_=t_ if i<(11 if hi else 6) else PI-t_; c.append(at(np.array([s*t_]),np.array([f]))[0])
        c=np.array(c); N=unit(c-C+np.array([0,0,0])); rr=np.r_[.15,np.ones(len(c)-2),.15]; U=np.array([1,0,0]); w_=.0065
        pr=[(-w_*1.7,-.0015),(-w_*.6,.0052),(w_*.6,.0052),(w_*1.7,-.0015)]; M.add(np.stack([c+U*a_+N*(h_*rr)[:,None] for a_,h_ in pr],1).reshape(-1,3),grid(len(c),4),WHITE,B4)
    # the visor: down, dark, in front of all of his face
    nv,mv=(21,10) if hi else (11,5); ang=np.linspace(-1.17,1.17,nv); X=[]
    for i,s in enumerate(np.r_[0,np.linspace(0,1,mv),1]):
        lo=1.68-.24*ss(.80,1.17,np.abs(ang)); f=.755+(lo-.755)*s; ed=i in(0,mv+1); X.append(at(ang,f,(.0055 if ed else .0085)+.003*np.cos(ang*.9)*bell(f,1.2,.5)))
    M.add(np.array(X).reshape(-1,3),grid(mv+2,nv),VISOR,B4)
    # the bar before his chin: white like the shell, a dark slot for the breath in it
    cb=np.linspace(-1.20,1.20,19 if hi else 11); Z=[]
    for f,o in ((1.625,-.004),(1.60,.0115),(1.615,.0145),(1.75,.0135),(1.90,.0085),(1.965,.002),(1.97,-.012)): Z.append(at(cb,np.full(len(cb),f),o*(.45+.55*np.cos(cb*1.2).clip(0)**.5)+.005*np.cos(cb*1.25).clip(0)))
    M.add(np.array(Z).reshape(-1,3),grid(7,len(cb)),WHITE,B4)
    vb=np.linspace(-.34,.34,7); M.add(np.array([at(vb,np.full(7,f),o+.005*np.cos(vb*1.25)) for f,o in ((1.735,.0120),(1.745,.0147),(1.815,.0128),(1.825,.0095))]).reshape(-1,3),grid(4,7),DARK,B4)
    # a bar over it, the peak: it throws a shadow on the glass
    ap=np.linspace(-1.12,1.12,23 if hi else 13); rows=[(.655,.001,0),(.70,.0125,0),(.715,.014,.026),(.73,.0145,.029),(.745,.012,.026),(.755,.0085,0)]; Y=[]
    for f,o,out in rows: k=np.cos(ap/1.12*PI/2)**.55; p=at(ap,np.full(len(ap),f),o*np.maximum(k,.25)); Y.append(p+np.stack([np.sin(ap)*.35,np.cos(ap)*.9,-.30*np.ones_like(ap)],-1)*(out*k)[:,None])
    M.add(np.array(Y).reshape(-1,3),grid(len(rows),len(ap)),WHITE,B4)
    for s in (-1,1): # what it turns on
        p=at(np.array([s*1.16]),np.array([1.04]),.008)[0]; d=unit(p-C*[1,1,1]); d=np.array([s*.985,.17,0]); tube(M,[p-d*.012,p+d*.0035,p+d*.006],[.021,.021,.0175],DARK,B4,14 if hi else 8); tube(M,[p,p+d*.0085],[.009,.008],METAL,B4,8 if hi else 6)
    # what is dark behind the glass, and the strap under his chin
    g,h=(10,7) if hi else (8,5); u=np.linspace(0,PI,h); v=np.arange(g)/g*2*PI; M.add(np.array([[.1*np.sin(a)*np.sin(b),.055+.105*np.sin(a)*np.cos(b),1.655+.115*np.cos(a)] for a in u for b in v]),grid(h,g,True),DARK,B4)
def rest(M,hi):
    # a stand collar: two layers of leather, open in front by a finger
    a=np.linspace(.13,2*PI-.13,25 if hi else 13); d_=np.stack([np.sin(a),np.cos(a),0*a],-1); ca=np.cos(a); zb=1.520-.016*ca; R=[]
    for i,v in enumerate(d_): p,_=hit('jacket',np.array([0,-.012,zb[i]])+v*.3,-v,.28); R.append(np.hypot(p[0],p[1]+.012) if p is not None else np.nan)
    R=np.array(R); R=np.where(np.isnan(R),np.nanmedian(R),R); R=ndi.gaussian_filter1d(np.minimum(R,.118),1.5,mode='nearest'); top=np.stack([np.sin(a)*.0715,-.010+np.cos(a)*.0765,zb+.066-.004*bell(ca,1,.2)],-1); base=np.stack([np.sin(a)*R,-.012+np.cos(a)*R,zb],-1)
    ln=lambda t,o,h=0:base*(1-t)+top*t+d_*o+np.array([0,0,h]); rows=[ln(-.12,-.002),ln(0,.0045),ln(.3,.0035),ln(.7,.0015),ln(.95,.0015),ln(1,-.001,.0015),ln(.97,-.0045),ln(.4,-.007)]; M.add(np.array(rows).reshape(-1,3),grid(len(rows),len(a)),NAVY,2)
    # the scarf under it
    b=np.arange(14 if hi else 8)/(14 if hi else 8)*2*PI; f=lambda r,z,k:np.stack([np.sin(b)*.064*r,-.006+np.cos(b)*.067*r+.006,z+.003*np.sin(b*3+k)],-1)*1.0
    rw=[f(1.0+.02*math.sin(i*2.1),1.535+i*.013,i*1.9)+np.stack([np.sin(b),np.cos(b),0*b],-1)*(.0035*(i%2))  for i in range(8)]; M.add(np.array(rw).reshape(-1,3),grid(len(rw),len(b),True),SCARF,3)
    # the zip and the strip of leather beside it
    z=np.linspace(1.515,1.072,20 if hi else 11); q=[hit('jacket',(.004,.5,i),(0,-1,0)) for i in z]; C=np.array([p for p,_ in q]); N=np.array([n for _,n in q]); N=ndi.gaussian_filter1d(N,2,axis=0); C=ndi.gaussian_filter1d(C,1.5,axis=0,mode='nearest'); strip(M,C+[.012,0,0],N,.0115,.0032,NAVY,'body'); strip(M,C+[-.0045,0,0],N,.0030,.0030,METAL,'body')
    # the belt: thick, it lies in the cloth it has pressed in
    n=40 if hi else 20; t=np.arange(n)/n*2*PI; zb=1.046; R=[]
    for v in t: p,_=hit('jacket',(math.sin(v)*.212,-.02+math.cos(v)*.212,zb),(-math.sin(v),-math.cos(v),0),.2); R.append(p if p is not None else R[-1])
    R=np.array(R); rad=ndi.gaussian_filter1d(np.hypot(R[:,0],R[:,1]+.02),1.4,mode='wrap')+.0015; R=np.stack([np.sin(t)*rad,-.02+np.cos(t)*rad,np.full(n,zb)],-1); N=np.stack([np.sin(t),np.cos(t),0*t],-1); strip(M,R,N,.0245,.0075,LEATHER,1,closed=True); belt=lambda v,o=0,z=0:np.array([math.sin(v)*(np.interp(v%(2*PI),t,rad)+o),-.02+math.cos(v)*(np.interp(v%(2*PI),t,rad)+o),zb+z])
    turn=lambda v:np.array([[math.cos(v),math.sin(v),0],[-math.sin(v),math.cos(v),0],[0,0,1]]) # a thing that looks out along (sin v, cos v)
    for w_,h_,th in ((.058,.056,.006),(.034,.032,.010)): box(M,belt(0,.007),(w_,th,h_),METAL if w_>.05 else LEATHER,1,.0022,2,turn(0))
    for v in (.52,-.62,2.45,-2.45): box(M,belt(v,.0055),(.013,.008,.058),NAVY,1,.003,1,turn(v)) # its loops
    for v,w_,h_,d_,z in ((-.98,.046,.075,.032,-.018),(-1.95,.066,.088,.036,-.02),(2.0,.05,.07,.034,-.016)): # pouches, each with a lid and a stud
        box(M,belt(v,.006+d_/2,z),(w_,d_,h_),LEATHER,1,.007,2,turn(v)); box(M,belt(v,.0085+d_/2,z+h_*.26),(w_*1.04,d_+.004,h_*.5),LEATHER,1,.005,2,turn(v)); p=belt(v,.009+d_,z+h_*.10); d=np.array([math.sin(v),math.cos(v),0]); tube(M,[p-d*.004,p+d*.0025],[.005,.004],METAL,1,6)
    # the holster on his right hip, with what is in it
    v=1.45; d=np.array([math.sin(v),math.cos(v),0]); Rt=turn(v)@np.array([[1,0,0],[0,math.cos(.10),-math.sin(.10)],[0,math.sin(.10),math.cos(.10)]]); hs=share(np.zeros((1,3)),0); hs=np.zeros((1,25)); hs[0,0]=1
    box(M,belt(v,.030,-.085),(.064,.040,.175),LEATHER,0,.013,3,Rt,.72); box(M,belt(v,.028,-.030),(.072,.048,.030),LEATHER,0,.006,2,Rt); box(M,belt(v-.07,.032,.042),(.034,.026,.088),DARK,0,.009,2,Rt@np.array([[math.cos(-.22),0,math.sin(-.22)],[0,1,0],[-math.sin(-.22),0,math.cos(-.22)]])); box(M,belt(v,.012,-.005),(.05,.010,.085),LEATHER,1,.004,1,turn(v)); box(M,belt(v+.02,.056,.004),(.018,.005,.066),LEATHER,0,.002,1,Rt)
    # chest pockets: the lid of each, with a point, and a stud
    for s in (-1,1):
        x0,x1=sorted((s*.045,s*.137)); flap(M,'jacket',[(x0,.5,1.352),(x1,.5,1.352),(x1,.5,1.318),(x0,.5,1.318)],.0062,NAVY,'body',5 if hi else 3,7 if hi else 5,pt=.012); p,n_=hit('jacket',(s*.091,.5,1.318),(0,-1,0)); tube(M,[p,p+n_*.0088],[.0055,.0045],METAL,'body',6)
        # shoulder straps
        C=[];N=[]
        for i in np.linspace(0,1,9): p,nn=hit('jacket',(s*(.092+.094*i),-.012,1.8),(0,0,-1),.7); C.append(p);N.append(nn)
        strip(M,np.array(C),np.array(N),np.linspace(.0165,.023,9),.0042,NAVY,2); p,nn=C[1],N[1]; tube(M,[p,p+nn*.0075],[.006,.005],METAL,2,6)
    # a radio on his left shoulder strap, its lead in coils down to the belt
    p,nn=hit('jacket',(-.118,.5,1.415),(0,-1,0)); up=unit(np.array([.05,-.25,1.])); nn=unit(nn*.5+np.array([0,.8,.1])); rx=unit(np.cross(nn,up)); R_=np.stack([rx,nn,np.cross(rx,nn)],1); box(M,p+nn*.017,(.046,.028,.064),DARK,2,.007,2,R_); [box(M,p+nn*.0315+R_[:,2]*(z_),(.030,.003,.0035),SOLE,2,.001,1,R_) for z_ in (-.014,-.006,.002,.010)]; tube(M,[p+nn*.022+R_[:,2]*.030+R_[:,0]*.012,p+nn*.022+R_[:,2]*.043+R_[:,0]*.012],[.006,.005],DARK,2,7); tube(M,[p+nn*.0315+R_[:,2]*.021,p+nn*.0335+R_[:,2]*.021],[.0035,.003],RED,2,6)
    a0=p+nn*.016-R_[:,2]*.034; k=(14*6 if hi else 7*4)+1; tt=np.linspace(0,1,k); end=belt(-.98,.03,.03); line=[]
    for i in tt: m_=a0*(1-i)+end*i; h_,hn=hit('jacket',(m_[0],.5,m_[2]),(0,-1,0)); line.append(np.array([m_[0],max(m_[1]*.0+(h_[1] if h_ is not None else 0)+.009,0),m_[2]]))
    line=ndi.gaussian_filter1d(np.array(line),7,axis=0,mode='nearest'); cyc=(14 if hi else 7)*2*PI*tt; rr=.0068*ss(0,.08,tt)*ss(1,.92,tt); line=line+np.stack([np.cos(cyc)*rr,np.sin(cyc)*rr,0*cyc],-1); line[0]=a0; tube(M,line,.0019,DARK,'body',3,False)
    # gauntlets: a stiff cuff that opens up the arm, over the sleeve, with a strap
    for s in (-1,1):
        X=ax*[s,1,1]; c=lambda q:(el+ax*q)*[s,1,1]; u=unit(np.cross(X,[0,1,0])); v_=np.cross(X,u); m=16 if hi else 9; aa=np.arange(m)/m*2*PI
        def out_(q):
            r=[]
            for g_ in aa: dd=np.cos(g_)*u+np.sin(g_)*v_; h_=hit('jacket',c(q)+dd*.002,dd,.085)[0]; r.append(np.linalg.norm(h_-c(q)) if h_ is not None else .04)
            return ndi.gaussian_filter1d(np.minimum(r,.062),1.2,mode='wrap')
        SL=np.maximum(np.maximum(out_(.15),out_(.165)),out_(.185))+.003
        def rg(q,ra,rb): k_=float(ss(.245,.175,q)); ex=(ra-np.interp(q,[.14,.18,.272],[.0545,.050,.0365])); return c(q)+((ra*(1-k_)+k_*(SL*(1+(.18-q)*1.6)+ex))[:,None] if k_ else ra)*np.cos(aa)[:,None]*u+((rb*(1-k_)+k_*(SL*(1+(.18-q)*1.6)+ex))[:,None] if k_ else rb)*np.sin(aa)[:,None]*v_
        prof=[(.272,.0365,.0345),(.245,.0375,.036),(.215,.0435,.0425),(.18,.050,.050),(.145,.0555,.056),(.1415,.0560,.0565),(.140,.0545,.055),(.143,.0525,.053),(.19,.043,.043)]; M.add(np.concatenate([rg(*q) for q in prof]),grid(len(prof),m,True),LEATHER,13 if s<0 else 22)
        prof=[(.1535,.0540,.0545),(.1545,.0562,.0567),(.1745,.0532,.0535),(.1755,.0508,.051)]; M.add(np.concatenate([rg(*q) for q in prof]),grid(len(prof),m,True),SCARF,13 if s<0 else 22)
        prof=[(.2405,.036,.035),(.242,.0405,.039),(.262,.0395,.0375),(.2635,.035,.033)]; M.add(np.concatenate([rg(*q) for q in prof]),grid(len(prof),m,True),DARK,13 if s<0 else 22); box(M,c(.252)+v_*.036*1+u*.0,(.016,.006,.018),METAL,13 if s<0 else 22,.0015,1,np.stack([u,v_,X],1))
        # boots: a shin plate, the strap under the rim and the one over the ankle, a sole with a heel
        q=6 if hi else 4; x0,x1=(s*.101-.033,s*.101+.033); flap(M,'boots',[(x0+.0,.4,.428),(x1,.4,.428),(x1-.009,.4,.235),(x0+.009,.4,.235)],.006,LEATHER,'body',9 if hi else 5,7 if hi else 5,pt=.016)
        for zz,hw,tk in ((.405,.0095,.0042),(.125,.0105,.0046)):
            cc=np.array([s*(.106-.006*(zz-.085)/.42),-.014+.024*(zz-.085)/.42,zz]); g=np.arange(18 if hi else 11)/(18 if hi else 10)*2*PI; tl=.28 if zz<.2 else .1; C=[];N=[]
            for w_ in g: dd=np.array([math.sin(w_),math.cos(w_),0]); p,nn=hit('boots',cc+dd*.098+[0,0,tl*(dd[1]*.07)],-dd,.09); p=p if p is not None else C[-1]; C.append(p); N.append(dd)
            C=np.array(C); strip(M,ndi.gaussian_filter1d(C,.7,axis=0,mode='wrap')+np.array(N)*.002,np.array(N),hw,tk,LEATHER,'body',True,True); w_=s*PI/2; dd=np.array([math.sin(w_),0,0]); p,_=hit('boots',cc+dd*.098,-dd,.09); box(M,p+dd*.005,(.020,.005,.026),METAL,'body',.002,1,turn(w_))
        V=np.array([v.co[:] for v in O['boots high'].data.vertices]); V=V[(V[:,0]*s>0)&(V[:,2]<.035)]; o_=np.array([s*.116,.07]); g=np.arange(24 if hi else 13)/(24 if hi else 13)*2*PI; D=np.stack([np.sin(g),np.cos(g)],-1); rad=((V[:,:2]-o_)@D.T).max(0)
        # the outline from its supports
        ou=[]; 
        for i in range(len(g)): 
            j=(i+1)%len(g); A_=np.array([D[i],D[j]]); ou.append(o_+np.linalg.solve(A_,[rad[i]+.004,rad[j]+.004]))
        ou=np.array(ou); yy=ou[:,1]; lift=.007*ss(.17,.215,yy); arch=.011*bell(yy,-.005,.030); n_=len(ou); rw=[np.c_[o_+(ou-o_)*.97,np.full(n_,.030)],np.c_[ou,np.full(n_,.025)],np.c_[ou,np.full(n_,.019)],np.c_[o_+(ou-o_)*.985,np.full(n_,.0175)],np.c_[o_+(ou-o_)*.985,lift+arch+.002],np.c_[o_+(ou-o_)*.96,lift+arch]]; M.add(np.concatenate(rw+[np.array([[*o_,.004]])]),grid(len(rw),n_,True)+[((len(rw)-1)*n_+i,(len(rw)-1)*n_+(i+1)%n_,len(rw)*n_) for i in range(n_)],SOLE,'body')
def torch(M,hi):
    # where the fingers of his right hand close: the middle between palm and tips
    V=np.array([v.co[:] for v in O['hand 1'].data.vertices]); w=along(V); g=V[(w>.335)]; c=(g.min(0)+g.max(0))/2; c=c+np.array([.0,0,.008]); d=np.array([0,-1.,0]); m=16 if hi else 9; L=lambda a:c+d*a
    tube(M,[L(a) for a in (-.088,-.084,-.05,.05,.075,.10,.104,.128)],[.012,.0165,.017,.017,.0185,.027,.0285,.0285],DARK,24,m,True,1); tube(M,[L(a) for a in (.126,.129,.135)],[.0295,.0295,.027],METAL,24,m,False,1); tube(M,[L(a) for a in (.1275,.1325)],[.0255,.0255],LAMP,24,m,True,1); [tube(M,[L(a),L(a+.006)],[.0182,.0182],DARK,24,m,False,1) for a in (-.07,-.06,.055)]; return c,d
# ------------------------------------------------ gathered: points that share place, slot, map and normal are one
def corners(M,sharp):
    """faces to triangles, normals smooth up to an angle"""
    me=bpy.data.meshes.new('x'); P=np.concatenate(M.P); me.from_pydata(P.tolist(),[],M.F); n=len(me.polygons)
    bm=bmesh.new(); bm.from_mesh(me); bm.faces.layers.int.new('s'); bm.faces.layers.int.new('o'); ls,lo=bm.faces.layers.int['s'],bm.faces.layers.int['o']; lv=bm.verts.layers.int.new('v'); bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
    for v in bm.verts: v[lv]=v.index
    for i,f in enumerate(bm.faces): f[ls]=M.S[i]; f[lo]=M.only[i]; f.smooth=True
    return bm,P,lv,ls,lo
def orient(bm): bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
def gather(M,sharp=50):
    bm,P,lv,ls,lo=corners(M,sharp); orient(bm); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6)
    for e in bm.edges: e.smooth=len(e.link_faces)<2 or e.calc_face_angle(0)<math.radians(sharp)
    B=np.concatenate(M.B); me=bpy.data.meshes.new('y'); bm.to_mesh(me); at=me.attributes; V=np.empty(len(me.vertices),int); at['v'].data.foreach_get('value',V); s=np.empty(len(me.polygons),int); at['s'].data.foreach_get('value',s); o=np.empty(len(me.polygons),int); at['o'].data.foreach_get('value',o); N=np.array([c.vector[:] for c in me.corner_normals]); T=np.array([p.vertices[:] for p in me.polygons]); bm.free(); return dict(P=np.array([v.co[:] for v in me.vertices]),T=T,N=N.reshape(-1,3,3),S=s,O=o,B=B[V],UV=np.full((len(T),3,2),.5),part=np.full(len(T),9))
NAMES=['jacket','breeches','boots','hand 1','hand -1']
def cloth_weights(n,P):
    if n=='hand 1' or n=='hand -1': return share(P,24 if n=='hand 1' else 23)
    w=share(P,'body')
    if n=='jacket': k=ss(1.0,.93,P[:,2])*ss(0,.07,np.abs(P[:,0]))*.5*(np.abs(P[:,0])<.2); low=(P[:,2]<1.05)&(np.abs(P[:,0])<.21); w[low]=0; w[low,0]=(1-k)[low]; w[low,np.where(P[low,0]<0,5,14)]+=k[low]
    if n=='jacket': # cloth of the body does not go with the forearm, nor sleeves with the ribs
        pass
    return w
def soft(ratio):
    o_=[]
    for i,n in enumerate(NAMES):
        o=O[n].copy(); o.data=O[n].data.copy(); S.collection.objects.link(o)
        if ratio<1: m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio*(.8 if 'hand' in n else 1); m.delimit={'SEAM'}; dg=bpy.context.evaluated_depsgraph_get(); o.data=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear()
        me=o.data; me.update(); uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); P=np.array([v.co[:] for v in me.vertices]); T=np.array([p.vertices[:] for p in me.polygons]); N=np.array([v.normal[:] for v in me.vertices]); assert T.shape[1]==3
        o_.append(dict(P=P,T=T,N=N[T],S=np.full(len(T),CLOTH),O=np.zeros(len(T),int),B=cloth_weights(n,P),UV=uv.reshape(-1,3,2),part=np.full(len(T),i)))
    return o_
def join(L):
    n=0; out={k:[] for k in ('P','T','N','S','O','B','UV','part')}
    for l in L:
        for k in out: out[k].append(l[k]+n if k=='T' else l[k])
        n+=len(l['P'])
    return {k:np.concatenate(v) for k,v in out.items()}
out={}; grip=None
for q,hi,ratio in (('near',True,1.),('low',False,.27)):
    globals()['HI']=hi; M=Set(); helmet(M,hi); rest(M,hi); M2=Set(); grip=torch(M2,hi); A=join(soft(ratio)+[gather(M)]); C=gather(M2,40); out[q]=(A,C); print(q,'soft+hard',len(A['T']),'torch',len(C['T']),{s:int((A['S']==s).sum()) for s in set(A['S'].tolist())},round(time.time()-t0),flush=True)
# ------------------------------------------------ the shade where no light gets, for everything without a map
def scene(A,C): P=np.concatenate([A['P'],C['P']]); return BVHTree.FromPolygons(P.tolist(),np.concatenate([A['T'],C['T']+len(A['P'])]).tolist())
def shade(A,bv,n=40):
    g=(np.arange(n)+.5)/n; ph=np.arange(n)*2.39996; z=np.sqrt(1-g); r=np.sqrt(g); loc=np.stack([r*np.cos(ph),r*np.sin(ph),z],-1); o=np.ones((len(A['T']),3)); memo={}
    for t in np.nonzero(A['S']!=CLOTH)[0]:
        for c in range(3):
            v=A['T'][t,c]; N=A['N'][t,c]; k=(v,*np.round(N*4).astype(int)); 
            if k not in memo:
                u=unit(np.cross(N,[0,0,1] if abs(N[2])<.9 else [1,0,0])); w=np.cross(N,u); p=Vector(A['P'][v]+N*.0025); memo[k]=1-sum(bv.ray_cast(p,Vector(d[0]*u+d[1]*w+d[2]*N),.3)[0] is not None for d in loc)/n
            o[t,c]=memo[k]
    return o
for q,(A,C) in out.items(): bv=scene(A,C); A['A']=shade(A,bv,40 if q=='near' else 24); C['A']=np.ones((len(C['T']),3)); print('shade',q,round(time.time()-t0),flush=True)
import pickle; pickle.dump(dict(out=out,grip=grip),open(W+'dressed.pkl','wb'))
for q,(A,C) in out.items(): np.savez(W+f'him-{q}.npz',P=np.concatenate([A['P'],C['P']]),T=np.concatenate([A['T'],C['T']+len(A['P'])]),S=np.r_[A['S'],C['S']])
