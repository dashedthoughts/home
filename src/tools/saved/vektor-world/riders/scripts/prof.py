# outline and fit against the machine, in the frame of the game: back line, widths, deepest places
import json,sys,numpy as np; from solid import *; import poses
name=sys.argv[1] if len(sys.argv)>1 else 'tuck'; m=Man(poses.ALL[name]); L=m.sides['R']; r=lambda a:np.round(a).astype(int).tolist()
print('hip',r(L['thigh'][0]),'knee',r(L['shin'][0]),'ankle',r(L['foot'][0]),'shoulder',r(L['upper'][0]),'elbow',r(L['fore'][0]),'wrist',r(L['hand'][0]),'neck550',r(m.on(550)),'cap up',L['cap'][1].round(2))
if name in('tuck','ready'):
    want={-180:955,-60:940,60:900,160:870,260:838,340:805}
    for z in want:
        Y=np.arange(560,1100,1.); D=max(((ask(m,np.stack([0*Y+x,Y,0*Y+z],1))[0]<0).nonzero()[0].max(initial=0),x) for x in (0,30,60)); print(z,'top',560+D[0],'want',want[z],end=' | ')
    print()
    for y in (820,750,700,600,500,400,350):
        X=np.arange(0,520,1.); Z=np.arange(-650,520,10.); g=np.stack(np.meshgrid(X,Z,indexing='ij'),-1).reshape(-1,2); d,R=ask(m,np.stack([g[:,0],0*g[:,0]+y,g[:,1]],1)); i=(d<0)&(g[:,1]>-100); j=(d<0); print(y,'half width behind the shoulder',g[i,0].max(initial=0),'all',g[j,0].max(initial=0),end=' | ')
    print()
    d=json.load(open('../../../concept/m/tuck.json'))
    for i in (0,2,3):
        P=np.array(d['parts'][i]['pos']).reshape(-1,3)*1000; q=(np.abs(P[:,0])<460)&(P[:,2]>-860)&(P[:,2]<560)&(P[:,1]>80); P=P[q]; D,R=ask(m,P); ks=[k for k in R if 'cap' not in k]; w=np.stack([R[k][0] for k in ks]).argmin(0)
        for j,k in enumerate(ks):
            s=(w==j)&(D<-6)
            if s.any(): b=P[s][D[s].argmin()]; print(i,k,'deepest',round(float(D[s].min()),1),'at',b.round(),int(s.sum()))
