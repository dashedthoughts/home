import sys; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/fx/draw')
from fxkit import *
K,W,spp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); reset(W,round(W*9/16),spp); C_='RED'; R0,CY,CZ=.402,-.900,.372; bpy.context.scene.cycles.transparent_max_bounces=40; random.seed(8); bpy.context.view_layer.pass_alpha_threshold=0
sky('#030303','#24130f','#3a1b14',amount=.6); glass(size=900,wave=.006,rough=(.03,.12),puddle=.35); mix2(bpy.data.materials['floor'],.4,.045)
# what rushes by: seams, rail with lamps, dark blocks
N=Boxes()
for i in range(-60,30): N.add(0,i*3,.001,40,.012,.003)
for x in(-4.5,-1.6,1.6,4.5): N.add(x,-30,.001,.012,260,.003)
fast=[N.made('net',glow('#ff8a70',.22))]
Rl=Boxes(); L=Boxes(); Bl=Boxes(); E=Boxes(); r=random.Random(2)
Rl.add(-9.2,-60,0,.3,300,.62); L.add(-9.02,-60,.60,.04,300,.035)
for i in range(-26,12): L.add(-9.0,i*5,.86,.1,.42,.10)
y=-150
while y<60:
    w,d,h=r.uniform(20,30),r.uniform(12,30),r.uniform(12,60); Bl.add(-42-w/2-r.uniform(0,30),y+d/2,0,w,d,h*.6); E.add(-41.8,y,h*.55,.10,d*.55,.09); y+=d+r.uniform(5,16)
fast+=[Rl.made('rail',mat('block',(.006,.006,.007),.35)),L.made('raill',glow('#ff9a80',1.5)),Bl.made('blocks',mat('block',(.006,.006,.007),.35)),E.made('edges',glow('#ff8a70',.45))]
a=suit('tuck',C_,power=4.6); b=machine('tuck',C_,(0,0),0,power=4.6 if K=='a' else 3.,rider=False)
arc=lambda z:-math.sqrt(max(0,R0**2-(z-CZ)**2)) if z<CZ+R0 else 0
pts=[(0,CY-d) for d in list(np.arange(0,1.2,.02))+list(np.arange(1.2,6,.1))+list(np.arange(6,90,1.))]
wall2(pts,C_,h=1.16,first=.80,rise=2.6,power=.85 if K=='a' else .62,start_hot=1.2,arc=arc)
# the seam of birth: thin, white, follows the tyre from the road to its top
V=[];Q=[];R=[]; n=40; p=lambda t:(0,CY-(R0+.006)*math.sin(t),CZ-(R0+.004)*math.cos(t)+.002)
for i in range(n): t0,t1=[.06+(math.pi-.10)*k/n for k in(i,i+1)]; V.append(p(t0)); Q.append(p(t1)); R.append(.0055*(1-.6*i/n))
streaks('seam',V,Q,R,mat('hot',(0,0,0),.4,0,(1,.93,.82),55)); P=[];Q=[];R=[]
for i in range(18):
    vy=-random.uniform(1.2,7); vz=random.uniform(.1,1.8); vx=random.uniform(-1.3,1.6); t=random.uniform(.01,.20); f=lambda t:(vx*t,CY-.05+vy*t,.004+abs(vz*t-4.9*t*t)*(1 if vz*t>4.9*t*t else .35))
    for j in range(4): P.append(f(t-.012+j*.003)); Q.append(f(t-.012+(j+1)*.003)); R.append(.0005+.0003*j)
streaks('sparks',P,Q,R,mat('spark',(0,0,0),.4,0,(1,.86,.66),70))
WARM=(1,.86,.78)
for dx,dy,p_ in ((2.4,1.7,60),(2.4,-1.9,60),(-2.4,1.7,60)): lamp((dx,dy,2.0),(0,0,.8),.26,2.2,p_*.16,WARM)
lamp((0,.1,3.1),(0,0,.8),2.4,.30,8,WARM)
col=bpy.data.collections.new('lit'); [col.objects.link(o) for o in bpy.context.scene.objects if o.type=='MESH' and o.parent]
for o in bpy.data.objects:
    if o.type=='LIGHT': o.light_linking.receiver_collection=col
travel(fast,(0,-60),1/110)
if K=='a': lens((7.2,2.3,.52),(0,-1.12,.74),41)
if K=='b': lens((2.0,-1.0,.34),(0,-1.47,.44),50)
shoot(f'3-wall-{K}'+('' if W>=1280 else '_t'),fog=('#0d0706',70,.7),expo=1.0,bloom=.42,flare=.012)
