import sys; sys.path.insert(0,"/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/final/w")
from show import *
w,h,spp=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]); v=sys.argv[4]
reset(w,h,spp); sky('#05080a','#080d10','#0a161c',amount=.2)
Y=0
if v=='turn': todo=[('ICE',-1.05,180),('ICE',-.32,90+0),('ICE',.38,0+0),('ICE',1.12,38)]; cx=0
else: todo=[(c,(i-2.5)*.86,180 if v=='sixfront' else 0) for i,c in enumerate(('ICE','RED','AMBER','BLUE','GREEN','ROSE'))]
for c,x,a in todo:
    r=suit('stand',c,power=3.4); r.location=(x,0,0); r.rotation_euler=(0,0,math.radians(a))
    if v!='turn' or 1:
        lamp((x-.75,-2.3,1.9),(x,0,1.0),.22,2.0,15,(.8,.92,1)); lamp((x+.9,-2.0,1.7),(x,0,1.0),.22,2.0,13,(.8,.92,1))
lamp((-3.6,1.7,2.0),(0,0,1.05),.5,2.4,150,(.8,.92,1)); lamp((3.6,1.7,2.0),(0,0,1.05),.5,2.4,150,(.8,.92,1)); lamp((0,.6,3.6),(0,0,1.2),5,.4,70,(.9,.95,1))
o=lens((0,-9,.95),(0,0,.95),20); ortho(o,(3.5 if v=='turn' else 5.25)); shoot(v,bloom=.45,expo=1.2,vig=0)
