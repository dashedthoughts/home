# The hit, second drawing. args: moment(1..5) width samples. Metres; x right, y ahead, z up
import sys,time; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/fx/draw')
from fxkit import *
K,W,spp=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]); T0=time.time(); reset(W,round(W*9/16),spp); S=bpy.context.scene; c=S.cycles
c.max_bounces=12; c.transmission_bounces=10; c.glossy_bounces=5; c.transparent_max_bounces=24; c.sample_clamp_indirect=14; c.adaptive_threshold=.02; bpy.context.view_layer.pass_alpha_threshold=0
ICE=mixc(lin('ICE'),(1,1,1),.12); HOT=(.86,.96,1); ICEY=(.76,.9,1); rng=np.random.default_rng(5)
t={1:.040,2:.150,3:.350,4:.700,5:1.3}[K]; V0=6.3
WO=np.array((-.06,1.25,.42)); AN=math.radians(6); DIR=np.array((math.sin(AN),math.cos(AN),0)); CH=np.array((0,.12,.80)); BACK=K==5
sky('#020406','#0a1a22','#12303b',amount=.45); glass(size=900,centre=(0,300),seam=('AXIS',.02,.16),plate=6,wave=.004,rough=(.015,.06)); mix2(bpy.data.materials['floor'],.4,.02); road('RED',.8)
pts=[(WO[0]-.17+math.sin(AN)*q,WO[1]+math.cos(AN)*q) for q in np.arange(-30,60,.5)]; wall2(pts[::-1],'RED',h=1.12,first=1.12,power=.30 if not BACK else .0001)
if BACK: bpy.data.objects.remove(bpy.data.objects['wall'])
man=suit('tuck','ICE',power=2.2); bike=machine('tuck','ICE',(0,0),0,power=4.2,rider=False); bpy.context.view_layer.update()
sn=lambda v:v.sin() if isinstance(v,X) else np.sin(v)
def rag(x,y,z): return sn(x*17+z*11+y*5)*.022+sn(z*23-y*19+1.7)*.016+sn(x*31+y*37+.6)*.010
def root(q): return q.sqrt() if isinstance(q,X) else np.sqrt(q)
def dist(x,y,z,who):
    """metres still to go until the front arrives; below 0: broken"""
    if BACK: return y+.30+rag(x,y,z)*.12
    o,s=(WO,t*V0) if who=='bike' else (CH,(t-.27)*3.0)
    return root((x-o[0])*(x-o[0])+(y-o[1])*(y-o[1])+(z-o[2])*(z-o[2]))-s+rag(x,y,z)
hs=lambda a,b:((a*12.9898+b*78.233).sin()*437.58).fract()
def skin(m,kind,who):
    m=m.copy(); X.T=m.node_tree; N,L=m.node_tree.nodes,m.node_tree.links; out=next(n for n in N if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket; B=next(n for n in N if n.type=='BSDF_PRINCIPLED'); light=B.inputs['Emission Strength'].default_value>1
    g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0]); x,y,z=[X(sp.outputs[i]) for i in range(3)]; D=dist(x,y,z,who)
    if kind[0]=='w': cy,cz=WHEEL[kind=='wF']; r=((y-cy)*(y-cy)+(z-cz)*(z-cz)).sqrt(); inner=r.lt(.255); u=(y-cy).atan2(z-cz)*.36; v=x.atan2(r-.24)*.17
    else: # ribs along him, strings round him
        u=y+z*.35; v=x.atan2(z-(.42 if who=='bike' else .62))*(.30 if who=='bike' else .20)
    p=.090 if who=='bike' else .055
    u=u/p+40; v=v/p+40; u=u+(v*1.3).sin()*.16+(v*.37+1).sin()*.3; v=v+(u*.9).sin()*.13
    iv=v.floor(); u=u+hs(iv,7.)  # rows, each shifted by its own part
    cell=lambda k:((u*k).floor(),(v*k+0).floor(),(u*k).fract(),(v*k).fract())
    def edge(fu,fv,k): return X.op('MINIMUM',X.op('MINIMUM',fu,1-fu),X.op('MINIMUM',fv,1-fv))*(p/k)
    a0=cell(1);h0=hs(a0[0],a0[1]); a1=cell(2);h1=hs(a1[0]+3,a1[1]); a2=cell(4);h2=hs(a2[0],a2[1]+5)
    k1=D.lt((.34+(h0-.5)*.34) if who=='bike' else .07); k2=D.lt((.13+(h1-.5)*.16) if who=='bike' else -.02)*k1; e=edge(a0[2],a0[3],1); e=X.op('MINIMUM',e,edge(a1[2],a1[3],2)+(1-k1)); e=X.op('MINIMUM',e,edge(a2[2],a2[3],4)+(1-k2)); hh=k2.mix(k1.mix(h0,h1),h2)
    Dp=D.max(0); lift=(Dp/-.05).exp(); w=(Dp/-.16).exp()*.0014+lift*.0022+.0006
    reach=(.62 if who=='bike' else .17) if not BACK else .05; fade=(1-(Dp+(h0-.5)*.25*(0 if BACK else 1))/reach).clamp(); fade=fade*fade*(3-2*fade); vary=hs(a0[0]+9,a1[1]); vary=vary*vary*1.35+.05
    s=((e-w)/-.0007).clamp()*0+(1-(e-w)/.0008).clamp(); soft=(e/-.0045).exp()
    pw=((Dp/-.10).exp()*9+(Dp/-.32).exp()*1.5)*fade*vary*(1 if not BACK else .10)*(1 if who=='bike' else .24)
    wash=hh*hh*(Dp/-.06).exp()*(.8 if who=='bike' else .06)*(0 if BACK else 1)
    if kind[0]=='w': pw=pw*(1-inner*.72); wash=wash*(1-inner*.8)
    E=(s+soft*.10)*pw+wash
    if BACK: E=E+((D/.007)*(D/.007)*-1).exp()*46+((D/-.05).min(0)).exp()*0
    if light: L.new((B.inputs['Emission Strength'].default_value*(1+(Dp/-.12).exp()*1.0)*(1-s*k1*.9)).o,B.inputs['Emission Strength'])
    else:
        nn=N.new('ShaderNodeNewGeometry'); cb=N.new('ShaderNodeCombineXYZ'); [L.new(((hh*(q*7.31)).fract()*2-1).o,cb.inputs[q-1]) for q in (1,2,3)]; sc=N.new('ShaderNodeVectorMath'); sc.operation='SCALE'; L.new(cb.outputs[0],sc.inputs[0]); L.new(((Dp/-.28).exp()*(.20 if not BACK else .0)).o,sc.inputs['Scale']); av=N.new('ShaderNodeVectorMath'); av.operation='ADD'; L.new(sc.outputs[0],av.inputs[0]); L.new(nn.outputs['Normal'],av.inputs[1]); nz=N.new('ShaderNodeVectorMath'); nz.operation='NORMALIZE'; L.new(av.outputs[0],nz.inputs[0]); L.new(nz.outputs[0],B.inputs['Normal']); L.new(nz.outputs[0],B.inputs['Coat Normal'])
    em=N.new('ShaderNodeEmission'); mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; L.new(((E-.5)*.28).clamp().o,mc.inputs[0]); mc.inputs[6].default_value=(*ICE,1); mc.inputs[7].default_value=(*HOT,1); L.new(mc.outputs[2],em.inputs[0]); L.new(E.o,em.inputs[1])
    ad=N.new('ShaderNodeAddShader'); L.new(src,ad.inputs[0]); L.new(em.outputs[0],ad.inputs[1])
    here=(D+(hh-.5)*(.07 if not BACK else 0)).gt(0); gap=(e-(lift*lift*.0035 if not BACK else 0)).gt(0) if False else here
    tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); L.new(here.o,mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(ad.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0]); m.cycles.emission_sampling='NONE' if not light else 'AUTO'; return m
# --- the body as points of its own surface
def sample(root_,who):
    P=[];N_=[];G=[];A=[];arcs=[]
    for o in root_.children_recursive:
        if o.type!='MESH' or not len(o.data.polygons): continue
        me=o.data; me.calc_loop_triangles(); v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); M=np.array(o.matrix_world); v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
        f=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',f); f=f.reshape(-1,3); mi=np.empty(len(f),np.int32); me.loop_triangles.foreach_get('material_index',mi); lit=np.array([any(m.name.startswith(q) for q in ('line','head','tail','LICE')) for m in me.materials]); q=v[f]; n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); a=np.linalg.norm(n,axis=1)/2+1e-12; n=n/(2*a[:,None])
        k=int(a.sum()/(.0060**2)); i=rng.choice(len(f),k,p=a/a.sum()); w=rng.dirichlet((1,1,1),k); P.append((q[i]*w[:,:,None]).sum(1)); N_.append(n[i]); G.append(lit[mi[i]]); 
        if lit[mi].any(): arcs.append(q[lit[mi]])
    P=np.concatenate(P);N_=np.concatenate(N_);G=np.concatenate(G); deep=rng.random(len(P))**1.5*.045*(~G); P=P-N_*deep[:,None]
    g=.0165; o=np.argsort(~G,kind='stable'); P,N_,G=P[o],N_[o],G[o]; _,i=np.unique(np.floor(P/g).astype(int),axis=0,return_index=True); return P[i],N_[i],G[i],(np.concatenate(arcs) if arcs else None)
def rotm(ax,an): # n rotation matrices
    ax=ax/(np.linalg.norm(ax,axis=1)[:,None]+1e-9); x,y,z=ax.T; c_,s_=np.cos(an),np.sin(an); q=1-c_; return np.stack([np.stack([c_+x*x*q,x*y*q-z*s_,x*z*q+y*s_],1),np.stack([y*x*q+z*s_,c_+y*y*q,y*z*q-x*s_],1),np.stack([z*x*q-y*s_,z*y*q+x*s_,c_+z*z*q],1)],1)
def fly(P,vel,a,r,rest=.32,steps=70):
    """fall, one bounce, slide. a: seconds since each let go"""
    Q=P.copy(); v=vel.copy(); dt=a/steps; first=np.zeros(len(P),bool)
    for _ in range(steps):
        v[:,2]-=9.81*dt; v[:,:2]*=np.exp(-.7*dt)[:,None]; Q+=v*dt[:,None]; lo=Q[:,2]<r; Q[lo,2]=r[lo]; h=lo&(v[:,2]<0); hard=h&(v[:,2]<-.5)&~first; v[h&~hard,2]=0; v[hard,2]*=-rest; v[hard,:2]*=.62; first|=hard; sl=h&~hard; sp_=np.linalg.norm(v[sl,:2],axis=1)+1e-6; v[sl,:2]*=np.maximum(0,1-4.2*dt[sl]/sp_)[:,None]
    return Q,v,first
def boxes_mesh(name,P,R,size,m,attr,P2=None,R2=None,scale=1.,face=None):
    """cut pieces: eight corners, each a little off, flat facets. size n x 3"""
    b=np.array([(i,j,k) for k in(-.5,.5) for i,j in((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))]); n=len(P); r2=np.random.default_rng(9); C_=b[None]*(1+r2.uniform(-.16,.05,(n,8,3)))*size[:,None]*scale
    F=np.array([(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); V=np.einsum('nij,nkj->nki',R,C_)+P[:,None]; o=obj(name,V.reshape(-1,3).tolist(),(F[None]+np.arange(n)[:,None,None]*8).reshape(-1,4).tolist(),m)
    for a,v in attr.items(): o.data.attributes.new(a,'FLOAT','POINT').data.foreach_set('value',np.repeat(v,8).astype(np.float32))
    if face is not None: o.data.attributes.new('lit','FLOAT','FACE').data.foreach_set('value',face.astype(np.float32).ravel())
    if P2 is not None: blur(o,np.einsum('nij,nkj->nki',R2,C_)+P2[:,None])
    return o
def blur(o,V2):
    o.shape_key_add(name='a'); k=o.shape_key_add(name='b'); k.data.foreach_set('co',V2.astype(np.float32).ravel()); k.value=0; k.keyframe_insert('value',frame=1); k.value=1; k.keyframe_insert('value',frame=2); S.render.use_motion_blur=True; S.render.motion_blur_shutter=1; S.render.motion_blur_position='START'; S.frame_set(1)
SH=1/280
def gmat(name,tint,rough):
    m=bpy.data.materials.new(name); m.use_nodes=True; B=m.node_tree.nodes['Principled BSDF']; B.inputs['Base Color'].default_value=(*tint,1); B.inputs['Transmission Weight'].default_value=1; B.inputs['IOR'].default_value=1.52; B.inputs['Roughness'].default_value=rough; X.T=m.node_tree; N,L=m.node_tree.nodes,m.node_tree.links; at=N.new('ShaderNodeAttribute'); at.attribute_name='lit'; h=X(at.outputs['Fac']); g=N.new('ShaderNodeNewGeometry'); nx=N.new('ShaderNodeTexNoise'); nx.inputs['Scale'].default_value=75; nx.inputs['Detail'].default_value=1; L.new(g.outputs['Position'],nx.inputs['Vector']); q=((X(nx.outputs[0])-.36)*3.4).clamp(); h=h*(q*q*1.9+.10); mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; L.new(((h-.35)*.55).clamp().o,mc.inputs[0]); mc.inputs[6].default_value=(.09,.36,.55,1); mc.inputs[7].default_value=(*HOT,1); L.new(mc.outputs[2],B.inputs['Emission Color']); L.new(h.o,B.inputs['Emission Strength']); m.cycles.emission_sampling='NONE'; return m
def coremat():
    m=bpy.data.materials.new('core'); m.use_nodes=True; X.T=m.node_tree; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); at=N.new('ShaderNodeAttribute'); at.attribute_name='heat'; h=X(at.outputs['Fac']); em=N.new('ShaderNodeEmission'); mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; L.new(((h-.7)*.30).clamp().o,mc.inputs[0]); mc.inputs[6].default_value=(*lin('ICE'),1); mc.inputs[7].default_value=(*HOT,1); L.new(mc.outputs[2],em.inputs[0]); L.new(h.o,em.inputs[1]); o=N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0],o.inputs[0]); m.cycles.emission_sampling='NONE'; return m
CORE=coremat(); CLEAR=gmat('clear',(.80,.92,.95),.02); DARK=gmat('dark',(.22,.27,.30),.03)
def frame_of(n): # a piece lies in its row first
    a=np.stack([-n[:,1],n[:,0],n[:,2]*0],1)+1e-4; a/=np.linalg.norm(a,axis=1)[:,None]; return np.stack([a,np.cross(n,a),n],2)
CAMP=[None]
def pieces(rt,who):
    P,N_,G,arcs=sample(rt,who); d=-dist(P[:,0],P[:,1],P[:,2],who)+rng.normal(0,.012,len(P)); hold=(.040+.035*rng.random(len(P))**2) if who=='bike' else .10+.06*rng.random(len(P))
    vf=V0 if who=='bike' else 3.0; i=d>(-.004 if not BACK else .022)
    if BACK: hold=np.full(len(P),9.); vf=1.
    P,N_,G,d,hold=P[i],N_[i],G[i],d[i],hold[i]; n=len(P)
    if not n: return
    age=d/vf; a=np.maximum(0,age-hold); u=rng.random(n)
    keep=(rng.random(n)<np.where(a>0,np.maximum({2:.10,3:.07,4:.028}.get(K,.1),.62*np.exp(-a/.045)),1))|(G&(rng.random(n)<np.where(a>0,{2:.20,3:.14,4:.05}.get(K,.1),.8))) if not BACK else rng.random(n)<np.where(d<.45,1,np.maximum(.25,1-(d-.45)*1.1))
    P,N_,G,d,hold,age,a,u=[q[keep] for q in (P,N_,G,d,hold,age,a,u)]; n=len(P)
    sz=.0085+.0185*rng.random(n)**1.9; big=rng.random(n)<.02; sz[big]=rng.uniform(.026,.043,big.sum()); fresh=np.exp(-d/.05); slab=rng.random(n)<.38
    size=sz[:,None]*np.where(slab[:,None],np.stack([1+.5*rng.random(n),1+.2*rng.random(n),.30+.2*rng.random(n)],1),rng.uniform(.8,1.1,(n,3)))
    R0=frame_of(N_); ax=rng.normal(0,1,(n,3)); w=rng.uniform(4,26,n)*(1 if who=='bike' else .4)
    if BACK:
        loose=np.clip((d-.50)/.75,0,1); off=np.stack([rng.normal(0,.10,n),rng.normal(-.02,.12,n)+.55*loose*rng.random(n),-rng.random(n)*.0-P[:,2]*rng.random(n)*.75],1)*(loose**1.5)[:,None]; Q=P+N_*(.004*rng.random(n))[:,None]+off+rng.normal(0,.004,(n,3)); R=rotm(ax,.25*rng.normal(0,1,n)+loose*3)@R0; vel=-off*2.2; heat=np.exp(-d/.10)*3.2+.35*np.exp(-d/.5); first=u>9
    else:
        # held: the packed crystal, opening by millimetres. free: forwards along the road
        open_=np.minimum(d,.40)/.40; pack=P+N_*(open_*.020*(rng.random(n)-.2))[:,None]+rng.normal(0,1,(n,3))*(.002+.007*open_)[:,None]
        sp_=(2.0+11*rng.random(n)**1.35)*(1 if who=='bike' else .35); vel=DIR[None]*sp_[:,None]+np.stack([.30+rng.normal(0,.42,n)+rng.exponential(.75,n)*(K==4)+P[:,0]*1.4,rng.normal(0,.2,n),rng.normal(.35,.75,n)],1)*(1 if who=='bike' else .5)
        ease=a/(a+.004); Q,vel,first=fly(pack,vel*1.0,a*ease,np.minimum(size.min(1)*.75,.02)); vel=np.where((a>0)[:,None],vel,0); 
        spd=np.linalg.norm(vel,axis=1); w=w*np.where(first,np.minimum(1,spd/2.),1); R=rotm(ax,w*a+(.9*open_*rng.normal(0,.5,n)))@R0
        still=first&(spd<.4); R[still]=rotm(np.tile((0,0,1.),(still.sum(),1)),rng.uniform(0,6,still.sum())); Q[still,2]=size[still,2]*.5+.001
        heat=np.exp(-age/.075)*4.2*rng.lognormal(-.35,.75,n)*(rng.random(n)<.74)
        if who=='man': heat*=.35
    cl=np.linalg.norm(Q-np.array(CAMP[0]),axis=1)>.55; P,N_,G,d,hold,age,a,u,sz,size,Q,vel,heat,first,R,w,ax=[q[cl] for q in (P,N_,G,d,hold,age,a,u,sz,size,Q,vel,heat,first,R,w,ax)]; n=len(P)
    tenth=rng.random(n)<.10; heat=np.where(tenth,np.maximum(heat,(1.3 if K<4 else 2.4) if who=='bike' else .5),heat); heat=np.where(G,np.maximum(heat,4.0*np.exp(-age/1.2) if not BACK else 3.0),heat)
    R2=rotm(ax,np.where(a>0,w,0)*SH)@R; P2=Q+vel*SH; dark=(u<.24) if who=='bike' else (u<.8)
    fw=rng.permuted(np.tile((1,.34,.13,.06,.03,.10),(n,1)),axis=1); near=np.exp(-d/(.30 if not BACK else .42)) if who=='bike' else np.exp(-d/.10)*.4
    near=near*.62+np.exp(-d/.07)*1.5*(who=='bike')*(1 if not BACK else .9); lit=near*rng.lognormal(-.25,.95,n)*(2.0 if not BACK else 1.25)+(a>0)*(rng.random(n)<.14)*np.exp(-a/.35)*1.3; lit=np.where(a>0,lit*np.exp(-a/.05)+lit*.12,lit); lit=np.where(rng.random(n)<.22,.015,np.minimum(lit,5)); lit=lit[:,None]*fw; lit[tenth&(a>.1)]=np.maximum(lit[tenth&(a>.1)],1.5*fw[tenth&(a>.1)]); lit[G]=np.maximum(lit[G],1.9*np.exp(-age[G]/.16)[:,None] if not BACK else 1.2)
    for nm,j,m in (('clear',~dark,CLEAR),('dark',dark,DARK)):
        if j.any(): PC.append(boxes_mesh(f'{who}-{nm}',Q[j],R[j],size[j],m,{},P2[j],R2[j],face=lit[j]))
    j=heat>.06; boxes_mesh(f'{who}-core',Q[j],R[j],size[j],CORE,dict(heat=heat[j]),P2[j],R2[j],scale=np.where(G[j],.86,.50)[:,None,None]); print(who,'pieces',n,'held',int((a<=0).sum()),'hot',int(j.sum()),'light',int(G.sum()))
    if arcs is not None and not BACK and who=='bike': # the lines break into arcs and fly on glowing
        cen=arcs.mean(1); wy=np.where(cen[:,1]>.2,.923,-.90); far_=np.hypot(cen[:,1]-wy,cen[:,2]-.37); ok=(far_>.2)&(far_<.42)&(abs(cen[:,1])>.45); arcs,cen=arcs[ok],cen[ok]; d=-dist(cen[:,0],cen[:,1],cen[:,2],who); arcs,cen,d=arcs[d>.10],cen[d>.10],d[d>.10]
        if len(arcs):
            wy=np.where(cen[:,1]>.2,.923,-.90); key=np.floor((np.arctan2(cen[:,1]-wy,cen[:,2]-.37)+rng.uniform(0,1))/.50).astype(int)+100*(cen[:,1]>.2)+1000*np.round(cen[:,0]/.05).astype(int); A=[];B_=[]
            for kk in np.unique(key):
                j=key==kk; q=arcs[j].reshape(-1,3).copy(); wy_=.923 if q[0,1]>.2 else -.90; ra=np.hypot(q[:,1]-wy_,q[:,2]-.37); rm=ra.mean(); f_=(rm+(ra-rm)*.22)/ra; q[:,1]=wy_+(q[:,1]-wy_)*f_; q[:,2]=.37+(q[:,2]-.37)*f_; xm=q[:,0].mean(); q[:,0]=xm+(q[:,0]-xm)*.5; o_=q.mean(0); a_=max(0,(d[j].mean()-.16)/V0); r=np.random.default_rng(abs(int(kk))+(3 if K<4 else 11))
                if r.random()<(.45 if K<4 else .70): continue
                v=DIR*r.uniform(2.5,9)+np.array((r.normal(.3,.35),0,r.normal(.5,.5))); lo=.03; Q_,v_,_=fly(o_[None],v[None],np.array([a_]),np.array([lo])); ax_=r.normal(0,1,(1,3)); wv=r.uniform(1.5,7); R_=rotm(ax_,np.array([wv*a_]))[0]; Rn=rotm(ax_,np.array([wv*(a_+SH)]))[0]; 
                if np.linalg.norm(Q_[0]-np.array(CAMP[0]))<1.05: continue
                e=(q-o_)@R_.T+Q_[0]; e2=(q-o_)@Rn.T+Q_[0]+v_[0]*SH; dz=max(0,.004-e[:,2].min()); e[:,2]+=dz; e2[:,2]+=dz; A.append(e);B_.append(e2)
            if A: A=np.concatenate(A);B_=np.concatenate(B_); ob=obj('arcs',A.tolist(),[(3*i,3*i+1,3*i+2) for i in range(len(A)//3)],mat('arc',(0,0,0),.4,0,mixc(lin('ICE'),(1,1,1),.18),5.0 if K<4 else 3.2)); blur(ob,B_)
PC=[]
CAM={1:((1.75,2.05,.52),(-.02,.98,.33),54),2:((1.95,1.35,.50),(0,.72,.42),58),3:((2.1,.35,.50),(-.05,-.05,.42),66),4:((1.02,.95,.46),(.66,3.1,.09),58),5:((2.0,-1.30,.52),(0,-.32,.43),58)}[K]
CAMP[0]=CAM[0]
pieces(bike,'bike')
if K>=3: pieces(man,'man')
# dress the surface
for rt,who in ((bike,'bike'),(man,'man')):
    done={}
    if K==4: 
        for o in list(rt.children_recursive): bpy.data.objects.remove(o)
        continue
    for o in rt.children_recursive:
        if o.type!='MESH': continue
        bb=o.bound_box; y0,y1=min(q[1] for q in bb),max(q[1] for q in bb); k=('wF' if y0>0 else 'wR') if who=='bike' and o.name.startswith('part') and y1-y0<.85 else 'b'
        for i,m in enumerate(list(o.data.materials)):
            if (m.name,k) not in done: done[m.name,k]=skin(m,k,who)
            o.data.materials[i]=done[m.name,k]
if K==1:
    m=bpy.data.materials.new('burst'); m.use_nodes=True; X.T=m.node_tree; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); at=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(at.outputs['Object'],sp.inputs[0]); x,y=X(sp.outputs[0]),X(sp.outputs[1]); r_=(x*x+y*y+1e-6).sqrt(); an=y.atan2(x); ry=(an*5+1).sin()*(an*3+.5).sin()*.35+(an*23).sin()*.12+.55; ry=ry.max(.2); E=(r_/-.034).exp()*70+(r_/(ry*-.075)).exp()*5+((x*x/.00012)+(y*y/.030)).__mul__(-1).exp()*22; E=E*(1-r_/.75).clamp()
    em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(1,.97,.93,1); L.new(E.o,em.inputs[1]); tr=N.new('ShaderNodeBsdfTransparent'); a=N.new('ShaderNodeAddShader'); o=N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0],a.inputs[0]); L.new(tr.outputs[0],a.inputs[1]); L.new(a.outputs[0],o.inputs[0]); m.cycles.emission_sampling='NONE'; ob=obj('burst',[(-.75,-.75,0),(.75,-.75,0),(.75,.75,0),(-.75,.75,0)],[(0,1,2,3)],m); ob.location=(WO[0]-.02,WO[1]+.10,WO[2]); ob.rotation_mode='QUATERNION'; ob.rotation_quaternion=(Vector((1.75,2.05,.52))-ob.location).to_track_quat('Z','Y'); lamp((.25,1.75,.45),(0,1.2,.4),.12,.5,40,(1,.96,.92))
    # hard ring of light, only in the seams of the floor
    m=bpy.data.materials.new('ring'); m.use_nodes=True; X.T=m.node_tree; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0]); x,y=X(sp.outputs[0]),X(sp.outputs[1]); q=lambda v,k:(lambda f:X.op('MINIMUM',f,1-f)*k)((v/k+50.3).fract()); e=X.op('MINIMUM',q(x+.1,.125),q(y,.125)); r=((x-WO[0])*(x-WO[0])+(y-WO[1])*(y-WO[1])).sqrt(); f=.68-r; E=e.lt(.0021)*(f.gt(0)*((f/-.05).exp()*20+(f/-.16).exp()*1.2)+.004); em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(*HOT,1); L.new(E.o,em.inputs[1]); tr=N.new('ShaderNodeBsdfTransparent'); a=N.new('ShaderNodeAddShader'); o=N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0],a.inputs[0]); L.new(tr.outputs[0],a.inputs[1]); L.new(a.outputs[0],o.inputs[0]); m.cycles.emission_sampling='NONE'
    obj('ring',[(-4,-4,.0006),(6,-4,.0006),(6,8,.0006),(-4,8,.0006)],[(0,1,2,3)],m)
# light: boxes that only machine and pieces see; hot zone shines on floor and tyre
n0=set(bpy.data.objects); cy={1:.9,2:.8,3:.2,4:2.2,5:-.5}[K]
for at,to,w,h,p,cc in (((1.9,1.5,2.3),(0,0,.4),.5,1.8,46,ICEY),((-1.6,-1.0,2.5),(0,0,.4),.4,2.4,60,ICEY),((.4,2.6,1.5),(0,0,.4),.22,1.6,26,(.9,.97,1)),((1.6,-2.2,.9),(0,0,.3),.22,1.2,22,ICEY),((-.2,.2,3.2),(0,0,0),1.6,.35,30,(.9,.97,1))): lamp((at[0],at[1]+cy,at[2]),(to[0],to[1]+cy,to[2]),w,h,p*(.8 if K<4 else 1.5 if K==4 else .8),cc)
col=bpy.data.collections.new('lit'); [col.objects.link(o) for o in S.objects if o.type=='MESH' and (o.parent or o in PC)]
for o in set(bpy.data.objects)-n0:
    if o.type=='LIGHT': o.light_linking.receiver_collection=col
if K in (2,3): s=t*V0; zy=WO[1]-s+.15; l=lamp((.0,zy,.35),(1.2,zy+.2,0),.5,.5,9 if K==2 else 7,ICEY); l.visible_glossy=l.visible_transmission=False
if K==5: lamp((.45,-.30,.5),(.45,-.3,0),.9,.02,2.5,ICEY)
lens(*CAM,focus=(Vector(CAM[0])-Vector(CAM[1])).length*.95,f=5.6)
print('built',round(time.time()-T0),'s')
nm={1:'1-040',2:'2-150',3:'3-350',4:'4-700',5:'5-1300'}[K]+('' if W>=1280 else '_t')
shoot('h2'+nm,fog=('#071319',120,.9),expo=1.05,bloom=.40,flare=.010)
import shutil; O='/tmp/claude-0/s/358011932596/scratchpad/night/field/fx/'; shutil.move(O+f'draw/out/h2{nm}.png',O+f'hit2/{nm}.png'); os.remove(O+f'draw/out/h2{nm}.npz')
