import sys; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/fx/draw')
from fxkit import *
T,W,spp=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]); opt=sys.argv[4] if len(sys.argv)>4 else ''; reset(W,round(W*960/1680),spp); ICE=mixc(lin('ICE'),(1,1,1),.12); random.seed(5); ICEY=(.76,.9,1)
dim={600:.0,950:.35,1300:.7,2000:1}[T]; bpy.context.scene.cycles.transparent_max_bounces=40
sky('#020406',{0:'#010304',.35:'#04090c',.7:'#081820',1:'#0a2029'}[dim],'#123440',amount=.03+.52*dim)
glass(centre=(0,0),size=90,wave=.003,rough=(.012,.05)); mix2(bpy.data.materials['floor'],.4,.035 if T>600 else .12)
# the slab: its seams, and the far rim with lamps
S=[(1.02,-1.5),(1.02,1.55),(.35,2.25),(-1.0,2.25),(-1.7,1.55),(-1.7,-1.5),(-1.0,-2.2),(.35,-2.2)]
def seams(p):
    b=Boxes()
    for a,c in zip(S,S[1:]+S[:1]): b.beam((*a,.003),(*c,.003),.011)
    b.made('slab',glow('ICE',p,.1))
def net(p,far=True):
    b=Boxes()
    for i in range(-9,10):
        b.add(-15,i*3,.001,34,.008,.003); 
        if i<1: b.add(i*3-1.7,0,.001,.008,60,.003)
    b.made('net',glow('ICE',p,.1))
def rim(p):
    b=Boxes(); b.add(-22,0,0,.4,120,1.05); b.made('dark',mat('rimblack',(.003,.004,.005),.3)); b=Boxes(); b.add(-21.7,0,1.05,.05,120,.04); b.made('rimline',glow('ICE',p*2.2,.1)); b=Boxes()
    for i in range(-14,15): b.add(-21.6,i*1.55*2.4+.7,1.42,.1,.55,.13)
    b.made('lamps',glow('ICE',p*6,.4))
G_=.5 if T==1300 else 1
FR={600:None,950:.60,1300:1.17,2000:9}[T]
def st():
    s=FR if FR is not None else -.001
    q=dict(dist=lambda x,y,z:(y.abs()-s,None),hot=20 if T in(950,1300) and opt!='plain' else 0,fw=.0035,linegain=.62 if T<2000 else 1,linehot=1.1 if opt!='plain' else 6,tri=True,pitch=(.078,18),su=.05,sv=.045,rim=.45,seamcol=ICE)
    r={950:.0,1300:.42}.get(T,0)
    q['close']=lambda x,y,z,h:((r-(y.abs()+(z-.75).abs()*.35)+h*.16)*7).clamp() if r else x*0
    return q
if True:
    a=suit('tuck','ICE',power=3.6); b=machine('tuck','ICE',(0,0),0,power=6.0,rider=False)
    if T!=2000:
        q=st(); dress(b,q); q2=dict(q); q2['pitch']=(.052,20); dress(a,q2)
LX=.78 # the white line lies just before the wheels
if T==600:
    tip=.42; linefade('line',-9,tip,LX,.0030,ICE,9,tip,.55); m=mat('tip',(0,0,0),.4,0,(1,1,1),1500); o=Boxes(); o.add(LX,tip,.0,.007,.012,.008); o.made('tip',m)
    P=[];Q=[];R=[]
    for i in range(17):
        a=random.uniform(.25,2.75); v=random.uniform(.5,2.3); vy=v*math.cos(a)*.75-.35; vz=v*math.sin(a); vx=random.uniform(-.5,.8); t=random.uniform(.02,.30)*(.5+random.random()*.5); ln=min(t,random.uniform(.030,.055)); w=random.uniform(.00035,.00075)
        f=lambda t:(LX+vx*t,tip+vy*t-.06*t,.002+abs(vz*t-4.9*t*t)*(1 if vz*t>4.9*t*t else .3))
        for j in range(9): P.append(f(t-ln+j*ln/9)); Q.append(f(t-ln+(j+1)*ln/9)); R.append(w*(.35+.65*j/8))
    streaks('sparks',P,Q,R,mat('spark',(0,0,0),.4,0,(.86,.96,1),70))
if T==950: linefade('line',-9,9,LX,.0034,ICE,8); net(.10); rim(.0)
if T==1300: linefade('line',-9,9,LX,.003,ICE,3.5); net(.22); rim(.5)
if T==2000:
    net(.40); m=glow('ICE',.40,.1); X.T=m.node_tree; N,L=m.node_tree.nodes,m.node_tree.links; g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],s.inputs[0]); x,y=X(s.outputs[0]),X(s.outputs[1]); r=(x*x+y*y).sqrt(); f=r-5.2; w=(f*f*-30.).exp()*16+(f*.9).exp()*f.lt(0)*3+.35; L.new(w.o,N['Principled BSDF'].inputs['Emission Strength'])
if T==2000: seams(7); rim(1)
if T in(950,1300) and opt!='plain':
    for s in(-1,1): sheet(f's{s}',s*FR,-.80,LX,1.22,mixc(ICE,(1,1,1),.12),foot=5*G_,body=.42*G_,edge=3*G_,ew=.0025)
def lit(k):
    for dx,dy,p in ((2.4,1.7,60),(2.4,-1.9,60),(-2.4,1.7,60),(-2.4,-1.9,60)): lamp((dx,dy,2.0),(0,0,.8),.26,2.2,p*k,ICEY)
    lamp((0,.1,3.1),(0,0,.8),2.4,.30,26*k,(.85,.95,1))
if True: lit({600:.035,950:.28,1300:.22,2000:.22}[T]); 
if T==2000: lamp((3.6,2.2,2.6),(0,.2,.8),.3,1.8,6,ICEY)
if 'v' in opt: haze(d=.012)
lens((4.9,.04,.56),(0,.04,.475),32.8)
shoot(f'1-switch-{T}{opt}'+('' if W>=1280 else '_t'),fog=('#020507',60,.35),expo=.95,bloom=.42,flare=.02)
