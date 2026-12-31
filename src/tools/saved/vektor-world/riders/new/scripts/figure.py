"""the figure: how the rest skin is bent into a pose, and the helmet. Game space: x his right in the picture's sense, y up, -z ahead. Metres"""
import numpy as np
up=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); unit=lambda v:np.asarray(v,float)/np.linalg.norm(v)
OLD=dict(hip=(.098,.835,0),knee=(.146,.452,.024),ankle=(.181,.076,.062),shoulder=(.176,1.335,.012),elbow=(.292,1.083,.024),wrist=(.362,.866,-.060)); OLD={k:np.array(v) for k,v in OLD.items()}
def eul(p=0,y=0,r=0):
    p,y,r=np.radians((p,y,r)); cx,sx,cy,sy,cz,sz=np.cos(p),np.sin(p),np.cos(y),np.sin(y),np.cos(r),np.sin(r)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def axis(a,deg): a=unit(a); t=np.radians(deg); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def to(u,v):
    u,v=unit(u),unit(v); c=np.cross(u,v); s=np.linalg.norm(c); return axis(c,np.degrees(np.arctan2(s,u@v))) if s>1e-7 else np.eye(3)
HAND=None
def handframe(V):
    """finger direction, palm normal, side: from the hand itself (right half)"""
    w=OLD['wrist']; u=unit(w-OLD['elbow']); h=V[(V[:,0]>.3)&((V-w)@u>0)]; tip=h[np.argsort((h-w)@u)[-40:]].mean(0); f=unit(tip-w); t=(h-w)@f; q=h[(t>.05)&(t<.10)]; c=q.mean(0); r=q-c; r=r-np.outer(r@f,f); vals,E=np.linalg.eigh(np.cov(r.T)); n=E[:,1]; e=np.cross(f,n); s=(h-w)@e; print('hand',np.round((f,n,e),2).tolist(),'long',t.max()); return c,f,n,e
NECK=(1.375,1.44)
PIT=(.1750,1.235,.27)
def who(body):
    """man or woman: how the shape is trimmed, and where the arm leaves the trunk"""
    global WOMAN,PIT; WOMAN=body=='female'; PIT=(.1480,1.170,.27) if WOMAN else (.1750,1.235,.27)
def weights(A):
    x,y,z=A.T; along=(A-OLD['shoulder'])@unit(OLD['elbow']-OLD['shoulder']); gap=x-(PIT[0]+PIT[2]*(PIT[1]-y))
    wa=up(-.060,.080,along)*up(0,1,(gap+.0065+.62*np.maximum(y-PIT[1],0))/(.013+1.25*np.maximum(y-PIT[1],0)))
    d=unit(OLD['wrist']-OLD['shoulder']); fo=up(-.045,.045,(A-OLD['elbow'])@d); ha=up(-.030,.022,(A-OLD['wrist'])@unit(OLD['wrist']-OLD['elbow']))
    wl=(1-up(-.085,.055,y-.80-.45*np.minimum(x,.17)*up(.06,-.07,z)-.12*np.minimum(x,.17)))*(1-wa); sh=1-up(-.055,.055,y-.452); ft=1-up(.055,.125,y); t=1-wa-wl
    ch=up(1.00,1.18,y); wb=up(.86,1.00,y); ne=up(*NECK,y)*(1-up(.07,.12,x)); hd=up(1.47,1.53,y)
    W=dict(pelvis=t*(1-wb),waist=t*(wb-ch).clip(0),chest=t*ch*(1-ne),neck=t*ch*ne*(1-hd),head=t*ch*ne*hd,upper=wa*(1-fo),fore=wa*fo*(1-ha),hand=wa*fo*ha,thigh=wl*(1-sh),shin=wl*sh*(1-ft),foot=wl*sh*ft)
    s=sum(W.values()); return {k:v/s for k,v in W.items()}
class Body:
    def __init__(s,p):
        """p: hip (centre), pelvis/waist/chest/neck/head rotations, legs/arms for R and L, long = factors"""
        s.p=p; g=p.get
        s.th,s.sn,s.ar,s.tr=g('thigh',1.18),g('shin',1.17),g('arm',1.07),g('trunk',1.0); s.B={}
        O=np.array([0,.835,0]); Rp=eul(*p['pelvis']); s.B['pelvis']=(Rp,O,np.array(p['hip'],float),(1,s.tr))
        def on(b,q): R,o,t,sc=s.B[b]; r=np.array(q,float)-o; r=r*np.array([sc[0],sc[1],1]); return R@r+t
        s.on=on
        for k,o,par in (('waist',(0,.93,-.01),'pelvis'),('chest',(0,1.09,-.01),'waist'),('neck',(0,1.385,.02),'chest'),('head',(0,1.49,-.01),'neck')): s.B[k]=(eul(*p[k]),np.array(o),on(par,o),(1,s.tr if k!='neck' else g('necklong',1)))
        s.L={}
        for sd,sg in (('R',1),('L',-1)):
            m=np.array([sg,1,1]); a=p[sd]; H=on('pelvis',OLD['hip']*m); ank=np.array(a['ankle'],float); l1=np.linalg.norm(OLD['knee']-OLD['hip'])*s.th; l2=np.linalg.norm(OLD['ankle']-OLD['knee'])*s.sn; D=ank-H; dd=np.linalg.norm(D); dd2=min(dd,(l1+l2)*.9995); u=D/dd; q=(l1*l1-l2*l2+dd2*dd2)/(2*dd2); hh=max(l1*l1-q*q,0)**.5; kd=np.array(a['knee'],float); kd=unit(kd-u*(kd@u)); K=H+u*q+kd*hh; ank=H+u*dd2
            R0=Rp; R1=to(R0@((OLD['knee']-OLD['hip'])*m),K-H)@R0; R1=axis(K-H,a.get('ttwist',0))@R1; R2=to(R1@((OLD['ankle']-OLD['knee'])*m),ank-K)@R1; R2=axis(ank-K,a.get('stwist',0))@R2
            L=s.L[sd]={}; L['thigh']=(R1,OLD['hip'],H,s.th,unit(OLD['knee']-OLD['hip']),1.0); L['shin']=(R2,OLD['knee'],K,s.sn,unit(OLD['ankle']-OLD['knee']),1.0); L['foot']=(eul(*a['foot']),OLD['ankle'],ank,1,unit(OLD['ankle']-OLD['knee']),1)
            S=on('chest',OLD['shoulder']*m*[1.09,1,1])+np.array(a.get('sh',(0,0,0)),float); R0=s.B['chest'][0]; u1=(OLD['elbow']-OLD['shoulder'])*m; R1=to(R0@u1,a['upper'])@R0; R1=axis(a['upper'],a.get('utwist',0))@R1; E=S+unit(a['upper'])*np.linalg.norm(u1)*s.ar; u2=(OLD['wrist']-OLD['elbow'])*m; R2=to(R1@u2,a['fore'])@R1; R2=axis(a['fore'],a.get('ftwist',0))@R2; Wr=E+unit(a['fore'])*np.linalg.norm(u2)*s.ar
            L['upper']=(R1,OLD['shoulder'],S,s.ar,unit(OLD['elbow']-OLD['shoulder']),1); L['fore']=(R2,OLD['elbow'],E,s.ar,unit(OLD['wrist']-OLD['elbow']),1); R3=axis(a['fore'],a.get('htwist',0))@R2; 
            for ax_,dg in a.get('hand',()): R3=axis(ax_,dg)@R3
            if 'grab' in a: # a fist round a bar: fingers down, palm to the back, the bar through the ring of the fingers
                c_,f_,n_,e_=HAND; pn=n_*np.sign(PALM@n_); pn=unit(pn-f_*(pn@f_)); src=np.stack([f_*m,pn*m,np.cross(f_*m,pn*m)]); df,dp=unit(a['grab'][0]),unit(a['grab'][1]); dst=np.stack([df,dp,np.cross(df,dp)]); R3=dst.T@src; Wr=np.array(a['grab'][2],float)
            L['hand']=(R3,OLD['wrist'],Wr,1,unit(OLD['wrist']-OLD['elbow']),1); L['joints']=dict(S=S,E=E,W=Wr,H=H,K=K,A=ank)
    def curl(s,A,deg,thumb):
        c,f,n,e=HAND; w=OLD['wrist']; t=(A-w)@f; pn=n*np.sign(PALM@n); side=(A-c)@e; k0=.088 if deg<150 else .076; A=A.copy(); isth=None; A=A-np.outer(side*.10*up(0,.05,t-.075),e); side=(A-c)@e
        # fingers: a smooth roll towards the palm, thumb stays
        far=t-k0; m=(far>0)&((A[:,0]>.33)); L=.10; th=np.radians(deg)*up(0,1,np.clip(far/L,0,1.4)/1.4)*1.0; dg=deg*(1+4.0*np.clip(side*SIDE,-.05,.05)); th=np.radians(dg)*np.clip(far/L,0,1.2)
        kk=np.radians(dg)/L; r=1/kk; base=w+f*k0; hgt=(A-base)@pn; r2=r-hgt; q=m&(np.abs(side)<.2); new=A-f*far[:,None]-pn*hgt[:,None]+f*(np.sin(th)*r2)[:,None]+pn*(r-np.cos(th)*r2)[:,None]; A[q]=new[q]; return A
    def __call__(s,P,N=None,shape=None):
        P=np.asarray(P,float); sg=np.where(P[:,0]<0,-1.,1.); m=np.stack([sg,np.ones(len(P)),np.ones(len(P))],1); A=P*m; W=weights(A); 
        out=np.zeros_like(P); No=np.zeros_like(P); NA=None if N is None else N.astype(float); A2=shape(A) if shape else athlete(A)
        for k in ('pelvis','waist','chest','neck','head'):
            R,o,t,sc=s.B[k]; r=(A2*m-o)*np.array([sc[0],sc[1],1]); out+=W[k][:,None]*(r@R.T+t)
            if N is not None: No+=W[k][:,None]*(NA@R.T)
        for sd,g in (('R',1),('L',-1)):
            q=sg==g; mm=np.array([g,1,1]); sh=up(-.035,.035,P[:,0]*g)
            for k in ('upper','fore','hand','thigh','shin','foot'):
                R,o,t,L,u,wd=s.L[sd][k]; w=W[k]*(sh if k=='thigh' else q); i=w>1e-5; 
                if not i.any(): continue
                a=np.where((sg[i]==g)[:,None],A2[i],A2[i]*[-1,1,1]); 
                if k=='hand': a=s.curl(a,s.p[sd].get('curl',50),0)
                r=a-o; tt=(r@u)[:,None]; r=(r-tt*u)+tt*u*L; out[i]+=w[i][:,None]*((r*mm)@R.T+t)
                if N is not None: No[i]+=w[i][:,None]*(NA[i]@R.T)
        return out if N is None else (out,No/np.maximum(np.linalg.norm(No,axis=1,keepdims=True),1e-9))
WOMAN=False
def athlete(A):
    x,y,z=A.T; wa=weights(A); wa=1-(wa['upper']+wa['fore']+wa['hand']); sx=np.interp(y,[.40,.60,.80,.90,1.00,1.06,1.14,1.26,1.36,1.42],[.97,.95,.94,.945,.910,.905,.955,1.06,1.10,1.04] if not WOMAN else [.96,.95,.96,.965,.965,.970,.965,.970,.965,.98])-1
    c=np.interp(y,[.0,.45,.75,.85],[.18,.143,.08,0]); return np.stack([x+(np.minimum(x,.185)-c)*sx*wa,y,z*(1+wa*np.where(z>0,np.interp(y,[.5,.72,.84,.95,1.05,1.3],[-.02,-.08,-.17,-.10,-.0,0]),np.interp(y,[.5,.8,1.0,1.1,1.3],[-.02,-.05,-.08,-.06,.03])))],1)
SIDE=-1.
PALM=np.array([-1.,0,0])
# three helmets, each one calm form. The side is typed as planes (ahead, up, distance in m), melted together; the sides are flat and run together to the chin. y up, -z ahead
HELM=dict(
 DROP=dict(side=[((-.27,.963),.1130),((.40,.917),.1195),((.80,.60),.1235),((.965,.262),.1150),((.74,-.67),.1640),((0,-1),.140),((-.93,.37),.1560),((-.66,.75),.1420),((-.90,-.43),.1330)],p=9,w=.1030,chin=.38,cheek=.1200,q=2.25,rim=([-.15,-.08,-.02,.05,.085,.14],[-.086,-.096,-.112,-.126,-.130,-.130])),
 VISOR=dict(side=[((-.02,1.),.1190),((.60,.80),.1300),((.997,.07),.1190),((.88,-.47),.1420),((0,-1),.140),((-1,.0),.1400),((-.72,.69),.1360),((-.90,-.43),.1330)],p=8,w=.1075,chin=.24,cheek=.1300,q=2.45,rim=([-.15,-.08,-.02,.05,.085,.14],[-.098,-.104,-.112,-.118,-.118,-.118])),
 BLADE=dict(side=[((-.30,.955),.1080),((.44,.90),.1190),((.975,.22),.1130),((.76,-.65),.1640),((0,-1),.145),((-.93,.36),.1700),((-.62,.78),.1390),((-.62,-.785),.1230)],p=12,w=.1000,chin=.44,cheek=.1170,q=2.2,rim=([-.19,-.13,-.08,-.02,.05,.085,.14],[-.010,-.046,-.078,-.108,-.124,-.130,-.130])))
def gauge(X,H):
    x,y,z=np.abs(X[...,0]),X[...,1],X[...,2]; f=-z; G=0
    for (nf,ny),h in H['side']: G=G+np.maximum((f*nf+y*ny)/np.hypot(nf,ny)/h,0)**H['p']
    G=G**(1/H['p']); a=f*.60-y*.80; w=H['w']*(1-H['chin']*up(-.02,.165,a)-.10*up(.05,-.13,y)*up(.02,-.10,f)-.05*up(.03,.115,y)); q=H['q']; g=((x/w)**q+G**q)**(1/q)
    k=np.maximum((x*.80+f*.60+y*.02)/H['cheek'],0); return (g**24+k**24)**(1/24)
def helmet(nu=420,nv=300,kind='DROP'):
    """rows from the crown to the rim, then rolled inwards"""
    H=HELM[kind]; ph=np.linspace(0,2*np.pi,nu,endpoint=False); th=np.linspace(.0005,np.pi*.86,nv); T,Ph=np.meshgrid(th,ph,indexing='ij'); D=np.stack([np.sin(T)*np.sin(Ph),np.cos(T),-np.sin(T)*np.cos(Ph)],-1); lo=np.full(T.shape,.03); hi=np.full(T.shape,.3)
    for _ in range(34): m=(lo+hi)/2; k=gauge(D*m[...,None],H)<1; lo=np.where(k,m,lo); hi=np.where(k,hi,m)
    P=D*lo[...,None]; last=np.argmax(P[...,1]<np.interp(-P[...,2],*H['rim']),axis=0)
    for j in range(nu):
        k=last[j] or nv-1; y0=np.interp(-P[k,j,2],*H['rim']); d=P[k-1,j,1]-P[k,j,1]; k=k-1+np.clip((P[k-1,j,1]-y0)/d,0,1) if d>1e-9 else k; t=np.linspace(0,k,nv); i=np.minimum(t.astype(int),nv-2); w=(t-i)[:,None]; P[:,j]=P[i,j]*(1-w)+P[i+1,j]*w
    e=P[-1]; inn=[e*[1-q,1,1-q]+[0,-d,0] for q,d in ((.012,.004),(.05,.006),(.14,.002),(.22,-.02))]; return np.concatenate([P,np.stack(inn)]),D
