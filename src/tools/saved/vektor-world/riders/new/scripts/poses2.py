ICE=dict(hip=(.050,1.041,0),pelvis=(-3,8,4.8),waist=(-3,4,.5),chest=(3,-4,-3.6),neck=(-3,-8,-1.5),head=(-2,-14,1.5),thigh=1.265,shin=1.255,arm=1.08,trunk=.98,
 R=dict(ankle=(.108,.102,.045),knee=(.14,0,-1),foot=(0,-4,0),upper=(.28,-1,.15),fore=(.05,-1,-.30),ftwist=0,curl=44),
 L=dict(ankle=(-.235,.102,-.140),knee=(-.42,0,-1),foot=(0,14,0),upper=(-.33,-1,.12),fore=(-.04,-1,-.24),ftwist=0,curl=44))
# the game's own rest pose and bone lengths (afoot.js REST): from here the 25 bones carry him
_a=dict(ankle=(.106,.100,.014),knee=(.0,0,-1),foot=(0,-3,0),upper=(.080,-.277,.016),fore=(.050,-.258,-.040),sh=(-.008,0,0),htwist=0,ftwist=-38,curl=205,grab=((0,-1,0),(0,0,1),(.316,.893,-.041)))
_m=lambda d:{**d,'ankle':(-d['ankle'][0],*d['ankle'][1:]),'foot':(0,3,0),'upper':(-d['upper'][0],*d['upper'][1:]),'fore':(-d['fore'][0],*d['fore'][1:]),'sh':(.008,0,0),'ftwist':-d['ftwist'],'grab':(d['grab'][0],d['grab'][1],(-d['grab'][2][0],*d['grab'][2][1:])),'knee':(-d['knee'][0],*d['knee'][1:])}
GAME=dict(hip=(0,.945,0),pelvis=(0,0,0),waist=(0,0,0),chest=(0,0,0),neck=(0,0,0),head=(0,0,0),thigh=1.138,shin=1.075,arm=1.055,trunk=.985,R=_a,L=_m(_a))

def _v(base,**k): d={**base}; [d.__setitem__(a,({**d[a],**b} if isinstance(b,dict) else b)) for a,b in k.items()]; return d
# quiet: heads upright (only turned about the upright axis), feet close, arms near the body
_q=dict(neck=(0,0,0),head=(0,0,0))
_r=lambda x,z=0,yaw=-6,c=40,u=.20: dict(ankle=(x,.102,z),knee=(x*1.1,0,-1),foot=(0,yaw,0),upper=(u,-1,.10),fore=(.02,-1,-.20),curl=c)
_l=lambda x,z=0,yaw=6,c=40,u=.20: dict(ankle=(-x,.102,z),knee=(-x*1.1,0,-1),foot=(0,yaw,0),upper=(-u,-1,.10),fore=(-.02,-1,-.20),curl=c)
_s=dict(pelvis=(-2,0,0),waist=(-3,0,0),chest=(3,0,0),**_q)
ICESTAND=_v(ICE,**{**_s,'hip':(.030,1.048,0),'pelvis':(-2,4,3.0),'waist':(-3,2,.4),'chest':(3,0,-2.4),'neck':(0,-5,0),'head':(0,-10,0)},R=_r(.100,.02),L=_l(.120,-.085,12))
RED=_v(ICE,**{**_s,'hip':(0,1.050,0)},R=_r(.118,0,-9),L=_l(.118,0,9))
AMBER=_v(ICE,**{**_s,'hip':(-.030,1.048,0),'pelvis':(-2,-4,-3.4),'waist':(-3,-2,-.4),'chest':(3,2,2.6),'neck':(0,6,0),'head':(0,12,0)},R=_r(.105,-.085,-12,36,.17),L=_l(.082,.02,5,36,.17))
BLUE=_v(ICE,**{**_s,'hip':(0,1.054,0)},R=_r(.085,0,-5),L=_l(.085,0,5))
GREEN=_v(ICE,**{**_s,'hip':(0,1.050,0),'neck':(0,-6,0),'head':(0,-13,0)},R=_r(.095,.02,-6),L=_l(.105,-.05,9))
ROSE=_v(ICE,**{**_s,'hip':(0,1.050,0)},R=_r(.085,0,-6,36,.17),L=_l(.085,-.02,6,36,.17))
