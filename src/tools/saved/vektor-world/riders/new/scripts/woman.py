"""brings the woman's source on to the same joints as the man's, so that cloth, drawing and weights are the same for both"""
import numpy as np, figure as F
d=np.load('base-female.npz'); P=d['P'].astype(float); M=dict(F.OLD); J=dict(hip=(.090,.820,.004),knee=(.105,.455,.004),ankle=(.126,.076,.036),shoulder=(.160,1.318,.016),elbow=(.236,1.070,.030),wrist=(.342,.858,-.034)); J={k:np.array(v) for k,v in J.items()}
M['shoulder']=np.array([.168,1.335,.012]); sg=np.where(P[:,0]<0,-1.,1.); A=P*np.stack([sg,sg*0+1,sg*0+1],1)
keep=(F.OLD,F.weights.__globals__['np']); F.OLD.update(J); src=F.weights.__code__; import types, inspect
F.PIT=(.1590,1.218,.27); W=F.weights(A); F.OLD.update(dict(hip=np.array((.098,.835,0)),knee=np.array((.146,.452,.024)),ankle=np.array((.181,.076,.062)),shoulder=np.array((.176,1.335,.012)),elbow=np.array((.292,1.083,.024)),wrist=np.array((.362,.866,-.060))))
out=np.zeros_like(A); k=(1.335-.835)/(1.318-.820); tr=lambda a:np.stack([a[:,0],(a[:,1]-.820)*k+.835,a[:,2]-.004*(1-F.up(.8,1.2,a[:,1]))],1)
for b in ('pelvis','waist','chest','neck','head'): out+=W[b][:,None]*tr(A)
for b,a,c in (('upper','shoulder','elbow'),('fore','elbow','wrist'),('hand','elbow','wrist'),('thigh','hip','knee'),('shin','knee','ankle'),('foot','knee','ankle')):
    u,v=J[c]-J[a],M[c]-M[a]; R=F.to(u,v); L=np.linalg.norm(v)/np.linalg.norm(u); e=u/np.linalg.norm(u)
    if b=='foot': X=(A-J['ankle'])+M['ankle']
    elif b=='hand': X=(A-J['wrist'])@R.T+M['wrist']
    else: r=A-J[a]; t=(r@e)[:,None]; X=(r+t*e*(L-1))@R.T+M[a]
    out+=W[b][:,None]*X
out[:,0]*=sg; np.savez_compressed('fitted-female.npz',P=out.astype(np.float32),T=d['T']); print(out.min(0),out.max(0))
