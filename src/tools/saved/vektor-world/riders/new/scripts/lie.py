"""the figure in one of the game's poses: posed(body, name) gives points for the machine at the origin"""
import sys; sys.path.insert(0,'.'); import numpy as np, os, figure as F, look, poses2, rig, drawing
from rkit import *; import shot, helmet
CH={}
def skin(body):
    F.who(body)
    if body not in CH:
        d=np.load(f'worn-{body}.npz'); V,N,Q=d['V'].astype(float),d['N'].astype(float),d['Q']; F.HAND=F.handframe(V); f=f'weights-{body}.npz'
        if os.path.exists(f) and os.path.getmtime(f)>max(os.path.getmtime(k) for k in ('rig.py',f'worn-{body}.npz')): W=np.load(f)['W'].astype(float)
        else: W=rig.weights(V,Q); np.savez_compressed(f,W=W.astype(np.float32))
        from scipy.spatial import cKDTree
        CH[body]=(V,N,Q,W,cKDTree(V))
    return CH[body]
def moves(pose,head=None):
    M=rig.matrices(pose)
    if head is not None: R=F.eul(HEADUP if pose!='stand' else 0,0,0); c=M[4,:3,:3]@[0,1.68,-.014]+M[4,:3,3]; M[4,:3,:3]=R@M[4,:3,:3]; M[4,:3,3]=R@(M[4,:3,3]-c)+c+head
    return M
def share(kd,W,X):
    D,j=kd.query(X,k=4); w=1/np.maximum(D,1e-5)**2; w/=w.sum(1,keepdims=True); return np.einsum('nk,nkb->nb',w,W[j])
HEADUP=9 # the head looks 1 to 3 degrees up, as in RIDERS.md; the game's own tuck looks 8 down
class B: pass
def rider(who,body='male',pose='tuck',power=4.6,lid='DROP',colour=None,white=False,glow_=.05,at=(0,0),head=(0,.018,-.020)):
    V,N,Q,W,kd=skin(body); F.who(body); F.HAND=F.handframe(V); M=moves(pose,head); r=bpy.data.objects.new('man',None); bpy.context.collection.objects.link(r); r.location=(*at,0); L=np.load(f'light-{body}-{who}.npz'); colour=colour or who; base=lin(colour); lc=mixc(base,(1,1,1),{'ICE':.20,'WHITE':0}.get(colour,.02))
    P,K=rig.rest(V,N); P,K=rig.bend(P,W,M,K); mesh('suit',P,Q,shot.suitmat(base,0 if white else glow_,white),K,{k:L[k] for k in ('d','pan','zone','seam','uu','vv','boot')},r,1)
    X=L['P'].astype(float); p,k=rig.rest(X,L['N'].astype(float)); p,k=rig.bend(p,share(kd,W,X),M,k); mesh('light',p+k*.0006,L['T'],mat('Lt'+colour,(0,0,0),.4,0,lc,power) if not white else mat('Ldark',(.004,.0045,.005),.12,0,coat=1),None,{},r,1)
    b=B(); R0,o,t,s=F.Body(poses2.GAME).B['head']; b.p={}; b.B=dict(head=(M[4,:3,:3]@R0,o,M[4,:3,:3]@t+M[4,:3,3],s)); helmet.put(b,0,r,lc,power,lid,white,.94 if body=='female' else 1.0); return r
if __name__=='__main__':
    v,q,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); who,lid=(sys.argv[4:6]+['ICE','DROP'][len(sys.argv)-4:])[:2]; S={'lobby':(1680,960),'rear':(1500,1100),'near':(1500,1000),'grip':(900,900),'neck':(1100,900)}[v]; reset(int(S[0]*q),int(S[1]*q),spp); I=shot.ICEY
    sky('#020406','#0a2029','#123440',amount=.55); glass(centre=(1.5,1.5),size=90,seam=('ICE',.012,.35),plate=3,wave=.003,rough=(.015,.06)); rider(who,lid=lid); machine('tuck','ICE',(0,0),0,power=6.0,rider=False); K=dict(fog=None,expo=1.0,flare=.03,bloom=.40,grain=.006)
    def lit(k): 
        for dx,dy,p in ((2.4,1.7,60),(2.4,-1.9,60),(-2.4,1.7,60),(-2.4,-1.9,60)): lamp((dx,dy,2.0),(0,0,.8),.26,2.2,p*k,I)
        lamp((0,.1,3.1),(0,0,.8),2.4,.30,26*k,(.85,.95,1))
    if v=='lobby': lit(.22); lamp((3.6,-1.2,2.6),(0,.1,.8),.3,1.8,6,I); lens((4.9,.0,.45),(0,.02,.62),37)
    if v=='near': lit(.3); lamp((3.6,2.4,2.4),(0,.3,.8),.3,1.8,12,I); lens((3.4,.1,.75),(0,-.02,.74),21)
    if v in('grip','neck'): lit(.6); lens((2.2,1.3,1.1),(.33,.68,.64),14) if v=='grip' else lens((2.2,-.5,1.35),(.05,.30,.86),24)
    if v=='rear': lit(.42); lamp((0,-3.4,2.3),(0,0,.8),1.4,.22,16,I); lens((1.62,-2.15,1.35),(-.02,.14,.66),36)
    shot.strips(0,.4); shot.link(); shoot(v+('' if q>=1 else '_t'),**K)
