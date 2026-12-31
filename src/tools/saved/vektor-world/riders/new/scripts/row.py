"""the six in one row, or the three helmets, or the white one: row.py six|sixback|six3|lids|white <scale> <spp>"""
import sys; sys.path.insert(0,'.'); from shot import *; import helmet
v,q,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); S={'six':(2400,1100),'sixback':(2400,1100),'lids':(1800,1200),'white':(700,1000),'her':(1400,1000)}[v]; reset(int(S[0]*q),int(S[1]*q),spp); s=bpy.context.scene
def haze(y=-0,w=7.0,h=4.6,top=(.125,.27,.33,1),mid=(.013,.038,.052,1),k=1.5,z=1.9,x=-9):
    m=bpy.data.materials.new('haze'); m.use_nodes=True; T=m.node_tree; T.nodes.clear(); o_=T.nodes.new('ShaderNodeOutputMaterial'); e=T.nodes.new('ShaderNodeEmission'); g=T.nodes.new('ShaderNodeNewGeometry'); mp=T.nodes.new('ShaderNodeMapping'); mp.vector_type='POINT'; gr=T.nodes.new('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; mp.inputs['Location'].default_value=(0,-y/w,-z/h); mp.inputs['Scale'].default_value=(0,1/w,1/h); T.links.new(g.outputs['Position'],mp.inputs[0]); T.links.new(mp.outputs[0],gr.inputs[0]); cr=T.nodes.new('ShaderNodeValToRGB'); el=cr.color_ramp.elements; cr.color_ramp.interpolation='EASE'; el[0].position=0; el[0].color=(0,0,0,1); el[1].position=1; el[1].color=top; a=el.new(.52); a.color=mid; T.links.new(gr.outputs[0],cr.inputs[0]); T.links.new(cr.outputs[0],e.inputs[0]); e.inputs[1].default_value=k; T.links.new(e.outputs[0],o_.inputs[0]); obj('haze',[(x,-40,-9*(z==0)),(x,40,-9*(z==0)),(x,40,18),(x,-40,18)],[(0,1,2,3)],m)
SIX=[('GREEN','male','VISOR',-4),('BLUE','male','VISOR',4),('AMBER','female','DROP',6),('ICE','male','DROP',0),('RED','male','BLADE',-4),('ROSE','female','BLADE',152)]
K=dict(fog=None,grain=.006,expo=1.10,flare=.03,bloom=.42,vig=.22)
if v in('six','sixback'):
    sky('#02060a','#06141c','#0c2430',amount=.5); glass(size=70,seam=('ICE',.010,.13),plate=3,wave=.004,rough=(.02,.09)); haze(0,11,4.8); back=v=='sixback'
    for i,(who,body,lid,t) in enumerate(SIX):
        y=(i-2.5)*.98; y=y if not back else -y; x=.18*(1 if i in(2,3) else 0 if i in (1,4) else -.18); r=rider(who,body,'ICESTAND' if who=='ICE' else who,power=4.6 if who=='ICE' else dict(RED=1.25,AMBER=1.25,BLUE=1.15,GREEN=1.2,ROSE=1.25)[who],at=(x,y),turn=-90+t+(180 if back else 0),lid=lid)
        if '--bikes' in sys.argv: machine('stand',who,(x-1.75,y+(.0)),math.radians(90+ (0)),power=2.2,rider=False)
        for sy in (-1,1): lamp((x-1.5,y+sy*1.1,1.8),(x,y,1.1),.25,2.5,15,ICEY)
        lamp((x-.3,y,3.4),(x,y,1.3),.9,.3,9,(.85,.95,1)); lamp((x+2.4,y-1.3,2.9),(x,y,1.1),.5,1.8,7,ICEY)
    strips(0,-1.2); strips(0,1.4); lens((9.6,0,.95),(0,0,1.03),34)
if v=='her':
    sky('#02060a','#06141c','#0c2430',amount=.5); glass(size=70,seam=('ICE',.010,.13),plate=3,wave=.004,rough=(.02,.09)); haze(0,9,4.8)
    for y,who,t,lid in ((-.62,'AMBER',-90+16,'DROP'),(0,'AMBER',90,'DROP'),(.62,'ROSE',90-20,'BLADE')): rider(who,'female',who,power=3.4,at=(0,y),turn=t,lid=lid)
    for sy in (-1,1): lamp((-1.5,sy*2.2,1.8),(0,0,1.1),.25,2.5,40,ICEY)
    lamp((-.3,0,3.4),(0,0,1.3),.9,.3,14,(.85,.95,1)); lamp((2.4,-1.3,2.9),(0,0,1.1),.5,1.8,14,ICEY); strips(0,0); lens((6.6,.0,1.15),(0,0,1.05),20)
if v=='white':
    sky('#02060a','#06141c','#0c2430',amount=.5); glass(size=70,seam=('ICE',.010,.13),plate=3,wave=.004,rough=(.02,.09)); haze(.3,7,4.6,top=(.10,.20,.25,1)); r=rider('ICE','male','ICESTAND',white=True,colour='WHITE',turn=-90+16,lid='DROP')
    for sy in (-1,1): lamp((-1.5,sy*1.6,1.9),(0,0,1.1),.3,2.5,14,ICEY)
    lamp((2.2,-2.9,2.6),(0,0,1.1),.7,2.6,260,(.95,.98,1)); lamp((1.6,2.8,1.2),(0,0,1.0),.9,2.2,70,(.86,.95,1)); lamp((-.2,0,3.5),(0,0,1.3),1.2,.4,60,(.92,.97,1)); strips(0,0); lens((6.6,.4,.95),(0,0,.95),20)
if v=='lids':
    sky('#02060a','#06141c','#0c2430',amount=.5); haze(0,3.2,2.2,z=0,x=-3,k=1.2); COLS=dict(DROP='ICE',VISOR='GREEN',BLADE='RED')
    class B_: pass
    for i,(kind,c) in enumerate(COLS.items()):
        for r_,(t,dz) in enumerate(((-180,.20),(-90-42,-.20))): # side, three quarter
            root=bpy.data.objects.new('r',None); bpy.context.collection.objects.link(root); root.location=(0,(i-1)*.40,dz); root.rotation_euler=(0,0,math.radians(t)); b=B_(); b.p={}; b.B=dict(head=(np.eye(3),np.array(look.HEAD),np.zeros(3),1)); base=lin(c); helmet.put(b,0,root,mixc(base,(1,1,1),.20 if c=='ICE' else .02),5.0 if c=='ICE' else 3.6,kind)
    for sy in (-1,1): lamp((-.9,sy*1.6,.5),(0,0,0),.25,1.6,9,ICEY)
    lamp((-.2,0,1.7),(0,0,0),1.2,.2,5,ICEY)
    m=strips(0,0,((1.6,1.0),(1.7,-.8))); [setattr(o,'location',(0,0,-1.6)) for o in bpy.data.objects if o.name.startswith('soft')]
    o=lens((4.5,0,.03),(0,0,-.005),17.5)
if v!='lids': link()
shoot(v+('' if q>=1 else '_t'),**K)
