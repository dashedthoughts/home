# Concept pictures only (design), not part of the game. Metres; Blender axes: x right, y ahead, z up
import os, bpy, json, math, random, numpy as np
from mathutils import Matrix, Vector
C='/tmp/claude-0/s/358011932596/scratchpad/night/field/concept'
COL=dict(ICE='#8ff2ff',RED='#ff1c22',AMBER='#ffae00',BLUE='#2250ff',GREEN='#1aff1a',ROSE='#ff3dc8',AXIS='#bfe6ff',GREENP='#63ffb0',OLD='#3f7dff',FIRE='#ff6a1a',WHITE='#ffffff')
def lin(h):
    h=COL.get(h,h).lstrip('#'); f=lambda v:((v+.055)/1.055)**2.4 if v>.04045 else v/12.92
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))
mixc=lambda a,b,t:tuple(x+(y-x)*t for x,y in zip(a,b))
def reset(w=1600,h=670,spp=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.cycles.max_bounces=6; s.cycles.transparent_max_bounces=24; s.cycles.glossy_bounces=4; s.cycles.diffuse_bounces=2; s.cycles.sample_clamp_indirect=6; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='Raw'; s.render.threads_mode='FIXED'; s.render.threads=2; s.render.use_persistent_data=False
    v=s.view_layers[0]; v.use_pass_z=True; return s
MATS={}
def mat(name,base=(0,0,0),rough=.3,metal=0,emit=None,power=0,coat=0,alpha=1,spec=.5):
    if name in MATS and name in bpy.data.materials: return bpy.data.materials[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*base,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05; b.inputs['Alpha'].default_value=alpha; b.inputs['Specular IOR Level'].default_value=spec
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=power
    MATS[name]=1; return m
def glow(c,power,white=.0,name=None):
    k=mixc(lin(c),(1,1,1),white); return mat(name or f'glow{c}{power}{white}',(0,0,0),.5,0,k,power)
def obj(name,verts,faces,m,parent=None,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); 
    for x in (m if isinstance(m,list) else [m]): me.materials.append(x)
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.parent=parent
    if smooth: me.shade_smooth()
    return o
class Boxes: # many boxes in one mesh
    def __init__(s): s.v=[]; s.f=[]
    def add(s,x,y,z,w,d,h,rot=0): # centre x,y, foot z
        c,sn=math.cos(rot),math.sin(rot); n=len(s.v)
        for k in (0,h):
            for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)): u,v=a*w/2,b*d/2; s.v.append((x+u*c-v*sn,y+u*sn+v*c,z+k))
        s.f+=[(n+i for i in q) for q in ()]
        for q in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)): s.f.append(tuple(n+i for i in q))
    def beam(s,a,b,t): # square bar between two points
        a,b=Vector(a),Vector(b); d=(b-a).normalized(); up=Vector((0,0,1)) if abs(d.z)<.9 else Vector((0,1,0)); r=d.cross(up).normalized()*t/2; u=d.cross(r).normalized()*t/2; n=len(s.v)
        for p in (a,b):
            for i,j in ((-1,-1),(1,-1),(1,1),(-1,1)): s.v.append(tuple(p+r*i+u*j))
        for q in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)): s.f.append(tuple(n+i for i in q))
    def made(s,name,m): return obj(name,s.v,s.f,m)
POSE={}
def machine(pose,colour,at=(0,0),head=0,z=0,power=5,parent=None,lean=0,rider=True):
    """our own bike and rider. head: radians, clockwise from +y as in the game"""
    d=POSE.setdefault(pose,json.load(open(f'{C}/m/{pose}.json'))); S=d['SLOT']; inv={v:k for k,v in S.items()}; base=lin(colour); root=bpy.data.objects.new('bike',None); bpy.context.collection.objects.link(root); root.rotation_euler=(0,lean,-head); root.parent=parent; low=min(float((-np.sin(lean)*np.array(p['pos']).reshape(-1,3)[:,0]+np.cos(lean)*np.array(p['pos']).reshape(-1,3)[:,1]).min()) for p in d['parts'] if p['pos']); root.location=(at[0],at[1],z-low)
    dark=[mat('bPAINT',(.0022,.0025,.003),.16,0,coat=1),mat('bRUB',(.006,.006,.0065),.55),mat('bTRIM',(.004,.004,.0045),.3,coat=.4),mat('bMETAL',(.12,.125,.135),.32,1),mat('bCLOTH',(.006,.0062,.007),.42,coat=.25),mat('bLENS',(.001,.001,.0015),.04,coat=1),mat('bRIM',(.05,.052,.057),.25,1)]
    L=mat('line'+colour,(0,0,0),.4,0,mixc(base,(1,1,1),.18 if colour=='ICE' else .03),power if colour=='ICE' else power*.62); H=mat('head',(0,0,0),.4,0,(.85,.93,1),22); T=mat('tail'+colour,(0,0,0),.4,0,base,power*(1.1 if colour=='ICE' else .7))
    pick={'PAINT':0,'RUBBER':1,'TRIM':2,'METAL':3,'CLOTH':4,'LENS':5,'RIM':6,'CALIPER':3,'RED':2}; ms=dark+[L,H,T]
    for nn,p in enumerate(d['parts']):
        if not p['idx'] or (nn==1 and not rider): continue
        P=np.array(p['pos']).reshape(-1,3); V=np.stack([P[:,0],-P[:,2],P[:,1]],1); I=np.array(p['idx']).reshape(-1,3); me=bpy.data.meshes.new('b'); me.from_pydata(V.tolist(),[],I.tolist())
        for m in ms: me.materials.append(m)
        k=[]
        for t in I[:,0]:
            n=inv.get(int(p['slot'][t]+.001),'TRIM'); k.append(7 if n in('LINE','STRIPE','BLUE') else 8 if n in('HEAD','DRL') else 9 if n=='TAIL' else pick.get(n,2))
        me.polygons.foreach_set('material_index',k); me.shade_smooth(); me.normals_split_custom_set_from_vertices([(a,-c,b) for a,b,c in np.array(p['nor']).reshape(-1,3).tolist()])
        o=bpy.data.objects.new('part',me); bpy.context.collection.objects.link(o); o.parent=root
    return root
def wall(points,colour,h=1.15,power=1,rise=5.0,name='wall',z=0,fade=0,first=.95):
    """points from the bike backwards. The measured profile: thin hot line near the top, clear deep middle, broad brightest band low down"""
    g=lin(colour); m=bpy.data.materials.get('wall'+colour)
    if not m:
        m=bpy.data.materials.new('wall'+colour); m.use_nodes=True; N=m.node_tree.nodes; K=m.node_tree.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); mx=N.new('ShaderNodeMixShader'); tr=N.new('ShaderNodeBsdfTransparent'); em=N.new('ShaderNodeEmission'); at=N.new('ShaderNodeAttribute'); at.attribute_name='prof'; pw=N.new('ShaderNodeAttribute'); pw.attribute_name='dens'
        K.new(at.outputs['Color'],em.inputs['Color']); em.inputs['Strength'].default_value=1; K.new(pw.outputs['Fac'],mx.inputs[0]); K.new(tr.outputs[0],mx.inputs[1]); K.new(em.outputs[0],mx.inputs[2]); K.new(mx.outputs[0],out.inputs[0]); m['c']=1
    ups=[0,.02,.045,.06,.075,.10,.14,.2,.28,.36,.45,.55,.65,.73,.79,.84,.885,.92,.96,1]; G=lambda u,c,w:math.exp(-((u-c)/w)**2)
    def prof(u):
        hot=1.5*G(u,.06,.022)+2.6*G(u,.84,.05); mid=.06+.55*max(0,1-u/.35)**2+.5*max(0,(u-.42)/.42)**1.5*(1 if u<.84 else 1); w=min(1,hot/1.4)*.8
        c=mixc(g,(1,.98,.94) if g[0]>g[2] else (.95,.99,1),w); s=(mid*1.3+hot*3.2)*power; return tuple(x*s for x in c),min(.97,.22+.5*mid+hot*.6)
    vs=[];fs=[];col=[];den=[]; n=len(ups); D=0
    for side in (-.03,.03):
        D=0; st=len(vs)
        for i,p in enumerate(points):
            if i: D+=math.dist(p[:2],points[i-1][:2])
            a=points[max(0,i-1)]; b=points[min(len(points)-1,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy) or 1; nx,ny=-dy/l*side,dx/l*side; t=min(1,D/rise); H=(first+(h-first)*t*t*(3-2*t)); z0=(p[2] if len(p)>2 else z)+.02; k=1-(D/fade)**1.5 if fade else 1; k=max(0,k)
            for u in ups: c,q=prof(u); vs.append((p[0]+nx,p[1]+ny,z0+H*(1-u))); col.append((*[x*k for x in c],1)); den.append(q*k)
        for i in range(len(points)-1):
            for j in range(n-1): a=st+i*n+j; fs.append((a,a+1,a+n+1,a+n))
    o=obj(name,vs,fs,m); me=o.data; A=me.attributes.new('prof','FLOAT_COLOR','POINT'); A.data.foreach_set('color',[x for c in col for x in c]); B=me.attributes.new('dens','FLOAT','POINT'); B.data.foreach_set('value',den); return o
def smoothpath(P,step=1.0):
    """a path through points as straight lines with rounded corners is given by the caller; here only evenly divided"""
    o=[P[0]]
    for a,b in zip(P,P[1:]):
        n=max(1,int(math.dist(a[:2],b[:2])/step))
        for i in range(1,n+1): t=i/n; o.append(tuple(x+(y-x)*t for x,y in zip(a,b)))
    return o
def bend(x,y,h,parts,step=1.0):
    """walks backwards from the bike: parts = ('s',metres) or ('c',radius,degrees, + = to the right)"""
    o=[(x,y)]; a=h
    for q in parts:
        if q[0]=='s':
            for _ in range(int(q[1]/step)): x+=math.sin(a)*step; y+=math.cos(a)*step; o.append((x,y))
        elif q[0]=='k': a+=math.radians(q[1])
        else:
            R,dg=q[1],math.radians(q[2]); n=max(2,int(abs(dg)*R/step))
            for _ in range(n): a+=dg/n; x+=math.sin(a)*abs(dg)*R/n; y+=math.cos(a)*abs(dg)*R/n; o.append((x,y))
    return o
def glass(size=1200,z=0,rough=(.03,.16),tint=(.0035,.005,.006),plate=24,seam=None,name='floor',centre=(0,0),puddle=.09,wave=.02):
    m=bpy.data.materials.new(name); m.use_nodes=True; T=m.node_tree; N,K=T.nodes,T.links; b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(*tint,1); b.inputs['Specular IOR Level'].default_value=.75
    tc=N.new('ShaderNodeNewGeometry'); n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=puddle; n1.inputs['Detail'].default_value=6; r=N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.42; r.inputs['From Max'].default_value=.62; r.inputs['To Min'].default_value=rough[0]; r.inputs['To Max'].default_value=rough[1]; K.new(tc.outputs['Position'],n1.inputs['Vector']); K.new(n1.outputs[0],r.inputs[0]); K.new(r.outputs[0],b.inputs['Roughness'])
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=1.4; n2.inputs['Detail'].default_value=5; bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=wave; bu.inputs['Distance'].default_value=.05; K.new(tc.outputs['Position'],n2.inputs['Vector']); K.new(n2.outputs[0],bu.inputs['Height']); K.new(bu.outputs[0],b.inputs['Normal'])
    s=size/2; x,y=centre; o=obj(name,[(x-s,y-s,z),(x+s,y-s,z),(x+s,y+s,z),(x-s,y+s,z)],[(0,1,2,3)],m)
    if plate and seam:
        B=Boxes(); k=int(min(s,260)//plate)
        for i in range(-k,k+1):
            for ax in (0,1):
                c=(x if ax==0 else y)+i*plate; L=min(size,520); (B.add(c,y,z+.002,seam[1],L,.004) if ax==0 else B.add(x,c,z+.002,L,seam[1],.004))
        B.made('seams',glow(seam[0],seam[2]))
    return o
def sky(zen='#020508',hor='#0b1a21',cloud='#12262e',amount=1.0,hz=.0):
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; N,K=w.node_tree.nodes,w.node_tree.links; bg=N['Background']; g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); K.new(g.outputs['Incoming'],sp.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='ABSOLUTE'; K.new(sp.outputs[2],mu.inputs[0]); cr=N.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=0; e[0].color=(*lin(hor),1); e[1].position=.5; e[1].color=(*lin(zen),1); K.new(mu.outputs[0],cr.inputs[0])
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2,2,9); K.new(g.outputs['Incoming'],mp.inputs[0]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.62; K.new(mp.outputs[0],n.inputs['Vector']); c2=N.new('ShaderNodeValToRGB'); e=c2.color_ramp.elements; e[0].position=.46; e[0].color=(0,0,0,1); e[1].position=.75; e[1].color=(*[x*amount for x in lin(cloud)],1); K.new(n.outputs[0],c2.inputs[0]); ad=N.new('ShaderNodeMix'); ad.data_type='RGBA'; ad.blend_type='ADD'; ad.inputs[0].default_value=1; K.new(cr.outputs[0],ad.inputs[6]); K.new(c2.outputs[0],ad.inputs[7]); K.new(ad.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=1
def lens(at,look,fov=60,roll=0,focus=None,f=2.0):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); d=Vector(look)-Vector(at); o.location=at; q=d.to_track_quat('-Z','Y'); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q@Matrix.Rotation(math.radians(roll),3,'Z').to_quaternion(); c.angle=math.radians(fov); c.clip_end=6000; c.clip_start=.02
    if focus: c.dof.use_dof=True; c.dof.focus_distance=focus; c.dof.aperture_fstop=f; c.sensor_width=36
    bpy.context.scene.camera=o; return o
def travel(objs,v,shutter=1/110):
    """things that ride along with speed v (x,y): everything else is drawn out by the shutter"""
    s=bpy.context.scene; s.render.use_motion_blur=True; s.render.motion_blur_shutter=1; s.frame_set(1)
    for o in objs:
        p=o.location.copy(); 
        for f,k in ((0,-1),(1,0),(2,1)): o.location=p+Vector((v[0]*shutter*k,v[1]*shutter*k,0)); o.keyframe_insert('location',frame=f)
        a=o.animation_data.action
        for l in a.layers:
            for st in l.strips:
                for bag in st.channelbags:
                    for fc in bag.fcurves:
                        for kp in fc.keyframe_points: kp.interpolation='LINEAR'
    s.frame_set(1)
PART=[None]
def shoot(name,fog=None,bloom=1.0,expo=1.0,grain=.012,lift=(0,0,0),flare=0,vig=.25):
    """PART (k,n): only one band of the picture, so that every run stays short; k = n: puts the bands together"""
    s=bpy.context.scene; O='/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/new/w/out/'; H=s.render.resolution_y; k,n=PART[0] or (0,1)
    if k<n:
        a,b=max(0,k/n-14/H),min(1,(k+1)/n+14/H); s.render.use_border=n>1; s.render.use_crop_to_border=False; s.render.border_min_x=0; s.render.border_max_x=1; s.render.border_min_y=1-b; s.render.border_max_y=1-a
        f=f'{O}{name}.{k}.exr'; im=s.render.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'; s.render.filepath=f; bpy.ops.render.render(write_still=True); print('band',k); 
        if n>1: return
    I=Z=None
    for j in range(n):
        i,z=load(f'{O}{name}.{j}.exr'); h=len(z); a,b=round(j*h/n),round((j+1)*h/n)
        if I is None: I,Z=i.copy(),z.copy()
        I[a:b]=i[a:b]; Z[a:b]=z[a:b]; os.remove(f'{O}{name}.{j}.exr')
    np.savez(f'{O}{name}.npz',I=I.astype(np.float32),Z=Z.astype(np.float32)); grade(name,fog,bloom,expo,grain,lift,flare,vig)
def load(f):
    import OpenEXR; fl=OpenEXR.File(f,separate_channels=True); D={k:np.nan_to_num(np.array(v.pixels,dtype=np.float32)) for pt in fl.parts for k,v in pt.channels.items()}; pick=lambda *e:np.stack([D[next(c for c in D if c.endswith(x))] for x in e],2)
    return pick('Combined.R','Combined.G','Combined.B').astype(np.float64),pick('Depth.Z' if any(c.endswith('Depth.Z') for c in D) else 'Depth.V')[:,:,0]
def grade(name,fog=None,bloom=1.0,expo=1.0,grain=.012,lift=(0,0,0),flare=0,vig=.25):
    d=np.load('/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/new/w/out/'+name+'.npz'); I=d['I'].astype(np.float64); Z=d['Z']; H,W=Z.shape
    def blur(X,s):
        k=np.exp(-.5*(np.arange(-int(3*s),int(3*s)+1)/s)**2); k/=k.sum(); P=len(k)//2; Y=np.pad(X,((P,P),(P,P),(0,0)),'edge'); n=Y.shape; F=lambda M,ax:np.fft.irfft(np.fft.rfft(M,n[ax]+len(k),axis=ax)*np.fft.rfft(k,n[ax]+len(k)).reshape([-1 if i==ax else 1 for i in range(3)]),n[ax]+len(k),axis=ax)
        Y=F(Y,0)[2*P:2*P+H]; Y=F(Y,1)[:,2*P:2*P+W]; return Y
    s=W/1600; hot=np.minimum(I,9)*1.0; b1=blur(hot,3*s); b2=blur(hot,14*s); b3=blur(hot,60*s); b4=blur(hot,170*s)
    if fog:
        k=1-np.exp(-np.maximum(0,np.minimum(Z,4000)-8)*.693/fog[1]); k=(k*fog[2])[:,:,None]; I=I*(1-k)+np.array(lin(fog[0]))*k+k*(b3*.10+b4*.16)
    I=I+bloom*(b1*.10+b2*.055+b3*.035+b4*.02)
    if flare: st=blur(np.maximum(hot-2.5,0),2*s); q=np.exp(-np.abs(np.arange(-W//2,W//2))/(90*s)); q/=q.sum(); Y=np.stack([np.stack([np.convolve(st[y,:,c],q,'same') for c in range(3)],1) for y in range(H)]); I+=Y*flare*np.array([.5,.8,1.2])
    yy,xx=np.mgrid[0:H,0:W]; r=((xx/W-.5)**2+((yy/H-.5)*H/W)**2); I*=(1-vig*np.clip(r*3.2,0,1))[:,:,None]
    I=np.maximum(0,I*expo+np.array(lift)); L=I.max(2,keepdims=True); T=1-np.exp(-L*1.15); c=I/np.maximum(L,1e-6); over=np.clip((L-1.3)/6,0,1)**.7*.9; O=(c*(1-over)+over)*T
    O=np.maximum(0,O-.0022); O=np.where(O<=.0031308,O*12.92,1.055*np.maximum(O,1e-9)**(1/2.4)-.055); g=np.random.default_rng(4).normal(0,1,(H,W,1)); O=np.clip(O+g*grain*(.4+.6*(1-O.mean(2,keepdims=True))),0,1)
    from PIL import Image; Image.fromarray((O*255+.5).astype('uint8')).save(f'/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/new/w/out/{name}.png'); l=np.sort((O@np.array([.2126,.7152,.0722])).ravel())*255; print(name,'p10 %d p50 %d p90 %d p99 %d'%tuple(l[int(len(l)*q)] for q in (.1,.5,.9,.99)),'dark %.0f%% bright %.2f%%'%(100*(l<40).mean(),100*(O.max(2)>225/255).mean()))

def mesh(name,P,Fc,m,Nn=None,at={},parent=None,mm=.001):
    V=np.stack([P[:,0],-P[:,2],P[:,1]],1).astype(np.float32)*mm; me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); k=Fc.shape[1]; me.loops.add(len(Fc)*k); me.loops.foreach_set('vertex_index',Fc.astype(np.int32).ravel()); me.polygons.add(len(Fc)); me.polygons.foreach_set('loop_start',np.arange(0,len(Fc)*k,k,dtype=np.int32)); 
    for a,v in at.items(): q=me.attributes.new(a,'FLOAT','POINT'); q.data.foreach_set('value',v.astype(np.float32))
    me.update(); me.validate(); me.shade_smooth(); me.materials.append(m)
    if Nn is not None: me.normals_split_custom_set_from_vertices(np.stack([Nn[:,0],-Nn[:,2],Nn[:,1]],1).tolist())
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.parent=parent; return o
def lamp(at,look,w,h,p,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.energy=p; l.color=c; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=at; o.visible_camera=False; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(look)-Vector(at)).to_track_quat('-Z','Y'); return o
def ortho(o,scale): o.data.type='ORTHO'; o.data.ortho_scale=scale
