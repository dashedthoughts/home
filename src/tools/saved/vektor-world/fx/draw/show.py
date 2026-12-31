import sys,os,time; W='/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/final/w/'; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/fx/draw'); from rkit import *
if os.environ.get('PART'): PART[0]=tuple(map(int,os.environ['PART'].split('/')))
def nodes(m): return m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
# four blacks: colour, roughness, coat, coat roughness, mirror share
BLACKS=dict(knit=(.0080,.0088,.0100,.86,0,.3,.22),satin=(.0062,.0070,.0080,.42,.0,.25,.45),plate=(.0042,.0047,.0055,.36,0.,.25,.5),gloss=(.0012,.0014,.0017,.16,1.,.035,.5),rubber=(.0045,.0046,.005,.60,0,.3,.35),pale=(.30,.32,.36,.34,0,.3,.5))
def black(n,clay=False):
    r,g,b,ro,co,cr,sp=BLACKS[n]; 
    if clay: r=g=b={'knit':.13,'satin':.30,'plate':.45,'gloss':.03,'rubber':.08,'pale':.8}[n]; ro=.6; co=0
    m=mat('B'+n+str(clay),(r,g,b),ro,1 if n=='pale' else 0,coat=co,spec=sp); N,K,B=nodes(m); B.inputs['Coat Roughness'].default_value=cr
    if B.inputs['Normal'].is_linked: return m
    if n=='knit': # ribs where he bends, a fine cloth everywhere
        a=N.new('ShaderNodeAttribute'); a.attribute_name='ph'; k=N.new('ShaderNodeAttribute'); k.attribute_name='m'; mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=2*math.pi/14; K.new(a.outputs['Fac'],mu.inputs[0]); si=N.new('ShaderNodeMath'); si.operation='SINE'; K.new(mu.outputs[0],si.inputs[0]); x=N.new('ShaderNodeMath'); x.operation='MULTIPLY'; K.new(si.outputs[0],x.inputs[0]); K.new(k.outputs['Fac'],x.inputs[1]); b1=N.new('ShaderNodeBump'); b1.inputs['Strength'].default_value=1; b1.inputs['Distance'].default_value=.0020; K.new(x.outputs[0],b1.inputs['Height'])
        tc=N.new('ShaderNodeTexCoord'); v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=420; K.new(tc.outputs['Object'],v.inputs['Vector']); b2=N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.35; b2.inputs['Distance'].default_value=.0006; K.new(v.outputs['Distance'],b2.inputs['Height']); K.new(b1.outputs[0],b2.inputs['Normal']); K.new(b2.outputs[0],B.inputs['Normal'])
    if n in('satin','plate'): 
        tc=N.new('ShaderNodeTexCoord'); v=N.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value=900; b2=N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.12; b2.inputs['Distance'].default_value=.0004; K.new(tc.outputs['Object'],v.inputs['Vector']); K.new(v.outputs[0],b2.inputs['Height']); K.new(b2.outputs[0],B.inputs['Normal'])
    return m
def mesh(name,P,Fc,m,Nn=None,at={},parent=None,mm=.001):
    V=np.stack([P[:,0],-P[:,2],P[:,1]],1).astype(np.float32)*mm; me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); k=Fc.shape[1]; me.loops.add(len(Fc)*k); me.loops.foreach_set('vertex_index',Fc.astype(np.int32).ravel()); me.polygons.add(len(Fc)); me.polygons.foreach_set('loop_start',np.arange(0,len(Fc)*k,k,dtype=np.int32)); 
    for a,v in at.items(): q=me.attributes.new(a,'FLOAT','POINT'); q.data.foreach_set('value',v.astype(np.float32))
    me.update(); me.validate(); me.shade_smooth(); me.materials.append(m)
    if Nn is not None: me.normals_split_custom_set_from_vertices(np.stack([Nn[:,0],-Nn[:,2],Nn[:,1]],1).tolist())
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.parent=parent; return o
CACHE={}
HM=dict(glass=('#040506',.045,1),matt=('#0c0c0f',.46,0),satin=('#101114',.30,0),chin=('#0f1013',.32,.2),core=('#050506',.6,0),pale=('#80858e',.36,0),edge=('#1d1e22',.34,0))
LOD=__import__('os').environ.get('LOD')
def helmet(root,pose,clay=False,light=None):
    import poses; from fxkit import rot
    d=np.load(W+('helmet-road.npz' if LOD=='road' else 'helmet.npz')); h=poses.ALL[pose]['head']; R=rot(*h['turn']); c=np.array(h['pos'])*1000; P=d['V'][:,[0,2,1]]*[1,1,-1]; N=d['N'][:,[0,2,1]]*[1,1,-1]; K=[str(k) for k in d['K']]
    for i,k in enumerate(K):
        if (k=='light')!=(light is not None): continue
        q=d['F'][d['M']==i]; u,x=np.unique(q,return_inverse=True)
        if k=='light': m=light
        else:
            r=HM.get(k) or HM['satin']; m=mat('H'+k+str(clay),lin(r[0]) if not clay else {'glass':(.03,)*3,'pale':(.5,)*3}.get(k,(.3,)*3),r[1],1 if k=='pale' else 0,coat=r[2],spec=.5)
        mesh('hl' if k=='light' else 'h'+k,P[u]@R.T+c,x.reshape(-1,3),m,N[u]@R.T,{},root)
def suit(pose,colour='ICE',power=3.2,clay=False,tiles=None):
    if (pose,clay) in CACHE and any(o.name==CACHE[pose,clay] for o in bpy.data.objects):
        old=bpy.data.objects[CACHE[pose,clay]]; root=bpy.data.objects.new('man',None); bpy.context.collection.objects.link(root)
        for o in list(old.children):
            if 'light' in o.name or 'hl' in o.name: continue
            k=bpy.data.objects.new(o.name,o.data); bpy.context.collection.objects.link(k); k.parent=root
        return lights(root,pose,colour,power)
    root=bpy.data.objects.new('man',None); bpy.context.collection.objects.link(root); import glob
    for f in sorted(glob.glob(W+f'{pose}-solid*.npz')) if not LOD else [W+f'{pose}-{LOD}.npz']:
        d=np.load(f)
        for n,m in (('base','knit'),('panel','satin'),('plate','plate'),('matt','rubber'),('gloss','gloss'),('pale','pale')):
            if len(d[n+'F']): mesh(n,d[n+'P'],d[n+'F'],black(m,clay),d[n+'N'],dict(ph=d['ph'],m=d['m']) if n=='base' else {},root)
    helmet(root,pose,clay)
    CACHE[pose,clay]=root.name; return lights(root,pose,colour,power)
def lights(root,pose,colour,power):
    d=np.load(W+f'{pose}-lines-{colour}.npz'); c=lin(colour); 0
    for cl,k in ((9,1.0),(5,.85),(2.5,.6)):
        q=d['c']==cl
        if q.any(): mesh('light',d['P'],d['F'][q],mat(f'L{colour}{cl}{power}',(0,0,0),.4,0,mixc(c,(1,1,1),.0 if colour!='ICE' else .22 if cl==9 else .12),power*k*(1 if colour=='ICE' else .7)),parent=root)
    helmet(root,pose,light=mat(f'L{colour}5{power}',(0,0,0),.4,0,mixc(c,(1,1,1),.12 if colour=='ICE' else 0),power*(.85 if colour=='ICE' else .6))); return root
def lamp(at,look,w,h,p,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.energy=p; l.color=c; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=at; o.visible_camera=False; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(look)-Vector(at)).to_track_quat('-Z','Y'); return o
def ortho(o,scale): o.data.type='ORTHO'; o.data.ortho_scale=scale
