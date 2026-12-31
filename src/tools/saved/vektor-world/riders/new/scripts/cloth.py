"""the tight suit over the sculpted body: hollows bridged, toes and small forms gone. Writes suit-<who>.npz = net of the skin (rest pose of the sculptor), never the body itself"""
import numpy as np,sys,time; from scipy.spatial import cKDTree; from scipy import ndimage as nd
who=sys.argv[1]; T0=time.time(); d=np.load('base-male.npz' if who=='male' else 'fitted-female.npz'); P=d['P'].astype(float); T=d['T']; W=who=='female'
N=np.zeros_like(P); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(N,T[:,k],n) for k in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
top=P[:,1].argmax(); N*=np.sign(N[top,1])
h=.003; ax=[(np.arange(156)+.5)*h, -.036+np.arange(534)*h, -.195+np.arange(118)*h]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3).astype(np.float32); sh=tuple(map(len,ax))
q=P[:,0]>-.05; tr=cKDTree(P[q]); D,I=tr.query(G,distance_upper_bound=.045,workers=2); far=~np.isfinite(D); I[far]=0; Pn,Nn=P[q][I],N[q][I]
s=((G-Pn)*Nn).sum(1); F=np.where(D<.006,s,np.sign(s)*D); F[far]=.045; F=F.reshape(sh).astype(np.float32); lab,_=nd.label((far.reshape(sh))); out=lab[-1,-1,-1]; F[(lab>0)&(lab!=out)]=-.045; print('field',round(time.time()-T0,1))
X,Y,Z=[g.reshape(sh) for g in G.T]; up=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
full=lambda A:np.concatenate([A[::-1],A],0)
def dist(b):
    b=np.pad(b,((1,1),(0,0),(46,46)),'constant'); b[:,:,0]=False; return ((nd.distance_transform_edt(b)-nd.distance_transform_edt(~b))*h)[1:-1,:,46:-46]  # + inside
def close(A,r):
    """hollows narrower than 2r are bridged. A field, + outside"""
    B=np.pad(A,((0,0),(0,0),(46,46)),'edge'); e0=(nd.distance_transform_edt(np.pad(A>0,((0,0),(0,0),(46,46)),'constant',constant_values=True)))*h; b=e0<r; e=(nd.distance_transform_edt(b)-nd.distance_transform_edt(~b))*h; return np.minimum(A,(r-e+.4*h)[:,:,46:-46])
def outd(A): # true distance outside, for the dilation
    e=dist(A<0); return np.where(A>.04,-e,A)
def box(y0,y1): return slice(int((y0-ax[1][0])/h),int((y1-ax[1][0])/h))
# where the legs meet he is made new from plain tubes: nothing of the sculpted form is left
def tube(st,p=2.0):
    st=np.array(st); c=[np.interp(Y,st[:,0],st[:,k]).astype(np.float32) for k in range(1,5)]; r=(np.abs((X-c[0])/c[1])**p+np.abs((Z-c[2])/c[3])**p)**(1/p); return (r-1)*np.minimum(c[1],c[3])
th=tube([(.40,.145,.050,.030,.058),(.48,.130,.056,.004,.062),(.54,.120,.060,-.006,.068),(.60,.1155,.0725,-.011,.080),(.66,.106,.085,-.022,.087),(.72,.100,.089,-.030,.088),(.80,.094,.088,-.022,.090),(.90,.085,.080,-.02,.09)])
pv=np.maximum(tube([(.70,0,.150,-.008,.050),(.735,0,.160,-.012,.062),(.77,0,.172,-.014,.088),(.82,0,.170,-.014,.106),(.88,0,.165,-.018,.112),(.95,0,.156,-.034,.101),(1.0,0,.15,-.034,.099)],2.3),.738-Y)
k=.030; q=np.clip(.5+.5*(pv-th)/k,0,1); new=np.clip(pv*(1-q)+th*q-k*q*(1-q),-.045,.045); w=up(.52,.62,Y)*(1-up(.86,.95,Y))*(1-up(.060,.100,X))*np.maximum(1-up(.02,.05,Z),(1-up(.745,.785,Y))*(1-up(.035,.060,X))); F=(F+(new-F)*w).astype(np.float32)
nk=tube([(1.38,0,.085,-.012,.074),(1.42,0,.069,-.014,.063),(1.45,0,.0590,-.018,.062),(1.50,0,.0575,-.022,.062),(1.60,0,.055,-.026,.060)]); w=up(1.405,1.440,Y); F=(F+(np.clip(nk,-.045,.045)-F)*w).astype(np.float32)  # a plain round neck, no jaw
R=F.copy()
def put(field,ys,w): R[:,ys]=R[:,ys]+(field-R[:,ys])*w[:,ys]
# each leg on its own, each arm on its own
ys=box(-.03,.86); put(close(np.where(X<.27,F,.045)[:,ys],.030),ys,(1-up(.78,.86,Y))*(X<.27))
a=np.where(X>.19,F,.045); ys=box(.84,1.42); C=close(a[:,ys],.022); put(C,ys,up(.215,.24,X)*(1-up(1.24,1.32,Y))*up(-.02,.03,(X-.362)*-.29+(Y-.866)*.90+(Z+.06)*.31))
# the trunk without its arms, both halves together
t=np.where((X<.172)|(Y<1.20),F,.045); t=np.where((Y<1.18)&(X>.215),.045,t); t=np.where(X>.148+.27*np.maximum(1.17-Y,0),np.where(Y<1.165,.045,t),t) if W else t; ys=box(.70,1.52)
for r,w in ((.045 if not W else .05, up(.86,.90,Y)*(1-up(1.46,1.50,Y))), (.13, (up(1.03,1.13,Y) if W else up(1.13,1.20,Y))*(1-up(1.36,1.44,Y))*up(.02,-.06,Z)*(1.0 if W else .75)*(1-up(.10,.15,X)*(Y<1.2)*W)), (.17, up(.765,.81,Y)*(1-up(.98,1.04,Y))*(Z>0)), (.16, up(.775,.80,Y)*(1-up(.93,.99,Y))*up(.0,-.05,Z)*(1-up(.075,.11,X))), (.17,up(.98,1.04,Y)*(1-up(1.38,1.46,Y))*up(-.03,.05,Z)*.7)):
    C=close(full(t[:,ys]),r)[len(ax[0]):]; w=w*(1-up(.06,.12,X)*up(.86,.92,Y)*(1-up(1.12,1.2,Y))) if W and r>.14 else w; put(C,ys,w*(1-up(.130,.165,X)*up(1.10,1.16,Y))*(1-up(.19,.21,X)))
S1=lambda A,s: nd.gaussian_filter(full(A),s,mode='nearest')[len(ax[0]):]
# one calm piece where the legs meet; calm chest and belly
R1=S1(R,1.0); 
ys=box(.62,1.02); g=S1(np.minimum(R,.045)[:,ys],9); w=up(.67,.74,Y)*(1-up(.90,.97,Y))*(1-up(.05,.10,X)); w=w*(1-.08*up(-.03,.03,Z)); R1[:,ys]+=(g-.002-R1[:,ys])*w[:,ys]
R1=np.where(True,R1,R1)
ys=box(.86,1.44); g=S1(R[:,ys],6.5); w=up(.88,.98,Y)*(1-up(1.36,1.42,Y))*(1-up(.125,.17,X))*(.92-.12*up(-.04,.04,Z)); w=np.maximum(w,up(1.16,1.20,Y)*(1-up(1.30,1.34,Y))*(1-up(.135,.165,X))*up(.0,-.05,Z)); R1[:,ys]+=(g-R1[:,ys])*w[:,ys]
hand=up(-.01,.02,(X-.362)*.29+(Y-.866)*-.90+(Z+.06)*-.31); limb=1-hand; g=S1(R,1.8); R1+=(g-R1)*(limb*(1-up(.13,.17,X)*0))*.7; R1=np.where(hand>.5,S1(R,.6),R1)
# the boot: the closed foot, a little thicker, on a thin flat sole
ys=box(-.036,.20); f=S1(close(F[:,ys],.040),2.2)-.0065; sole=((F[:,ys]<.0015)&(Y[:,ys]<.050)&(Y[:,ys]>-.03)).any(1); e=nd.gaussian_filter(nd.distance_transform_edt(~sole)-nd.distance_transform_edt(sole),1.6)*h; e=np.repeat(e[:,None],f.shape[1],1)-.0068
y=Y[:,ys]; toe=np.clip((-Z[:,ys]-.03)/.10,0,1); sl=np.maximum(e,np.maximum(y-.000,-.026+.013*toe**2-y)); q=np.clip(.5+.5*(sl-f)/.012,0,1); b=sl*(1-q)+f*q-.012*q*(1-q); b=np.maximum(b,-.026+.013*toe**2+.006*np.exp(-((Z[:,ys]+.0)/.022)**4)-y); w=1-up(.10,.16,y); R1[:,ys]+=(b-R1[:,ys])*w
R1=R1-.0022*(1-hand)-.0019*hand; sh=up(.085,.13,Y)*(1-up(.30,.345,Y))*(X<.27); R1=R1-.0045*sh  # the shaft of the boot
ye=Y+.20*np.maximum(-Z-.02,0); co=up(1.425,1.429,ye)*(1-up(1.482,1.486,ye))*(X<.12); R1=R1-.0050*co-.003*up(1.385,1.43,Y)*(X<.12)  # the collar stands proud
R1=np.maximum(R1,(Y-1.545)); print('cloth',round(time.time()-T0,1))
# net: surface nets
def nets(A):
    s=A<0; c=np.zeros(tuple(k-1 for k in A.shape),bool); cnt=np.zeros(c.shape,np.int8)
    cr=[(i,j,k) for i in (0,1) for j in (0,1) for k in (0,1)]; sl=lambda o,m:slice(o,m-1+o)
    for o in cr: cnt+=s[sl(o[0],A.shape[0]),sl(o[1],A.shape[1]),sl(o[2],A.shape[2])]
    c=(cnt>0)&(cnt<8); idx=-np.ones(c.shape,np.int64); w=np.argwhere(c); idx[c]=np.arange(len(w)); acc=np.zeros((len(w),3)); m=np.zeros(len(w)); v={o:A[w[:,0]+o[0],w[:,1]+o[1],w[:,2]+o[2]] for o in cr}
    for o in cr:
        for x in range(3):
            if o[x]==0:
                p=list(o); p[x]=1; p=tuple(p); a,b=v[o],v[p]; e=(a<0)!=(b<0); t=a[e]/(a[e]-b[e]); pt=np.tile(np.array(o,float),(e.sum(),1)); pt[:,x]=t; acc[e]+=pt; m[e]+=1
    V=w+acc/m[:,None]; Q=[]
    for x in range(3):
        a=np.moveaxis(s,x,0); e=a[:-1]!=a[1:]; e=e[:,1:-1,1:-1]; p=np.argwhere(e); y,z=(x+1)%3,(x+2)%3; u=[k for k in range(3) if k!=x]; c0=np.zeros((len(p),3),int); c0[:,x]=p[:,0]; c0[:,u[0]]=p[:,1]+1; c0[:,u[1]]=p[:,2]+1; fl=np.moveaxis(s,x,0)[p[:,0],p[:,1]+1,p[:,2]+1]
        def at(da,db): r=c0.copy(); r[:,u[0]]-=da; r[:,u[1]]-=db; return idx[r[:,0],r[:,1],r[:,2]]
        q=np.stack([at(1,1),at(0,1),at(0,0),at(1,0)],1); q=np.where((fl^(x==1))[:,None],q,q[:,::-1]); Q.append(q)
    return V,np.vstack(Q)
A=full(R1); V,Q=nets(A); o=np.array([ax[0][0]-len(ax[0])*h,ax[1][0],ax[2][0]])
GR=[nd.gaussian_filter(g,.7) for g in np.gradient(A,h)]; 
smp=lambda F_,V:nd.map_coordinates(F_,V.T,order=1,mode='nearest')
for _ in range(3):
    g=np.stack([smp(k,V) for k in GR],1); g/=np.maximum((g*g).sum(1,keepdims=True)**.5,.3); V=V-(smp(A,V)[:,None]*g/h).clip(-.6,.6)
    U=np.zeros_like(V); c=np.zeros(len(V)); [ (np.add.at(U,Q[:,k],V[Q[:,(k+1)%4]]+V[Q[:,(k+3)%4]]),np.add.at(c,Q[:,k],2)) for k in range(4)]; U/=c[:,None]; dv=U-V; dv-=(dv*g).sum(1,keepdims=True)*g*.85; V=V+dv*.5
g=np.stack([smp(k,V) for k in GR],1); g/=np.linalg.norm(g,axis=1,keepdims=True); V=V*h+o
np.savez_compressed(f'suit-{who}.npz',V=V.astype(np.float32),N=g.astype(np.float32),Q=Q.astype(np.int32)); print(len(V),len(Q),V.min(0),V.max(0),round(time.time()-T0,1))
