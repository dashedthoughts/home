# Solves all cameras and points of one car together. Readings by hand in readings.py, result in solved.json beside it. No pictures in here.
import sys,os,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from readings import OBS,SIZE,P0
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R
FIX={('RF',2):-1.2835,('RR',2):1.4465,('RF',1):.347,('RR',1):.364}
names=[n for n in P0 if any(o[0]==n for v in OBS.values() for o in v)]; cams=list(OBS)
def proj(c,X,sz):   # c: pos3, rotvec3, log f(in widths), cx,cy (widths), k1 ; camera looks along -z of its frame, x right, y up
    q=(R.from_rotvec(c[3:6]).inv().apply(X-c[:3])); W,H=sz; x=q[:,0]/-q[:,2]; y=q[:,1]/-q[:,2]; f=np.exp(c[6])
    r2=(x*x+y*y)*f*f; k=1+c[9]*r2; return np.stack([W/2+W*(f*x*k+c[7]),H/2-W*(f*y*k-c[8])],1),-q[:,2]
def look(pos,at):
    z=np.array(pos,float)-at; z/=np.linalg.norm(z); x=np.cross([0,1,0],z); 
    if np.linalg.norm(x)<1e-3: x=np.array([1.,0,0])
    x/=np.linalg.norm(x); return R.from_matrix(np.stack([x,np.cross(z,x),z],1)).as_rotvec()
def pts(o,P): return np.array([[P[n][0]*s,P[n][1],P[n][2]] for n,s,*_ in o])
PRI=np.array([.02,.02,.03])
def campri(c): return np.array([c[7]/PRI[0],c[8]/PRI[1],c[9]/PRI[2]])
def cres(c,o,X,sz):
    p,d=proj(c,X,sz); u=np.array([q[2:4] for q in o]); s=np.array([q[4] for q in o]); return np.concatenate([((p-u)/s[:,None]).ravel(),campri(c),np.where(d<.5,50*(.5-d),0)])
AZ={'M':(-25,45),'O':(-28,28),'F':(180,45),'R':(-85,6),'D':(-90,4),'A':(90,5),'B':(-52,6),'C':(0,16),'E':(-125,6),'G':(180,8),'H':(95,14),'K':(-90,82),'J':(5,75),'N':(32,22)}
def init(cam,P):
    o=OBS[cam]; X=pts(o,P); best=None
    for da in(-15,0,15):
        for D in(2.5,4.5,8,14):
            a,e=np.radians(AZ[cam][0]+da),np.radians(AZ[cam][1]); t=np.array([0,.6,-1.5]) if cam in 'CNOR' else np.array([0,.8,1.4]) if cam=='F' else np.array([0,.5,0])
            pos=t+D*np.array([np.sin(a)*np.cos(e),np.sin(e),-np.cos(a)*np.cos(e)]); rv=look(pos,t)
            if cam=='K': M=np.array([[0,-1,0],[0,0,1],[-1,0,0]]).T; rv=R.from_matrix(np.stack([[0,0,-1],[-1,0,0],[0,1,0]],1)).as_rotvec(); 
            if cam=='J': rv=R.from_matrix(np.stack([[-1,0,0],[0,0,1],[0,1,0]],1)).as_rotvec()
            if cam in 'KJ': pos=np.array([0,D+3,0])
            c=np.concatenate([pos,rv,[np.log(D/(3 if cam in 'OFR' else 4.9)*.8)],[0,0,0]])
            r=least_squares(cres,c,args=(o,X,SIZE[cam]),loss='soft_l1',f_scale=3,max_nfev=300,x_scale='jac')
            if best is None or r.cost<best.cost: best=r
    return best
def main():
    P={n:list(P0[n]) for n in names}; C={}
    fn=os.path.join(os.path.dirname(os.path.abspath(__file__)),'solved.json'); old=json.load(open(fn)) if os.path.exists(fn) else dict(cams={},pts={})
    for n in names:
        if n in old['pts']: P[n]=old['pts'][n]['p']
    for c in cams:
        if c in old['cams']: C[c]=np.array(old['cams'][c]['c']); continue
        r=init(c,P); C[c]=r.x; print(c,'cost %.0f'%r.cost,'pos',np.round(r.x[:3],2),'f %.2f'%np.exp(r.x[6]),flush=True)
    free=[(n,k) for n in names for k in range(3) if (n,k) not in FIX and not(k==0 and P0[n][0]==0)]; ix={v:i for i,v in enumerate(free)}
    x0=np.concatenate([C[c] for c in cams]+[[P[n][k] for n,k in free]]); nc=len(cams)*10
    def unpack(x):
        A={n:np.array([x[nc+ix[(n,k)]] if (n,k) in ix else FIX.get((n,k),0.) for k in range(3)]) for n in names}; return {c:x[i*10:i*10+10] for i,c in enumerate(cams)},A
    pw=np.array([.06 if n not in('RF','RR') else (.02 if k==0 else .006) for n,k in free]); p0=np.array([P0[n][k] for n,k in free])
    def raw(x):
        CC,A=unpack(x); out=[]
        for c in cams: out.append(cres(CC[c],OBS[c],pts(OBS[c],A),SIZE[c]))
        return np.concatenate(out)
    n_obs=raw(x0).size
    def full(x,w): return np.concatenate([raw(x),(x[nc:]-p0)/(pw*w)])
    from scipy.sparse import lil_matrix
    def spars(extra):
        S=lil_matrix((n_obs+len(free),len(x0)),dtype=int); r=0
        for i,c in enumerate(cams):
            o=OBS[c]; m=len(o)
            for j,q in enumerate(o):
                for a in range(2):
                    S[r+2*j+a,i*10:i*10+10]=1
                    for k in range(3):
                        if (q[0],k) in ix: S[r+2*j+a,nc+ix[(q[0],k)]]=1
                S[r+2*m+3+j,i*10:i*10+10]=1
            S[r+2*m:r+2*m+3,i*10:i*10+10]=1; r+=3*m+3
        for j in range(len(free)): S[r+j,nc+j]=1
        return S
    S=spars(0); x=x0
    for w in((1,5,30) if len(old['pts'])<20 else (30,)): # the first guess of the points is let go step by step
        q=least_squares(full,x,args=(w,),jac_sparsity=S,loss='soft_l1',f_scale=2,max_nfev=200,x_scale='jac'); x=q.x; print('pass',w,'cost %.1f'%q.cost,q.nfev,flush=True)
    CC,A=unpack(x); J=q.jac.toarray() if hasattr(q.jac,'toarray') else q.jac; cov=np.linalg.pinv(J.T@J); sd=np.sqrt(np.diag(cov))
    tot=[];worst=[]
    for c in cams:
        o=OBS[c]; p,d=proj(CC[c],pts(o,A),SIZE[c]); e=p-np.array([q_[2:4] for q_ in o]); n=np.hypot(*e.T); tot.append(n/SIZE[c][0]); mm=n*d/(np.exp(CC[c][6])*SIZE[c][0])*1000
        print(c,'rms px %.2f'%np.sqrt((n**2).mean()),'= mm %.1f'%np.sqrt((mm**2).mean()),'pos',np.round(CC[c][:3],2),'f %.2f k %.3f c %.3f %.3f'%(np.exp(CC[c][6]),CC[c][9],CC[c][7],CC[c][8]))
        for q_,ee,m_ in zip(o,e,mm): worst.append((m_,c,q_[0],q_[1],np.round(ee,1)))
    for w_ in sorted(worst,key=lambda t:-t[0])[:22]: print('  %.0f mm'%w_[0],*w_[1:])
    print('point        x      y      z    +-mm (x y z)  seen')
    out={}
    for n in names:
        s=[sd[nc+ix[(n,k)]]*1000 if (n,k) in ix else 0 for k in range(3)]; seen=sum(1 for v in OBS.values() for o in v if o[0]==n); out[n]=dict(p=[float(v) for v in A[n]],sd=[float(v) for v in s],seen=seen)
        print('%-6s %6.3f %6.3f %7.3f   %4.0f %4.0f %4.0f  %d'%(n,*A[n],*s,seen))
    json.dump(dict(cams={c:dict(c=[float(v) for v in CC[c]],size=SIZE[c]) for c in cams},pts=out),open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'solved.json'),'w'),indent=0)
main()
