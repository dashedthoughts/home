import sys; from suit import *; import poses
n,what,h=sys.argv[1],sys.argv[2],float(sys.argv[3])
if what=='lines':
    for w in ('ICE','RED','AMBER','BLUE','GREEN','ROSE'): build(poses.ALL[n],None,f'{n}-lines-{w}.npz',h,what,who=w)
else: t=tuple(map(int,sys.argv[4].split('/'))) if len(sys.argv)>4 else None; build(poses.ALL[n],poses.BOX[n],f'{n}-{what}{t[0] if t else ""}.npz',h,what,t)
