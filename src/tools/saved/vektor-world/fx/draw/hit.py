import sys; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/fx/draw')
from fxkit import *
from mathutils import Quaternion
K,W,spp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); reset(W,round(W*9/16),spp); ICE=mixc(lin('ICE'),(1,1,1),.12); ICEY=(.76,.9,1); bpy.context.scene.cycles.transparent_max_bounces=40; bpy.context.view_layer.pass_alpha_threshold=0
sky('#020406','#0a1a22','#12303b',amount=.45); glass(size=900,centre=(0,300),seam=('AXIS',.02,.16),plate=6,wave=.004,rough=(.02,.09)); mix2(bpy.data.materials['floor'],.4,.03); road('RED',.8)
WO=np.array((.0,1.22,.45)); one=lambda x,y,z,h:x*0+1
def far(x,y,z): return ((x*x)+(y-WO[1])*(y-WO[1])+(z-WO[2])*(z-WO[2])).sqrt()
def lit(k,y=0):
    for dx,dy,p in ((2.4,1.7,60),(2.4,-1.9,60),(-2.4,1.7,60),(-2.4,-1.9,60)): lamp((dx,dy+y,2.0),(0,y,.8),.26,2.2,p*k,ICEY)
    lamp((0,-1.9,3.0),(0,-.2,.8),1.6,.3,34*k,(.85,.95,1))
a=suit('tuck','ICE',power=3.0); b=machine('tuck','ICE',(0,0),0,power=5.0,rider=False)
if K in 'ab':
    # the wall he hit: it crosses his way at the front wheel
    an=math.radians(101); pts=[(math.sin(an)*t,1.30+math.cos(an)*t) for t in np.arange(-26,60,.5)]; wall2(pts[::-1],'RED',h=1.12,first=1.12,power=.55)
if K=='a':
    base=dict(dist=lambda x,y,z:(y-9,None),close=one,tri=True,su=.05,sv=.05,linegain=.55,linehot=0)
    q=dict(base,pitch=(.085,0),seam=lambda x,y,z,h:(far(x,y,z)*-3.4).exp()*26+(far(x,y,z)*-1.15).exp()*2.2*(.25+h)+.05,seamw=(.016,.022),brick=1,seamcol=ICE,tilt=lambda x,y,z:(far(x,y,z)*-.9).exp()*.30+.05,gap=lambda x,y,z:(far(x,y,z)*-1.6).exp()*2.6+.55); dress(b,q); dress(a,dict(q,pitch=(.052,0),seamw=(.02,.026)))
    m=mat('tip',(0,0,0),.4,0,(1,.95,.88),150); o=Boxes(); o.add(0,1.27,.02,.30,.012,.72); o.made('wound',m); P=[];Q=[];R=[]; r=random.Random(4)
    for i in range(26):
        x0=r.uniform(-.2,.2); z0=r.uniform(.05,.75); vx=r.uniform(.4,3.4)*r.choice((1,1,1,-1)); vy=r.uniform(-3.2,-.3); vz=r.uniform(-.5,2.0); T=r.uniform(.03,.20); f=lambda T:(x0+vx*T,1.27+vy*T,max(.004,z0+vz*T-4.9*T*T))
        for j in range(4): P.append(f(T-.016+j*.004)); Q.append(f(T-.016+(j+1)*.004)); R.append(.0007+.0004*j)
    streaks('sparks',P,Q,R,mat('spark',(0,0,0),.4,0,(1,.9,.76),55))
if K=='b':
    t=.35; v0=6.3; bpy.context.view_layer.update(); P=places([a,b],.045); rng=np.random.default_rng(7); d=np.linalg.norm(P-WO,axis=1); age=t-d/v0+rng.uniform(-.03,.03,len(P)); i=np.where(age>0)[0]; i=rng.permutation(i)[:1400]; P=P[i]; age=age[i]; n=len(i); print(n,'cubes')
    size=(.020+.040*rng.random(n)**2.6); out=P-np.array((0,.35,.40)); out/=np.linalg.norm(out,axis=1)[:,None]+1e-6
    V=out*(.3+3.2*rng.random(n)**2)[:,None]+np.array((0,-.6,-.15))+rng.normal(0,.35,(n,3)); hang=rng.random(n)<.10; V[hang]=V[hang]*.55+np.array((0,0,.75)); Q=P.copy(); vel=V.copy()
    spin=rng.normal(0,1,(n,3))*rng.uniform(2,11,n)[:,None]; spin[hang]*=.12
    for s in range(60):
        dt=age/60; vel[:,2]-=np.where(hang,vel[:,2]*3*dt,9.81*dt); Q+=vel*dt[:,None]; h=size*.62; low=Q[:,2]<h; Q[low,2]=h[low]; hit=low&(vel[:,2]<0); vel[hit,2]*=-.34; vel[hit,:2]*=.72; spin[hit]*=.75
    qs=[Quaternion(Vector(s),float(np.linalg.norm(s)*a_)) if a_>0 else Quaternion() for s,a_ in zip(spin,age)]
    rest=(Q[:,2]<size*.7)&(np.abs(vel[:,2])<.5)
    for k in np.where(rest)[0]: qs[k]=Quaternion((0,0,1),float(rng.uniform(0,3))); Q[k,2]=size[k]*.5+.002
    heat=np.clip(1.25*np.exp(-age/.075)+.30+rng.uniform(-.12,.12,n),.1,1.4); heat[hang]=np.maximum(heat[hang],.62)
    cubes('cubes',Q,qs,size,heat,ICE,vel,spin,1/160,power=7,edge=.024)
    base=dict(dist=lambda x,y,z:(far(x,y,z)*-1+t*v0,None),jag=.5,ahead=0,linesolid=True,close=one,tri=True,su=.05,sv=.05,linegain=.6,linehot=0)
    q=dict(base,pitch=(.085,0),seam=lambda x,y,z,h:((far(x,y,z)-t*v0)*-4.).exp()*6+.05+h*.22,seamw=(.018,.024),brick=1,seamcol=ICE,tilt=lambda x,y,z:x*0+.12,gap=lambda x,y,z:((far(x,y,z)-t*v0)*-3.).exp()*1.6+.7); dress(b,q); dress(a,dict(q,pitch=(.052,0),seamw=(.02,.028)))
if K=='c':
    s=-.12; base=dict(dist=lambda x,y,z:(s-y,None),hot=26,cull=1,fw=.005,linehot=1.0,close=one,tri=True,su=.055,sv=.05)
    dress(b,dict(base,pitch=(.075,0))); dress(a,dict(base,pitch=(.05,0)))
    P=[];Q=[];R=[]; r=random.Random(4)
    for i in range(30):
        x0=r.choice((-1,1))*r.uniform(.12,.33); z0=r.uniform(.15,.75); vx=x0*r.uniform(1,5); vy=r.uniform(-1.6,.2); vz=r.uniform(-.4,1.3); T=r.uniform(.05,.35); f=lambda T:(x0+vx*T,s+vy*T,max(.004,z0+vz*T-4.9*T*T)); P.append(f(T-.02)); Q.append(f(T)); R.append(r.uniform(.0016,.003))
    streaks('sparks',P,Q,R,mat('spark',(0,0,0),.4,0,(.9,.97,1),45))
n0=len(bpy.data.objects); lit({'a':.25,'b':.30,'c':.22}[K])
col=bpy.data.collections.new('lit'); [col.objects.link(o) for o in bpy.context.scene.objects if o.type=='MESH' and (o.parent or o.name=='cubes')]
for o in bpy.data.objects:
    if o.type=='LIGHT': o.light_linking.receiver_collection=col
b=Boxes(); 
if K=='c': sheet('front',s,-.66,.66,1.22,ICE,foot=5,body=.07,edge=1.6,ew=.002)
lens((2.05,-4.35,1.35),(.0,.05,.66),39)
shoot(f'2-hit-{K}'+('' if W>=1280 else '_t'),fog=('#071319',120,.9),expo=1.05,bloom=.42,flare=.015)
