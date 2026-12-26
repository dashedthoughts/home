# RIN: from the owner's pictures to bending layers. Each part is cut from one picture, given a front and a back sheet that meet at its outline (a shallow relief), and
# moved into the resting body of the game (skel.js REST) bone by bone. Writes media/kumite/rin.pic, rin-p*.webp
import sys,json,struct,zlib,os; sys.path.insert(0,os.environ.get('CVLIB','/tmp/claude-0/s/358011932596/scratchpad/rin/join/pylib'))
import numpy as np, cv2
from PIL import Image
from scipy import sparse
from scipy.sparse.linalg import spsolve
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as EDT, map_coordinates
PL='/tmp/claude-0/s/358011932596/scratchpad/rin/plates/'; OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/s/358011932596/scratchpad/rin/w-join/media/kumite/'
D2=np.pi/180
_c={}
CH=dict(face_threeq=(478,602,11.),face_front=(478,602,11.)) # her chin sits a little higher than in the portraits, as on the standing picture: from the nose down the face is drawn together, below the chin the neck makes up for it
def chinY(n,y,back=False):
    if n not in CH: return y
    a,c,d=CH[n]; o=np.arange(0,1100.); t=np.clip((o-a)/(c-a),0,1); e=np.clip((760-o)/(760-c),0,1); q=o-d*(t*t*(3-2*t))*(e*e*(3-2*e)); return np.interp(y,q,o) if back else np.interp(y,o,q)
def chin(n,a):
    if n not in CH: return a
    h,w=a.shape[:2]; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),chinY(n,np.arange(h),True).astype(np.float32)); return cv2.remap(a.astype(np.float32),X,Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def plate(n,mix=.55):
    if n not in _c:
        a=np.asarray(Image.open(PL+n+'.png').convert('RGBA')).astype(np.float32); f=np.asarray(Image.open(PL+n+'_flat.png').convert('RGBA')).astype(np.float32); a[...,:3]=a[...,:3]*(1-mix)+f[...,:3]*mix; _c[n]=chin(n,a)
    return _c[n].copy()
def mask(p,*ks):
    m=0
    for k in ks:
        f=f'{PL}masks/{p}/{k}.png'
        if os.path.exists(f): m=m+chin(p,np.asarray(Image.open(f).convert('L')).astype(np.float32)/255)
    return np.clip(m,0,1)
def poly(shape,pts,soft=.8):
    m=np.zeros(shape,np.uint8); cv2.fillPoly(m,[np.round(np.array(pts)*16).astype(np.int32)],255,lineType=cv2.LINE_AA,shift=4); m=m.astype(np.float32)/255; return G(m,soft) if soft else m
sm=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
# ---- the skeleton at rest (skel.js REST for rin)
B=dict(torso=48,neck=5.2,head=12,sw=18.4,hipw=9.4,uarm=29.5,farm=25.5,thigh=45,shin=43,foot=19.5,ankle=8.2)
yP=B['thigh']+B['shin']+B['ankle']+3; R={'P':(0,yP,0),'W':(0,yP+19.2,0),'N':(0,yP+48,0),'H':(0,yP+48+B['neck']+B['head']*.78,2.2)}
for k,s in(('R',-1),('L',1)):
    d=np.array([s*np.sin(40*D2),-np.cos(40*D2),0]); S=np.array([s*B['sw'],R['N'][1]-5.5,0]); R['S'+k]=S; R['E'+k]=S+d*B['uarm']; R['H'+k]=R['E'+k]+d*B['farm']; R['Q'+k]=(s*B['hipw'],yP-3,0); R['K'+k]=(s*B['hipw'],yP-3-45,0); R['A'+k]=(s*B['hipw'],B['ankle'],0); R['F'+k]=(s*B['hipw'],2.2,B['foot']*.72)
R={k:np.array(v,float) for k,v in R.items()}
BN={'P':0,'B':1,'C':2,'N':3,'H':4}
for i,k in enumerate('RL'):
    for j,n in enumerate(['sh','ua','el','fa','tw','ha','hi','th','kn','sn','ft','to']): BN[n+k]=5+i*12+j
nz=lambda v:v/np.linalg.norm(v)
def frame(A,Bp,front):
    y=nz(A-Bp); z=nz(front-y*front.dot(y)); return np.stack([np.cross(y,z),y,z],1)
def bonemap(A,Bp,fp,Ar,Br,fr,ppu,w=1.,stretch=True,off=(0,0,0)):
    """plate points (x right, y down, z to the viewer, all in plate points) to the resting body"""
    c=lambda p:np.array([p[0],-p[1],p[2]],float)/ppu
    A,Bp=c(A),c(Bp); Fp,Fr=frame(A,Bp,np.array(fp,float)),frame(Ar,Br,np.array(fr,float)); l=np.linalg.norm(Ar-Br)/np.linalg.norm(A-Bp) if stretch else 1
    M=Fr@np.diag([w,l,w])@Fp.T; t=Ar-M@A+Fr@np.array(off,float); return M,t,Fr@Fp.T
yaw=lambda a:np.array([np.sin(a*D2),0,np.cos(a*D2)])
def inflate(m,ds=4):
    """a soft pillow over an outline: a long tube comes out round"""
    h,w=m.shape; s=cv2.resize(m,(max(8,w//ds),max(8,h//ds)),interpolation=cv2.INTER_AREA)>.5; s[0]=s[-1]=0; s[:,0]=s[:,-1]=0; idx=-np.ones(s.shape,int); n=s.sum(); idx[s]=np.arange(n); ys,xs=np.where(s); r=[np.arange(n)];c=[np.arange(n)];v=[np.full(n,4.)]
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        j=idx[ys+dy,xs+dx]; q=j>=0; r.append(np.arange(n)[q]);c.append(j[q]);v.append(np.full(q.sum(),-1.))
    u=spsolve(sparse.csr_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(c))),(n,n)).tocsc(),np.ones(n)); H=np.zeros(s.shape,np.float32); H[s]=u; H=cv2.resize(H,(w,h),interpolation=cv2.INTER_CUBIC); return np.sqrt(np.clip(H,0,None)*2)*ds
def rbf(pts,h,w,smooth=0.,ds=8):
    from scipy.interpolate import RBFInterpolator
    p=np.array(pts,float); f=RBFInterpolator(p[:,:2],p[:,2],kernel='thin_plate_spline',smoothing=smooth); gy,gx=np.mgrid[0:h:ds,0:w:ds]; z=f(np.stack([gx.ravel(),gy.ravel()],1)).reshape(gx.shape).astype(np.float32); X,Y=np.meshgrid(np.arange(w)/ds,np.arange(h)/ds); return cv2.remap(z,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def warp(img,Mt,w,h): return cv2.warpAffine(img,Mt,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def affine(src,dst):
    s=np.array(src,float); A=np.c_[s,np.ones(len(s))]; return np.linalg.lstsq(A,np.array(dst,float),rcond=None)[0].T
def inpaint(img,m,r=5): o=cv2.inpaint(np.clip(img[...,:3],0,255).astype(np.uint8),(m>.02).astype(np.uint8)*255,r,cv2.INPAINT_TELEA).astype(np.float32); q=img.copy(); q[...,:3]=np.where((m>.02)[...,None],o,img[...,:3]); return q
def bleed(img,m,n=10):
    """colour carried past the outline, so that no rim of another colour shows"""
    d,(iy,ix)=EDT(m<.9,return_indices=True); q=img.copy(); far=(d>0); src=img[iy,ix][...,:3]; q[...,:3]=np.where(far[...,None],src,img[...,:3]); b=cv2.GaussianBlur(q[...,:3],(0,0),1.2); q[...,:3]=np.where((d>2)[...,None],b,q[...,:3]); return q
LAB=lambda c:cv2.cvtColor(np.clip(c,0,255).astype(np.float32)/255,cv2.COLOR_RGB2LAB); RGB=lambda l:np.clip(cv2.cvtColor(l.astype(np.float32),cv2.COLOR_LAB2RGB),0,1)*255
def tone(img,m,ref,mr,k=1.,kl=1.):
    a=LAB(img[...,:3]);b=LAB(ref[...,:3]); A=a[m>.9];Bq=b[mr>.9]; a+=(np.median(Bq,0)-np.median(A,0))*np.array([k*kl,k,k])*np.clip(G(m,1.5),0,1)[...,None]; q=img.copy(); q[...,:3]=RGB(a); return q
def backrows(front_mask,img,bmask,rows,flip=True):
    """the back sheet's picture laid row by row into the front sheet's outline, seen through the body"""
    h,w=front_mask.shape; mx=np.zeros((h,w),np.float32); my=np.zeros((h,w),np.float32); ry=np.interp(np.arange(h),[r[0] for r in rows],[r[1] for r in rows]); e=[]
    for M in(front_mask,bmask):
        L=[];Rr=[]
        for y in range(M.shape[0]):
            q=np.where(M[y]>.5)[0]; L.append(q[0] if len(q) else np.nan); Rr.append(q[-1] if len(q) else np.nan)
        L=np.array(L,float);Rr=np.array(Rr,float); g=~np.isnan(L); i=np.arange(len(L)); L=np.interp(i,i[g],L[g]);Rr=np.interp(i,i[g],Rr[g]); e+=[G(L,3 if M is front_mask else 7),G(Rr,3 if M is front_mask else 7)]
    for y in range(h):
        a,b=e[0][y],e[1][y]; Y=np.clip(ry[y],0,bmask.shape[0]-1); a2=np.interp(Y,np.arange(len(e[2])),e[2])+1.5; b2=np.interp(Y,np.arange(len(e[3])),e[3])-1.5; u=np.clip((np.arange(w)-a)/max(b-a,1),0,1); mx[y]=b2+(a2-b2)*u if flip else a2+(b2-a2)*u; my[y]=Y
    return cv2.remap(img,mx,my,cv2.INTER_CUBIC)
PARTS=[]
def even(m,s=2.2):
    """an outline without small steps: the cut follows the line of the cloth, not the points of the picture"""
    return sm((G((m>.5).astype(np.float32),s)-.5)/.36+.5)
def add(name,img,m,zf,zb,W,T,box,scale,step,back=None,bscale=.6,kind=0,ppu=10.6,bump=1.,ao=None,group=0,share=None,shape=None,fade=None):
    if back is not None and share not in('shoe','headP') and not(share or '').startswith(('fist','open','pouch')):
        # where the two sheets meet they carry the same colour: the back one leans over to the front one's picture toward its edge
        e=EDT(back[1]>.5); q=np.sqrt(np.clip(e/max(e.max(),1),0,1)); k_=sm((q-.18)/.42 if name!='chest' else (q-.04)/.2)[...,None]; fi=bleed(img,np.minimum(m,(back[1]>.5))); b_=back[0].copy(); b_[...,:3]=fi[...,:3]*(1-k_)+b_[...,:3]*k_; back=(b_,back[1])
    PARTS.append(dict(name=name,img=img,m=m,zf=zf,zb=zb,W=W,T=T,box=box,scale=scale,step=step,back=back,bscale=bscale,kind=kind,ppu=ppu,bump=bump,ao=ao,group=group,share=share,fade=fade,shape=(back[1] if shape is None else shape)>.5))
KT=5.98 # points a unit on the sheet figures
KH=10.6 # on the hero
FRO=np.array([0,0,1.])
# ================================================================= the chest
hero=plate('hero',.22); back=plate('back'); tq=plate('threeq',.45); H,Wd=hero.shape[:2]
jh=mask('hero','jacket'); jb=mask('back','jacket'); jt=mask('threeq','jacket')
def tone2(img,mj): return tone(img,mj,hero,jh)
back=tone2(back,jb); tq=tone2(tq,jt)
def calm(img,mj,strong=.8,lift=0):
    """one lamp for every cloth: warm and cold light of the studio is taken out of the jacket's colour, its folds stay"""
    l=LAB(img[...,:3]); q=mj>.6; med=np.median(l[q],0); w=G(mj,1.)*np.maximum(sm((l[...,2]-10)/8),sm((l[...,0]-52)/10)); f=np.clip(l[...,0]/med[0],.05,1.45)**.75; o=l.copy()
    if lift: g=sm((mb_-14-l[...,2])/14)*q if False else 0
    for c in(1,2): o[...,c]=l[...,c]*(1-strong)+med[c]*f*strong
    hi=np.clip(l[...,0]-(med[0]+14),0,None); o[...,0]=l[...,0]-hi*.12; r_=img.copy(); r_[...,:3]=img[...,:3]*(1-w[...,None])+RGB(o)*w[...,None]; return r_
_l=LAB(hero[...,:3]); _g=np.mgrid[0:H,0:Wd]; _k=G(((_l[...,1]>2.5)&(_g[1]<680)&(_g[1]>545)&(_g[0]>395)&(_g[0]<475)&(_l[...,0]<50)&(mask('hero','hair','ponytail','skin')<.3)).astype(np.float32),1.5)[...,None]; _l[...,1:]*=.1; _l[...,0]*=.85; hero[...,:3]=hero[...,:3]*(1-np.clip(_k*1.6,0,1))+RGB(_l)*np.clip(_k*1.6,0,1); hero=calm(hero,jh); back=calm(back,jb); tq=calm(tq,jt,.9)
def grey(img,n):
    """the black cloth keeps only a breath of the studio's red and blue lamps"""
    m_=G(np.clip(mask(n,'trousers','belt','strap'),0,1),.8)[...,None]; l=LAB(img[...,:3]); l[...,1:]*=.38; r_=img.copy(); r_[...,:3]=img[...,:3]*(1-m_)+RGB(l)*m_; return r_
hero,tq,back=grey(hero,'hero'),grey(tq,'threeq'),grey(back,'back')
al=hero[...,3]/255; skin=mask('hero','skin','hair','ponytail','cap')
tor=poly((H,Wd),[(640,340),(690,350),(885,340),(893,470),(925,520),(932,600),(926,680),(912,735),(908,795),(902,850),(880,895),(860,915),(590,915),(576,880),(572,840),(552,790),(546,740),(536,660),(530,580),(528,510),(540,460),(565,425),(610,395)],1.)
upper=mask('hero','jacket','top','strap'); body=np.clip(upper+mask('hero','belt','glove','fingers','trousers'),0,1)
# the right breast behind her fist comes from the three quarter figure
A=affine([(101,436),(203,442),(133,400),(115,285),(207,290),(100,408),(150,343)],[(577,842),(721,860),(597,785),(583,545),(742,600),(562,790),(628,672)])

def bend(img,src,dst,w,h):
    from scipy.interpolate import RBFInterpolator
    f=RBFInterpolator(np.array(dst,float),np.array(src,float),kernel='thin_plate_spline',smoothing=4.); gy,gx=np.mgrid[0:h:16,0:w:16]; z=f(np.stack([gx.ravel(),gy.ravel()],1)).reshape(gx.shape+(2,)).astype(np.float32); X,Y=np.meshgrid(np.arange(w,dtype=np.float32)/16,np.arange(h,dtype=np.float32)/16); m=cv2.remap(z,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); return cv2.remap(img.astype(np.float32),m[...,0],m[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
t2=warp(tq[...,:3],A,Wd,H); _x,_y=np.meshgrid(np.arange(Wd),np.arange(H)); _w=(np.exp(-((_x-(626-(_y-690)*.29))/26)**4)*sm((_y-600)/40)*sm((770-_y)/20))[...,None]; t2=t2*(1-_w)+_w*bend(tq[...,:3],[(101,436),(203,442),(130,400),(115,285),(207,290),(100,408),(152,345),(207,360)],[(577,842),(721,860),(598,783),(583,545),(742,600),(562,790),(626,689),(735,720)],Wd,H); arm=poly((H,Wd),[(545,585),(620,590),(660,595),(694,630),(694,672),(664,705),(612,722),(560,764),(515,790),(520,600)],0); arm=cv2.dilate(arm,np.ones((5,5))); 
hole=(arm>.02)
low=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
# colour of the patch is led by the cloth round the hole
val=(jh>.95)&~hole&(np.abs(np.mgrid[0:H,0:Wd][1]-650)<130)&(np.mgrid[0:H,0:Wd][0]>520)&(np.mgrid[0:H,0:Wd][0]<830); vf=val.astype(np.float32); diff=(hero[...,:3]-t2)*vf[...,None]; corr=low(diff,26)/(low(vf,26)[...,None]+1e-3)
patch=t2+np.clip(corr,-60,60); k=np.clip(G(hole.astype(np.float32),2.2)*1.0,0,1)[...,None]; k=np.where(hole[...,None],np.maximum(k,sm(EDT(hole)/5)[...,None]),k*0)
chest=hero.copy(); chest[...,:3]=hero[...,:3]*(1-k)+patch*k
tm=np.clip(tor*np.clip(np.maximum(body,arm),0,1)*(1-np.clip(skin*1.0,0,1)),0,1)
# below the hem only the black top; belt and pouches belong to the hips
blk=mask('hero','belt'); chest=inpaint(chest,np.clip(blk*(np.mgrid[0:H,0:Wd][0]>850),0,1)*tor,4)
_x=np.arange(Wd)[None].repeat(H,0); _y=np.arange(H)[:,None].repeat(Wd,1); mir=chest[_y,np.clip(2*598-_x,0,Wd-1)].copy(); sh7=chest[_y,np.clip(_x+112,0,Wd-1)]; lw=np.dstack([low(sh7[...,i],16) for i in range(3)]); ch_=chest[_y,np.clip(np.maximum(_x,604)+14,0,Wd-1)][...,:3]; _q=LAB(ch_); _v=sm((_q[...,2]-14)/12)*sm((_q[...,0]-34)/10)+1e-4; tr=np.dstack([low(ch_[...,i]*_v,22) for i in range(3)])/low(_v,22)[...,None]; mir[...,:3]=np.clip(tr+np.clip(sh7[...,:3]-lw,-11,18)*.8,0,255); kf=(sm((604-_x)/14)*sm((_y-540)/60)*(_y<858))[...,None]; chest[...,:3]=chest[...,:3]*(1-kf)+mir[...,:3]*kf
cq_=LAB(chest[...,:3]); jz=np.clip(np.maximum(jh,hole.astype(np.float32))*tor*((yy_:=np.mgrid[0:H,0:Wd][0])<850),0,1); jy=sm((cq_[...,2]-14)/10)*jz; lw_=G(cq_[...,0]*jy,20)/(G(jy,20)+1e-3); mj1=np.median(cq_[jy>.8][:,0]); cq_[...,0]+=np.clip(mj1*.92-lw_,0,30)*.8*jy; cq_[...,0]=np.where(np.mgrid[0:H,0:Wd][1]<625,np.maximum(cq_[...,0],np.minimum(lw_+np.clip(mj1*.92-lw_,0,30)*.8,mj1)-9),cq_[...,0]); chest[...,:3]=chest[...,:3]*(1-jy[...,None])+RGB(cq_)*jy[...,None]
full=np.clip(tor*np.maximum(body,np.maximum(arm,mask('hero','skin','hair','ponytail')*poly((H,Wd),[(655,365),(690,350),(850,350),(880,420),(880,470),(660,470)],1))),0,1); full=(full>.5).astype(np.float32)
z=inflate(full); hw=EDT(full>.5); zc=z/z.max()*10.9*KH
zc=np.where(np.mgrid[0:H,0:Wd][0]<470,np.minimum(zc,(6.6+(np.mgrid[0:H,0:Wd][0]-370)*.052)*KH),zc)
cl=np.array(chest[...,:3]);
yy,xx=np.mgrid[0:H,0:Wd].astype(np.float32)
psi=33
TC=dict(P=bonemap((752,743,0),(745,946,0),yaw(psi),R['W'],R['P'],FRO,KH),C=bonemap((772,437,0),(752,743,0),yaw(psi),R['N'],R['W'],FRO,KH)); TC['B']=TC['C']; TC['shR']=TC['C'];TC['shL']=TC['C']
def Wt(x,y,z):
    c=sm((900-y)/190); b=np.minimum(c,1-c)*1.4*(c>0); b=np.clip(1-np.abs(c*2-1),0,1)*.8; sR=sm((640-x)/110)*sm((800-y)/330)*.42; sL=sm((x-862)/65)*sm((650-y)/130)*.4; P=(1-c)*(1-b); C=c*(1-b)*(1-sR-sL); return {'P':P,'B':b,'C':C,'shR':sR*c*(1-b),'shL':sL*c*(1-b)}
bm=np.clip(mask('back','jacket','strap')*poly(back.shape[:2],[(178,140),(200,150),(300,150),(318,180),(352,215),(362,260),(350,330),(346,432),(153,432),(146,400),(148,330),(136,260),(146,215),(180,185)],1),0,1)
bc=back.copy(); pt=np.clip(mask('back','ponytail','hair','skin'),0,1); bc=inpaint(bc,cv2.dilate(pt,np.ones((5,5)))*poly(pt.shape,[(170,150),(320,150),(320,270),(170,270)],0),6)
pk=np.clip(G(cv2.dilate(pt,np.ones((9,9))),2),0,1)[...,None]*(np.arange(back.shape[0])[:,None,None]>140); lj=LAB(bc[...,:3]); mj_=np.median(LAB(back[...,:3])[jb>.6],0); lj[...,1:]=mj_[1:]; lj[...,0]=mj_[0]*.92+(G(lj[...,0],3)-G(lj[...,0],12))*.3; _by,_bx=np.mgrid[0:back.shape[0],0:back.shape[1]].astype(np.float32); dn=cv2.remap(LAB(back[...,:3])[...,0].astype(np.float32),_bx-52,272+np.abs(236-_by)*.85,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); lj[...,0]=mj_[0]*.97+(dn-G(dn,14))*.9; bc[...,:3]=bc[...,:3]*(1-pk)+RGB(lj)*pk
bt=backrows(full,bc,bm,[(340,162),(430,205),(850,434),(915,434)])
yb=sm((yy-852)/6)[...,None]; bt[...,:3]=bt[...,:3]*(1-yb)+np.array([24,24,26])*yb
hole2=np.clip(G(((cv2.dilate(full,np.ones((17,17)))>.5)&(cv2.dilate((tm>.5).astype(np.float32),np.ones((5,5)))<.5)&(np.mgrid[0:H,0:Wd][0]<480)).astype(np.float32),.7)*1.6,0,1)
hr_=np.clip(cv2.dilate(np.clip(mask('hero','hair','ponytail'),0,1),np.ones((9,9)))*(xx<668)*(yy<430)*(yy>325),0,1); hq=(cv2.erode(jh,np.ones((3,3)))>.9)&(hr_<.05)&(xx<668)&(xx>600)&(yy>330)&(yy<430); cq=np.median(hero[hq][:,:3],0) if hq.any() else np.array([150,150,60]); hk=G(hr_,1.2)[...,None]; chest[...,:3]=chest[...,:3]*(1-hk)+(cq*.62)*hk
# stray hair and the cut end of the collar go; the back of the collar runs behind the neck
tm=tm*(1-np.clip(cv2.dilate(mask('hero','hair','ponytail'),np.ones((5,5))),0,1)*(yy<415))*(1-((xx>671)&(yy<360)&(xx<800)))*(1-((xx>826)&(yy<386)&(yy<354+(xx-812)*.62)))
wn=sm((xx-668)/26)*sm((826-xx)/26)*sm((408-yy)/34); zcb=zc*.92*(1-wn)+wn*5.4*KH; zcf=zc*(1-wn)-wn*5.2*KH
add('chest',chest,tm,zcf,zcb,Wt,TC,(520,340,945,915),.75,9,back=(bt,full),bscale=.42,ppu=KH)
# ================================================================= hips with belt and pouches
hp=poly((H,Wd),[(596,850),(884,850),(892,900),(903,950),(922,1005),(936,1040),(900,1075),(830,1120),(765,1150),(739,1146),(715,1150),(650,1125),(590,1080),(552,1040),(556,1005),(570,950),(584,900)],1.)
# where a pouch hung the belt simply goes on: its own picture, mirrored at the pouch
hc=hero.copy(); mL=np.where(xx<640,1284-xx,xx); mR=np.where(xx>860,1719-xx,mL); mxx=np.where((yy>845)&(yy<1010),mR,xx).astype(np.float32); hm=cv2.remap(hero[...,:3].astype(np.float32),mxx,np.where((yy>952)&(mxx!=xx),yy+52,yy).astype(np.float32),cv2.INTER_LINEAR); kb=(sm((yy-846)/6)*sm((1014-yy)/22)*np.maximum(sm((641-xx)/np.where(yy>948,34,3)),sm((xx-859)/np.where(yy>948,34,3))))[...,None]; hc[...,:3]=hero[...,:3]*(1-kb)+hm*kb
_pl=(LAB(hc[...,:3])[...,0]>34)&(((xx<600)&(yy>972))|((xx<700)&(yy>1000))); hc=inpaint(hc,cv2.dilate(_pl.astype(np.float32),np.ones((5,5))),4); pm=hp; pf=(pm>.5).astype(np.float32); z=inflate(pf); zp=z/z.max()*11.4*KH
bel=mask('hero','belt')*sm((yy-880)/10)*sm((975-yy)/10); zp=zp+G(bel,5)*.7*KH*np.clip(z/40,0,1)
TP={'P':bonemap((752,743,0),(745,946,0),yaw(38),R['W'],R['P'],FRO,KH)}
for k in 'RL': TP['hi'+k]=TP['th'+k]=TP['P']
def Wp(x,y,z): # the seat goes with the thighs, more the lower it lies: no round edge hangs over a standing leg
    d=sm((y-985)/125); f=sm((y-1040)/90)*.6; s=sm((x-690)/110); r,l=d*(1-s),d*s; return {'P':1-r-l,'hiR':r*(1-f),'hiL':l*(1-f),'thR':r*f,'thL':l*f}
bpl=poly(back.shape[:2],[(152,452),(348,452),(352,520),(376,630),(270,615),(248,600),(226,615),(120,630),(146,520)],1)
pb=bpl; bh=back.copy(); 
ptx=backrows(pf,bh,pb,[(850,458),(1000,535),(1185,628)])
add('hips',hc,pm,zp,zp*.98,Wp,TP,(540,850,950,1195),.72,12,back=(ptx,pf),bscale=.4,ppu=KH)
lp_=LAB(hero[...,:3]); lp_[...,1:]*=.45; hpo=hero.copy(); hpo[...,:3]=RGB(lp_)
def pouch(name,pts,box,cx,at,face,dep,sc=.8):
    """a pouch is a small box of its own: it hangs on the belt, keeps its size and turns with the hips"""
    m=poly((H,Wd),pts,1.)*np.clip(mask('hero','belt'),0,1); mf=(m>.5).astype(np.float32); z=np.minimum(inflate(mf,2),dep*KH*.55)*1.0
    zf=z+dep*KH*.5*sm(z/(8.)); n_=yaw(face); cy=905.; c=np.array([cx,-cy,0])/KH
    M=np.stack([np.array([n_[2],0,-n_[0]]),np.array([0,1.,0]),n_],1); t=np.array(at,float)-M@c; T={'P':(M,t,M)}
    add(name,hpo,m,zf,zf*.7,lambda x,y,z:{'P':np.ones_like(x)},T,box,sc,10,back=(hpo,m),bscale=sc,ppu=KH,share=name)
yB=R['P'][1]+(946-905)/KH*1.0
pouch('pouchR1',[(556,866),(622,868),(634,900),(630,985),(612,1002),(560,994),(548,960),(552,900)],(544,862,640,1006),592,(-14.6,yB-.3,-1.6),-52,2.6)
pouch('pouchR2',[(505,855),(592,855),(588,880),(560,868),(554,900),(550,960),(560,1002),(530,1035),(500,1035)],(503,853,594,1036),545,(-13.6,yB,-8.6),-96,2.8)
pouch('pouchL',[(850,862),(945,862),(955,1000),(930,1022),(872,1022),(862,960),(860,900)],(852,862,952,1020),905,(12.6,yB-.2,7.4),16,2.8)
# ================================================================= legs. near (her right) from the three quarter figure, far from the hero
def limbW(a,b,c,ks,le,k0,extra=None):
    """weights along a two bone limb; a b c in plate points"""
    a,b,c=[np.array(q[:2],float) for q in(a,b,c)]; l1=np.linalg.norm(b-a); l2=np.linalg.norm(c-b); u1=(b-a)/l1; u2=(c-b)/l2
    def f(x,y,z):
        p=np.stack([x,y],-1).astype(float); s1=((p-a)@u1); s2=l1+((p-b)@u2); s=np.where(s1<l1*.8,s1,np.where(s1>l1*1.2,s2,s1+(s2-s1)*sm((s1/l1-.8)/.4))); t=s/l1
        j=(s-l1)/le; lo=sm((j+1)/1.); hi=sm(j); up=sm((t-k0[0])/(k0[1]-k0[0])); q=(s-l1)/l2
        w={ks[0]:(1-up)*.95,ks[1]:up*(1-lo)+(1-up)*.05,ks[2]:lo-hi,ks[3]:hi}
        if extra: extra(w,q,hi)
        return w
    return f
inn=[(196,598),(188,622),(183,650),(178,690),(173,720),(170,760),(163,790),(152,825),(140,850),(134,890),(131,925),(122,945),(121,968)]
th,tw=tq.shape[:2]; Y,Xg=np.mgrid[0:th,0:tw].astype(np.float32)
lr=poly((th,tw),[(100,500),(150,478),(200,482),(222,520),(214,560)]+inn+[(66,968),(52,900),(52,845),(66,800),(72,740),(80,700),(75,640),(78,600),(88,560)],.8)
lg=np.maximum(mask('threeq','trousers'),poly((th,tw),[(100,500),(150,478),(205,482),(225,520),(200,595),(150,640),(76,640),(78,600),(88,560)],.8))*lr
rn=tq.copy(); cov=np.clip(mask('threeq','glove','fingers','belt','jacket','waist','skin'),0,1); cov=cv2.dilate(cov,np.ones((5,5)))*(Y<650); src=np.roll(tq[...,:3],-0,0)
# what the hand and pouch hide: the same cloth from further down, brought up
pat=np.zeros_like(tq[...,:3]); 
for y in range(470,650): pat[y]=tq[min(1000,int(640+abs(((y-470)%60)-0))),:,:3]
pat=np.roll(pat,6,1); lum=low(tq[...,:3]*lg[...,None],20)/(low(lg,20)[...,None]+1e-3); pat=low(rn[...,:3]*(1-cov[...,None])*lg[...,None],14)/(low((1-cov)*lg,14)[...,None]+1e-3)+ (tq[...,:3]-low(tq[...,:3],6))[np.clip((Y+150).astype(int),0,th-1),np.clip((Xg*0.6+60).astype(int),0,tw-1)]*.9
rn[...,:3]=rn[...,:3]*(1-cov[...,None])+pat*cov[...,None]
z=inflate((lg>.5).astype(np.float32),2); zl=z*1.02
Qr,Kr,Ar=(136,512,0),(121,775,0),(92,1008,0)
legext=lambda w,q,hi:None
WR=limbW(Qr,Kr,Ar,['hiR','thR','knR','snR'],62,(.0,.34))
bkL=lambda pts:np.clip(mask('back','trousers')*poly(back.shape[:2],pts,1),0,1)
bl=bkL([(249,480),(340,480),(372,600),(372,700),(365,800),(362,965),(312,965),(300,850),(290,760),(262,640),(250,603)]); blr=backrows((lg>.5),back,bl,[(478,500),(595,600),(775,782),(965,962)])
fr=yaw(48); T=dict(hiR=bonemap(Qr,Kr,fr,R['QR'],R['KR'],FRO,KT),snR=bonemap(Kr,Ar,fr,R['KR'],R['AR'],FRO,KT)); T['thR']=T['hiR'];T['knR']=T['snR']
def mixT(T,a,b): return tuple(.5*(T[a][i]+T[b][i]) for i in range(3))
T['knR']=mixT(T,'thR','snR')
lg=even(lg,2.6); add('legR',rn,lg,zl,zl,WR,T,(45,474,232,972),.95,8,back=(blr,(lg>.5).astype(np.float32)),bscale=.62,ppu=KT)
# far leg, hero
ll=poly((H,Wd),[(790,985),(850,962),(925,975),(960,1030),(990,1100),(1010,1240),(1030,1380),(1020,1500),(1008,1690),(888,1692),(868,1500),(872,1400),(852,1330),(800,1220),(757,1160),(752,1060)],1.)
lh=np.maximum(mask('hero','trousers'),poly((H,Wd),[(790,985),(850,962),(925,975),(960,1030),(970,1090),(860,1100),(780,1060)],1))*ll; lcov=cv2.dilate(mask('hero','belt'),np.ones((7,7))); lh2=inpaint(hero[900:1100,700:1050],(lcov*ll)[900:1100,700:1050],5); hl=hero.copy(); hl[900:1100,700:1050]=lh2
lh=even(lh,5.); z=inflate((lh>.5).astype(np.float32)); Ql,Kl,Al=(848,1012,0),(950,1410,0),(930,1772,0)
b2=bkL([(248,480),(155,480),(122,600),(122,700),(130,800),(130,965),(186,965),(196,850),(206,760),(236,640),(247,603)]); blb=backrows((lh>.5),back,b2,[(965,500),(1146,600),(1410,782),(1690,962)])
fr=yaw(46); T=dict(hiL=bonemap(Ql,Kl,fr,R['QL'],R['KL'],FRO,KH),snL=bonemap(Kl,Al,fr,R['KL'],R['AL'],FRO,KH)); T['thL']=T['hiL']; T['knL']=mixT(T,'thL','snL')
add('legL',hl,lh,z,z,limbW(Ql,Kl,Al,['hiL','thL','knL','snL'],105,(.0,.34)),T,(748,955,1035,1698),.6,14,back=(blb,(lh>.5).astype(np.float32)),bscale=.36,ppu=KH)
# ================================================================= sleeves: her right one, whole and free in the three quarter figure, serves both sides
am=poly((th,tw),[(62,222),(78,210),(98,208),(114,222),(121,245),(119,272),(113,300),(105,328),(100,352),(95,378),(90,396),(89,420),(90,450),(93,480),(92,512),(91,523),(66,527),(47,535),(40,520),(30,505),(20,440),(18,380),(28,330),(40,270),(50,240)],.8)*jt
am=np.clip(G(cv2.erode((am>.5).astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))),.7),0,1); ar=inpaint(tq,cv2.dilate(mask('threeq','strap','glove'),np.ones((3,3)))*am,3); am=even(am); af=(am>.5).astype(np.float32); z=inflate(af,2)*1.02
la=LAB(ar[...,:3]); ma=np.median(la[af>0],0); dk=G(cv2.dilate(((la[...,2]<ma[2]*.62)&(la[...,1]>ma[1]*.25)&(af>0)&(EDT(af)<12)).astype(np.float32),np.ones((5,5))),1.2); lk=G(la[...,0]*(1-dk),6)/(G(1-dk,6)+1e-3); la[...,0]=la[...,0]*(1-dk)+np.clip(lk,ma[0]*.7,99)*dk; la[...,1:]=la[...,1:]*.35+ma[1:]*(np.clip(la[...,0:1]/ma[0],.3,1.2)**.75)*.65; la[...,1:]=la[...,1:]*(1-dk[...,None])+ma[1:]*dk[...,None]; ar=ar.copy(); ar[...,:3]=RGB(la)
Sr,Er,Hr=(84,229,0),(57,398,0),(70,528,0)
abk=np.clip(jb*poly(back.shape[:2],[(352,215),(372,235),(395,290),(430,370),(455,450),(472,520),(465,535),(430,532),(425,500),(395,430),(365,370),(350,330),(346,260)],1),0,1); lb_=LAB(back[...,:3]); mdb=np.median(lb_[jb>.6],0); pq=cv2.dilate(((lb_[...,2]<mdb[2]*.72)&(abk>.5)&(np.arange(back.shape[0])[:,None]>365)&(np.arange(back.shape[0])[:,None]<460))                .astype(np.float32),np.ones((13,13))); lo=G(lb_[...,0],7); pq=G(pq,1.5)[...,None]; lb2=lb_.copy(); lb2[...,0]=np.clip(lb_[...,0]-lo+mdb[0]*.94,0,100); lb2[...,1:]=mdb[1:]; bk2=back.copy(); bk2[...,:3]=back[...,:3]*(1-pq)+RGB(lb2)*pq
abk2=backrows(af,bk2,abk,[(208,225),(398,402),(528,532)])
def tws(k):
    def e(w,q,hi): t=sm((q-.45)/.5); w['tw'+k]=w['fa'+k]*t; w['fa'+k]=w['fa'+k]*(1-t)
    return e
def crisp(img,m,a=.55,b=.45):
    """the sheet figure is small: its folds and seams are drawn a little firmer so that they stand beside the big picture"""
    l=LAB(img[...,:3]); L=l[...,0]; w=G(m,2)+1e-3; g1=G(L,.9); g6=G(L*m,7)/G(m+1e-4,7); l[...,0]=np.clip(L+(L-g1)*a+(g1-g6)*b*np.clip(G(m,3)*1.4-.4,0,1),np.median(L[m>.9])*.45,97); q=img.copy(); q[...,:3]=RGB(l); return q
def elbow(img,af,ey,off,hw=25.,hh=42.,tilt=0.):
    """the grey patch at the point of the elbow, from the back figure, round the edge of the sleeve"""
    h,w=af.shape; Yv,Xv=np.mgrid[0:h,0:w].astype(np.float32); L=np.array([np.where(r>.5)[0][0] if (r>.5).any() else np.nan for r in af]); g=~np.isnan(L); L=G(np.interp(np.arange(h),np.where(g)[0],L[g]),4)[:,None]; u=(Xv-L-off)/hw; v=(Yv-ey-(Xv-L)*tilt)/hh
    p=cv2.remap(back0[...,:3],(410+u*30).astype(np.float32),(411+v*41).astype(np.float32),cv2.INTER_CUBIC); pl_=LAB(p); pl_[...,1:]=np.array([1.5,7.]); pl_[...,0]=np.clip(44+(pl_[...,0]-G(pl_[...,0],9))*1.3,12,60); p=RGB(pl_); r=(np.abs(u)**4+np.abs(v)**4)**.25; k=sm((1.0-r)/.07)[...,None]*.72; q=img.copy(); q[...,:3]=img[...,:3]*(1-k)+np.clip(p*1.06,0,255)*k; return q
back0=plate('back',.3)
# her left sleeve comes from the front figure, with its own folds and its zip; behind it the left sleeve of the back figure
fp_=plate('front',.4); jf=mask('front','jacket'); fp_=calm(tone2(fp_,jf),jf,.9); _l=LAB(fp_[...,:3]); _m=np.median(_l[jf>.6],0); _l[...,0]=np.where(_l[...,0]<_m[0]*.66,_m[0]*.66-(_m[0]*.66-_l[...,0])*.3,_l[...,0]); _l[...,1:]=_l[...,1:]*.4+_m[1:]*.6*np.clip(_l[...,:1]/_m[0],.4,1.2)**.75; _s=mask('front','strap')[...,None]; fp_[...,:3]=fp_[...,:3]*_s+RGB(_l)*(1-_s); fh,fw=jf.shape
aL=poly((fh,fw),[(332,236),(338,218),(350,209),(366,211),(377,224),(388,250),(402,285),(412,310),(420,345),(436,385),(446,410),(456,440),(460,462),(470,485),(472,508),(470,524),(452,530),(433,529),(428,516),(418,505),(405,478),(392,440),(376,408),(364,386),(357,360),(351,330),(342,300),(333,265)],.8)*jf
aL=np.clip(G(cv2.erode((aL>.5).astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))),.7),0,1); aL=even(aL); aLf=(aL>.5).astype(np.float32); zL=inflate(aLf,2)*1.02
abL=np.clip(jb*poly(back.shape[:2],[(148,215),(128,235),(105,290),(70,370),(45,450),(28,520),(35,535),(70,532),(75,500),(105,430),(135,370),(150,330),(154,260)],1),0,1); bkL2=backrows(aLf,back,abL,[(212,225),(395,402),(528,532)])
SL_,EL_,HL_=(362,232,0),(411,396,0),(451,525,0)
def SLV(k):
    return dict(img=ar,m=am,z=z_R,S=Sr,E=Er,H=Hr,fy=42,box=(14,204,126,540),bk=backrows(af,back,abk,[(208,225),(398,402),(528,532)]),ey=402,tl=0.) if k=='R' else dict(img=fp_,m=aL,z=zL,S=SL_,E=EL_,H=HL_,fy=36,box=(338,208,478,534),bk=bkL2,ey=404,tl=0.)
z_R=z
for k in 'RL':
    q=SLV(k); a_f=(q['m']>.5).astype(np.float32); fr=yaw(q['fy']); im_=elbow(crisp(q['img'],q['m'],.45,-.42),a_f,q['ey'],-18.); ls_=LAB(im_[...,:3]); ms_=np.median(ls_[q['m']>.9][:,0]); lo2=G(ls_[...,0]*q['m'],6)/(G(q['m'],6)+1e-3); ls_[...,0]-=(lo2-ms_)*.45; ls_[...,0]=np.where(ls_[...,0]<ms_,ms_-(ms_-ls_[...,0])*.55,ls_[...,0]); im_[...,:3]=RGB(ls_); bi=q['bk'].copy(); lq=LAB(bi[...,:3]); lo_=G(lq[...,0],9); gy_=lq[...,2]<ma[2]*.6; lq[...,1:]=np.where(gy_[...,None],ma[1:],lq[...,1:]); lq[...,0]=ma[0]*.96+(lq[...,0]-ma[0]*.96)*.6; lq[...,0]=np.where(cv2.dilate(gy_.astype(np.uint8),np.ones((7,7)))>0,ma[0]*.9+(lq[...,0]-lo_)*.3,np.clip((lq[...,0]-lo_)*1.1+ma[0]*.93+(lo_-ma[0]*.93)*.5,ma[0]*.45,99)); bi[...,:3]=RGB(lq); bi=elbow(bi,a_f,q['ey'],8.)
    T={'sh'+k:bonemap(q['S'],q['E'],fr,R['S'+k]+np.array([1.0 if k=='R' else -1.0,-.5,0]),R['E'+k],FRO,KT,1.06 if k=='R' else 1.24),'fa'+k:bonemap(q['E'],q['H'],fr,R['E'+k],R['H'+k]+nz(R['H'+k]-R['E'+k])*.6,FRO,KT,1.06 if k=='R' else 1.2)}; T['C']=T['ua'+k]=T['sh'+k]; T['el'+k]=mixT(T,'ua'+k,'fa'+k); T['tw'+k]=T['fa'+k]
    base_=limbW(q['S'],q['E'],q['H'],['sh'+k,'ua'+k,'el'+k,'fa'+k],40,(.0,.36),tws(k))
    def Wa(x,y,z,f=base_,q=q,k=k):
        w=f(x,y,z); t=(y-q['S'][1])/(q['E'][1]-q['S'][1]); c=(1-sm((t+.13)/.2))*.35; w={i:v*(1-c) for i,v in w.items()}; w['C']=c; return w
    y0,y1=q['S'][1],q['E'][1]
    add('arm'+k,im_,q['m'],q['z'],q['z'],Wa,T,q['box'],1.45,6,back=(bi,a_f),bscale=1.1,ppu=KT,fade=lambda x,y,z,y0=y0,y1=y1,ed_=EDT(a_f>.5).astype(np.float32):np.maximum(1-sm(((y-y0)/(y1-y0)-.02)/.30),(1-sm((map_coordinates(ed_,[np.clip(y,0,a_f.shape[0]-1),np.clip(x,0,a_f.shape[1]-1)],order=1)-1)/11))*(1-sm(((y-y0)/(y1-y0)-.22)/.24))))
# ================================================================= shoes: her left one of the hero for both feet
sm_=mask('hero','shoe','sock')*(xx>850)*(yy>1640); sf=(sm_>.5).astype(np.float32); z=inflate(sf,2); zs=np.minimum(z*1.15,4.1*KH); 
shoe=hero.copy(); shoe[...,:3]=np.clip(shoe[...,:3]*1.04,0,255)
heel,toe,ank=(880,1800,0),(1112,1832,0),(928,1772,0)
for k in 'RL':
    # along the sole: heel to toe is the foot's front
    ax=np.array([toe[0]-heel[0],-(toe[1]-heel[1])],float); a=np.arctan2(ax[1],ax[0]); fz=np.array([np.cos(a)*np.sin(62*D2),np.sin(a)*np.sin(62*D2),np.cos(62*D2)]); up=np.array([-np.sin(a),np.cos(a),0]); ex=np.cross(up,fz); Fp=np.stack([ex,up,fz],1); c=np.array([ank[0],-ank[1],0])/KH; M=np.diag([1.,1.04,1.0])@Fp.T; t=np.array([R['A'+k][0],R['A'+k][1]+.6,1.2])-M@c; T={'ft'+k:(M,t,Fp.T),'to'+k:(M,t,Fp.T)}
    def Ws(x,y,z,k=k): d=sm((x-1010)/50)*sm((y-1735)/30); return {'ft'+k:1-d,'to'+k:d}
    add('shoe'+k,shoe,sm_,zs,zs,Ws,T,(860,1680,1128,1850),.8,12,back=(shoe,sf),bscale=.8,ppu=KH,share='shoe')
# the sock: a dark ribbed tube from inside the cuff into the shoe, so an ankle may bend without a gap
sk_=poly((H,Wd),[(896,1650),(966,1650),(968,1740),(962,1790),(900,1790),(894,1740)],1); so=hero.copy(); so[...,:3]=np.array([30,30,32])*(1+.28*np.sin(xx*.9))[...,None]; z=inflate((sk_>.5).astype(np.float32),2)*1.05
for k in 'RL':
    Tz={'sn'+k:bonemap((950,1410,0),(930,1772,0),yaw(46),R['K'+k],R['A'+k],FRO,KH)}; Tz['ft'+k]=Tz['sn'+k]
    add('sock'+k,so,sk_,z,z,lambda x,y,z,k=k:{'sn'+k:1-sm((y-1715)/70),'ft'+k:sm((y-1715)/70)},Tz,(884,1642,978,1798),.4,12,back=(so,(sk_>.5).astype(np.float32)),bscale=.3,ppu=KH,share='sock')
# ================================================================= hands
gl=mask('hero','glove','fingers')
def hand(name,img,m,box,wrist,knk,back_az,side,ppu,grp,step=9,bs=.5,sc=.8,w=1.,depth=1.,roll=0):
    mf=(m>.5).astype(np.float32); z=inflate(mf,2)*depth; k=side
    # the wrist to the knuckles runs along the forearm; what faces the viewer is the back (or the inside) of the hand
    A=np.array([wrist[0],wrist[1],0]);Bp=np.array([knk[0],knk[1],0]); d=nz(R['H'+k]-R['E'+k])
    M,t,Rr=bonemap(A,Bp,(0,0,1),R['H'+k],R['H'+k]+d,yaw(back_az),ppu,w,False)
    add(name,img,m,z,z,lambda x,y,z:{'ha'+k:np.ones_like(x)},{'ha'+k:(M,t,Rr)},box,sc,step,back=(img,m),bscale=sc,ppu=ppu,group=grp,share=name[:-1] if name[:4]=='open' else name)
fr_=gl*(xx<720)*(yy>580); hand('fistR',hero,fr_,(530,590,698,732),(566,684),(640,632),-90,'R',KH,1)
fl_=gl*(xx>940); hl_=((LAB(hero[...,:3])[...,0]<30)|((LAB(hero[...,:3])[...,0]<44)&(LAB(hero[...,:3])[...,1]<9)))*poly((H,Wd),[(955,512),(992,506),(1000,520),(1003,560),(1008,585),(985,575),(955,560)],0); herL=inpaint(hero,cv2.dilate(hl_.astype(np.float32),np.ones((3,3))),4); hand('fistL',herL,fl_,(955,500,1085,660),(1036,640),(1030,545),-75,'L',KH,1)
go=np.clip(mask('threeq','glove','fingers'),0,1); hand('openR',tq,go*(Xg<122),(38,516,124,628),(72,530),(75,585),-90,'R',KT,2,5,1.,1.2); hand('openL',tq,go*(Xg<122),(38,516,124,628),(72,530),(75,585),-90,'L',KT,2,5,1.,1.2)
wr=poly((H,Wd),[(540,640),(592,640),(596,700),(594,768),(538,768),(536,700)],1); wi=hero.copy(); wi[...,:3]=np.array([33,32,33])*(1+.10*np.sin(yy*.7))[...,None]; z=inflate((wr>.5).astype(np.float32),2)*1.0
for k in 'RL':
    d=nz(R['H'+k]-R['E'+k]); Tz={'ha'+k:bonemap((566,650,0),(566,760,0),(0,0,1),R['H'+k]+d*1.6,R['H'+k]-d*5.0,FRO,KH,1.)}; Tz['tw'+k]=Tz['ha'+k]
    add('wrist'+k,wi,wr,z,z,lambda x,y,z,k=k:{'ha'+k:1-sm((y-672)/60),'tw'+k:sm((y-672)/60)},Tz,(530,634,602,774),.25,14,back=(wi,(wr>.5).astype(np.float32)),bscale=.25,ppu=KH,share='wrist')
# ================================================================= heads
LM=json.load(open(PL+'landmarks.json'))['plates']; lm=lambda p:{k:[v['plate'][0],float(chinY(p,v['plate'][1]))] for k,v in LM[p]['face'].items()}
F0,F1,F2=lm('face_front'),lm('face_threeq'),lm('face_profile'); KF=18.3; c0,c1,c2,p1,p2=338.,340.,320.,36*D2,72*D2
P3={}
for k in F0:
    X=F0[k][0]-c0; zs_=[]
    if k in F1 and not k.startswith('brim') and k!='ear_l': zs_.append(((F1[k][0]-c1-X*np.cos(p1))/np.sin(p1),1.))
    if k in F2 and not k.startswith('brim') and k!='ear_l' and not LM['face_profile']['face'][k].get('hidden'): zs_.append(((F2[k][0]-c2-X*np.cos(p2))/np.sin(p2),1.2))
    if zs_: P3[k]=(X,sum(a*b for a,b in zs_)/sum(b for a,b in zs_))
P3['ear_r']=(-168,0);P3['ear_l']=(168,0)
CAP={'c_front':(0,232,203),'c_top':(0,100,-10),'c_mid':(0,150,130),'c_r':(-150,230,30),'c_l':(150,230,30),'c_rf':(-95,235,150),'c_lf':(95,235,150),'c_back':(0,250,-195),'b_tip':(0,262,325),'b_tr':(-95,285,275),'b_tl':(95,285,275),'b_r':(-150,322,120),'b_l':(150,322,120),'cheek_r':(-100,450,115),'cheek_l':(100,450,115),'forehead':(0,330,185)}
STRIP={'face_front':(230,434,28,16),'face_threeq':(333,429,46,17),'face_profile':(424,435,39,16)} # the plaster on her cheek: seen from the street it has to stand a little clearer of the skin
PLAST={'face_front':((230,34),(432,34)),'face_threeq':((330,54),(432,38)),'face_profile':((424,46),(435,34))}
NAPE={'face_threeq':[(452,628),(456,606),(476,588),(640,588),(640,780),(100,780),(100,452),(158,452),(172,482),(196,504),(226,517),(248,532),(262,620),(262,770),(452,770)]}
PLA={}
def headshell(pl,F,c,phi,name,box,grp,scale,extra=()):
    img=plate(pl,.5); h,w=img.shape[:2]; m=mask(pl,'cap','hair','skin'); pt_=mask(pl,'ponytail'); m=np.clip(m+pt_*(1 if name=='headF' else np.exp(-(EDT(mask(pl,'hair')<.5)/20)**2)),0,1); m=m*(1-poly(m.shape,NAPE[pl],5)) if pl in NAPE else m; m=m*(1-np.clip(mask(pl,'hair'),0,1)*sm((np.arange(m.shape[0])[:,None]-495)/30)*sm((np.arange(m.shape[1])[None]-440)/16)) if name=='headQ' else m; sk0=G(np.clip(mask(pl,'skin'),0,1),1.5); lf=LAB(img[...,:3]); q0=sk0>.6; md=np.median(lf[q0],0); hi=np.clip(lf[...,0]-(md[0]+7),0,None); wc=np.clip(hi/12,0,1); lf[...,0]-=hi*.62; lf[...,1:]=lf[...,1:]*(1-.7*wc[...,None])+md[1:]*.7*wc[...,None]; img=img.copy(); img[...,:3]=img[...,:3]*(1-sk0[...,None])+RGB(lf)*sk0[...,None]; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    cp=G(np.clip(mask(pl,'cap'),0,1),.8); lc=LAB(img[...,:3]); L=lc[...,0]; m0=np.median(L[cp>.9]); L2=np.clip(m0*.95+(G(L*cp,8)/(G(cp,8)+1e-3)-m0)*.9+(L-G(L*cp,2.6)/(G(cp,2.6)+1e-3))*1.7+(G(L,2.6)-G(L*cp,8)/(G(cp,8)+1e-3))*.9,20,95); lc[...,0]=L2; lc[...,1]=lc[...,1]*.3+.3; lc[...,2]=lc[...,2]*.25+3.4; img[...,:3]=img[...,:3]*(1-cp[...,None])+RGB(lc)*cp[...,None]
    ls=LAB(img[...,:3]); L=ls[...,0]; px_,py_=PLAST[pl]; pk_=np.exp(-(((xx-px_[0])/px_[1])**4+((yy-py_[0])/py_[1])**4)); det=(L-G(L,2.2))*.55*(1-pk_)+(L-G(L,7))*.25*pk_; ls[...,0]=np.clip(L+det,0,100); ls[...,1]+=(ls[...,1]-G(ls[...,1],3))*.5; cx_,cy_,hl_,hh_=STRIP[pl]; ru=(xx-cx_)*.947-(yy-cy_)*.32; rv=(xx-cx_)*.32+(yy-cy_)*.947; ps_=G((((np.abs(ru)/hl_)**5+(np.abs(rv)/hh_)**5)<1).astype(np.float32),.8); PLA[name]=(cx_,cy_,hl_*1.14,hh_*1.28); q1=(sk0*(1-cp))[...,None]; img[...,:3]=img[...,:3]*(1-q1)+RGB(ls)*q1
    # no bright line along the nose or the lids: a lamp on skin is broad. Freckles stay, a little firmer, because the head is small in the fight
    ls=LAB(img[...,:3]); L=ls[...,0]; e_=np.ones((h,w),np.float32)
    for q_,r_ in(('pupil_r',34),('pupil_l',30),('lip_line',46)): e_*=1-np.exp(-((((xx-F[q_][0])/(r_*1.3))**2+((yy-F[q_][1])/(r_*.62))**2)**2))
    e_*=sk0*(1-cp); bl=G(L*sk0,9)/(G(sk0,9)+1e-3); L=L-np.clip(L-bl-2.5,0,None)*.8*e_; fk=np.clip(G(L,.7)-G(L,4.),-9,0)*sm((yy-392)/14)*sm((505-yy)/16)*sm((L-34)/8); fk[:]=G(fk,.8); L=L+fk*.45*e_; ls[...,0]=L; ls[...,1]-=fk*.3*e_; ls[...,2]-=fk*.3*e_
    # the plaster: a strip of skin coloured cloth with a paler pad, opaque, with a soft shade round it. Its place, slope and weave are those of the picture
    rs=lambda a_,b_,p_=5.:(np.abs(ru/a_)**p_+np.abs(rv/b_)**p_)**(1/p_); hx,hy=hl_*1.14,hh_*1.28; ds=(rs(hx,hy)-1)*hy; sh_=np.exp(-(np.clip(ds+1,0,None)/5.)**2)*sm((rv+hy*.9)/(hy*1.2)+.35); k1=sm(.5-ds/2.4); kp_=sm(.5-(rs(hx*.40,hy*.72,6.)-1)*hy*.72/2.); wv=(LAB(plate(pl,.5)[...,:3])[...,0]); wv=np.clip(wv-G(wv,2.4),-4,4); dots=(np.cos(ru*2*np.pi/7.4)*np.cos(rv*2*np.pi/7.4)>.72).astype(np.float32); dots=G(dots,.7)*(1-kp_)
    ls[...,0]-=13*sh_*(1-k1); st=np.dstack([67+wv*.8-dots*7+8*kp_-3.*sm((rv-hy*.3)/(hy*.7))-3*np.exp(-((rs(hx*.40,hy*.72,6.)-1.1)/.10)**2),np.full((h,w),10.5)-3.0*kp_,np.full((h,w),25.)-8.*kp_]); st[...,0]+=5*kp_; k1=k1[...,None]; ls=ls*(1-k1)+st*k1; img[...,:3]=RGB(ls)
    img2=img.copy()
    if name!='headF':
        # nothing of the jacket or the tail comes along; loose strands keep their own soft cover
        pass
    nm=(np.clip(mask(pl,'top','jacket','strap')+((mask(pl,'hair')>.1)|(LAB(img[...,:3])[...,0]<17))*(yy>(590 if name!='headF' else 640)),0,1)); lowr=poly((h,w),extra[0],1) if extra else 0*m
    sk=cv2.erode(mask(pl,'skin'),np.ones((5,5)))*(yy>520); _,(iy,ix)=EDT(sk<.9,return_indices=True); nf=cv2.GaussianBlur(img[iy,ix][...,:3],(0,0),7)*np.clip(1-(yy[...,None]-560)/260,.55,1); nf=np.maximum(nf,np.array([98.,63.,46.])); kk=np.clip(cv2.dilate(nm,np.ones((7,7)))*lowr,0,1); kk=np.maximum(cv2.GaussianBlur(kk,(0,0),1.5),cv2.GaussianBlur(kk,(0,0),12)*(yy>600))[...,None]; img2[...,:3]=img2[...,:3]*(1-kk)+nf*kk; m2=np.clip(np.maximum(m,lowr),0,1)
    mm=(m2>.5).astype(np.uint8); mm=cv2.morphologyEx(mm,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); n,lab,st,_=cv2.connectedComponentsWithStats(mm); mm=(lab==1+np.argmax(st[1:,4])).astype(np.float32);
    if name=='headQ': r_=((xx>428)&(yy>425)&(yy<620)); s_=G(((mask(pl,'skin')>.5)&(mm>.5)).astype(np.float32),5.); c_=sm((s_-.5)/.16+.5); m2=np.where(r_&(xx>445),np.maximum(c_,m2*np.clip(mask(pl,'hair'),0,1)*(1-sm((yy-428)/80))),m2); mm=np.where(r_&(xx>445),(c_>.5),mm).astype(np.float32) # the far cheek ends in one clean line
    z=inflate(mm); s,cs=np.sin(phi),np.cos(phi); rx,rz=162.,205.; sl=s*cs*(rz*rz-rx*rx)/(rx*rx*cs*cs+rz*rz*s*s); base=sl*(xx-c-(-10*s)); k=165/z.max(); zz=z*k
    pts=[]
    def pt(X,yv,Z,vis=True):
        x=c+X*cs+Z*s; d=-X*s+Z*cs
        if 3<x<w-3 and 0<yv<h: pts.append((x,yv,d-(base+zz)[int(min(yv,h-1)),int(x)]))
    for q,(X,Z) in P3.items():
        if q in F and (-X*s+Z*cs>-30): f=F[q]; pts.append((f[0],f[1],-X*s+Z*cs-(base+zz)[int(f[1]),int(f[0])]))
    for q,(X,yv,Z) in CAP.items():
        n_=np.array([X/rx**2,Z/rz**2]); 
        if -n_[0]*s+n_[1]*cs>-0.0006: pt(X,yv,Z)
    if extra:
        for x,yv,d in extra[1]: pts.append((x,yv,d-(base+zz)[int(min(yv,h-1)),int(min(x,w-1))]))
    e=cv2.Canny((mm*255).astype(np.uint8),50,150); ey,ex=np.where(e>0); sel=np.arange(0,len(ey),max(1,len(ey)//26)); 
    for i in sel:
        if min((ex[i]-p[0])**2+(ey[i]-p[1])**2 for p in pts)>55**2 and ey[i]<560: pts.append((ex[i],ey[i],0))
    # one value a place
    u=[]; 
    for p in pts:
        if all((p[0]-q[0])**2+(p[1]-q[1])**2>6**2 for q in u): u.append(p)
    r=rbf(u,h,w,30.); zf=base+zz+np.clip(r,-150,230); zi_=EDT(mm>.5); _,(qy,qx)=EDT(zi_<=6,return_indices=True); zg_=G(zf[qy,qx],7); ze_=sm(zi_/16); zf=G(zf*ze_+zg_*(1-ze_),4.)-60*sm((yy-(612 if name!='headF' else 628))/50)*(m2>0)
    # behind: the skull; the peak is thin
    br=poly((h,w),extra[2],10) if extra else 0*m; zb=-(base-zz*1.02); zbk=-(zf-12); zb=zb*(1-br)+zbk*br; zb=np.maximum(zb,-(zf-3))
    M=np.array([[cs,0,-s],[0,1,0],[s,0,cs]]) # view to head
    t=np.array([R['H'][0],R['H'][1]-2.1,1.4])-M@(np.array([c,-453,0])/KF); fr=M
    NK=bonemap((c,640,0),(c,700,0),(0,0,1),R['N'],R['N']-np.array([0,1,0]),(0,0,1),KF,1,False); 
    jl=extra[3]
    def Wh(x,y,z): d=sm((y-np.interp(x,[q[0] for q in jl],[q[1] for q in jl]))/38); return {'H':1-d,'N':d}
    T={'H':(M,t,fr),'N':(M,t,fr)}
    m2=np.clip(np.maximum(mm*m2,(m2-np.clip(cv2.dilate(mask(pl,'cap'),np.ones((15,15))),0,1))*(1-mm)),0,1); return img2,m2,zf,zb,Wh,T,mm
hb=np.clip(mask('back','cap','hair','ponytail','skin')*poly(back.shape[:2],[(180,20),(320,20),(320,120),(305,170),(280,190),(215,190),(190,170),(180,120)],1),0,1)
EX={'face_threeq':([(262,520),(330,570),(430,610),(452,640),(452,700),(300,700),(225,640),(205,560),(225,515)],[(300,560,25),(340,610,45),(400,630,55),(250,540,-5),(420,690,50),(300,680,25),(225,620,-15)],[(258,285),(330,240),(440,232),(530,240),(640,280),(640,350),(560,350),(500,275),(430,305),(340,330)],[(150,520),(240,520),(300,560),(350,585),(420,612),(470,625),(560,640)]),
    'face_profile':([(212,515),(300,555),(380,598),(410,640),(420,690),(230,690),(205,590)],[(260,540,85),(320,580,90),(370,610,80),(230,560,70),(380,640,80)],[(345,295),(430,262),(515,240),(650,255),(650,350),(560,350),(440,325)],[(100,505),(280,505),(330,560),(390,600),(460,625),(600,640)]),
    'face_front':([(228,560),(250,610),(330,640),(420,615),(446,560),(446,700),(230,700)],[(260,590,20),(338,630,55),(416,590,20),(338,655,55)],[(180,320),(200,270),(338,226),(480,270),(503,320),(495,335),(430,300),(338,285),(240,300),(190,328)],[(100,540),(215,540),(250,590),(300,615),(338,622),(380,615),(430,590),(460,540),(600,540)])}
for p_ in CH: EX[p_]=tuple([(q_[0],float(chinY(p_,q_[1])),*q_[2:]) for q_ in e_] for e_ in EX[p_])
NAPE={p_:[(q_[0],float(chinY(p_,q_[1]))) for q_ in e_] for p_,e_ in NAPE.items()}
HEADS=[('face_threeq',F1,c1,p1,'headQ',(135,84,640,704),3),('face_front',F0,c0,0.,'headF',(130,84,548,704),5)]
ci=plate('face_front',.4); cm=poly(ci.shape[:2],[(230,672),(262,684),(300,694),(338,698),(376,694),(412,684),(442,672),(446,700),(452,790),(400,806),(338,812),(276,806),(222,790),(228,700)],1.); z=inflate((cm>.5).astype(np.float32),2); z=z/z.max()*6.0*KF
cM=np.eye(3); ct=np.array([R['H'][0],R['H'][1]-2.1,.6])-np.array([338,-453+(-34),0])/KF
def Wcol(x,y,z): c=sm((y-690)/80); return {'N':1-c,'C':c}
add('collar',ci,cm,z,z,Wcol,{'N':(cM,ct,cM),'C':(cM,ct,cM)},(214,632,460,818),.45,14,back=(ci,cm),bscale=.3,ppu=KF)
FACE={}
def lids(img,F,l):
    """the closed eye: lid skin drawn down, a lash line where the lids meet. Returned with a soft cover"""
    o=img[...,:3].copy(); a=np.zeros(o.shape[:2],np.float32); h,w=a.shape; ys,xs=np.mgrid[0:h,0:w].astype(np.float32)
    for e in 'rl':
        A,Bq=np.array(F[f'eye_{e}_outer']),np.array(F[f'eye_{e}_inner']); L,Rg=(A,Bq) if A[0]<Bq[0] else (Bq,A); W=Rg[0]-L[0]; u=(xs-L[0])/W; mid=L[1]+(Rg[1]-L[1])*u; arch=np.clip(4*u*(1-u),0,1); top=mid-arch*W*.30-W*.07; bot=mid+arch*W*.16+W*.06; inside=(u>-.12)&(u<1.12)
        t=np.clip((ys-top)/(bot-top+1e-3),0,1); f=lambda Yv:cv2.remap(cv2.GaussianBlur(img[...,:3],(0,0),1.6),xs,Yv.astype(np.float32),cv2.INTER_LINEAR); up,dn=f(top-W*.07),f(bot+W*.05); fill=up*(1-t[...,None])+dn*t[...,None]; bulge=1+.07*np.sin(np.pi*np.clip(t*1.3,0,1)); fill*=bulge[...,None]
        ln=mid+arch*W*.13; dl=(ys-ln)/(W*.038*(.55+.6*arch)); line=np.exp(-dl*dl)*sm((u+.05)/.12)*sm((1.05-u)/.12); lash=np.exp(-np.clip((ys-ln)/(W*.07),0,9)**2)*(ys>ln)*(.5+.5*np.sin(xs*1.9+ys*.6))*.35*arch; k=np.clip(line*.95+lash*1.2,0,.95)[...,None]; fill=fill*(1-k)+np.array([30,18,20])*k
        crease=np.exp(-((ys-(top+W*.05))/(W*.02))**2)*.22*arch; fill*=(1-crease[...,None]); m=sm((u+.12)/.12)*sm((1.12-u)/.12)*sm((ys-top+W*.05)/(W*.07))*sm((bot+W*.05-ys)/(W*.06))*inside; o=o*(1-m[...,None])+fill*m[...,None]; a=np.maximum(a,m)
    return np.dstack([o,a*255])
for pl,F,c,phi,nm_,box,grp in HEADS:
    img,m,zf,zb,Wh,T,mm=headshell(pl,F,c,phi,nm_,box,grp,.7,EX[pl]); 
    bk=np.minimum(mm,1-poly(mm.shape,EX[pl][2],0)); btx=backrows((G(bk,2)>.5),back,hb,[(92,25),(330,103),(480,150),(600,185),(680,188)]) if nm_!='headP' else img.copy()
    _yy,_xx=np.mgrid[0:mm.shape[0],0:mm.shape[1]]; _k=np.maximum(sm((_yy-555)/30),sm((_yy-(520-(_xx-400)*.5))/25)*(_xx>400))[...,None]; btx[...,:3]=btx[...,:3]*(1-_k)+np.array([104,66,48])*_k # the far side of jaw and neck is skin in shade
    add(nm_,img,m,zf,zb,Wh,T,box,.7,11,back=(btx,mm if nm_!='headP' else m),bscale=.36 if nm_!='headP' else .7,ppu=KF,kind=1,group=grp,share=nm_ if nm_=='headP' else None,shape=mm)
    ey=[F[k] for k in('eye_r_outer','eye_r_inner','eye_l_inner','eye_l_outer')]; ex0=min(p[0] for p in ey)-14;ex1=max(p[0] for p in ey)+14; e=(int(ex0),340,int(ex1),408); q=(int(F['mouth_r'][0]-62),472,int(min(F['mouth_l'][0]+62,mm.shape[1]-1)),634)
    FACE[nm_]=dict(eyes=(lids(img,F,0),e),brow=[F['brow_r_inner'],F['brow_l_inner']],mc=[F['mouth_r'],F['mouth_l']],W=F['mouth_l'][0]-F['mouth_r'][0],grp=grp)
# ================================================================= the tail, laid straight
def straight(img,m,path,half,L=300,Wp=150):
    p=np.array(path,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; from scipy.interpolate import CubicSpline; cs=CubicSpline(s,p); t=np.linspace(0,s[-1],L); c=cs(t); d=cs(t,1); d/=np.linalg.norm(d,axis=1)[:,None]; n=np.stack([-d[:,1],d[:,0]],1); u=np.linspace(-1,1,Wp); hw=np.interp(t/s[-1],np.linspace(0,1,len(half)),half); X=c[:,0:1]+n[:,0:1]*u[None]*hw[:,None]; Yv=c[:,1:2]+n[:,1:2]*u[None]*hw[:,None]; rgb=cv2.remap(img[...,:3],X.astype(np.float32),Yv.astype(np.float32),cv2.INTER_CUBIC); a=cv2.remap(m,X.astype(np.float32),Yv.astype(np.float32),cv2.INTER_LINEAR)
    a=np.clip(a,0,1); rgb=inpaint(np.dstack([rgb,a]),(a<.75).astype(np.float32),4)[...,:3] # where the picture has no hair the strands beside it go on
    v=np.linspace(0,1,L)[:,None]; U=u[None]; wob=.05*np.sin(U*17+1)+.04*np.sin(U*31+2)+.03*np.sin(U*53); core=sm((.80-np.abs(U))/.26)*sm((.90+wob*1.6-v-.20*U*U)/.16); a=np.maximum(core,a*sm((1.0-np.abs(U))/.22)*sm((1.0-v)/.10))
    tl_=LAB(rgb); L0=tl_[...,0]; g=G(L0,9); tl_[...,0]=np.clip(12.5+(g-g.mean())*.55+(L0-g)*1.35,2,44); tl_[...,1]=np.clip(tl_[...,1]*.9+3+(L0-g)*.35,3,22); tl_[...,2]=np.clip(tl_[...,2]*.6-5.5,-14,2); rgb=RGB(tl_); return np.dstack([rgb,a*255]),s[-1],hw
fq,fp=plate('face_threeq',.3),plate('face_profile',.3)
s1,l1,h1=straight(fq,np.clip(mask('face_threeq','ponytail'),0,1),[(252,440),(205,455),(150,490),(115,545),(92,600),(74,650)],[40,80,104,106,94,66])
s2,l2,h2=straight(fp,np.clip(mask('face_profile','ponytail'),0,1),[(150,430),(100,440),(66,490),(52,560),(50,640),(46,740)],[36,64,92,98,90,64])
TAILS=[(s1,l1/KF,h1/KF),(s2,l2/KF,h2/KF)]
# ================================================================= mesh
verts=[];tris=[];tiles=[]; TAG=dict(armR=40,armL=40) # what the shader knows as a sleeve
def tile(img,a,box,scale,name):
    x0,y0,x1,y1=box; q=np.dstack([img[...,:3],a*255])[y0:y1,x0:x1]; tiles.append(dict(name=name,img=q,scale=scale,box=box)); return len(tiles)-1
V=[];I=[];META=[];SH={}
for P in PARTS:
    x0,y0,x1,y1=P['box']; m=P['m']; img=bleed(P['img'],m); st=P['step']; nx=int(np.ceil((x1-x0)/st));ny=int(np.ceil((y1-y0)/st)); gx=np.linspace(x0,x1-1,nx+1);gy=np.linspace(y0,y1-1,ny+1); GX0,GY0=np.meshgrid(gx,gy)
    # the two sheets are sewn together: points just outside the outline are drawn onto it
    sh_=P['shape']; ins=sh_[GY0.astype(int),GX0.astype(int)]; near=cv2.dilate(ins.astype(np.uint8),np.ones((3,3),np.uint8))>0; rim=near&~ins; _,(iy,ix)=EDT(~sh_,return_indices=True); GX,GY=GX0.copy(),GY0.copy(); gi=(GY0.astype(int),GX0.astype(int)); GX[rim]=ix[gi][rim]+np.sign(GX0-ix[gi])[rim]*.4; GY[rim]=iy[gi][rim]+np.sign(GY0-iy[gi])[rim]*.4; anyin=ins[:-1,:-1]|ins[1:,:-1]|ins[:-1,1:]|ins[1:,1:]; ZM=(P['zf']-P['zb'])/2 if P['kind']==0 else P['zf']-4.
    for sh in('front','back'):
        wd=max(2,int(round((5 if P['kind']==0 else 1.5)*(1 if P['ppu']>9 else .7)))) if not(P['kind'] and sh=='front') else 2
        if sh=='front': Z=P['zf'];a=m;tx=img;sc=P['scale'];sg=1
        else:
            Z=P['zb'];a=P['back'][1];tx=bleed(P['back'][0],a); sc=P['bscale'];sg=-1
        a_=np.clip(a,0,1); a_=np.maximum(a_,cv2.dilate(P['shape'].astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*wd+1,)*2))*(1 if P['name']!='chest' or sh=='back' else 1-hole2)); key=(P['share'],sh if P['share']=='arm' else '') if P['share'] else None
        if key in SH: ti=SH[key]
        else:
            ti=tile(tx,a_,P['box'],sc,P['name']+sh)
            if key: SH[key]=ti
        free=P['kind']==1 and sh=='front' # a head's picture runs on past its outline and its own soft edge cuts it
        if free: hold=(GX,GY,rim); GX,GY,rim=GX0,GY0,rim&False
        smp=lambda A,GX=GX,GY=GY:map_coordinates(A,[GY,GX],order=1,mode='nearest'); z=smp(Z)*sg; z=np.where(rim,smp(ZM),z); cov=cv2.dilate(a_,np.ones((3,3)))>.04; cell=np.zeros((ny,nx),bool)
        for j in range(ny):
            for i in range(nx): cell[j,i]=cov[int(gy[j]):int(gy[j+1])+1,int(gx[i]):int(gx[i+1])+1].any()
        if P['kind']==0 or sh=='back': cell&=anyin
        used=np.zeros((ny+1,nx+1),bool); used[:-1,:-1]|=cell;used[1:,:-1]|=cell;used[:-1,1:]|=cell;used[1:,1:]|=cell
        # vertices beyond the outline take the depth of the outline
        w=P['W'](GX,GY,z); keys=list(w); Wm=np.stack([np.clip(w[k],0,1) for k in keys],-1); Wm/=Wm.sum(-1,keepdims=True)
        zs_=smp(G(Z,2.))*sg; gzy,gzx=np.gradient(zs_,gy,gx); lim=7.; gzx=np.clip(gzx,-lim,lim);gzy=np.clip(gzy,-lim,lim); n=np.stack([-gzx,gzy,np.ones_like(z)],-1)*sg; n/=np.linalg.norm(n,axis=-1,keepdims=True); eg=G(P['shape'].astype(np.float32),max(3,.5*P['ppu'])); ey_,ex_=np.gradient(eg); nx_,ny_=-smp(ex_),smp(ey_); ln=np.hypot(nx_,ny_)+1e-6; flat_=np.stack([nx_/ln,ny_/ln,0*ln],-1); n=np.where(((rim|~ins)&(ln>1e-3))[...,None],flat_,n)
        p=np.stack([GX,-GY,z],-1)/P['ppu']; pos=np.zeros_like(p);nor=np.zeros_like(n)
        for q,k in enumerate(keys): M,t,Rr=P['T'][k]; pos+=Wm[...,q:q+1]*(p@M.T+t); nor+=Wm[...,q:q+1]*(n@Rr.T)
        nor=np.nan_to_num(nor/(np.linalg.norm(nor,axis=-1,keepdims=True)+1e-9)); ids=-np.ones(used.shape,int); base=len(V); at=len(I)
        ed=EDT(a_>.5); aoV=.62+.38*sm(ed/(2.2*P['ppu'])) # a little darkness where a form turns away
        FD=np.clip(P['fade'](GX,GY,z),0,1) if P['fade'] else np.zeros_like(GX)
        for j,i in zip(*np.where(used)):
            ids[j,i]=len(V); o=np.argsort(-Wm[j,i])[:4]; b=[BN[keys[q]] for q in o];ww=[Wm[j,i,q] for q in o]; 
            while len(b)<4:b.append(0);ww.append(0.)
            V.append((pos[j,i],nor[j,i],(ti,(GX[j,i]-x0)/(x1-x0),(GY[j,i]-y0)/(y1-y0)),b,ww,(1.,P['kind'],TAG.get(P['name'],0),FD[j,i])))
        for j,i in zip(*np.where(cell)):
            q=[ids[j,i],ids[j,i+1],ids[j+1,i],ids[j+1,i+1]]; f=[(q[0],q[2],q[1]),(q[1],q[2],q[3])]
            for t in f: I.extend(t if sg>0 else (t[0],t[2],t[1]))
        if free: GX,GY,rim=hold
        META.append(dict(name=P['name'],back=sg<0,at=at,n=len(I)-at,group=P['group'],fade=int(bool(P['fade']))))
fx={}
for k,f in FACE.items():
    fx[k]={}
    for q in('eyes',): im,bx=f[q]; tiles.append(dict(name=k+q,img=im[bx[1]:bx[3],bx[0]:bx[2]],scale=.72,box=bx,raw=1)); fx[k][q]=len(tiles)-1
    fx[k]['brow']=f['brow'];fx[k]['mc']=f['mc'];fx[k]['W']=float(f['W'])
tl=[]
for i,(s,l,hw) in enumerate(TAILS): tiles.append(dict(name=f'tail{i}',img=s,scale=.62,box=(0,0,s.shape[1],s.shape[0]))); tl.append((len(tiles)-1,l,hw))
# ================================================================= the sheet of pictures
def pack(S):
    it=[]; 
    for i,t in enumerate(tiles): h,w=t['img'].shape[:2]; it.append((max(4,int(round(h*t['scale']))),max(4,int(round(w*t['scale']))),i))
    it.sort(reverse=True); AW=1024; pad=6; sky=np.zeros(AW,int); pos={}
    for h,w,i in it:
        best=None; ww=w+pad
        for x in range(0,AW-ww+1,2):
            y=sky[x:x+ww].max()
            if best is None or y<best[0]: best=(y,x)
        y,x=best; pos[i]=(x+pad//2,y+pad//2,w,h); sky[x:x+ww]=y+h+pad
    return pos,AW,int(np.ceil(sky.max()/4)*4)
pos,AW,AH=pack(1); SB=min(2048/AH,1.6)
print('sheet',AW,AH,'verts',len(V),'tris',len(I)//3)
def sheet(S):
    A=np.zeros((int(AH*S),int(AW*S),4),np.float32); N=np.zeros((int(AH*S),int(AW*S),3),np.float32)+128
    for i,(x,y,w,h) in pos.items():
        t=tiles[i]; w2,h2=int(round(w*S)),int(round(h*S)); im=t['img'].astype(np.float32); up=w2>im.shape[1]; a=cv2.resize(im,(w2,h2),interpolation=cv2.INTER_CUBIC if up else cv2.INTER_AREA)
        pre=t['scale']*S; b=cv2.GaussianBlur(a[...,:3],(0,0),1.1); a[...,:3]+= (a[...,:3]-b)*(.55 if pre>1 else .25)
        X,Y_=int(round(x*S)),int(round(y*S)); a=np.clip(a,0,255); e=max(1,int(2*S)); e2=cv2.copyMakeBorder(a,e,e,e,e,cv2.BORDER_REPLICATE); e2[:e,:,3]=0;e2[-e:,:,3]=0;e2[:,:e,3]=0;e2[:,-e:,3]=0; ys,xs=max(0,Y_-e),max(0,X-e); sub=e2[ys-(Y_-e):,xs-(X-e):]; sub=sub[:A.shape[0]-ys,:A.shape[1]-xs]; A[ys:ys+sub.shape[0],xs:xs+sub.shape[1]]=sub
        L=(a[...,:3]@np.array([.3,.6,.1]))/255; L=np.log(L+.06); d=G(L,.8*S)-G(L,7*S); gy,gx=np.gradient(d); k=5.5*S; N[Y_:Y_+h2,X:X+w2,0]=128+np.clip(-gx*k,-.7,.7)*127; N[Y_:Y_+h2,X:X+w2,1]=128+np.clip(-gy*k,-.7,.7)*127
    return A,N
for S,sf in((SB,''),(SB/2,'-s')):
    A,N=sheet(S); Image.fromarray(np.clip(A,0,255).astype(np.uint8),'RGBA').save(OUT+f'rin-p{sf}.webp',quality=88 if sf=='' else 84,alpha_quality=92,method=6,exact=True); n2=cv2.resize(N,(N.shape[1]//2,N.shape[0]//2),interpolation=cv2.INTER_AREA); Image.fromarray(np.clip(n2,0,255).astype(np.uint8)).save(OUT+f'rin-pn{sf}.webp',quality=80,method=6); print(sf or 'full',A.shape,os.path.getsize(OUT+f'rin-p{sf}.webp')>>10,os.path.getsize(OUT+f'rin-pn{sf}.webp')>>10)
buf=bytearray()
for p,n,(ti,u,v),b,w,x in V:
    X,Y_,w2,h2=pos[ti]; uu=(X+u*w2)/AW; vv=(Y_+v*h2)/AH; q=[int(round(k*255)) for k in w]; q[0]+=255-sum(q); buf+=struct.pack('<4h4b2H4B4B4B',*[int(np.clip(round(c*128),-32767,32767)) for c in p],0,*[int(np.clip(round(c*127),-127,127)) for c in n],0,int(np.clip(uu,0,1)*65535),int(np.clip(vv,0,1)*65535),*b,*[int(np.clip(k,0,255)) for k in q],int(x[0]*255),int(x[1]),int(x[2]),int(x[3]*255))
rc=lambda i:[pos[i][0]/AW,pos[i][1]/AH,pos[i][2]/AW,pos[i][3]/AH]
def uvOf(k,p): i=[j for j,t in enumerate(tiles) if t['name']==k+'front'][0]; b=tiles[i]['box']; r=rc(i); return [r[0]+(p[0]-b[0])/(b[2]-b[0])*r[2],r[1]+(p[1]-b[1])/(b[3]-b[1])*r[3]]
HD={}
for k,f in fx.items():
    e={'plaster':[*uvOf(k,PLA[k][:2]),*PLA[k][2:]],'brow':[uvOf(k,p) for p in f['brow']],'mc':[uvOf(k,p) for p in f['mc']],'px':uvOf(k,(1,0))[0]-uvOf(k,(0,0))[0],'py':uvOf(k,(0,1))[1]-uvOf(k,(0,0))[1]}
    for q in('eyes',): i=f[q]; b=tiles[i]['box']; a0,a1=uvOf(k,b[:2]),uvOf(k,b[2:]); e[q]=dict(src=[a0[0],a0[1],a1[0]-a0[0],a1[1]-a0[1]],dst=rc(i))
    HD[k]=e
J=dict(n=len(V),t=len(I),parts=META,heads=HD,tails=[dict(r=rc(i),l=l,w=[float(np.interp(t,np.linspace(0,1,len(h)),h)) for t in np.linspace(0,1,9)]) for i,l,h in tl],size=[AW,AH])
js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4); raw=struct.pack('<II',0x43495052,len(js))+js+bytes(buf)+np.array(I,np.uint16 if len(V)<65536 else np.uint32).tobytes(); co=zlib.compressobj(9,zlib.DEFLATED,-15); z=co.compress(raw)+co.flush(); open(OUT+'rin.pic','wb').write(z); print('pic',len(z)>>10,'KB')
