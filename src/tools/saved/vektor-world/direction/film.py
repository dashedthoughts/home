# motion study: the car breaks into points of light and comes back as the machine and its rider. Plain numpy, our own shapes
import json,math,sys,numpy as np
from PIL import Image
C='/tmp/claude-0/s/358011932596/scratchpad/night/field/concept'; W,H=1280,720; FPS=60; rng=np.random.default_rng(5)
def load(f,low): d=json.load(open(f'{C}/m/{f}-p.json')); P=np.array(d['o'][0::2]); return np.stack([P[:,0],-P[:,2],P[:,1]-d['low']],1),np.array(d['o'][1::2])
A,sa=load('vespera',0); B,sb=load('stand',0); N=len(B); hot=np.isin(sb,['LINE','HEAD','DRL','TAIL','STRIPE','BLUE'])
ice=np.array([.29,.89,1.0]); white=np.array([1,.97,.93])
# who comes when: rider's lines, his skin, the hull from the back to the front, rear ring, front ring last
r=lambda:rng.random(N); ring=hot&(np.abs(B[:,1])>.45)&(B[:,2]<.8); man=(B[:,2]>.92)|((np.abs(B[:,1])<.35)&(B[:,2]>.5)); front=B[:,1]>.45
t1=np.where(man&hot,1.18+.12*r(),np.where(man,1.35+.25*r(),np.where(ring&~front,1.72+.08*r(),np.where(ring&front,1.86+.06*r(),1.48+.28*(B[:,1]+1.2)/2.4+.08*r()))))
order=np.argsort(t1+.02*r()); carorder=np.argsort(-A[:,1]+.25*rng.normal(size=N)); a=np.empty_like(A); a[order]=A[carorder]; hc=np.empty(N,bool); hc[order]=np.isin(sa,['HEAD','DRL','TAIL'])[carorder]; tail=np.empty(N,bool); tail[order]=(sa=='TAIL')[carorder]
t0=.06+.46*(2.3-a[:,1])/4.6+.05*r(); t0=np.minimum(t0,t1-.55)
n3=lambda s:rng.normal(size=(N,3))*s
P1=a*.8+np.array([-1.7,3.0,.75])+n3((.45,.5,.32)); P1[:,2]=np.abs(P1[:,2]); th=rng.uniform(0,6.283,N); q=np.sqrt(r()); aa2=math.radians(32); P2=np.array([-2.9,6.6,1.25])+np.stack([np.cos(th)*(1.2+q*2.6)*math.cos(aa2),np.cos(th)*(1.2+q*2.6)*math.sin(aa2),np.sin(th)*(.6+q*2.2)],1); P2[:,2]=np.abs(P2[:,2])
# floor: net and ring, laid down by the same light
G=[];
for k in range(-6,7):
    for s in np.linspace(-26,26,900): G.append((k*4,s,0)); G.append((s,k*4,0))
G=np.array(G); G+=rng.normal(size=G.shape)*np.array([.008,.008,0]); g1=.75+np.hypot(G[:,0],G[:,1])/26*.8+.05*rng.random(len(G)); an=np.linspace(0,6.283,5200); RG=np.stack([np.cos(an)*3.1,np.sin(an)*3.1,an*0+.01],1)+rng.normal(size=(5200,3))*np.array([.012,.012,0]); rg1=1.62+.34*np.abs(((an-2.6)%6.283)-3.14159)/3.1416
LUM=np.exp(rng.normal(size=N)*1.05-.35); LUM=np.minimum(LUM,7); E=lambda x:np.clip(x,0,1); SS=lambda x:(lambda x:x*x*(3-2*x))(E(x))
aa=math.radians(32); L0=(np.array([-3.9,6.1,1.05]),np.array([.35,.2,.72])); L1=(np.array([-math.sin(aa)*4.9,math.cos(aa)*4.9,.45]),np.array([math.cos(aa)*.62,math.sin(aa)*.62,.80])); f=W/2/math.tan(math.radians(47)/2)
def cam(t): k=SS((t-.15)/1.65); p=L0[0]*(1-k)+L1[0]*k; p=p+np.array([-.5,.25,.35])*math.sin(k*math.pi); l=L0[1]*(1-k)+L1[1]*k; d=l-p; d/=np.linalg.norm(d); R=np.cross(d,[0,0,1]); R/=np.linalg.norm(R); return p,d,R,np.cross(R,d)
def where(t):
    x=E((t-t0)/(t1-t0)); x=np.where(x<.5,2*x*x,1-2*(1-x)**2); x=x[:,None]; return a*(1-x)**3+3*P1*x*(1-x)**2+3*P2*x*x*(1-x)+B*x**3
def splat(buf,p,c,view,big):
    o,d,R,U=view; v=p-o; z=v@d; ok=z>.12; v,z,c=v[ok],z[ok],c[ok]; x=W/2+f*(v@R)/z; y=H/2-f*(v@U)/z; m=(x>1)&(x<W-2)&(y>1)&(y<H-2); x,y,z,c=x[m],y[m],z[m],c[m]; s=np.clip(3.2/z,.35,4)**1.3*np.clip((z-.35)/.5,0,1); c=c*s[:,None]; xi=x.astype(int); yi=y.astype(int); fx=x-xi; fy=y-yi
    for dx,dy,w in ((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):
        k=(yi+dy)*W+xi+dx
        for j in range(3): buf[:,j]+=np.bincount(k,w*c[:,j],W*H)
    n=z<2.0
    if n.any():
        k=(yi[n]//4)*(W//4)+xi[n]//4
        for j in range(3): big[:,j]+=np.bincount(k,c[n,j]*np.clip(2/z[n]-1,0,2),(W//4)*(H//4))
def blur(I,s):
    h,w=I.shape[:2]; fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.rfftfreq(w)[None]; g=np.exp(-2*(math.pi*s)**2*(fx*fx+fy*fy)); return np.stack([np.fft.irfft2(np.fft.rfft2(I[:,:,j])*g,(h,w)) for j in range(3)],2)
up=lambda I:np.stack([np.asarray(Image.fromarray(I[:,:,j].astype('f4')).resize((W,H),Image.BICUBIC)) for j in range(3)],2)
img=lambda p:np.asarray(Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS)).astype('f4')/255
car,end=img(f'{C}/out/car0.png'),img(f'{C}/out/1-ring.png')
v0=cam(0); carx=lambda y:W/2+f*((np.array([0,y,.6])-v0[0])@v0[2])/((np.array([0,y,.6])-v0[0])@v0[1])
xx=np.arange(W)[None,:,None]
def frame(t):
    buf=np.zeros((W*H,3)); big=np.zeros(((W//4)*(H//4),3)); V=cam(t); x=E((t-t0)/(t1-t0)); live=t>t0
    k=SS(x*1.6)[:,None]; base=np.where(tail[:,None],[1,.12,.08],white); c=base*(1-k)+ice*k*1.0; c=c*np.where(hot,1.7,.62+.0*x)[:,None]; c*=(.75+.25*np.sin(t*14+th*9))[:,None]; mid=np.sin(np.pi*x)**.6; c=c*(1-mid*.62+mid*LUM*1.15)[:,None]; land=np.exp(-np.maximum(0,t-t1)*7)*(t>t1); c=c*(1+1.6*land)[:,None]*np.where(~hot&(t>t1),np.maximum(.35,1-(t-t1)*2.2),1)[:,None]; dim=1-SS((t-2.0)/.22); c=c*dim*.40
    for h in np.linspace(0,-.0145,12):
        p=where(t+h)[live]; splat(buf,p,c[live]/12,V,big); m=p.copy(); m[:,2]*=-1; splat(buf,m,c[live]/12*.20,V,big)
    g=SS((t-g1)/.1)*np.exp(-np.hypot(G[:,0],G[:,1])/12)*(.35+2.2*np.exp(-np.maximum(0,t-g1)*9))*dim; splat(buf,G,ice*g[:,None],V,big); g=SS((t-rg1)/.03)*(.9+2*np.exp(-np.maximum(0,t-rg1)*12))*dim; splat(buf,RG,ice*g[:,None],V,big)
    I=buf.reshape(H,W,3); q=I[::1].reshape(H//4,4,W//4,4,3).sum((1,3))/16; Q=blur(np.pad(q,((24,24),(24,24),(0,0))),1.6)[24:-24,24:-24]*1.5+blur(np.pad(q,((40,40),(40,40),(0,0))),9)[40:-40,40:-40]*2.0+blur(np.pad(big.reshape(H//4,W//4,3),((24,24),(24,24),(0,0))),1.1)[24:-24,24:-24]*.06; I=I*1.25+blur(I,.8)*1.1+np.maximum(0,up(Q)); O=1-np.exp(-I*1.5); lum=I.max(2,keepdims=True); O=O+(1-O)*np.clip((lum-1.2)/5,0,1)*.8
    edge=carx(2.3-4.6*(t-.05)/.48); s=1/(1+np.exp((edge+30-xx)/26*(1 if carx(-2)>carx(2) else -1))); s=np.clip(s,0,1)*(1-SS((t-.42)/.25)); s=1 if t<.05 else s; zoom=car
    O=1-(1-O)*(1-zoom*s)
    if t>1.94: k=SS((t-1.95)/.10); fl=math.exp(-max(0,t-2.0)*9)*(t>1.98); O=1-(1-O*(1-k*.9))*(1-end*k); O=np.minimum(1,O+fl*(blur(end[::4,::4],6).repeat(4,0).repeat(4,1))*1.1)
    return (np.clip(O+rng.normal(size=(H,W,1))*.010,0,1)*255+.5).astype('uint8')
if __name__=='__main__':
    if sys.argv[1]=='sheet':
        T=[0,.2,.4,.6,.8,1.0,1.2,1.4,1.6,1.8,1.96,2.1]; o=Image.new('RGB',(3*640,4*360))
        for i,t in enumerate(T): o.paste(Image.fromarray(frame(t)).resize((640,360)),((i%3)*640,(i//3)*360))
        o.save(f'{C}/out/film.jpg',quality=88)
    else:
        import os; os.makedirs(f'{C}/fr',exist_ok=True); a_,b_=int(sys.argv[2]),int(sys.argv[3])
        for i in range(a_,b_): Image.fromarray(frame(min(2.9,max(0,i/FPS-.5)))).save(f'{C}/fr/{i:04d}.png')
