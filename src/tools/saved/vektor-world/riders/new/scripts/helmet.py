"""three helmets as things to draw: one shell, glass and shell are one form; a hair line where they meet; one thin light. Lines are typed as seen from the side: (ahead, up)"""
import numpy as np, figure as F, look, drawing; from rkit import *
S=dict(
 DROP=dict(glass=[(.30,.056),(.026,.046),(.036,-.028),(.092,-.092),(.30,-.128)],light=[(.026,.040),(.036,-.028),(.090,-.090)],w=(.0009,.0017,.0010),sink=0,rough=.20),
 VISOR=dict(glass=[(.30,.058),(-.030,.050),(-.052,.022),(-.040,-.022),(.30,-.040)],light=[(-.040,-.028),(.30,-.046)],w=(.0016,.0016),sink=.004,rough=.40),
 BLADE=dict(glass=[(.30,.030),(.022,.030),(.046,-.044),(.104,-.108),(.30,-.150)],light=[(-.164,-.010),(-.122,-.040),(-.078,-.068),(-.020,-.099),(.030,-.111)],w=(.0010,.0022,.0024,.0018,.0008),sink=0,rough=.20))
def build(kind,nu=720,nv=560):
    """points, normals, quads, distance to the glass edge (minus = glass), distance to the light (minus = light)"""
    s=S[kind]; P,_=F.helmet(nu,nv,kind); nv,nu=P.shape[:2]; X=P.reshape(-1,3); Q=look.grid(P); C=np.stack([-X[:,2],X[:,1]],1); one=np.array([1.,1.]); g=drawing.poly(C,s['glass'],one); inner=np.arange(len(X))>=(nv-3)*nu; g=np.where(inner,.09,np.minimum(g,.05))
    d=np.full(len(X),9.); lp=np.array(s['light']); w=s['w']
    for i in range(len(lp)-1):
        a,b=lp[i],lp[i+1]; e=b-a; t=np.clip((C-a)@e/(e@e),0,1); d=np.minimum(d,np.linalg.norm(C-a-t[:,None]*e,axis=1)-(w[i]+(w[i+1]-w[i])*t))
    if kind=='BLADE': d=np.where(-X[:,2]>.05,.05,d)
    d=np.where(inner,.05,d)
    def nor(X):
        n=np.zeros_like(X); f=X[Q]; k=np.cross(f[:,2]-f[:,0],f[:,3]-f[:,1]); [np.add.at(n,Q[:,i],k) for i in range(4)]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
    n=nor(X); sg=np.sign((n[nu*50]*X[nu*50]).sum()); Q=Q if sg>0 else Q[:,::-1]; n=n*sg
    if s['sink']: X=X-n*(s['sink']*np.clip(-g/.0030,0,1))[:,None]; n=nor(X); n*=np.sign((n[nu*50]*X[nu*50]).sum())
    return X,n,Q,g,d
CA={}
def put(b,low,root,lc,power,kind='DROP',white=False,size=1.0):
    if kind not in CA: CA[kind]=build(kind)
    X,n,Q,g,L=CA[kind]; trim=np.interp(n[:,1],[-.62,-.40],[1,0]); R,o,t,_=b.B['head']; c=np.array(look.HEAD)+b.p.get('headpos',(0,0,0)); go=lambda Z:((Z*size+c-o-[0,(1-size)*.02,0])@R.T+t)-[0,low,0]
    m=mat(f'helm{kind}{white}',(.0010,.0012,.0015),.055,0,coat=1,spec=.6); N,K=m.node_tree.nodes,m.node_tree.links; B=N['Principled BSDF']; B.inputs['Coat Roughness'].default_value=.03
    if not B.inputs['Normal'].is_linked:
        def M(op,*v):
            x=N.new('ShaderNodeMath'); x.operation=op
            for i,q in enumerate(v): K.new(q,x.inputs[i]) if hasattr(q,'links') else setattr(x.inputs[i],'default_value',q)
            return x.outputs[0]
        def A(k): a=N.new('ShaderNodeAttribute'); a.attribute_name=k; return a.outputs['Fac']
        def SM(v,a,b_,o0,o1): x=N.new('ShaderNodeMapRange'); x.interpolation_type='SMOOTHSTEP'; K.new(v,x.inputs[0]); [setattr(x.inputs[i+1],'default_value',q) for i,q in enumerate((a,b_,o0,o1))]; return x.outputs[0]
        ga,l=A('g'),A('g2'); gr=SM(M('MINIMUM',M('ABSOLUTE',ga),M('ADD',M('ABSOLUTE',l),.0002)),.0003,.0014,0,1); bu=N.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.0012; K.new(gr,bu.inputs['Height']); K.new(bu.outputs[0],B.inputs['Normal']); K.new(bu.outputs[0],B.inputs['Coat Normal'])
        sh=SM(ga,-.0006,.0006,0,1); K.new(M('MULTIPLY',M('SUBTRACT',.6,M('MULTIPLY',sh,.35)),SM(ga,.052,.06,1,0)),B.inputs['Specular IOR Level']); K.new(M('ADD',.03,M('MULTIPLY',sh,.15)),B.inputs['Coat Roughness']); r=S[kind]['rough'] if not white else .22; tr=A('trim'); K.new(M('MAXIMUM',M('ADD',.05,M('MULTIPLY',sh,r-.05)),M('MULTIPLY',tr,.6)),B.inputs['Roughness']);  K.new(M('MULTIPLY',M('MULTIPLY',SM(ga,.052,.06,1,0),M('SUBTRACT',1,tr)),M('SUBTRACT',1,M('MULTIPLY',sh,1. if r>.3 and not white else .45))),B.inputs['Coat Weight'])
        if white: mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; K.new(sh,mx.inputs[0]); mx.inputs[6].default_value=(.001,.0012,.0015,1); mx.inputs[7].default_value=(.78,.80,.82,1); K.new(mx.outputs[2],B.inputs['Base Color'])
    h=mesh('helmet' if not white else 'lidwhite',go(X),Q,m,n@R.T,dict(g=g,g2=L,trim=trim),root,1); p,_,T=drawing.cut(X,n,Q,L); q=mesh('hl',go(p+n[:1]*0+_*.0004),T,mat('Lh'+str(tuple(round(k,3) for k in lc)),(0,0,0),.4,0,lc,power*.9),None,{},root,1); return h
