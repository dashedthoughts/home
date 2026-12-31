import sys; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/concept'); from kit import *
name=sys.argv[1]; q=float(sys.argv[2]); spp=int(sys.argv[3]); W,H=1600,900; reset(int(W*q),int(H*q),spp); tail='' if q>=1 else '_t'
dk=lambda:mat('dark',(.004,.0048,.0055),.3)
def spire(y,colour,shaft=0,open_=0,z=0,power=9):
    T=Boxes(); S=Boxes()
    for z0,h,r in ((0,150,60),(150,130,42),(280,110,28),(390,90,15),(480,220,5)):
        T.add(0,y,z+z0,r*2,r*2,h,0); 
        for s in (-1,1): S.add(s*r,y-r-.3,z+z0,1.5,1,h); S.add(s*r*.5,y-r-.3,z+z0,.7,1,h)
        S.add(0,y-r-.3,z+z0+h-1,r*2,1,.9)
    T.made('spire',mat('spired',(.005,.006,.007),.35)); S.add(0,y-61,z,4.5,1,700); S.made('seams',glow(colour,power,.25))
    if shaft: B=Boxes(); B.add(0,y-64,z,shaft,1,900); B.made('shaft',glow(colour,power*1.6,.45))
def blocks(rise=0,lines=3.4,far=30,near=46,y0=20,step=74,seed=3,colour='AXIS',skip=()):
    B=Boxes(); L=Boxes(); random.seed(seed); hs=(34,52,46,70,60,88,76,104)
    for i in range(far):
        a=random.choice((40,58)); d=random.choice((36,58)); k=random.randrange(8); y=y0+i*step
        for col in range(3):
            h=hs[(k+col*3)%8]*(1+.35*col)+rise*max(0,1-abs(y-150)/200); x=near+a/2+col*72
            for s in (-1,1):
                if (i,s) in skip: continue
                B.add(s*x,y+d/2,0,a,d,h)
                if col==0:
                    e=s*(x-a/2-.08); L.add(e,y+.05,0,.22,.22,h); L.add(e,y+d-.05,0,.22,.22,h); L.add(e,y+d/2,h-.2,.22,d,.22)
                    if i%2: L.add(e,y+d/2,h*.55,.2,d,.18)
                L.add(s*x,y-.1,h-.2,a,.22,.22) if col<2 else None
    B.made('town',dk()); L.made('edges',glow(colour,lines,.25))
def rails(x=9.45,y0=-100,y1=1500,z=.62,colour='AXIS',power=4):
    L=Boxes(); D=Boxes()
    for s in (-1,1): L.add(s*x,(y0+y1)/2,z,.10,y1-y0,.09); D.add(s*(x+.1),(y0+y1)/2,0,.4,y1-y0,z)
    L.made('rl',glow(colour,power,.25)); D.made('rd',dk())
def ring(p,R,axis,colour,power,t=.05,n=96):
    B=Boxes(); P=[]
    for i in range(n+1):
        a=i/n*math.tau; u,v=math.cos(a)*R,math.sin(a)*R; P.append((p[0]+u,p[1]+v,p[2]) if axis=='z' else (p[0]+u,p[1],p[2]+v) if axis=='y' else (p[0],p[1]+u,p[2]+v))
    for a,b in zip(P,P[1:]): B.beam(a,b,t)
    return B.made('ring',glow(colour,power,.4))
if name=='1-ring':
    sky('#000101','#010203','#020507'); glass(size=400,seam=('AXIS',.012,.12),plate=4,wave=.006,rough=(.02,.10)); a=math.radians(32)
    me=machine('stand','ICE',(0,0),0,power=7); ring((0,0,.012),3.1,'z','ICE',5,.035)
    K=Boxes(); K.add(-9.7,-6.2,2.9,.34,.34,.34); K.made('sw',glow('#ff7a2a',14))
    f=(-math.sin(a)*4.9,math.cos(a)*4.9,.45); r=Vector((-math.cos(a),-math.sin(a),0)) # to the left of the view
    lens(f,(-math.cos(a)*-.62,-math.sin(a)*-.62+.0,.80),fov=47,focus=4.9,f=5.6); shoot('1-ring'+tail,fog=('#010204',60,.8),expo=1.0,flare=.10,bloom=.8)
if name=='2-last':
    sky('#010203','#04090c','#0a181e'); glass(seam=('AXIS',.05,.3),plate=24,rough=(.02,.12)); rails(y0=-300,y1=60,power=3)
    m=[]
    for c,(x,y) in dict(RED=(-2.9,-12.6),AMBER=(1.6,-15.5),BLUE=(-2.6,-20),GREEN=(1.9,-25),ROSE=(-2.4,-30.5),ICE=(1.7,-36.5)).items(): m.append(machine('stand' if c!='x' else 'tuck',c,(x,y),0,power=6))
    pass
    lens((-.9,-8.0,.45),(-.75,-30,2.1),fov=50,focus=5,f=5.6); shoot('2-last'+tail,fog=('#03080b',160,.85),expo=1.0,flare=.14,bloom=.75)
if name=='4-tower':
    sky('#010203','#05080a','#12090a',amount=1.1); glass(size=4200,seam=('AXIS',.05,.18),plate=24,centre=(0,600)); blocks(rise=10,far=17,near=36,y0=30,lines=1.6); rails(y1=1250); spire(1330,'RED',shaft=9,power=13)
    me=machine('tuck','ICE',(0,0),0,power=6); R=machine('tuck','RED',(-2.6,64),0,power=7); wall(bend(-2.6,63,math.pi,[('s',75)]),'RED'); A=machine('tuck','AMBER',(3.8,24),0,power=6); wall(bend(3.8,23.1,math.pi,[('s',60)]),'AMBER')
    c=lens((0,-4.8,1.0),(0,20,2.75),fov=70); travel([me,R,A,c],(0,105),1/260); shoot('4-tower'+tail,fog=('#04090c',900,.85),expo=.95,flare=.07,bloom=.75)
if name=='5-leap':
    sky('#010204','#04090d','#0d1b23',amount=1.3); D=Boxes(); L=Boxes()
    for a,b in ((-420,-50),(50,420)):
        D.add(0,(a+b)/2,-1.6,19,b-a,1.6); [L.add(s*9.45,(a+b)/2,.24,.14,b-a,.12) for s in (-1,1)]; [L.add(s*9.4,(a+b)/2,-1.66,.12,b-a,.08) for s in (-1,1)]
    E_=Boxes(); [E_.add(0,y,z,19.1,.12,.10) for y in (-49.95,49.95) for z in (-1.66,-.06)]; E_.made('cut',glow('#eaf6ff',16)); D.made('deck',mat('deck',(.006,.007,.009),.1,coat=1)); L.made('ln',glow('AXIS',5,.25))
    v=lambda y:1.2+(y+50)*.085-((y+50)/100)**2*5.4 if -50<y<50 else max(0,1.2*(1-(-50-y)/30)) if y<=-50 else 0
    me=machine('tuck','ICE',(-1.5,-29.5),0,z=v(-29.5)+.6,power=8); wall([(-1.5,-30.4-k,v(-30.4-k)+.6*max(0,1-k/20)**2) for k in range(150)],'ICE',h=1.25,power=1.25)
    R=machine('tuck','RED',(5,-16),0,z=v(-16),power=8); wall([(5,-16.9-k,v(-16.9-k)) for k in range(150)],'RED',h=1.25,power=1.1)
    B=Boxes(); random.seed(33)
    def bolt(p,n,d,s,t):
        for i in range(n):
            nx=(p[0]+random.gauss(0,s)*.6,p[1]+random.gauss(0,s),p[2]-d*random.uniform(.6,1.4)); B.beam(p,nx,t*(1-.6*i/n)); p=nx
            if random.random()<.16 and n>8: bolt(p,n//3,d*.6,s*1.7,t*.4)
    bolt((300,-520,420),44,11,9,1.3); B.made('bolt',glow('#cfe6ff',45))
    c=lens((-7.5,-21.5,-1.6),(.4,-32.5,2.0),fov=62); travel([me,R,c],(0,70),1/1400); shoot('5-leap'+tail,fog=('#04090d',900,.7),expo=1.0,flare=.12,bloom=.8)
if name=='6-shutter':
    sky('#030101','#0c0301','#160602'); glass(size=900,tint=(.006,.004,.003),plate=0,rough=(.03,.14))
    m=bpy.data.materials.new('fire'); m.use_nodes=True; T=m.node_tree;N,K=T.nodes,T.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); mx=N.new('ShaderNodeMixShader'); tr=N.new('ShaderNodeBsdfTransparent'); em=N.new('ShaderNodeEmission'); g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.32,.3,.05); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.62; n.inputs['Distortion'].default_value=.6; K.new(g.outputs['Position'],mp.inputs[0]); K.new(mp.outputs[0],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.36; e[0].color=(*lin('#200300'),1); e[1].position=.74; e[1].color=(*lin('#ffd08a'),1); a=r.color_ramp.elements.new(.5); a.color=(*lin('#a81a08'),1); a=r.color_ramp.elements.new(.61); a.color=(*lin('#ff6a1a'),1); K.new(n.outputs[0],r.inputs[0]); K.new(r.outputs[0],em.inputs[0]); em.inputs[1].default_value=2.2; al=N.new('ShaderNodeMapRange'); al.inputs['From Min'].default_value=.36; al.inputs['From Max'].default_value=.6; al.inputs['To Min'].default_value=.25; al.inputs['To Max'].default_value=.95; K.new(n.outputs[0],al.inputs[0]); K.new(al.outputs[0],mx.inputs[0]); K.new(tr.outputs[0],mx.inputs[1]); K.new(em.outputs[0],mx.inputs[2]); K.new(mx.outputs[0],o.inputs[0])
    for k,y in enumerate((-22,-28,-34)):
        x=9.5; obj('f',[(-330,y,-2),(-x,y,-2),(-x,y,16),(x,y,16),(x,y,-2),(330,y,-2),(330,y,150),(-330,y,150)],[(0,1,2,7),(7,2,3,6),(3,4,5,6)],m)
    obj('half',[(-9.5,-26,0),(.0,-26,0),(.0,-26,16),(-9.5,-26,16)],[(0,1,2,3)],m); Z=Boxes(); Z.add(.05,-25.9,0,.12,.12,16.2); Z.made('mid',glow('#fff4ea',9))
    P=Boxes(); E_=Boxes(); [P.add(s*11.2,-26,-2,3.2,20,19) for s in (-1,1)]; P.add(0,-26,16.2,25,20,2.6); [E_.add(s*9.55,-15.9,0,.14,.14,16.2) for s in (-1,1)]; E_.add(0,-15.9,16.15,19.2,.14,.14); P.made('p',dk()); E_.made('e',glow('#fff4ea',9))
    me=machine('tuck','ICE',(2.6,-2.5),0,power=7); wall([(2.6+min(2,k*.05),-3.4-k) for k in range(160)],'ICE',power=1.1); A=machine('right','AMBER',(6.2,-15),0,power=7,lean=.22); wall([(6.2-min(2,.0012*k*k),-15.9-k) for k in range(120)],'AMBER')
    c=lens((1.4,8.5,.45),(-.6,-20,4.6),fov=60,focus=15,f=5.6); travel([me,A,c],(0,100),1/800); shoot('6-shutter'+tail,fog=('#1a0602',500,.7),expo=1.25,flare=.10,bloom=.7)
if name=='7-lake':
    sky('#010203','#020406','#060c10'); glass(size=1400,seam=('AXIS',.16,.45),plate=24,rough=(.02,.07),wave=.004); S=dict(ICE=((-26,60),2.75,[('s',70),('c',95,-62),('s',110)]),RED=((38,112),3.5,[('s',60),('c',110,50),('s',160)]),AMBER=((10,24),3.0,[('s',90),('c',80,44),('s',150)]),BLUE=((-70,96),2.25,[('s',50),('c',120,-70),('s',120)]),GREEN=((70,38),3.9,[('s',80),('c',90,60),('s',130)]),ROSE=((-8,140),3.25,[('s',120),('c',70,-48),('s',120)]))
    old=[(-60,-80,.4),(-40,-90,.2),(-20,-80,.0),(12,-90,-.15),(36,-85,-.32),(64,-80,-.5)]
    for c,((x,y),h,p) in S.items():
        pose='left' if p[1][2]>0 else 'right'; machine(pose,c,(x,y),h+math.pi+0,power=9,lean=-.5 if pose=='left' else .5) if 0 else machine('tuck',c,(x,y),h-math.pi,power=10); wall(bend(x-math.sin(h-math.pi)*.95,y-math.cos(h-math.pi)*.95,h,p,2),c,h=1.6,power=1.5)
    for (c,_),(x,y,h) in zip(S.items(),old):
        B=Boxes(); P=bend(x,y,h,[('s',90),('c',150,40 if x<0 else -40),('s',160)],4); [B.beam((*a,.03),(*b,.03),.12) for a,b in zip(P,P[1:])]; B.made('old'+c,glow(c,.8,0,name='thin'+c))
    ring((26,70,.05),7,'z','AXIS',2.2,.16); L=Boxes(); [L.add(math.cos(i/64*math.tau)*330,40+math.sin(i/64*math.tau)*250,1.2,1.4,1.4,1) for i in range(64)]; L.made('lamps',glow('AXIS',22,.4))
    lens((-6,-30,9),(4,70,1.5),fov=58); shoot('7-lake'+tail,fog=('#020507',900,.6),expo=1.0,flare=.06,bloom=.8)
if name=='8-snap':
    sky('#02030e','#070d30','#141c50',amount=.7); g=glass(size=1200,tint=(.004,.006,.03),plate=40,seam=('OLD',.35,1.1),rough=(.06,.22),wave=0)
    B=Boxes();L=Boxes(); random.seed(5); sp=[(-58,72,24),(70,96,40),(-104,150,40),(26,176,16),(108,30,16),(-30,250,40),(80,230,24),(-150,40,24),(160,150,40),(-170,220,40)]
    for x,y,h in sp:
        B.add(x,y,0,40,40,h)
        for a,b in ((-20,-20),(20,-20),(20,20),(-20,20)): L.add(x+a,y+b,0,.8,.8,h)
        [L.add(x,y+s*20,h-.4,40.8,.8,.8) for s in (-1,1)]; [L.add(x+s*20,y,h-.4,.8,40.8,.8) for s in (-1,1)]
    B.made('sol',mat('blue',(.010,.018,.09),.6)); L.made('sl',glow('OLD',2.3,.15)); Q=Boxes(); [Q.add(x,y,.03,w,d,.03) for x,y,w,d in ((0,-3.4,7,.3),(0,3.4,7,.3),(-3.4,0,.3,7),(3.4,0,.3,7))]; Q.made('sq',glow('#ffffff',5))
    me=machine('snap','ICE',(9,0),math.pi/2,power=8,lean=.35); wall([(8.05-k*.5,0) for k in range(17)]+[(0,-k*.8) for k in range(1,120)],'ICE',h=1.3,power=1.2); R=machine('tuck','RED',(66,3.4),math.pi/2,power=8); wall([(65-k*1.0,3.4) for k in range(69)]+[(-3.6,3.4-k) for k in range(1,120)],'RED',h=1.3,power=1.2)
    lens((-17,-23,13.5),(11,7,0),fov=46); shoot('8-snap'+tail,fog=('#060a2c',420,.75),expo=1.0,flare=.04,bloom=.55,grain=.03)
if name=='9-door':
    sky('#0c1a22','#7fb4cc','#20404c'); glass(size=3000,plate=0,tint=(.01,.014,.016),rough=(.05,.18)); rails(y1=460,power=6); blocks(far=6,near=30,y0=-20,lines=3)
    D=Boxes(); D.add(0,470,0,34,1,150); D.made('door',glow('#f2fbff',30,.5)); G=Boxes(); G.add(0,474,0,150,1,210); G.made('halo',glow('#bfe6ff',1.0,.3)); F=Boxes(); [F.add(s*62,480,0,56,30,420) for s in (-1,1)]; F.made('faces',dk())
    me=machine('tuck','ICE',(0,0),0,power=4); wall([(0,-.95-k*.3) for k in range(12)],'ICE',fade=0)
    c=lens((0,-6.2,.45),(0,20,2.1),fov=40); travel([me,c],(0,60),1/200); shoot('9-door'+tail,fog=('#a9d4e6',300,.92),expo=.62,flare=.0,bloom=2.0)
if name=='10-out':
    sky('#04050a','#1a1420','#241a26'); glass(size=700,plate=0,tint=(.012,.012,.014),rough=(.03,.28),puddle=.35,wave=.12); random.seed(8); B=Boxes(); G={c:Boxes() for c in ('#ff3d78','#38c8ff','#ffb35a','#fff1dc','#ff2a2a','#b46bff','#3dffb0')}; keys=list(G)
    for s in (-1,1):
        y=20
        for i in range(16):
            d=random.uniform(9,16); h=random.uniform(18,46); B.add(s*(13+6),y-d/2,0,12,d-.2,h); G['#fff1dc'].add(s*12.95,y-d/2,.4,.1,d*.8,2.5)
            for k in range(random.randint(3,6)): c=random.choice(keys); w=random.uniform(.8,1.5); G[c].add(s*(12.3-random.random()),y-random.uniform(1,d-1),random.uniform(4,h*.75),w,.3,random.uniform(1.2,7))
            for k in range(random.randint(2,5)): c=random.choice(keys); G[c].add(s*12.95,y-random.uniform(2,d-2),random.uniform(4,h*.8),.12,random.uniform(1,4),random.uniform(.5,1.6))
            y-=d
    B.made('houses',mat('conc',(.03,.03,.034),.7)); [b.made('n'+c,glow(c,3.2 if c!='#fff1dc' else 2.0,.1)) for c,b in G.items()]
    L=Boxes(); [L.add(s*9.5,14-i*17,8,.9,.3,.16) for s in (-1,1) for i in range(9)]; L.made('sod',glow('#ff9a3c',40)); X=Boxes(); [X.add(x,-60+k*0,.012,.16,170,.01) for x in (-3.3,3.3) for k in (0,)]; X.made('paint',mat('paint',(.4,.4,.38),.5))
    D=Boxes(); D.add(-1.2,-30,0,3.4,.2,13); D.made('cut',glow('#f4fbff',34,.5)); random.seed(2); U_=Boxes()
    for i in range(46): s=random.choice((-1,1)); x=s*random.uniform(9.6,12); y=random.uniform(-60,6); U_.add(x,y,0,.42,.3,1.62); U_.add(x,y,1.9,1.0,1.0,.07); U_.add(x,y,1.5,.03,.03,.5)
    U_.made('people',mat('ppl',(.012,.012,.014),.35,coat=1))
    R=Boxes(); random.seed(4)
    for i in range(5200): d=random.uniform(1.2,34); x=random.uniform(-.6,.6)*d*1.1; z=random.uniform(-.1,.75)*d*.62; y=2-d; t=.0011*d**.6+.0012; R.add(x+1,y,max(0,z),t,t,.20+.012*d)
    R.made('rain',mat('rain',(.6,.65,.7),.1,0,(.8,.9,1),.10,alpha=.5))
    me=machine('right','ICE',(-.6,-13.5),0,power=8,lean=.30); wall([(-.6-.0006*k*k,-14.4-k*.5) for k in range(32)],'ICE',power=1.2,h=1.2,fade=17); lens((1,2,.45),(.1,-14,1.55),fov=44,roll=2,focus=15,f=2.8); shoot('10-out'+tail,fog=('#1a1016',70,.75),expo=.95,flare=.12,bloom=.8,grain=.02)
if name.startswith('ride'):
    # the old plain, 75 m before the first corner of the chain: what the player really sees, from two heights. The sign stands up
    hz=float(name[4:]); sky('#02030e','#070d30','#141c50',amount=.6); glass(size=1400,tint=(.004,.006,.03),plate=40,seam=('OLD',.35,.9),rough=(.05,.2),wave=0,centre=(0,200))
    B=Boxes();L=Boxes()
    for x,y,h in ((-38,40,24),(40,96,16),(-44,118,40),(-70,190,40),(74,190,40),(-150,240,24),(130,60,40),(160,220,40),(-120,90,40),(20,260,24)):
        B.add(x,y,0,40,40,h); [L.add(x+a*20,y+b*20,0,.8,.8,h) for a in (-1,1) for b in (-1,1)]; [L.add(x,y+s*20,h-.4,40.8,.8,.8) for s in (-1,1)]; [L.add(x+s*20,y,h-.4,.8,40.8,.8) for s in (-1,1)]
    B.made('sol',mat('blue',(.010,.018,.09),.6)); L.made('sl',glow('OLD',1.9,.15)); R_=Boxes(); [R_.add(s*9.4,-20,.62,.1,166,.09) for s in (-1,1)]; R_.add(-9.4,85,.62,.1,.1,.1); R_.add(70,82,.62,160,.1,.09); R_.add(90,63,.62,161,.1,.09); R_.made('r',glow('OLD',5,.3))
    W_=Boxes(); W_.add(0,84.5,0,18.6,.5,6); W_.made('slab',mat('slab',(.02,.03,.08),.4)); F=Boxes(); F.add(0,84.1,0,17.6,.1,5.6); F.made('white',glow('#eef4ff',3.2))
    me=machine('tuck','ICE',(0,0),0,power=6); R=machine('right','RED',(16,72.5),math.pi/2,power=7,lean=.2); wall([(15-k*.5,72.5) for k in range(37)]+[(-3.4,72.5-k) for k in range(1,110)],'RED',power=1.0); A=machine('tuck','AMBER',(3.4,30),0,power=6); wall([(3.4,29.1-k) for k in range(60)],'AMBER')
    c=lens((0,-5,hz),(0,20,hz+1.5 if hz<1.2 else hz+1.0),fov=66); travel([me,A,c],(0,95),1/300); shoot(name+tail,fog=('#060a2c',420,.7),expo=1.0,flare=.04,bloom=.55)
