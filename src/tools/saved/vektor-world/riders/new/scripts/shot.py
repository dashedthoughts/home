import sys,os; sys.path.insert(0,'.'); import numpy as np, figure as F, poses2, look; from rkit import *
"""picture: shot.py <view> <scale> <samples> [who]. All in the suit, always"""
def suitmat(col,glow_=.065,white=False):
    m=mat('suit'+str(tuple(round(c,3) for c in col))+str(white),(.011,.0125,.0145),.40,0,spec=.38); T=m.node_tree; N,K=T.nodes,T.links; B=N['Principled BSDF']
    if B.inputs['Normal'].is_linked: return m
    if not white: B.inputs['Specular Tint'].default_value=(.72,.90,1,1)
    ba=(.78,.80,.82,1) if white else (.0060,.0105,.0175,1); da=(.10,.11,.12,1) if white else (.0015,.0017,.002,1)
    def A(n): a=N.new('ShaderNodeAttribute'); a.attribute_name=n; return a.outputs['Fac']
    def M(op,*v):
        x=N.new('ShaderNodeMath'); x.operation=op
        for i,q in enumerate(v): 
            if hasattr(q,'links'): K.new(q,x.inputs[i])
            else: x.inputs[i].default_value=q
        return x.outputs[0]
    def S(v,a,b,o0=0,o1=1): x=N.new('ShaderNodeMapRange'); x.interpolation_type='SMOOTHSTEP'; K.new(v,x.inputs[0]); x.inputs[1].default_value=a; x.inputs[2].default_value=b; x.inputs[3].default_value=o0; x.inputs[4].default_value=o1; return x.outputs[0]
    d,p,z,s,u,v,bo=[A(k) for k in ('d','pan','zone','seam','uu','vv','boot')]; c=.0090; h=c*3**.5
    def cell(o): a=M('SUBTRACT',M('FRACT',M('ADD',M('DIVIDE',u,c),o)),.5); b=M('SUBTRACT',M('FRACT',M('ADD',M('DIVIDE',v,h),o)),.5); a=M('MULTIPLY',a,c); b=M('MULTIPLY',b,h); return a,b
    def hexd(o): a,b=cell(o); a=M('ABSOLUTE',a); b=M('ABSOLUTE',b); return M('MAXIMUM',a,M('ADD',M('MULTIPLY',a,.5),M('MULTIPLY',b,.8660)))
    hx=S(M('MINIMUM',hexd(0),hexd(.5)),c*.36,c*.485); inz=S(z,-.0035,-.0005,1,0); panel=S(p,-.0016,.0004,1,0); groove=S(M('ABSOLUTE',p),.0003,.0040,1,0); gz=S(M('ABSOLUTE',z),.0003,.0022,1,0); gs=S(s,.0004,.0034,1,0); lip=M('MULTIPLY',S(d,-.0002,.0006),S(d,.0022,.0034,1,0))
    H=M('ADD',M('ADD',M('MULTIPLY',panel,.0040),M('MULTIPLY',S(bo,-.0012,.0012,1,0),.0022)),M('MULTIPLY',M('MULTIPLY',hx,inz),.0018)); 
    for g,k in ((groove,-.0026),(gz,-.0022),(gs,-.0026),(lip,-.0016)): H=M('ADD',H,M('MULTIPLY',g,k))
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1100; tc=N.new('ShaderNodeTexCoord'); K.new(tc.outputs['Object'],n.inputs['Vector']); H=M('ADD',H,M('MULTIPLY',n.outputs[0],.00012))
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=1; b.inputs['Distance'].default_value=1; K.new(H,b.inputs['Height']); K.new(b.outputs[0],B.inputs['Normal'])
    ro=M('ADD',M('ADD',.56,M('MULTIPLY',panel,-.20)),M('MULTIPLY',inz,.12)); ro=M('ADD',ro,M('MULTIPLY',S(bo,-.001,.001,1,0),-.14)); K.new(ro,B.inputs['Roughness'])
    dark=M('MAXIMUM',M('MAXIMUM',groove,lip),M('MAXIMUM',gs,gz)); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; K.new(dark,mx.inputs[0]); mx.inputs[6].default_value=ba; mx.inputs[7].default_value=da; K.new(mx.outputs[2],B.inputs['Base Color'])
    if white: # the soft cloth between the panels and the boots are graphite
        m2=N.new('ShaderNodeMix'); m2.data_type='RGBA'; K.new(M('MAXIMUM',inz,S(bo,-.001,.001,1,0)),m2.inputs[0]); K.new(mx.outputs[2],m2.inputs[6]); m2.inputs[7].default_value=(.012,.014,.016,1); K.new(m2.outputs[2],B.inputs['Base Color']); ro=M('MULTIPLY',ro,.72); K.new(ro,B.inputs['Roughness'])
    e=M('EXPONENT',M('DIVIDE',M('MAXIMUM',d,0),-.0105)); e=M('MULTIPLY',M('MULTIPLY',e,S(d,.050,.059,1,0)),S(d,.0024,.0040,.12,1)); B.inputs['Emission Color'].default_value=(*col,1); K.new(M('MULTIPLY',e,glow_),B.inputs['Emission Strength']); return m
def rider(who='ICE',body='male',pose='ICE',power=5.0,at=(0,0),turn=0,glow_=.065,lid='DROP',colour=None,white=False):
    b,V,N,Q,low=look.make(body,pose); r=bpy.data.objects.new('man',None); bpy.context.collection.objects.link(r); r.location=(*at,0); r.rotation_euler=(0,0,math.radians(turn)); L=np.load(f'light-{body}-{who}.npz'); colour=colour or who; base=lin(colour); lc=mixc(base,(1,1,1),{'ICE':.20,'WHITE':0}.get(colour,.02))
    mesh('suit',V,Q,suitmat(base,0 if white else glow_,white),N,{k:L[k] for k in ('d','pan','zone','seam','uu','vv','boot')},r,1); P,M=b(L['P'],L['N']); P[:,1]-=low; mesh('light',P+M*.0005,L['T'],mat('Lt'+colour,(0,0,0),.4,0,lc,power if not white else 0.0) if not white else mat('Ldark',(.004,.0045,.005),.12,0,coat=1),None,{},r,1)
    import helmet; helmet.put(b,low,r,lc,power,lid,white,.955 if body=='female' else 1.0); r.scale=(.955,)*3 if body=='female' else (1,1,1); return r
ICEY=(.72,.89,1)
def strips(X,Y,where=((2.5,1.25),(2.7,-1.0))):
    """what the glossy helmet sees before him: two long soft lights, seen by mirrors only; every other lamp passes it by"""
    m=bpy.data.materials.new('soft'); m.use_nodes=True; T=m.node_tree; b=T.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Specular IOR Level'].default_value=0; b.inputs['Emission Color'].default_value=(.60,.84,1,1); at=T.nodes.new('ShaderNodeAttribute'); at.attribute_name='k'; mu=T.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=.95; T.links.new(at.outputs['Fac'],mu.inputs[0]); T.links.new(mu.outputs[0],b.inputs['Emission Strength'])
    for dx,dy in where:
        u=np.linspace(-1,1,13); w=np.linspace(0,1,25); vs=[(X+dx,Y+dy+.24*a*(-1 if dx<0 else 1),1.0+2.3*c) for c in w for a in u]; ks=[max(0,1-a*a)**1.3*min(1,4*c,3*(1-c)) for c in w for a in u]; o=obj('soft',vs,[(i*13+j,i*13+j+1,i*13+j+14,i*13+j+13) for i in range(24) for j in range(12)],m,smooth=True); q=o.data.attributes.new('k','FLOAT','POINT'); q.data.foreach_set('value',ks); o.visible_camera=False; o.visible_diffuse=False; o.visible_shadow=False
def link():
    c=bpy.data.collections.new('lit'); [c.objects.link(o) for o in bpy.context.scene.objects if o.type=='MESH' and not o.name.startswith('helmet')]
    for o in bpy.data.objects:
        if o.type=='LIGHT' and 'all' not in o: o.light_linking.receiver_collection=c
if __name__=='__main__':
    v,q,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); who=sys.argv[4] if len(sys.argv)>4 else 'ICE'; lid=sys.argv[5] if len(sys.argv)>5 else 'DROP'
    S={'front':(900,1100),'back':(900,1100),'bust':(1000,1100),'wide':(1500,1100),'hand':(700,700),'boots':(900,800),'flank':(800,900),'head':(900,900),'side':(900,900)}[v]; reset(int(S[0]*q),int(S[1]*q),spp)
    sky('#02060a','#06141c','#0c2430',amount=.5); glass(size=70,seam=('ICE',.010,.13),plate=3,wave=.004,rough=(.02,.09))
    back=v=='back'; r=rider(who,lid=lid,at=(1.15,.20),turn=-90+(14 if not back else 180-20)); machine('stand','ICE',(0,0),0,power=2.0,rider=False)
    # the haze: a wide soft glow far behind him, brightest at his shoulders
    m=bpy.data.materials.new('haze'); m.use_nodes=True; T=m.node_tree; T.nodes.clear(); o_=T.nodes.new('ShaderNodeOutputMaterial'); e=T.nodes.new('ShaderNodeEmission'); g=T.nodes.new('ShaderNodeNewGeometry'); mp=T.nodes.new('ShaderNodeMapping'); mp.vector_type='POINT'; gr=T.nodes.new('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; mp.inputs['Location'].default_value=(0,-(3.0 if v=='bust' else .3)/7.0,-1.9/4.6); mp.inputs['Scale'].default_value=(0,1/7.0,1/4.6); T.links.new(g.outputs['Position'],mp.inputs[0]); T.links.new(mp.outputs[0],gr.inputs[0]); cr=T.nodes.new('ShaderNodeValToRGB'); el=cr.color_ramp.elements; cr.color_ramp.interpolation='EASE'; el[0].position=0; el[0].color=(0,0,0,1); el[1].position=1; el[1].color=(.125,.27,.33,1); k=el.new(.52); k.color=(.013,.038,.052,1); T.links.new(gr.outputs[0],cr.inputs[0]); T.links.new(cr.outputs[0],e.inputs[0]); e.inputs[1].default_value=1.5; T.links.new(e.outputs[0],o_.inputs[0]); obj('haze',[(-9,-26,0.0),(-9,26,0),(-9,26,14),(-9,-26,14)],[(0,1,2,3)],m)
    X,Y=1.15,.20
    for sy in (-1,1):
        lamp((X+1.2,Y+sy*3.4,2.0),(X,Y,1.6),.5,3.0,5,ICEY); lamp((X-1.5,Y+sy*1.9,1.7),(X,Y,1.05),.28,2.6,34,ICEY); 0
    lamp((X-.4,Y,3.6),(X,Y,1.3),1.6,.30,13,(.85,.95,1)); lamp((X+2.2,Y-2.0,3.3),(X,Y,1.15),.42,2.2,10,ICEY); lamp((X+1.7,Y+(2.9 if not back else -2.9),.85),(X,Y,.95),1.5,1.3,9,ICEY); lamp((X+2.6,Y-2.2,.5),(X,Y,.75),1.2,.8,4,ICEY)
    strips(X,Y)
    c={'front':((6.6,.55,.80),(X,Y+.02,.93),21.3),'back':((6.6,-.2,.95),(X,Y,.93),21.3),'bust':((3.75,-.36,1.50),(X,Y+.01,1.52),18.5),'hand':((4.2,1.0,1.05),(X+.05,Y-.42,.86),6.5),'boots':((4.4,.9,.55),(X,Y,.22),13),'flank':((3.0,-1.5,1.35),(X,Y-.12,1.2),14),'head':((3.3,-1.3,1.72),(X,Y,1.68),11),'side':((X+.3,-3.2,1.68),(X,Y,1.66),11),'wide':((6.9,.6,.8),(X-.3,Y,.90),29)}[v]; o=lens(*c); 
    if S[0]<S[1]: o.data.sensor_fit='VERTICAL'; o.data.angle=math.radians(c[2])
    link(); K=dict(fog=None,grain=.007,expo=1.12,flare=.03,bloom=.42,vig=.22); shoot(v+('' if q>=1 else '_t'),**K)
