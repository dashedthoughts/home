import sys; sys.path.insert(0,'.'); import numpy as np, figure as F
d=np.load('suit-male.npz'); F.HAND=F.handframe(d['V'].astype(float)); print([np.round(k,3) for k in F.HAND])
P,D=F.helmet(200,150); print(P.reshape(-1,3).min(0),P.reshape(-1,3).max(0))
