"""A new brush, the old timing: KAZE_OLD=<copy of media/kaze/fig> KAZE_CACHE=<cache> python3 same.py b go   (x go: the close-ups). Run it between pack.py who and pack.py --into.
The packs of the borrowed weapons and the close-ups hold fewer drawings than pack.py bakes today: this finds the shipped poses again by head, tip and guard, and paints just those; times, feet and paths stay as shipped."""
import sys,os,json,struct
XX=sys.argv[1]=='x'
if XX: os.environ["CINE"]='1'
os.environ['KAZE_Q']='51'

import numpy as np,importlib,cv2
from multiprocessing import Pool
import pack; from pack import *
OLD=os.environ['KAZE_OLD']+'/'; CF=CACHE+'/'     # the shipped packs, copied aside; a cache that pack.py has filled
def idx(w,t):
    b=open(OLD+w+f'.{t}.bin','rb').read();n=struct.unpack('<I',b[:4])[0];return json.loads(b[4:4+n])
def one(a):
    m,k,w=a; who=(('x_' if XX else '')+w); J=idx(who,'d')[k]
    fig,c,JS,X=build(m,k); (importlib.import_module('close').up(fig,XX) if c.get('close') else None); r=lambda v:[float(v[0]),float(v[1])]
    T=[]
    for i in range(len(X)): fig.mesh(JS[i],c['poses'][i],X[i]); A={q:project(v,c['poses'][i]) for q,v in fig.anch.items()}; T.append(r(JS[i]['hd'])+r(A['tip'])+r(A.get('guard',A['hilt'])))
    T=np.array(T); pick=[];err=[]; lo=0
    for q in range(len(J['dt'])):
        d=np.abs(T-np.array(J['head'][q]+J['tip'][q]+J['base'][q])).max(1); d[:lo]+=50; i=int(d.argmin()); pick.append(i); err.append(float(d[i])); lo=i
    if len(sys.argv)>2 and max(err)<2:
        L={'d':[],'m':[]};O={'d':[],'m':[]}
        for i in pick:
            im=paint(fig,JS[i],c['poses'][i],X[i],BOX,SD,seed=(i//2)%4,trails=c['tr'][i],drops=c['dr'][i])
            sm=cv2.resize(im.astype(np.float32)*np.dstack([im[...,3:4]/255.]*3+[np.ones_like(im[...,3:4],np.float32)]),None,fx=SM/SD,fy=SM/SD,interpolation=cv2.INTER_AREA); al=np.maximum(sm[...,3:4],1e-3); sm=np.dstack([np.clip(sm[...,:3]*255/al,0,255),sm[...,3]]).astype(np.uint8)
            for g,sc,t in ((im,SD,'d'),(sm,SM,'m')):
                ys,xs=np.where(g[...,3]>12); L[t].append(g[ys.min():ys.max()+1,xs.min():xs.max()+1].copy()); O[t].append([int(round(xs.min()+BOX[0]*sc)),int(round(ys.min()-BOX[3]*sc))])
        meta={q:v for q,v in J.items() if q not in('size','f','o')}
        for t,ql in (('d',51),('m',47)): S,R=atlas(L[t],4000); open(f'{CF}{who}/{k}.{t}.webp','wb').write(webp(S,ql)); meta[t]=dict(size=[S.shape[1],S.shape[0]],f=[a+b for a,b in zip(R,O[t])])
        json.dump(meta,open(f'{CF}{who}/{k}.json','w'),separators=(',',':'))
    return who,k,len(J['dt']),len(X),round(max(err),1),pick
if __name__=='__main__':
    W=[]
    for w in ['ren','gonroku','ono','shizu','hyoe','sotetsu','bandit','duelist','archer','brute','spear','r_split','r_spear','r_fans']:
        p=('x_' if XX else '')+w; J=idx(p,'d'); M=home(w)
        for k in J:
            q=json.load(open(CF+p+'/'+k+'.json'))
            if len(q['dt'])!=len(J[k]['dt']): W.append((next(m for m in reversed(M) if k in clips(m)),k,w))
    with Pool(4) as P:
        for r in P.imap_unordered(one,W): print(*r[:5],r[5] if r[4]>=2.5 else '')
