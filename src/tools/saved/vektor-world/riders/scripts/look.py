# quick looks: pose, view, w, h, samples, clay 0/1
import sys; sys.path.insert(0,"/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/final/w")
from show import *
pose,views,w,h,spp,clay=sys.argv[1],sys.argv[2].split(','),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]=='1'
for view in views:
    MATS.clear(); CACHE.clear(); reset(w,h,spp); sky('#06090c','#0b1114','#0a161c',amount=.3); suit(pose,'ICE',clay=clay,power=2.2)
    if len(sys.argv)>7: machine('tuck','ICE',(0,0),0,power=1.6,rider=False)
    a={'front':0,'side':90,'back':180,'q':-38,'qb':145,'top':180,'bust':-32}[view]; A=math.radians(a); c=Vector((0,0,{'stand':.93,'beside':.93,'tuck':.62,'ready':.75}[pose])); d=6; big=1.95 if pose in('stand','beside') else 1.5
    if view=='bust': c=Vector((0,0,1.42)); big=.95
    k=1.6 if clay else 2.2
    for da,p,ww in ((55,150,.5),(-60,130,.5),(150,220,.6),(-150,220,.6),(8,60,1.6)):
        B=A+math.radians(da); lamp((3*math.sin(B),3*math.cos(B),2.0),c,ww,3,p*k*.4,(.86,.95,1))
    up={'top':9,'q':2.2,'qb':2.2}.get(view,.1) if pose in('tuck','ready') else .1
    o=lens(c+Vector((d*math.sin(A),d*math.cos(A),up)),c,20); ortho(o,big*max(1,w/h)); shoot(f'l-{pose}-{view}{"c" if clay else ""}',bloom=.4,expo=1.2,vig=0)
