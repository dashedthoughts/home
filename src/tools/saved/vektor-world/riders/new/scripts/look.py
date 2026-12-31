import sys; sys.path.insert(0,'.'); import numpy as np, figure as F, importlib, poses2, subprocess
from rkit import *
def make(who='male',pose='ICE',mats=True):
    d=np.load(f'worn-{who}.npz'); F.who(who); F.HAND=F.handframe(d['V'].astype(float)); b=F.Body(getattr(poses2,pose)); V,N=b(d['V'],d['N']); low=V[:,1].min(); V[:,1]-=low; return b,V,N,d['Q'],low
def grid(P): nv,nu=P.shape[:2]; i=np.arange(nv*nu).reshape(nv,nu); a,b=i[:-1],i[1:]; return np.stack([a,b,np.roll(b,-1,1),np.roll(a,-1,1)],-1).reshape(-1,4)
def head(b,low): 
    P,D=F.helmet(200,140); R,o,t,_=b.B['head']; c=np.array(HEAD); return ((P.reshape(-1,3)+c-o)@R.T+t)-[0,low,0],grid(P)
HEAD=(0,1.536,-.060)
if __name__=='__main__':
    what=sys.argv[1]; H=int(sys.argv[2]); reset(int(H*.62)*(4 if what!='one' else 1),H,int(sys.argv[3]) if len(sys.argv)>3 else 12)
    b,V,N,Q,low=make(); hv,hq=head(b,low); print('top',hv[:,1].max(),'heads',hv[:,1].max()/np.ptp(hv[:,1]),{k:np.round(v,2).tolist() for k,v in b.L['R']['joints'].items()})
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']
    if what=='line': m=mat('k',(0,0,0),1,spec=0); hm=m; bg.inputs[0].default_value=(1,1,1,1)
    else: m=mat('k',(.02,.022,.025),.42); hm=mat('h',(.002,.002,.003),.08,coat=1); bg.inputs[0].default_value=(.06,.07,.08,1)
    s.cycles.use_denoising=what!='line'
    for i,a in enumerate((166,90,-90,20)):
        r=bpy.data.objects.new('r',None); bpy.context.collection.objects.link(r); r.location=((i-1.5)*1.24,0,0); r.rotation_euler=(0,0,math.radians(a)); 
        me=mesh('s',V,Q,m,N,{},r,1); mesh('h',hv,hq,hm,None,{},r,1)
    if what!='line':
        for x in (-2.5,2.5):
            lamp((x*1.5,1.8,2.2),(0,0,1),1,3,160); 
            lamp((x*1.4,-3,2.4),(0,0,1),.5,3,90)
        for i in range(4):
            for q in (-.8,.8): lamp(((i-1.5)*1.24+q,-1.5,1.6),((i-1.5)*1.24,0,1),.2,1.8,6)
    # shape: machine looks along +y in Blender: camera stands before him at +y
    o=lens((0,9,1.02),(0,0,.96),20); ortho(o,1.24*4); s.render.image_settings.file_format='PNG'; s.view_settings.view_transform='Standard'; s.render.filepath=f'/tmp/claude-0/s/358011932596/scratchpad/night/field/riders/new/w/{what}.png'; bpy.ops.render.render(write_still=True)
