# Sight lines through the solved cameras: tri() = a point from several pictures, curve() = a line seen in two pictures. Needs solved.json from solve.py.
import json,os,numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.optimize import least_squares
_D=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'solved.json')))
CAM={k:(np.array(v['c']),v['size']) for k,v in _D['cams'].items()}; PTS={k:v['p'] for k,v in _D['pts'].items()}
def proj(cam,X):
    c,(W,H)=CAM[cam]; X=np.atleast_2d(np.array(X,float)); q=R.from_rotvec(c[3:6]).inv().apply(X-c[:3]); x=q[:,0]/-q[:,2]; y=q[:,1]/-q[:,2]; f=np.exp(c[6]); k=1+c[9]*(x*x+y*y)*f*f
    return np.stack([W/2+W*(f*x*k+c[7]),H/2-W*(f*y*k-c[8])],1)
def ray(cam,px,py):
    c,(W,H)=CAM[cam]; f=np.exp(c[6]); u=(px-W/2)/W-c[7]; v=(H/2-py)/W+c[8]; x,y=u,v
    for _ in range(20): k=1+c[9]*(x*x+y*y); x,y=u/k,v/k
    d=R.from_rotvec(c[3:6]).apply([x/f,y/f,-1]); return c[:3],d/np.linalg.norm(d)
def pl(cam,px,py,axis,val): # where a sight line meets the plane axis=val
    o,d=ray(cam,px,py); return o+d*((val-o[axis])/d[axis])
def tri(obs): # [(cam,side,px,py)] -> point on the car's right half, and how far each sight line passes it in mm
    A=np.zeros((3,3));b=np.zeros(3);L=[]
    for cam,s,px,py in obs:
        o,d=ray(cam,px,py); m=np.array([s or 1,1,1.]); o=o*m; d=d*m; Q=np.eye(3)-np.outer(d,d); w=1/(np.linalg.norm(o-np.array([0,.5,0]))/np.exp(CAM[cam][0][6])/CAM[cam][1][0])**2; A+=Q*w; b+=Q@o*w; L.append((o,Q))
        if s==0: A+=np.diag([1e9,0,0])
    p=np.linalg.solve(A,b); return p,[1000*np.linalg.norm(Q@(p-o)) for o,Q in L]
def dense(P,n=12):
    P=np.array(P,float); o=[]
    for a,b in zip(P[:-1],P[1:]): o+= [a+(b-a)*k/n for k in range(n)]
    return np.array(o+[P[-1]])
def crop(x0,y0,s,L): return [(x0+x/s,y0+y/s) for x,y in L]
def curve(c1,s1,P1,c2,s2,P2,hint,span=1.2,tol=.35):
    """points of a line seen in two photographs. hint = roughly where its first point lies (right half of the car)"""
    Q=dense(P2); out=[]; last=np.array(hint,float)
    for px,py in P1:
        o,d=ray(c1,px,py); m=np.array([s1,1,1.]); o=o*m; d=d*m; t0=(last-o)@d; T=np.linspace(t0-span,t0+span,240); X=o+d*T[:,None]; e=proj(c2,X*np.array([s2,1,1.]))
        best=None
        for i in range(len(T)-1):
            a,b=e[i],e[i+1]; ab=b-a; n=np.array([-ab[1],ab[0]]); u=(Q-a)@n; w=np.where(u[:-1]*u[1:]<=0)[0]
            for j in w:
                q=Q[j]+(Q[j+1]-Q[j])*(u[j]/((u[j]-u[j+1]) or 1e-9)); f=((q-a)@ab)/(ab@ab)
                if -.01<=f<1.01:
                    p=o+d*(T[i]+f*(T[i+1]-T[i])); g=np.linalg.norm(p-last)
                    if best is None or g<best[0]: 
                        u1=ab/np.linalg.norm(ab); u2=(Q[j+1]-Q[j])/(np.linalg.norm(Q[j+1]-Q[j])+1e-9); cr=abs(u1[0]*u2[1]-u1[1]*u2[0]); best=(g,p,cr)
        if best and best[0]<tol: out.append((*best[1],best[2])); last=best[1]
        else: out.append(None)
    return out
def show(name,L):
    print(name); 
    for p in L: print('   ', None if p is None else '%.3f %.3f %.3f  sharp %.2f'%p)
