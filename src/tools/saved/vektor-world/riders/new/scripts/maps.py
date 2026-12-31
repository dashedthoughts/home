"""the relief of the suit as pictures, so that the game sees the panels too. One unwrapping for man, woman, near, road: three full-width rows, trunk (half, mirrored), leg, arm. u wraps round leg and arm"""
import sys; sys.path.insert(0,'.'); import numpy as np, figure as F, drawing as D
O=F.OLD; ROW=dict(T=(.006,.294),L=(.306,.694),A=(.706,.994)); YT=(.845,1.520); YL=(-.030,.915); TA=(-.32,2.46); FLAT=(.5,.6995)
def chart(V):
    """which row, u, v for skin points as drawn; u in turns, not cut"""
    A=np.abs(V[:,:1])*[1,0,0]+V*[0,1,1]; x,y,z=A.T; W=F.weights(A); arm=W['upper']+W['fore']+W['hand']; D_=np.degrees; T=np.arctan2(x,-(z+.015))/np.pi
    cx,cz=D.legc(y); L=(D_(np.arctan2(-(z-cz),x-cx))%360)/360; s1=(A-O['shoulder'])@D.AU[0]/D.AL[0]; s2=1+(A-O['elbow'])@D.AU[1]/D.AL[1]; t=np.where(s1<1,s1,np.maximum(s2,1)); t=np.where((s1>=1)|(s2>1.0),np.maximum(s2,np.minimum(s1,1)),s1); c,u,ou,fr=D.armframe(t); r=A-c; Am=(D_(np.arctan2((r*fr).sum(1),(r*ou).sum(1)))%360)/360
    f=lambda q,lim,row:ROW[row][0]+(ROW[row][1]-ROW[row][0])*(q-lim[0])/(lim[1]-lim[0]); k=np.where(arm>.5,2,np.where(y<.885,1,0))
    return k,np.stack([T,L,Am],1),np.stack([f(y,YT,'T'),f(y,YL,'L'),f(t,TA,'A')],1),(t,y)
def unwrap(V0,T):
    """V0: the mesh points on the drawn skin. returns the source index of every new point, uv, triangles"""
    k,U,Vv,(t,y)=chart(V0); kt=np.sort(k[T],1)[:,1]; u=U[T,kt[:,None]]; v=Vv[T,kt[:,None]]; w=kt>0; r=u[:,:1]; u=np.where(w[:,None],u-np.round(u-r),u); u=np.where((w&(u.min(1)<0))[:,None],u+1,u)
    flat=((kt==2)&(t[T].max(1)>2.40))|((kt==1)&(y[T].max(1)<.012)); u[flat]=FLAT[0]; v[flat]=FLAT[1]
    key=np.stack([T.ravel(),np.round(u.ravel()*30000).astype(int),np.round(v.ravel()*30000).astype(int)],1); q,first,ix=np.unique(key,axis=0,return_index=True,return_inverse=True); return q[:,0],np.stack([u.ravel()[first],v.ravel()[first]],1),ix.reshape(-1,3)
sm=lambda v,a,b,o0=0,o1=1:o0+(o1-o0)*F.up(0,1,(v-a)/(b-a))
def places(body,w,h):
    """for every texel: the point of the skin, and whether there is one"""
    from scipy.interpolate import LinearNDInterpolator; d=np.load(f'worn-{body}.npz'); V=d['V'].astype(float); V=V[V[:,0]>=-.004]; k,U,Vv,_=chart(V); P=np.full((h,w,3),np.nan); Y,X=np.mgrid[0:h,0:w]; tx=np.stack([(X+.5)/w,(Y+.5)/h],-1); arm=k==2; A=np.abs(V); W=F.weights(A*[1,0,0]+V*[0,1,1]); ar=W['upper']+W['fore']+W['hand']
    for i,(r,m) in enumerate((('T',(ar<.97)&(V[:,1]>.835)),('L',(V[:,1]<.925)&(ar<.5)),('A',ar>.12))):
        rows=np.where((tx[:,0,1]>ROW[r][0]-.006)&(tx[:,0,1]<ROW[r][1]+.006))[0]; u=U[m,i]; v=Vv[m,i]; S=V[m]; asp=h/w
        if i==0: u=np.r_[u,-u[u<.05],2-u[u>.95]]; v=np.r_[v,v[U[m,i]<.05],v[U[m,i]>.95]]; S=np.vstack([S,S[U[m,i]<.05]*[-1,1,1],S[U[m,i]>.95]*[-1,1,1]])
        else: a,b=u<.06,u>.94; u=np.r_[u,u[a]+1,u[b]-1]; v=np.r_[v,v[a],v[b]]; S=np.vstack([S,S[a],S[b]])
        f=LinearNDInterpolator(np.stack([u,v*asp],1),S); P[rows]=f(tx[rows][...,0],tx[rows][...,1]*asp)
    ok=np.isfinite(P[...,0]); from scipy.ndimage import distance_transform_edt as edt; ix=edt(~ok,return_distances=False,return_indices=True); return P[ix[0],ix[1]],ok
def height(R):
    d=lambda k:R[k]; p,z,s,bo=d('pan'),d('zone'),d('seam'),d('boot'); c=.009; hh=c*3**.5; u,v=R['uu'],R['vv']
    def hexd(o): a=np.abs(((u/c+o)%1-.5)*c); b=np.abs(((v/hh+o)%1-.5)*hh); return np.maximum(a,a*.5+b*.866)
    hx=sm(np.minimum(hexd(0),hexd(.5)),c*.36,c*.485); inz=sm(z,-.0035,-.0005,1,0); panel=sm(p,-.0016,.0004,1,0); g=sm(np.abs(p),.0003,.0040,1,0); gz=sm(np.abs(z),.0003,.0022,1,0); gs=sm(s,.0004,.0034,1,0); boot=sm(bo,-.0012,.0012,1,0)
    H=panel*.0040+boot*.0022+hx*inz*.0018-g*.0026-gz*.0022-gs*.0026; global GRAPH; GRAPH=np.maximum(inz,sm(bo,-.001,.001,1,0)); dark=np.maximum(np.maximum(g,gs),gz); rough=.56-.20*panel+.12*inz-.14*boot; return H,dark,rough
if __name__=='__main__':
    from PIL import Image; from scipy.ndimage import gaussian_filter; body=sys.argv[1]; F.who(body); w,h=1024,2048; P,ok=places(body,w,h); R=D.relief(P.reshape(-1,3)); H,dark,rough=height(R); H=gaussian_filter(H.reshape(h,w),.6,mode='nearest'); dark=dark.reshape(h,w); rough=rough.reshape(h,w)
    pu=np.gradient(P,axis=1); pv=np.gradient(P,axis=0); lu=np.linalg.norm(gaussian_filter(pu,(1,1,0)),axis=2).clip(1e-4,.004); lv=np.linalg.norm(gaussian_filter(pv,(1,1,0)),axis=2).clip(1e-4,.004); nx,ny=-np.gradient(H,axis=1)/lu,-np.gradient(H,axis=0)/lv
    k=1/np.sqrt(nx*nx+ny*ny+1); n=np.stack([nx*k,ny*k,k],-1); n[~ok]=(0,0,1); y0,x0=int(FLAT[1]*h),int(FLAT[0]*w); n[y0-8:y0+8,x0-40:x0+40]=(0,0,1); dark[~ok]=0; dark[y0-8:y0+8,x0-40:x0+40]=0; G='../game/'
    Image.fromarray(np.round(n*127.5+127.5).astype(np.uint8)).save(G+f'suit-normal-{body}.png'); Image.fromarray(np.round(np.stack([255*(1-dark*.85),255*rough,np.clip(128+H*20000,0,255)],-1)).astype(np.uint8)).save(G+f'suit-mask-{body}.png'); gr=GRAPH.reshape(h,w).copy(); gr[y0-8:y0+8,x0-40:x0+40]=1; Image.fromarray(np.round(gr*255).astype(np.uint8)).resize((512,1024)).save(G+f'suit-graphite-{body}.png'); print('maps',body,ok.mean().round(3))
    V=np.load(f'worn-{body}.npz'); q=P[::2,::2].reshape(-1,3); from scipy.spatial import cKDTree; j=cKDTree(V['V']).query(q)[1]; nn=V['N'][j].astype(float); sk=D.Skin(V['V'].astype(float),V['N'].astype(float),V['Q'])
    for who in D.WHO:
        W=D.WHO[who]; both=isinstance(W,dict)
        for sd in ((1,-1) if both else (1,)):
            d=D.strokes(sk,W['ALL'] if both else W,Pq=q*[sd,1,1],Nq=nn*[sd,1,1]).reshape(h//2,w//2); Image.fromarray(np.round(np.clip((d+.010)/.060,0,1)*255).astype(np.uint8)).save(G+f'light-{who}{"" if not both else "-right" if sd>0 else "-left"}-{body}.png')
    print('light distance maps done')
