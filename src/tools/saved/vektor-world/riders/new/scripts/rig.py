"""from the drawn skin to the game: rest pose on the game's joints, the 25 bones' weights, and the game's own matrices to lay him on the machine"""
import json, numpy as np, scipy.sparse as sp, figure as F, look, poses2
SIDE=['thigh','knee','shin','hock','foot','toes','upper','elbow','fore']; BONES=['pelvis','waist','chest','neck','head']+[f'{n}.{s}' for s in 'LR' for n in SIDE]+['hand.L','hand.R']; I={n:i for i,n in enumerate(BONES)}
up=F.up; O=F.OLD
REST=json.load(open('../../final/w/joints.json'))['REST']
def three(x,mid,half,soft): a=up(mid+half-soft,mid+half+soft,x); c=1-up(mid-half-soft,mid-half+soft,x); return a,np.clip(1-a-c,0,1),c
def weights(P0,T=None,rounds=90,pit=260):
    """P0: points on the skin as drawn. T: triangles or quads of the same points, for the smoothing"""
    A=np.abs(P0*[1,0,0])+P0*[0,1,1]; F.NECK=(1.452,1.505); w=F.weights(A); F.NECK=(1.375,1.44); x,y,z=A.T; n=len(A); W=np.zeros((n,25)); R=P0[:,0]>=0; sh=up(-.035,.035,P0[:,0])
    for k in ('pelvis','waist','chest','neck','head'): W[:,I[k]]=w[k]
    d=F.unit(O['wrist']-O['shoulder']); a,k,c=three(-((A-O['elbow'])@d),0,.034,.036); arm=w['upper']+w['fore']; g=w['hand']
    ta,tk,tc=three(y,.452,.045,.045); s,h,f=three(y-.55*np.clip(z-.06,-.12,.08),.086,.022,.025); leg=w['thigh']+w['shin']+w['foot']; t=up(-.030,-.075,z)*up(.09,.05,y)
    for sd,m,q in (('R',R,sh),('L',~R,1-sh)):
        W[:,I['thigh.'+sd]]=leg*ta*q; m=m.astype(float)
        for nm,v in (('knee',leg*tk),('shin',leg*tc*s),('hock',leg*tc*h),('foot',leg*tc*f*(1-t)),('toes',leg*tc*f*t),('upper',arm*a),('elbow',arm*k),('fore',arm*c),('hand',g)): W[:,I[nm+'.'+sd]]=v*m
    if T is not None and rounds:
        E=np.concatenate([np.stack([T[:,i],T[:,(i+1)%T.shape[1]]],1) for i in range(T.shape[1])]); G=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); G.data[:]=1; G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
        pt=(1-up(.05,.14,np.linalg.norm((A-[.160,1.215,.012])*[1,.8,.7],axis=1)))[:,None]; hipz=(1-up(.05,.15,np.linalg.norm((A-[.085,.80,-.05])*[.7,1,1],axis=1)))[:,None]; keep=up(.0,.03,(A-O['wrist'])@F.unit(O['wrist']-O['elbow']))[:,None]*(A[:,:1]>.25); nk=(1-up(.06,.13,np.linalg.norm((A-[.0,1.41,.04])*[.8,1,.8],axis=1)))[:,None]; pt=np.maximum(np.maximum(pt,.8*hipz),0*nk)
        for r in range(rounds+pit): N=G@W; m=(.5 if r<rounds else .5*pt)*(1-keep); W=(1-m)*W+m*N
    least=-np.sort(-W,1)[:,3:4]; W=np.where(W>=least,W,0); W[W<.004]=0; return W/W.sum(1,keepdims=True)
def rest(P0,N0=None,pose='GAME'): return F.Body(getattr(poses2,pose))(P0,N0)
POSES={}
def matrices(name):
    if name not in POSES: j=json.load(open('../../final/w/joints.json')); v=j[name]['limbs']; POSES[name]=np.array([v[str(i)] for i in range(400)] if isinstance(v,dict) else v,float).reshape(25,4,4).transpose(0,2,1)
    return POSES[name].copy()
def bend(P,W,M,N=None):
    out=np.zeros_like(P); No=np.zeros_like(P)
    for i in range(25):
        w=W[:,i]; k=w>0
        if k.any():
            out[k]+=w[k,None]*(P[k]@M[i,:3,:3].T+M[i,:3,3])
            if N is not None: No[k]+=w[k,None]*(N[k]@M[i,:3,:3].T)
    return out if N is None else (out,No/np.maximum(np.linalg.norm(No,axis=1,keepdims=True),1e-9))
