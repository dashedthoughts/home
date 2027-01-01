"""Colours, seams, thread, ribs and gloss of his clothes, and everything packed into one module: maps.py <work folder> <tools/suit/pack.py> <src/game/render/suit/patrol.js>"""
import numpy as np, pickle, sys, io, json, zlib, base64, math
from PIL import Image; from scipy import ndimage as ndi
W=sys.argv[1]+'/'; PACK=sys.argv[2]; OUT=sys.argv[3]; SIZE=2048
src=open(PACK).read(); src=src[src.index('Q = 8000'):src.index('def read(f)')]; import struct; exec(src)
def text(b): c=zlib.compressobj(9,zlib.DEFLATED,-15); d=c.compress(b)+c.flush(); return base64.b64encode(d).decode()
def grey(a,q): b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',quality=q,method=6); return base64.b64encode(b.getvalue()).decode()
D=pickle.load(open(W+'dressed.pkl','rb')); A,C=D['out']['near']; ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1)); line=lambda d,w:np.exp(-(d/w)**2)
# where on him every point of the map lies
pos=np.zeros((SIZE,SIZE,3),np.float32); part=np.full((SIZE,SIZE),-1,np.int8); soft=np.nonzero(A['S']==7)[0]
for t in soft:
    u=A['UV'][t]*SIZE-.5; lo=np.maximum(np.floor(u.min(0)).astype(int)-1,0); hi=np.minimum(np.ceil(u.max(0)).astype(int)+2,SIZE); 
    if (hi<=lo).any(): continue
    x,y=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1])); d=(u[1,1]-u[2,1])*(u[0,0]-u[2,0])+(u[2,0]-u[1,0])*(u[0,1]-u[2,1])
    if abs(d)<1e-9: continue
    a=((u[1,1]-u[2,1])*(x-u[2,0])+(u[2,0]-u[1,0])*(y-u[2,1]))/d; b=((u[2,1]-u[0,1])*(x-u[2,0])+(u[0,0]-u[2,0])*(y-u[2,1]))/d; c=1-a-b; m=(a>-.02)&(b>-.02)&(c>-.02); P=A['P'][A['T'][t]]; q=a[...,None]*P[0]+b[...,None]*P[1]+c[...,None]*P[2]; pos[lo[1]:hi[1],lo[0]:hi[0]][m]=q[m]; part[lo[1]:hi[1],lo[0]:hi[0]][m]=A['part'][t]
on=part>=0; print('used',on.mean())
n=np.load(W+'normal.npy').astype(np.float32); ao=np.load(W+'ao.npy').astype(np.float32); x,y,z=pos[...,0],pos[...,1],pos[...,2]; X=np.abs(x); J,B_,O_=part==0,part==1,part==2; H=part>=3
el=np.array([.262,-.03,1.153]); wr=np.array([.312,.01,.895]); sh=np.array([.182,-.014,1.43]); ax=(wr-el)/np.linalg.norm(wr-el); q=(X-el[0])*ax[0]+(y-el[1])*ax[1]+(z-el[2])*ax[2]; ua=(el-sh)/np.linalg.norm(el-sh); up=(X-sh[0])*ua[0]+(y-sh[1])*ua[1]+(z-sh[2])*ua[2]; arm=J&(X>.2); tor=J&~arm; front=y>-.005
h=np.zeros((SIZE,SIZE),np.float32); dye=np.zeros((SIZE,SIZE,3),np.float32); rough=np.full((SIZE,SIZE),.5,np.float32); col=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],np.float32)/255
def paint(m,c,r=None):
    m=np.clip(m,0,1)[...,None]; dye[:]=dye*(1-m)+col(c)*m
    if r is not None: rough[:]=rough*(1-m[...,0])+r*m[...,0]
def seam(d,where,run,deep=.0011,stitch=True): # two pieces sewn together: a groove, a soft roll beside it, and two rows of thread
    global h; w=where.astype(np.float32); h=h-w*deep*line(d,.0016)+w*deep*.45*(line(np.abs(d)-.0045,.003)); 
    if stitch: t=ss(-.1,.35,np.sin(run*2*np.pi/.0062)); s=w*line(np.abs(d)-.0052,.0009)*t; h=h+s*.0005; paint(s*.30,'#8f96a3')
paint(J,'#2f3747',.36); paint(B_,'#50575f',.68); paint(O_,'#282a31',.27); paint(H,'#2c2e35',.38)
# jacket
yk=1.372+.10*X; paint(tor*ss(-.0008,.0008,z-yk),'#262c3a',.40); seam(z-yk,tor&(X<.172),X); ah=X-(.181-.10*(z-1.36)*(z>1.36)); seam(ah,J&(z>1.27)&(z<1.50),z); pr=X-(.104+.12*(z-1.2)); seam(pr,tor&(z>1.075)&(z<1.318)&front,z); seam(X,tor&~front&(z>1.07)&(z<1.38),z); seam(X-(.085+.16*(z-1.1)),tor&~front&(z>1.07)&(z<1.38),z); hem=z-.928; seam(hem,tor,x,.0008)
ay=np.interp(z,[.895,1.153,1.43],[.01,-.03,-.014]); back=ss(.004,-.012,y-ay); el_=arm*ss(.088,.084,np.abs(q-.0))*ss(-.008,-.011,y-ay); h+=el_*.0016*np.abs(np.sin(np.pi*q/.013))**.6; paint(el_,'#262c3a',.42); seam(np.abs(q)-.088,arm&(y<ay-.006),y); seam((y-ay)+.0085,arm&(np.abs(q)<.088),q)
bd=arm*ss(.0205,.0196,np.abs(up-.150)); paint(bd,'#d2d5da',.36); h+=arm*.0009*ss(.0215,.0195,np.abs(up-.150)); seam(np.abs(up-.150)-.0185,arm,x+y*2,.0002)
# breeches: a stripe down the outside, patches at the knee, ribs over it
cy=np.interp(z,[.085,.505,.945],[-.014,.01,0.]); cx=np.interp(z,[.085,.505,.945],[.106,.10,.092]); out=(X>cx+.02); st=B_*out*ss(.0100,.0092,np.abs(y-cy+.004)); paint(st,'#c2c9d4',.5); h+=st*.0006; seam(np.abs(y-cy+.004)-.0092,B_&out,z,.0005,False); seam(y-cy+.0,B_&(X<cx-.02)&(z<.80),z)
kn=B_&(y>cy+.005); kd=np.maximum(np.abs(z-.535)-.066,np.abs(X-cx)-.046); seam(kd,kn,z+X); paint(kn*ss(.0008,-.0008,kd),'#434951',.58); rb=kn*ss(.030,.027,np.abs(z-.640))*ss(.048,.044,np.abs(X-cx)); h+=rb*.0017*np.abs(np.sin(np.pi*z/.0115))**.6
pk=(z-.90)-(.55*(X-.115)); seam(pk*.8,B_&(y>.01)&(X>.07)&(X<.15),X); seam(X,B_&(y>0)&(z>.80),z,.0008); yb=(z-.885)+.35*(X-.08); seam(yb,B_&(y<-.01),X)
# boots
seam(x-np.sign(x)*.108,O_&(y<-.03)&(z>.05),z); v=(z-.108)-.55*(y-.055); seam(v*.85,O_&(y>-.02)&(z>.03),y+X); seam((y-.150)+1.6*(X-.118)**2*8,O_&(y>.08),X); rb=O_*ss(.030,.027,np.abs(z-.185))*ss(.0,.01,y-.01); h+=rb*.0016*np.abs(np.sin(np.pi*z/.0125))**.6; paint(O_*ss(.05,.04,z)*.5,'#191a1f')
# hands: a pad over the knuckles and the back
k=H&(q>.30)&(q<.345); h+=k*.0008*np.abs(np.sin(np.pi*q/.009))*ss(.30,.305,q)*ss(.345,.34,q)*(y<9)
# the relief of all that, as slopes along the two ways of the map
def slope(f,e):
    a,b=np.roll(f,-1,e),np.roll(f,1,e); pa,pb=np.roll(pos,-1,e),np.roll(pos,1,e); g=np.roll(part,-1,e)==part; k=np.roll(part,1,e)==part; d=np.linalg.norm(pa-pb,axis=-1); ok=g&k&on&(d<.01)&(d>1e-5); return np.where(ok,(a-b)/np.maximum(d,1e-5),0)
h=ndi.gaussian_filter(h,.6); N=n*2-1; calm=(1-.8*B_*np.exp(-(X/.075)**2)*ss(.74,.79,z)*ss(.96,.91,z)*(y>-.02)).astype(np.float32); N[...,:2]*=calm[...,None]; ao=1-(1-ao)*(.35+.65*calm); # cloth lies flat in front
nz=np.maximum(N[...,2],.25); sx=np.clip(N[...,0]/nz,-1.6,1.6)*float(1.25)-slope(h,1); sy=np.clip(N[...,1]/nz,-1.6,1.6)*1.25-slope(h,0)
# ridges are worn lighter, hollows are dark
cv=lambda s:ndi.gaussian_filter(-(np.gradient(ndi.gaussian_filter(sx,s),axis=1)+np.gradient(ndi.gaussian_filter(sy,s),axis=0)),s*.5)*s; c=np.clip(cv(1.5)*.5+cv(5)*.9,-.5,.5)*on; l=1/np.sqrt(1+sx*sx+sy*sy); nx,ny=sx*l,sy*l
rng=np.random.default_rng(7); nz_=ndi.zoom(rng.standard_normal((64,64)),32,order=3); nz_/=np.abs(nz_).max(); shade=np.clip(ndi.gaussian_filter(ao,1.2),0,1)**1.15*np.clip(1+c*1.1,.45,1.3); rough=np.clip(rough+nz_*.07-np.clip(c,0,1)*.25+(1-ao)*.15,.12,.95)
# beyond the edge of a piece goes what is at its edge
i=ndi.distance_transform_edt(~on,return_distances=False,return_indices=True); far=ndi.distance_transform_edt(~on)>14
def ext(a,rest): r=a[i[0],i[1]]; r[far]=rest; return r
nx,ny,shade,rough=ext(nx,0),ext(ny,0),ext(shade,1),ext(rough,.5); dye=ext(dye,col('#2f3747'))
u8=lambda a:np.clip(np.round(a),0,255).astype(np.uint8); half=lambda a:np.asarray(Image.fromarray(a).resize((SIZE//2,SIZE//2),Image.BOX))
def rgb(a,ql): b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',quality=ql,method=6); return base64.b64encode(b.getvalue()).decode()
M=dict(nx=grey(u8(nx*127.5+127.5),50),ny=grey(u8(ny*127.5+127.5),50),shade=grey(half(u8(shade/1.3*255)),55),rough=grey(half(u8(rough*255)),45),dye=rgb(half(u8(dye*255)),72)); print({k:len(v) for k,v in M.items()})
prev=np.stack([u8(nx*127.5+127.5),u8(ny*127.5+127.5),u8(shade/1.3*255)],-1); Image.fromarray(np.concatenate([prev[::2,::2],half(u8(dye*shade[...,None]*255))],1)).save(W+'maps.png')
# the bodies: points that agree in everything are one; the torch comes last
def packed(L):
    P,N_,S,Bn,U,T=[],[],[],[],[],[]; split=[]; k=0; n0=0
    for l in L:
        t=l['T']; v=t.ravel(); p=l['P'][v]; nn=l['N'].reshape(-1,3); uv=l['UV'].reshape(-1,2); s=np.repeat(l['S'],3); a=np.round(l['A'].ravel()*15).astype(int); b=l['B'][v]
        o=np.argsort(-b,1)[:,:2]; w=np.take_along_axis(b,o,1); w=w/w.sum(1,keepdims=True); lo,hi=o.min(1),o.max(1); wh=np.where(o[:,0]>o[:,1],w[:,0],w[:,1]); wi=np.round(wh*64).astype(int); lo=np.where(wi==64,hi,lo); hi=np.where(wi==0,lo,hi)
        # blender's axes to the game's
        p=np.stack([p[:,0],p[:,2],-p[:,1]],1); nn=np.stack([nn[:,0],nn[:,2],-nn[:,1]],1); key=np.c_[np.round(p*Q),octa(nn),s,a,lo,hi,wi,np.round(uv*[4096,8192])].astype(np.int64); _,f,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
        P.append(p[f]);N_.append(nn[f]);S.append((s+16*a)[f]);Bn.append(np.c_[lo,hi,wi][f]);U.append(uv[f]);T.append(inv.reshape(-1,3)+n0); n0+=len(f); split.append(len(t))
    P,N_,S,Bn,U=map(np.concatenate,(P,N_,S,Bn,U)); d=[]; 
    return P,N_,S,Bn,U,T,split
out={}
for q_,(a,c) in D['out'].items():
    P,N_,S,Bn,U,T,split=packed([a,c]); parts=[]
    # both lots in one: the walk over the triangles would mix them, so each goes by itself
    for t in T: parts.append(text(mesh(P,N_,t,S,Bn,U)))
    out[q_]=parts; print(q_,'points',len(P),'triangles',split,[len(x) for x in parts])
c,d=D['grip']; J=json.dumps(dict(body=out,maps=M,grip=[float(round(v,4)) for v in (c[0],c[2],-c[1])],way=[float(d[0]),float(d[2]),float(-d[1])]),separators=(',',':'))
t='// The officer of a highway patrol: our clothes, draped on the body of the riders (README.md) and baked. Made by tools/suit/officer, read by ../officer.js.\nexport default '+J+';\n'; open(OUT,'w').write(t); print('file',len(t),'gzip',len(zlib.compress(t.encode(),9)))
