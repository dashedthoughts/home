import sys; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/fx/draw')
from fxkit import *
K,W,spp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); reset(W,round(W*9/16),spp); s_=bpy.context.scene; s_.cycles.transparent_max_bounces=60; bpy.context.view_layer.pass_alpha_threshold=0; random.seed(8); ICEY=(.76,.9,1); COLR='RED' if K=='beam' else 'FIRE'
def nodes_(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; X.T=m.node_tree; m.node_tree.nodes.clear(); N,L=m.node_tree.nodes,m.node_tree.links; g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0]); return m,N,L,g,[X(sp.outputs[i]) for i in range(3)]
def ends(m,N,L,E,rgb,over=None):
    em=N.new('ShaderNodeEmission'); L.new(E.o,em.inputs[1])
    if isinstance(rgb,tuple): em.inputs[0].default_value=(*rgb,1)
    else: L.new(rgb,em.inputs[0])
    tr=N.new('ShaderNodeBsdfTransparent'); a=N.new('ShaderNodeAddShader' if over is None else 'ShaderNodeMixShader'); o=N.new('ShaderNodeOutputMaterial')
    if over is None: L.new(em.outputs[0],a.inputs[0]); L.new(tr.outputs[0],a.inputs[1])
    else: L.new(over.o,a.inputs[0]); L.new(tr.outputs[0],a.inputs[1]); L.new(em.outputs[0],a.inputs[2])
    L.new(a.outputs[0],o.inputs[0]); return m
def ramp(N,L,t,deep,mid,hot):
    a=t.clamp(); b=(t-1).clamp(); c=N.new('ShaderNodeCombineColor'); [L.new(b.mix(a.mix(deep[i],mid[i]),hot[i]).o,c.inputs[i]) for i in range(3)]; return c.outputs[0]
glass(size=3000,centre=(0,900),seam=('AXIS',.03,.14),plate=9,wave=.006,rough=(.02,.11),puddle=.25); mix2(bpy.data.materials['floor'],.4,.03)
if K=='beam':
    sky('#030405','#120c0f','#1c1216',amount=.35); road('RED',.55,tall=.33,tower=.46); TY=900
    def cyl(name,r0,r1,z0,z1,m,n=48): obj(name,[((r0 if k==0 else r1)*math.cos(2*math.pi*i/n),TY+(r0 if k==0 else r1)*math.sin(2*math.pi*i/n),(z0,z1)[k]) for k in(0,1) for i in range(n)],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,smooth=True)
    cyl('core',2.0,2.0,150,300,mat('core',(0,0,0),.4,0,(1,.80,.72),26))
    for nm,r0,r1,p in(('b1',5,8,1.5),('b2',13,24,.75),('b3',28,75,.34)): # soft body: brightest where one looks through its middle
        m,N,L,g,(x,y,z)=nodes_(nm); d=N.new('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; L.new(g.outputs['Normal'],d.inputs[0]); L.new(g.outputs['Incoming'],d.inputs[1]); f=X(d.outputs['Value']).abs(); f=f*f*f; band=((z*.10).sin()*.5+.5); band=band*band*.55+.65
        ends(m,N,L,f*band*p*(1+((z-300)/40).exp()*1.5),lin('RED') if p<1 else (1,.10,.07)); cyl(nm,r0,r1,110,300,m)
    m,N,L,g,(x,y,z)=nodes_('cloud'); r=(x*x+(y-TY)*(y-TY)).sqrt(); cv=N.new('ShaderNodeCombineXYZ'); L.new((x*.0085).o,cv.inputs[0]); L.new((y*.0036).o,cv.inputs[1]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.62; n.inputs['Distortion'].default_value=.5; L.new(cv.outputs[0],n.inputs['Vector']); q=((X(n.outputs[0])-.36)*3).clamp(); e=(r/-110).exp()*2.6+(r/-420).exp()*.55+.012; e=e+(r/-34).exp()*7; E=e*(q*q*.9+.05+(r/-40).exp()*.5); ends(m,N,L,E,ramp(N,L,e*q*1.1,lin('#c0141a'),(1,.10,.05),(1,.75,.6)),X(n.outputs[0])*0+1)
    obj('cloud',[(-2600,-200,300),(2600,-200,300),(2600,4200,300),(-2600,4200,300)],[(0,1,2,3)],m)
    a=suit('tuck','ICE',power=2.6); b=machine('tuck','ICE',(0,0),0,power=4.4,rider=False); cam=((.0,-4.9,1.35),(0,1.,1.36+.42),66)
    wall2([(3.6,14+i*1.5) for i in range(0,-30,-1)]+[(3.6,-31)],'RED',h=1.12,first=1.12,power=.7); r2=machine('tuck','RED',(3.6,15),0,power=4.5,rider=False); suit('tuck','RED',power=3).location=(3.6,15,0)
if K=='fire':
    sky('#050303','#140b08','#241410',amount=.4); road('RED',.30); Y0=26; DW=1.0; r=random.Random(11)
    for i in range(28):
        x=(i-13.5)*DW; H=r.uniform(12,17); k=max(0,min(1,(i-13.2)/9)) if i>=14 else 0; o_=(13+5-abs(i-18.5))/5 if i>=14 else 0; up=max(0,min(1,1.25-abs(i-18.5)/5.2))*5.2 if i>=14 else 0; y=Y0+r.uniform(-.45,.45)
        m,N,L,g,(px,py,pz)=nodes_(f'band{i}'); u=(pz-up)/H; nx=N.new('ShaderNodeTexNoise'); nx.noise_dimensions='1D'; nx.inputs['Scale'].default_value=5; nx.inputs['Detail'].default_value=4; L.new((px*1.+i*3.1).o,nx.inputs['W']); ray=((X(nx.outputs[0])-.3)*2.4).clamp(); B=r.uniform(.8,1.7)
        ed=((px-x).abs()-DW/2+.025).gt(0); E=((u*H/-.20).exp()*7+(u*H/-1.1).exp()*1.5+(1-u).clamp()*(1-u).clamp()*(.30+ray*.62)+ed*.35*(1-u).clamp()*(1-u).clamp())*B
        ends(m,N,L,E,ramp(N,L,E*.42,(.60,.035,.012),(1,.20,.03),(1,.88,.66)),(E*.6+.30).clamp()*((1-u)*5).clamp()*.96); obj(f'b{i}',[(x-DW/2+.02,y,up),(x+DW/2-.02,y,up),(x+DW/2-.02,y,up+H),(x-DW/2+.02,y,up+H)],[(0,1,2,3)],m)
    P=[];Q=[];R=[]
    for i in range(44):
        x=r.uniform(-11.5,11.5); y=Y0-r.uniform(.1,1.6); z=(1-r.uniform(0,1)**.5)*8+.15; d=r.uniform(.03,.12); P.append((x,y,z)); Q.append((x+r.uniform(-.03,.03),y,z+d)); R.append(r.uniform(.006,.013))
    streaks('embers',P,Q,R,mat('ember',(0,0,0),.4,0,(1,.36,.08),14))
    a=suit('tuck','ICE',power=2.6); b=machine('tuck','ICE',(0,0),0,power=4.4,rider=False); cam=((.0,-4.9,1.35),(0,1.,1.36+.25),66)
for dx,dy,p in ((2.4,1.7,60),(-2.4,1.7,60)): lamp((dx,dy,2.0),(0,0,.8),.26,2.2,p*.14,ICEY)
col=bpy.data.collections.new('lit'); [col.objects.link(o) for o in s_.objects if o.type=='MESH' and o.parent]
for o in bpy.data.objects:
    if o.type=='LIGHT': o.light_linking.receiver_collection=col
lens(*cam)
shoot(f'4-{K}'+('' if W>=1280 else '_t'),fog=('#0b0709',260,.55) if K=='beam' else ('#0a0605',60,.5),expo=1.0,bloom=.45,flare=.015)
