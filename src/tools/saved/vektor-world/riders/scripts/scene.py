# the pictures. view, scale, samples. PART=k/n draws one band
import sys; sys.path.insert(0,"/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/final/w")
from show import *
v,q,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); S={'lobby':(1680,960),'bust':(1200,1200),'full':(1500,1200),'rear':(1500,1100),'grid':(1920,1080),'near':(1300,1000),'back':(1200,1200)}[v]; reset(int(S[0]*q),int(S[1]*q),spp)
ICEY=(.76,.9,1); K=dict(fog=('#04090c',60,.5),expo=1.15,flare=.05,bloom=.5)
def lit(x,y,z=.8,k=1,sides=1):
    """black is only seen by its edges: a tall strip behind each shoulder, one flat strip above, almost nothing from the front"""
    for dx,dy,p in ((2.4,1.7,60),(2.4,-1.9,60),(-2.4,1.7,60),(-2.4,-1.9,60)): lamp((x+dx,y+dy,2.0),(x,y,z),.26,2.2,p*k*sides,ICEY)
    lamp((x,y+.1,3.1),(x,y,z),2.4,.30,26*k,(.85,.95,1))
if v in('lobby','near','rear'):
    sky('#020406','#0a2029','#123440',amount=.55); glass(centre=(1.5,1.5),size=90,seam=('ICE',.012,.35),plate=3,wave=.003,rough=(.015,.06)); suit('tuck','ICE',power=4.6); machine('tuck','ICE',(0,0),0,power=6.0,rider=False)
    if v=='lobby': K.update(fog=('#020507',60,.35),bloom=.38,flare=.03,expo=.95); lit(0,0,k=.30); lamp((3.6,2.2,2.6),(0,.2,.8),.3,1.8,7,ICEY); lens((4.9,.0,.45),(0,.02,.62),37)
    if v=='near': lit(0,0,k=.55); lamp((3.6,2.4,2.4),(0,.3,.8),.3,1.8,22,ICEY); lens((2.35,.62,1.05),(0,.14,.68),38) if len(sys.argv)<5 else lens((3.4,.1,.7),(0,-.02,.7),13)
    if v=='rear': lit(0,0,k=.62); lamp((0,-3.4,2.3),(0,0,.8),1.4,.22,26,ICEY); lens((1.62,-2.15,1.35),(-.02,.06,.66),44)
if v in('bust','full','back'):
    sky('#010203','#050c11','#0c1c25',amount=.8); glass(size=60,seam=('ICE',.012,.16),plate=3,wave=.004,rough=(.02,.1)); r=suit('beside','ICE',power=3.0); r.location=(1.05,.15,0); r.rotation_euler=(0,0,math.radians(-90+(12 if v!='back' else 165))); machine('stand','ICE',(0,0),0,power=2.2,rider=False)
    lamp((-.2,2.7,2.4),(1,.15,1.2),.32,2.4,150,ICEY); lamp((.1,-2.4,2.4),(1,.15,1.2),.32,2.4,150,ICEY); lamp((3.2,3.4,1.7),(1,.15,1.1),.30,3.0,58,ICEY); lamp((4.6,.4,3.4),(1,.15,1.0),2.6,.20,22,ICEY); lamp((1.6,.3,4.0),(1,.15,1),2.0,.35,46,(.95,.97,1))
    c={'full':((4.9,.75,.45),(.42,.10,.84),41),'bust':((2.72,1.02,1.26),(1.02,.13,1.35),35),'back':((4.4,-.9,1.1),(1.0,.12,.93),30)}[v]; lens(*c); K=dict(fog=('#020406',40,.5),expo=1.2,flare=.05,bloom=.5)
if v=='grid':
    sky('#020406','#0a1a22','#12303b',amount=.6); glass(size=300,seam=('AXIS',.03,.22),plate=12,wave=.004,rough=(.02,.08)); G=[('ICE','ready',1.55,0),('RED','tuck',-1.55,-1.7),('AMBER','ready',1.55,-3.5),('BLUE','ready',-1.55,-5.2),('GREEN','ready',1.55,-7.0),('ROSE','ready',-1.55,-8.7)]
    for c,p,x,y in G: r=suit(p,c,power=4.4); r.location=(x,y,0); machine('tuck',c,(x,y),0,power=5.0,rider=False); lit(x,y,.9,.32)
    col=bpy.data.collections.new('lit'); [col.objects.link(o) for o in bpy.context.scene.objects if o.type=='MESH' and max(o.dimensions)<20]
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.light_linking.receiver_collection=col
    lens((-.55,3.15,.45),(.77,-1.0,.72),67); K=dict(fog=('#04090c',50,.6),expo=1.15,flare=.05,bloom=.5)
shoot(v+('' if q>=1 else '_t'),**K)
