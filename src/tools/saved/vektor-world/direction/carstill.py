import sys; sys.path.insert(0,'/tmp/claude-0/s/358011932596/scratchpad/night/field/concept'); from kit import *
import bpy
reset(1280,720,40); sky('#04050a','#120d16','#1c1420'); glass(size=300,plate=0,tint=(.012,.012,.015),rough=(.06,.3),puddle=.4,wave=.05)
d=json.load(open(f'{C}/m/vespera.json')); inv={v:k for k,v in d['SLOT'].items()}
M=dict(PAINT=mat('w',(.75,.75,.73),.28,0,coat=1),STRIPE=mat('w2',(.7,.7,.7),.3,0,coat=1),TRIM=mat('t',(.012,.012,.014),.4),RUBBER=mat('ru',(.01,.01,.01),.7),METAL=mat('me',(.4,.41,.43),.3,1),HEAD=mat('he',(0,0,0),.4,0,(1,.93,.8),14),DRL=mat('dr',(0,0,0),.4,0,(1,.95,.85),10),TAIL=mat('ta',(0,0,0),.4,0,(1,.05,.03),8),RIM=mat('ri',(.5,.5,.5),.3,1),LENS=mat('le',(.01,.01,.012),.05,coat=1),CLOTH=mat('cl',(.03,.02,.02),.8),CALIPER=mat('ca',(.4,.02,.02),.4),RED=mat('rd',(.3,.01,.01),.3,coat=1),GLASS=mat('gl',(.006,.007,.009),.03,coat=1)); names=list(M)
for p in d['parts']:
    if not p['idx']: continue
    P=np.array(p['pos']).reshape(-1,3); V=np.stack([P[:,0],-P[:,2],P[:,1]],1); I=np.array(p['idx']).reshape(-1,3); me=bpy.data.meshes.new('b'); me.from_pydata(V.tolist(),[],I.tolist()); [me.materials.append(M[k]) for k in names]
    k=[names.index('GLASS') if p['glass'] else names.index(n) if (n:=inv.get(int(p['slot'][t]+.001),'TRIM')) in names else names.index('TRIM') for t in I[:,0]]; me.polygons.foreach_set('material_index',k); me.shade_smooth(); me.normals_split_custom_set_from_vertices([(a,-c,b) for a,b,c in np.array(p['nor']).reshape(-1,3).tolist()]); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o)
random.seed(4); B={c:Boxes() for c in ('#ff9a3c','#ff3d78','#38c8ff','#ffe2b0')}
for i in range(60): c=random.choice(list(B)); a=random.uniform(-1.3,1.3)+math.pi; r=random.uniform(50,120); B[c].add(math.sin(a)*r-8,math.cos(a)*r,random.uniform(2,24),random.uniform(.6,3),.4,random.uniform(.8,6))
[b.made('n'+c,glow(c,5,.1)) for c,b in B.items()]
def panel(x,y,z,w,h,p,c,look=(0,0,.6)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.energy=p; l.color=c; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=(x,y,z); o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(look)-Vector((x,y,z))).to_track_quat('-Z','Y')
panel(-6,3,4,1,5,260,(1,.72,.42)); panel(6,2,4,1,5,160,(.5,.7,1)); panel(0,0,6,2,5,160,(1,.9,.8))
lens((-3.9,6.1,1.05),(.35,.2,.72),fov=47); shoot('car0',fog=('#0a0810',140,.6),expo=1.0,flare=.12,bloom=.7)
