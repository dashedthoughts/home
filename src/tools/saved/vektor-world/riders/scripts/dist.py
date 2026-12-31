import sys; sys.path.insert(0,"/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/final/w")
from show import *
w,h,spp=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
reset(w,h,spp); sky('#020406','#0a1a22','#12303b',amount=.5); glass(size=300,seam=('AXIS',.03,.25),plate=12,wave=.004,rough=(.02,.08))
R=[]
for c,x,y in (('ICE',0,0),('RED',2.7,7.5),('AMBER',-3.2,15),('GREEN',3.4,24),('ROSE',-1.5,34)):
    r=suit('tuck',c,power=5); r.location=(x,y,0); machine('tuck',c,(x,y),0,power=5.5,rider=False)
    lamp((x-2.2,y-1.6,2.4),(x,y,.8),.4,2.2,45,(.78,.9,1)); lamp((x+2.2,y-1.2,2.4),(x,y,.8),.4,2.2,45,(.78,.9,1)); lamp((x,y+1.5,3),(x,y,.8),2.4,.4,35,(.85,.95,1))
col=bpy.data.collections.new('lit'); [col.objects.link(o) for o in bpy.context.scene.objects if o.type=='MESH' and max(o.dimensions)<20]
for o in bpy.data.objects:
    if o.type=='LIGHT': o.light_linking.receiver_collection=col
lens((0.35,-5.0,1.55),(0.25,3,.72),42); shoot('chase',fog=('#04090c',70,.6),expo=1.2,flare=.05,bloom=.5)
