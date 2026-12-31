# the four poses on the game's own joints (joints.json, read from limbs() of saddle.js). Metres
import numpy as np
u=lambda v:np.array(v,float)/np.linalg.norm(v)
G=np.array([.366,.64,-.70]); gy=u((.256,-.077,-.964)); gz=np.array((.966,.062,.251)); gz=u(gz-gy*(gz@gy)); W=G-gy*.090+gz*.026
tarm=dict(shj=(.190,.8113,-.1966),wrist=tuple(W),elbow=(.092,-.21,-.17),foref=(0,1,0),handy=tuple(gy),handz=tuple(gz),grip=True)
tleg=dict(hipj=(.092,.700,.265),ankle=(.205,.365,.430),knee=(.098,-.345,-.255),toe=(.0149,-.2455,-.0086),up=(-.0,.0,-1))
TUCK=dict(at=(0,.700,.265),spine=[(-140,54),(0,58),(120,69),(260,79),(420,85),(520,83),(600,72),(760,50)],R={**tarm,**tleg},L={**tarm,**tleg},head=dict(pos=(0,.895,-.420),turn=(3,0,0)))
# at the grid: hands on the grips, chest up, he looks down the lane
rarm={**tarm,'shj':(.190,.955,-.128),'elbow':(.8,-.25,.35)}
READY=dict(at=(0,.700,.262),spine=[(-140,40),(0,46),(120,56),(260,62),(420,60),(520,58),(600,56),(760,52)],R={**rarm,**tleg},L={**rarm,**tleg},head=dict(pos=(0,1.112,-.352),turn=(-5,0,0)))
arm=dict(wrist=(.352,.955,-.075),elbow=(.35,0,1),armf=(0,0,-1),foref=(-.25,0,-1),handy=(.02,-1,-.16),handz=(1,.0,-.32))
leg=dict(ankle=(.150,.085,.012),knee=(.12,0,-1),kneef=(.16,0,-1),toe=(.17,0,-1))
STAND=dict(at=(0,.943,0),spine=[(-140,3),(0,3),(120,-3),(260,-3),(420,5),(560,15),(760,15)],R={**arm,**leg},L={**arm,**leg},head=dict(pos=(0,1.678,-.030),turn=(0,0,0)))
BESIDE=dict(at=(-.022,.938,0),yaw=0,roll=[(-140,-2.5),(0,-2.5),(150,1),(420,3.0),(600,1),(760,0)],spine=[(-140,2),(0,2),(120,-4),(260,-4),(420,5),(560,16),(760,16)],
 R=dict(wrist=(.372,.952,-.125),elbow=(.75,0,1),armf=(0,0,-1),foref=(-.3,0,-1),handy=(-.05,-1,-.22),handz=(1,.0,-.45),ankle=(.205,.087,-.075),knee=(.25,0,-1),kneef=(.36,0,-1),toe=(.42,0,-1)),
 L=dict(sh=(506,190,0),wrist=(.350,.965,-.055),elbow=(.6,0,1),armf=(0,0,-1),foref=(-.25,0,-1),handy=(-.02,-1,-.18),handz=(1,.0,-.4),ankle=(.150,.085,.03),knee=(.12,0,-1),kneef=(.2,0,-1),toe=(.24,0,-1)),head=dict(pos=(.004,1.675,-.033),turn=(3,-14,0)))
BOX=dict(beside=((-480,-20,-330),(480,1650,200)),stand=((-470,-20,-330),(470,1650,200)),tuck=((-470,70,-860),(470,1000,540)),ready=((-470,70,-860),(470,1150,540)))
ALL=dict(beside=BESIDE,stand=STAND,tuck=TUCK,ready=READY)
