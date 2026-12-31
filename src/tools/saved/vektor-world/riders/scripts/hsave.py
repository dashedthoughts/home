import numpy as np, build
for n,M in (('helmet',build.helmet()),('helmet-road',build.road())): K=sorted(set(M.m)); np.savez(n+'.npz',V=M.v,N=M.n,F=np.array(M.f),M=[K.index(m) for m in M.m],K=K); print(n,len(M.f),M.v.min(0),M.v.max(0))
