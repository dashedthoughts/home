"""reads only the finished files (.bin, two bones a point; helmet npz) as the game would, and lays them on the machine"""
import sys; sys.path.insert(0,'.'); from lie import *; import struct
G='../game/'
def read(f):
    b=open(G+f+'.bin','rb').read(); n,t=struct.unpack('<HH',b[:4]); a=4+n*6; P=np.frombuffer(b,'<i2',n*3,4).reshape(-1,3)/16000; N=np.frombuffer(b,'i1',n*3,a).reshape(-1,3)/127; s=np.frombuffer(b,'u1',n*4,a+n*3).reshape(-1,4); T=np.frombuffer(b,'<u2',t*3,a+n*7).reshape(-1,3); W=np.zeros((n,25)); sh=s[:,3]/255; np.add.at(W,(np.arange(n),s[:,1]),1-sh); np.add.at(W,(np.arange(n),s[:,2]),sh); uv=np.frombuffer(b,'<u2',n*2,a+n*7+t*6).reshape(-1,2)/[32768,65535] if len(b)>a+n*7+t*6 else None; return P,N,W,T,uv
def dress(o,T,uv,m,who,body,base):
    """the maps on the cloth: normal, mask (R dark seams, G roughness, B height), distance to the light"""
    l=o.data.uv_layers.new(name='u'); q=np.empty(len(o.data.loops),np.int32); o.data.loops.foreach_get('vertex_index',q); w=uv[q].copy(); w[:,1]=1-w[:,1]; l.data.foreach_set('uv',w.astype(np.float32).ravel()); N,K=m.node_tree.nodes,m.node_tree.links; B=N['Principled BSDF']
    if B.inputs['Normal'].is_linked: return
    def im(f): t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath(G+f)); t.image.colorspace_settings.name='Non-Color'; return t
    b=N.new('ShaderNodeBump'); b.inputs['Distance'].default_value=.0128; mk=im(f'suit-mask-{body}.png'); sp=N.new('ShaderNodeSeparateColor'); K.new(mk.outputs[0],sp.inputs[0]); K.new(sp.outputs[2],b.inputs['Height']); K.new(b.outputs[0],B.inputs['Normal']); K.new(sp.outputs[1],B.inputs['Roughness'])
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; K.new(sp.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(.0008,.001,.0012,1); mx.inputs[7].default_value=(.0060,.0105,.0175,1); K.new(mx.outputs[2],B.inputs['Base Color'])
    if who!='ROSE': d=im(f'light-{who}-{body}.png'); c=N.new('ShaderNodeMapRange'); c.interpolation_type='SMOOTHERSTEP'; K.new(d.outputs[0],c.inputs[0]); c.inputs[1].default_value=.17; c.inputs[2].default_value=.62; c.inputs[3].default_value=1; c.inputs[4].default_value=0; p=N.new('ShaderNodeMath'); p.operation='POWER'; K.new(c.outputs[0],p.inputs[0]); p.inputs[1].default_value=2.5; u=N.new('ShaderNodeMath'); u.operation='MULTIPLY'; K.new(p.outputs[0],u.inputs[0]); u.inputs[1].default_value=.05; B.inputs['Emission Color'].default_value=(*base,1); K.new(u.outputs[0],B.inputs['Emission Strength'])
def man(who,body,lod,lid,pose='tuck',at=(0,0),power=None):
    power=power or (4.6 if who=='ICE' else 1.2)
    M=moves(pose,(0,.018,-.020)) if pose!='rest' else np.tile(np.eye(4),(25,1,1)); r=bpy.data.objects.new('man',None); bpy.context.collection.objects.link(r); r.location=(*at,0); base=lin(who); lc=mixc(base,(1,1,1),.20 if who=='ICE' else .02); n=0
    for f,m in ((f'body-{body}-{lod}',mat('gs',(.0060,.0105,.0175),.40,0,spec=.4)),(f'light-{who}-{body}-{lod}',mat('Lt'+who,(0,0,0),.4,0,lc,power))):
        P,N,W,T,uv=read(f); p,k=rig.bend(P,W,M,N); o=mesh(f[:4],p,T,m,k,{},r,1); uv is not None and dress(o,T,uv,m,who,body,base); n+=len(T)
    d=np.load(G+f'helmet-{lid}-{lod}.npz'); c=np.array([0,1.6377,-.060]); s=.94 if body=='female' else 1; p=(d['P']*s+c)@M[4,:3,:3].T+M[4,:3,3]; k=d['N']@M[4,:3,:3].T; n+=len(d['T'])
    for sl,m in ((0,mat('h0',(.001,.0012,.0015),.2,coat=.4)),(1,mat('h1',(.001,.0012,.0015),.05,coat=1)),(2,mat('h2',(.003,.003,.003),.6)),(3,mat('Lt'+who,(0,0,0),.4,0,lc,power))):
        t=d['T'][d['slot'][d['T'][:,0]]==sl].astype(int); u,x=np.unique(t,return_inverse=True); mesh('helmet' if sl<3 else 'hl',p[u],x.reshape(-1,3),m,k[u],{},r,1)
    print(who,body,lod,lid,n,'triangles'); return r
if __name__=='__main__':
    v,q,spp,lod,who,body,lid=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),*sys.argv[4:8]; S={'near':(1500,1000),'rear':(1500,1100),'rest':(1200,1100)}[v]; reset(int(S[0]*q),int(S[1]*q),spp); I=shot.ICEY
    sky('#020406','#0a2029','#123440',amount=.55); glass(centre=(1.5,1.5),size=90,seam=('ICE',.012,.35),plate=3,wave=.003,rough=(.015,.06)); K=dict(fog=None,expo=1.0,flare=.03,bloom=.40,grain=.006)
    for dx,dy,p in ((2.4,1.7,60),(2.4,-1.9,60),(-2.4,1.7,60),(-2.4,-1.9,60)): lamp((dx,dy,2.0),(0,0,.8),.26,2.2,p*.42,I)
    lamp((0,.1,3.1),(0,0,.8),2.4,.30,12,(.85,.95,1))
    if v=='rest':
        for x,t in ((-.55,180-15),(.55,-20)): r=man(who,body,lod,lid,'rest',(x,0)); r.rotation_euler=(0,0,math.radians(t))
        lens((0,-6,1.0),(0,0,.90),21)
    else:
        man(who,body,lod,lid); machine('tuck',who,(0,0),0,power=6.0,rider=False)
        if v=='near': lamp((3.6,2.4,2.4),(0,.3,.8),.3,1.8,12,I); lens((3.4,.1,.75),(0,-.02,.74),21)
        else: lamp((0,-3.4,2.3),(0,0,.8),1.4,.22,16,I); lens((1.62,-2.15,1.35),(-.02,.14,.66),36)
    shot.strips(0,.4); shot.link(); shoot(f'g{v}{lod}'+('' if q>=1 else '_t'),**K)
