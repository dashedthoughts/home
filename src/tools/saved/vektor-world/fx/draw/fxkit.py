# Effects drawn for the world of light: one FRONT, one framework, even plates, cubes. Metres; x right, y ahead, z up
import numpy as np, math, random
def rot(x=0,y=0,z=0):
    x,y,z=np.radians([x,y,z]); cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z); return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
from show import *
class X: # shader arithmetic written as python
    T=None
    def __init__(s,o): s.o=o
    @staticmethod
    def op(k,*a):
        n=X.T.nodes.new('ShaderNodeMath'); n.operation=k
        for i,v in enumerate(a):
            if isinstance(v,X): X.T.links.new(v.o,n.inputs[i])
            else: n.inputs[i].default_value=v
        return X(n.outputs[0])
    __add__=lambda a,b:X.op('ADD',a,b); __radd__=__add__; __sub__=lambda a,b:X.op('SUBTRACT',a,b); __rsub__=lambda a,b:X.op('SUBTRACT',b,a); __mul__=lambda a,b:X.op('MULTIPLY',a,b); __rmul__=__mul__; __truediv__=lambda a,b:X.op('DIVIDE',a,b)
    abs=lambda a:X.op('ABSOLUTE',a); fract=lambda a:X.op('FRACT',a); floor=lambda a:X.op('FLOOR',a); sin=lambda a:X.op('SINE',a); exp=lambda a:X.op('EXPONENT',a); sqrt=lambda a:X.op('SQRT',a)
    lt=lambda a,b:X.op('LESS_THAN',a,b); gt=lambda a,b:X.op('GREATER_THAN',a,b); min=lambda a,b:X.op('MINIMUM',a,b); max=lambda a,b:X.op('MAXIMUM',a,b)
    clamp=lambda a:X.op('MINIMUM',X.op('MAXIMUM',a,0),1); atan2=lambda a,b:X.op('ARCTAN2',a,b)
    mix=lambda t,a,b:a*(1-t)+b*t
st_spokes=26
WHEEL=[(-.900,.358),(.923,.379)]  # wheel middles (y,z)
def cells(kind,pitch=None):
    """object place -> (u,v) in cells. wheel: spokes and hoops; body: ribs across, stringers round the spine"""
    N=X.T.nodes; g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); X.T.links.new(g.outputs['Position'],sp.inputs[0]); x,y,z=[X(sp.outputs[i]) for i in range(3)]
    if kind=='wheelR' or kind=='wheelF':
        cy,cz=WHEEL[kind=='wheelF']; a=(y-cy).atan2(z-cz); r=((y-cy)*(y-cy)+(z-cz)*(z-cz)).sqrt(); return x,y,z,a*(st_spokes/(2*math.pi))+40.,(r+x.abs()*.7)/.0665+.13
    if kind=='tri': # three flat directions, one tile size: for surfaces seen from behind as well
        nn=N.new('ShaderNodeSeparateXYZ'); X.T.links.new(g.outputs['Normal'],nn.inputs[0]); a,b,c=[X(nn.outputs[i]).abs() for i in range(3)]; p=pitch[0]
        ny=b.gt(a.max(c)); nz=c.gt(a.max(b)); return x,y,z,ny.mix(y,x)/p+60.37,nz.mix(z,ny.mix(z*1,z)*(1-nz)+x*nz)/p+60.21
    p,q=pitch; a=x.atan2(z-.42); return x,y,z,y/p+60.,a*(q/(2*math.pi))+40.
def patch(m,kind,st):
    """st: front(y half length or None), lit, close, seams ... all numbers. Works on any finished material"""
    m=m.copy(); X.T=m.node_tree; N,K=m.node_tree.nodes,m.node_tree.links; out=next(n for n in N if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket; B=next(n for n in N if n.type=='BSDF_PRINCIPLED'); light=B.inputs['Emission Strength'].default_value>1
    x,y,z,u,v=cells('tri' if st.get('tri') and kind=='body' else kind,st.get('pitch',(.062,20)))
    if st.get('brick'): u=u+(v.floor()*.5).fract()
    iu,iv=u.floor(),v.floor(); fu,fv=u.fract(),v.fract(); h=((iu*12.9898+iv*78.233).sin()*437.58).fract()
    du=X.op('MINIMUM',fu,1-fu); dv=X.op('MINIMUM',fv,1-fv); bf=N.new('ShaderNodeNewGeometry'); strut=du.lt(st.get('su',.07)).max(dv.lt(st.get('sv',.05)))*(1-X(bf.outputs['Backfacing'])*st.get('cull',0)) # the framework
    D,back=st['dist'](x,y,z+0) if not st.get('jag') else (st['dist'](x,y,z)[0]+(h-.5)*st['jag'],0); E=None # metres still to go: D<0 is behind the front
    done=D.lt(0)
    if light: # lines: only behind the front, hottest at it
        s=B.inputs['Emission Strength'].default_value; hot=((D*D)*(-1/(.09**2))).exp()*st.get('linehot',2.0)+1; X.T.links.new((done*hot*s*st.get('linegain',1.)).o,B.inputs['Emission Strength'])
        mask=done.max(strut*st.get('ahead',1)) if not st.get('linesolid') else done
    else:
        c=st['close'](x,y,z,h) # 0 open framework .. 1 plate shut
        plate=X.op('MULTIPLY',(.5-du).lt(c*.5),(.5-dv).lt(c*.5)); mask=strut.max(plate)
        if not st.get('closeany'): mask=X.op('MAXIMUM',strut*st.get('ahead',1),plate*done)
        rim=((X.op('MAXIMUM',(.5-du)-c*.5,(.5-dv)-c*.5)).abs()).lt(.035)*c.lt(.97)*c.gt(.03)*st.get('rim',0) # lit edge of a plate that still grows
        E=rim*done if not st.get('closeany') else rim
        if st.get('tilt'): # each plate sits a hair crooked: it mirrors something else than its neighbour
            nn=N.new('ShaderNodeNewGeometry'); cb=N.new('ShaderNodeCombineXYZ'); [K.new(((h*(k*7.31)).fract()*2-1).o,cb.inputs[k-1]) for k in(1,2,3)]; sc=N.new('ShaderNodeVectorMath'); sc.operation='SCALE'; K.new(cb.outputs[0],sc.inputs[0]); K.new(X.op('MULTIPLY',st['tilt'](x,y,z),1).o,sc.inputs['Scale']); av=N.new('ShaderNodeVectorMath'); av.operation='ADD'; K.new(sc.outputs[0],av.inputs[0]); K.new(nn.outputs['Normal'],av.inputs[1]); nz=N.new('ShaderNodeVectorMath'); nz.operation='NORMALIZE'; K.new(av.outputs[0],nz.inputs[0]); K.new(nz.outputs[0],B.inputs['Normal']); K.new(nz.outputs[0],B.inputs['Coat Normal'])
        if st.get('seam'):
            sw=st.get('seamw',(.03,.03)); g_=st['gap'](x,y,z) if st.get('gap') else None; s1=(du-g_*sw[0]).lt(0).max((dv-g_*sw[1]).lt(0)) if g_ else du.lt(sw[0]).max(dv.lt(sw[1])); E=E+s1*st['seam'](x,y,z,h)
    fr=((D/st.get('fw',.006))*(D/st.get('fw',.006))*-1).exp()*st.get('hot',0) # the contact line itself
    soft=((D/.05)*(D/.05)*-1).exp()*st.get('hot',0)*.012
    E=fr+soft if E is None else E+fr+soft
    em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(*st.get('hotcol',(.80,.95,1)),1); K.new(E.o,em.inputs[1])
    if st.get('seamcol'): mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; K.new(((E-.6)*.35).clamp().o,mc.inputs[0]); mc.inputs[6].default_value=(*st['seamcol'],1); mc.inputs[7].default_value=(*st.get('hotcol',(.88,.97,1)),1); K.new(mc.outputs[2],em.inputs[0])
    ad=N.new('ShaderNodeAddShader'); K.new(src,ad.inputs[0]); K.new(em.outputs[0],ad.inputs[1])
    tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); mask=mask.max(D.abs().lt(st.get('fw',.006)*1.2)*(1 if st.get('hot') else 0)); K.new(mask.o,mx.inputs[0]); K.new(tr.outputs[0],mx.inputs[1]); K.new(ad.outputs[0],mx.inputs[2]); K.new(mx.outputs[0],out.inputs[0]); return m
def dress(root,st,kinds=None):
    done={}
    for o in [root]+list(root.children_recursive):
        if o.type!='MESH': continue
        b=o.bound_box; y0,y1=min(c[1] for c in b),max(c[1] for c in b)
        k='body'
        if o.name.startswith('part') and y1-y0<.85: k='wheelF' if y0>0 else 'wheelR'
        me=o.data
        for i,m in enumerate(list(me.materials)):
            if (m.name,k) not in done: done[m.name,k]=patch(m,k,st)
            me.materials[i]=done[m.name,k]
def linefade(name,y0,y1,x,r,c,p,tip=None,tail=.9,z=.006):
    """a line of light on the glass from y0 to y1. White where it is being drawn, cooler behind"""
    n=80; V=[];F=[]; a=np.linspace(y0,y1,n)
    for q in a:
        for t in range(8): V.append((x+r*math.cos(t*math.pi/4),q,z+r*math.sin(t*math.pi/4)))
    F=[(i*8+j,i*8+(j+1)%8,i*8+8+(j+1)%8,i*8+8+j) for i in range(n-1) for j in range(8)]
    m=bpy.data.materials.new(name); m.use_nodes=True; X.T=m.node_tree; N,K=m.node_tree.nodes,m.node_tree.links; B=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); K.new(g.outputs['Position'],s.inputs[0]); y=X(s.outputs[1])
    if tip is None: B.inputs['Emission Strength'].default_value=p; B.inputs['Emission Color'].default_value=(*c,1)
    else:
        w=((y-tip)/tail).exp(); w=X.op('MINIMUM',w,1); K.new((w*w*p*2.2+p*.45).o,B.inputs['Emission Strength']); mi=N.new('ShaderNodeMix'); mi.data_type='RGBA'; K.new(w.o,mi.inputs[0]); mi.inputs[6].default_value=(*c,1); mi.inputs[7].default_value=(1,1,1,1); K.new(mi.outputs[2],B.inputs['Emission Color'])
    return obj(name,V,F,m)
def streaks(name,P,Q,r,m):
    """tapering strokes from tail P to head Q"""
    V=[];F=[]
    for a,b,w in zip(P,Q,r):
        a,b=Vector(a),Vector(b); d=(b-a).normalized(); u=d.cross(Vector((.31,.2,.93))).normalized(); v=d.cross(u); n=len(V)
        for p,k in ((a,.15),(b,1)): V+= [tuple(p+(u*math.cos(t*math.pi/2)+v*math.sin(t*math.pi/2))*w*k) for t in range(4)]
        V.append(tuple(b+d*w*1.5)); F+=[(n+i,n+(i+1)%4,n+4+(i+1)%4,n+4+i) for i in range(4)]+[(n+4+i,n+4+(i+1)%4,n+8) for i in range(4)]
    return obj(name,V,F,m)
def sheet(name,y,x0,x1,h,c,foot=1.6,body=.16,edge=2.2,ew=.004):
    """an upright sheet of light, square to the machine: hot foot on the glass, crisp sides, runs out upwards"""
    m=bpy.data.materials.new(name); m.use_nodes=True; X.T=m.node_tree; N,K=m.node_tree.nodes,m.node_tree.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); K.new(g.outputs['Position'],s.inputs[0]); x,z=X(s.outputs[0]),X(s.outputs[2])
    nx=N.new('ShaderNodeTexNoise'); nx.noise_dimensions='1D'; nx.inputs['Scale'].default_value=16; nx.inputs['Detail'].default_value=3; K.new((x+y*7).o,nx.inputs['W']); ray=(X(nx.outputs[0])-.32).clamp()*2.4; up=(1-z/(h*(.62+ray*.42))).clamp(); up=up*up
    e=((x-x0).abs().lt(ew)).max((x-x1).abs().lt(ew)); s_=up*(ray*body+body*.35)+((z/.035)*-1).exp()*foot+((z/.22)*-1).exp()*foot*.16+e*(1-z/h).clamp()*(1-z/h).clamp()*edge
    em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); K.new(s_.o,em.inputs[1]); tr=N.new('ShaderNodeBsdfTransparent'); ad=N.new('ShaderNodeAddShader'); K.new(em.outputs[0],ad.inputs[0]); K.new(tr.outputs[0],ad.inputs[1]); K.new(ad.outputs[0],out.inputs[0])
    return obj(name,[(x0,y,.001),(x1,y,.001),(x1,y,h),(x0,y,h)],[(0,1,2,3)],m)
def haze(size=(8,12,2.4),at=(0,0,1.2),d=.02,g=.35):
    m=bpy.data.materials.new('haze'); m.use_nodes=True; N,K=m.node_tree.nodes,m.node_tree.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); v=N.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=d; v.inputs['Anisotropy'].default_value=g; K.new(v.outputs[0],o.inputs['Volume']); b=Boxes(); b.add(at[0],at[1],at[2]-size[2]/2,*size); q=b.made('haze',m); return q
def mix2(m,rough,share):
    """the glass: a mirror, and a small rough part that shows where light falls on it"""
    N,K=m.node_tree.nodes,m.node_tree.links; out=next(n for n in N if n.type=='OUTPUT_MATERIAL'); s=out.inputs[0].links[0].from_socket; g=N.new('ShaderNodeBsdfDiffuse'); g.inputs[0].default_value=(share,share*1.05,share*1.1,1); a=N.new('ShaderNodeAddShader'); K.new(s,a.inputs[0]); K.new(g.outputs[0],a.inputs[1]); K.new(a.outputs[0],out.inputs[0])

def wall2(points,colour,h=1.12,rise=5.,first=.95,power=1.,start_hot=0,start_len=.075,name='wall',arc=None):
    """one sheet of light: hairline near the top, clear deep middle, broad hot foot. points from the wheel backwards"""
    warm=lin(colour)[0]>lin(colour)[2]; deep,mid,hot={'RED':((.62,.012,.016),(1,.10,.028),(1,.84,.60)),'ICE':((.010,.13,.21),(.18,.80,1),(.92,.99,1))}.get(colour,(lin(colour),lin(colour),(1,1,1)))
    m=bpy.data.materials.new('w2'+colour); m.use_nodes=True; X.T=m.node_tree; N,K=m.node_tree.nodes,m.node_tree.links; N.clear(); out=N.new('ShaderNodeOutputMaterial')
    at=lambda n:X((lambda a:(setattr(a,'attribute_name',n),a.outputs['Fac'])[1])(N.new('ShaderNodeAttribute'))); u,d,z=at('u'),at('d'),at('zz')
    G=lambda c,w:(((u-c)/w)*((u-c)/w)*-1).exp()
    cv=N.new('ShaderNodeCombineXYZ'); K.new((d*.22).o,cv.inputs[0]); K.new((u*5.5+d*.03).o,cv.inputs[1]); nx=N.new('ShaderNodeTexNoise'); nx.inputs['Scale'].default_value=1; nx.inputs['Detail'].default_value=4; nx.inputs['Roughness'].default_value=.55; K.new(cv.outputs[0],nx.inputs['Vector']); n=(X(nx.outputs[0])-.30)*2.5
    birth=(d*-1/start_len).exp()*start_hot # white where it is born, cooling
    top=G(.055,.010)*5+G(.07,.045)*1.5; foot=G(.845,.026)*4.2+G(.86,.075)*1.9+G(.86,.19)*1.1; upper=((u-.06)*-1/.13).clamp()*0+((u-.05)*-7.).exp()*u.gt(.03)*1.5; low=((u-.45)/.40).clamp(); low=low*low*1.1
    cool=1+(d*-1/2.2).exp()*.5*(1 if start_hot else 0); body=(.27+upper+low)*(.45+.75*n.clamp()); q=(body+top*.55+foot*.75)*cool+birth*3.4
    t1=((q-.2)/1.9).clamp(); t1=t1*t1*(3-2*t1); t2=((q-1.4)/5.).clamp(); t2=t2*t2*(3-2*t2)
    r=N.new('ShaderNodeCombineColor'); [K.new((t2.mix(t1.mix(deep[i],mid[i]),hot[i])).o,r.inputs[i]) for i in range(3)]
    em=N.new('ShaderNodeEmission'); K.new(r.outputs[0],em.inputs[0]); K.new((q*power).o,em.inputs[1]); tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); den=(.40+q*.30).min(.96); den=den*((u/.045).clamp()*.95+.05)
    K.new(den.o,mx.inputs[0]); K.new(tr.outputs[0],mx.inputs[1]); K.new(em.outputs[0],mx.inputs[2]); K.new(mx.outputs[0],out.inputs[0])
    vs=[];fs=[];U=[];Dd=[];Z=[]; k=14; D=0
    for i,p in enumerate(points):
        if i: D+=math.dist(p[:2],points[i-1][:2])
        t=min(1,D/rise); H=first+(h-first)*t*t*(3-2*t); dx=0
        for j in range(k+1):
            w=j/k; zz=.001+H*(1-w); s=arc(zz) if arc else 0; vs.append((p[0],p[1]+(s if i==0 else min(0,s+D)),zz)); U.append(w); Dd.append(max(0,D+s)); Z.append(zz)
    fs=[(i*(k+1)+j,i*(k+1)+j+1,(i+1)*(k+1)+j+1,(i+1)*(k+1)+j) for i in range(len(points)-1) for j in range(k)]
    o=obj(name,vs,fs,m)
    for a,v in (('u',U),('d',Dd),('zz',Z)): o.data.attributes.new(a,'FLOAT','POINT').data.foreach_set('value',v)
    return o
def places(roots,g=.045):
    """one point per small cube of space that the machine really fills"""
    P=[]
    for r in roots:
        for o in [r]+list(r.children_recursive):
            if o.type=='MESH' and len(o.data.vertices):
                a=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); M=np.array(o.matrix_world); P.append(a@M[:3,:3].T+M[:3,3])
                f=np.array([tuple(p.vertices)[:3] for p in o.data.polygons][:60000]); q=P[-1][f]; rng=np.random.default_rng(1)
                for _ in range(6): w=rng.dirichlet((1,1,1),len(f)); P.append((q*w[:,:,None]).sum(1))
    P=np.concatenate(P); K=np.round(P/g).astype(int); _,i=np.unique(K,axis=0,return_index=True); return K[i]*g
def cubes(name,pos,quat,size,heat,c,vel=None,spin=None,shutter=0,edge=.045,power=7,seed=1):
    """black glass with a chamfered lit edge. All in one mesh; the shutter draws the fast ones out"""
    base=[]; e=edge*2; faces=[];kind=[]
    A=np.array([[1,0,0],[0,1,0],[0,0,1]],float)
    for ax in range(3):
        for sg in (1,-1):
            n=A[ax]*sg; u=A[(ax+1)%3]; v=np.cross(n,u); o=len(base); base+=[(n+u*a+v*b)*.5 for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]; k=1-e*1.9; base+=[(n*1.0+u*a*k+v*b*k)*.5 for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
            faces.append((o+4,o+5,o+6,o+7)); kind.append(0)
            for i in range(4): faces.append((o+i,o+(i+1)%4,o+4+(i+1)%4,o+4+i)); kind.append(1)
    base=np.array(base); nb=len(base); Rm=lambda q:np.array([m.to_matrix() for m in q]); R=Rm(quat); V=np.einsum('nij,kj->nki',R,base)*size[:,None,None]+pos[:,None]; F=(np.array(faces)[None]+np.arange(len(pos))[:,None,None]*nb).reshape(-1,4)
    g=mat('cubeglass',(.004,.005,.006),.12,0,coat=1); lv=np.array([.05,.13,.34,1.1,4.,11.])*power/7; ms=[glow('ICE',float(v),min(.9,.08*i*i*.5),'cubeedge%d'%i) for i,v in enumerate(lv)]; cl=np.clip((heat*4.6-.6).round().astype(int),0,5)
    o=obj(name,V.reshape(-1,3).tolist(),F.tolist(),[g]+ms); MI=np.array(kind)[None]*np.where(cl<2,0,1+cl)[:,None]; rg=np.random.default_rng(3); q=np.where((cl<2)&(rg.random(len(cl))<.42))[0]; MI[q,rg.integers(0,6,len(q))*5]=1+rg.choice([2,3,3,4],len(q)); o.data.polygons.foreach_set('material_index',MI.ravel().astype(np.int32)); print('edge classes',np.bincount(cl))
    if vel is not None and shutter:
        from mathutils import Quaternion; o.shape_key_add(name='b'); k=o.shape_key_add(name='later'); q2=[Quaternion(Vector(s),shutter*Vector(s).length)@q if Vector(s).length>1e-6 else q for q,s in zip(quat,spin)]; p2=pos+vel*shutter; V2=np.einsum('nij,kj->nki',Rm(q2),base)*size[:,None,None]+p2[:,None]; k.data.foreach_set('co',V2.astype(np.float32).ravel()); k.value=0; k.keyframe_insert('value',frame=1); k.value=1; k.keyframe_insert('value',frame=2); s=bpy.context.scene; s.render.use_motion_blur=True; s.render.motion_blur_shutter=1; s.render.motion_blur_position='START'; s.frame_set(1)
    return o
def road(goal='RED',lines=.5,tall=1.,tower=1.):
    """dark blocks at both sides, one edge each, two rails, the leader's tower dead ahead"""
    r=random.Random(3); B=Boxes(); E=Boxes()
    for s in(-1,1):
        y=16
        while y<420:
            w,d,h=r.uniform(16,34),r.uniform(18,40),(r.uniform(14,70)+y*.10)*tall; x=s*(15+w/2+r.uniform(0,6)); B.add(x,y+d/2,0,w,d,h); xe=x-s*w/2; t=.07+y*.0007; E.add(xe-s*.05,y,h*.30,t,t,h*.55); E.beam((xe-s*.05,y,h*.85),(xe-s*.05,y+d*.6,h*.85),t); y+=d+r.uniform(4,14)
    B.made('blocks',mat('block',(.006,.008,.010),.35)); E.made('edges',glow('ICE',1.5*lines,.1))
    R=Boxes(); L=Boxes()
    for s in(-1,1):
        L.add(s*9,200,.55,.05,420,.05); R.add(s*9.15,200,0,.25,420,.62)
        for i in range(50): L.add(s*8.95,8+i*8,.80,.12,.12,.12)
    R.made('rail',mat('block',(.006,.008,.010),.35)); L.made('raill',glow('ICE',3.4*lines,.2))
    T=Boxes(); T.add(0,900,0,46*min(1,tower*1.3),46,330*tower); T.made('tower',mat('block',(.006,.008,.010),.35)); T=Boxes(); [T.add(x*min(1,tower*1.3),875,0,3.2*min(1,tower*1.6),2,h*tower) for x,h in((-16,240),(0,330),(16,240))]; T.made('seamT',glow(goal,5))
