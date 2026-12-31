# The suit, second round: every plate is made of FLAT PLANES. A plane is typed as one place on the body and how high it stands there; it touches the body's own slope at that place.
# Millimetres. Trunk: x from the middle, s over the hip joint. Limbs: s down from the upper joint, w round the limb (0 in front, + to the outside). Shoulder cap: its own frame, o outwards, a up, f ahead
import numpy as np, sys, time
from solid import *
# name, region, chart, outline, least height, layer (1 satin panel, 2 plate, 3 matt shell, 4 gloss inlay, 5 pale metal), places of the planes [(x or s, s or w, height)]
PANELS=[
 ('breast','trunk','front',[(5,546),(50,550),(84,606),(126,606),(140,560),(150,500),(168,462),(200,428),(202,378),(150,338),(76,318),(5,312)],4,1,[(50,520,5),(56,430,5),(136,486,6),(134,410,6),(100,350,5),(184,408,5)]),
 ('ribs','trunk','front',[(74,308),(150,328),(202,366),(204,300),(190,226),(150,208),(94,206)],3.5,1,[(118,300,5),(178,310,5),(140,235,5)]),
 ('belly 1','trunk','front',[(-9,302),(58,304),(92,222),(-9,222)],3.5,1,[(34,264,5)]),
 ('belly 2','trunk','front',[(-9,215),(94,215),(76,142),(-9,142)],3.5,1,[(40,180,5)]),
 ('belly 3','trunk','front',[(-9,135),(76,135),(96,66),(62,16),(30,-34),(-9,-46)],3.5,1,[(40,84,5),(26,0,5)]),
 ('hip','trunk','front',[(102,122),(138,126),(148,104),(158,24),(148,-38),(116,-26),(98,60)],4,1,[(120,76,5),(140,40,5)]),
 ('blade','trunk','back',[(92,556),(98,596),(116,612),(134,606),(148,556),(160,500),(200,440),(204,366),(150,322),(92,336)],5,1,[(122,520,7),(110,430,7),(176,404,7),(136,350,6)]),
 ('back rib','trunk','back',[(88,328),(146,314),(202,356),(204,290),(184,222),(78,206)],4,1,[(110,268,6),(176,290,6)]),
 ('seat','trunk','back',[(116,84),(80,112),(74,196),(146,198),(172,190),(206,-10),(190,-62),(128,-94),(74,-92),(98,-48),(106,0)],4,3,[(140,120,5),(150,24,6),(120,-50,5)]),
 ('haunch','thigh','round',[(-90,70),(-96,150),(-90,250),(-10,262),(36,206),(34,110),(20,64),(-30,56)],4,1,[(-30,95,9),(-20,160,9),(-20,225,9),(10,130,7)]),
 ('keel','trunk','back',[(-9,98),(60,108),(100,96),(106,66),(98,-2),(88,-50),(56,-84),(-9,-94)],5,1,[(16,60,10),(60,30,9),(20,-40,9),(70,-50,7)]),
 ('arm shell','upper','round',[(66,-230),(66,230),(236,230),(248,120),(248,40),(240,-40),(228,-120),(228,-230)],4.5,1,[]),
 ('fore shell','fore','round',[(30,-26),(14,30),(2,84),(18,150),(52,182),(222,146),(238,78),(234,2),(130,-34)],5,2,[(60,-8,5),(60,46,7),(60,92,6),(60,146,5),(196,4,5),(196,60,6),(196,120,5)]),
 ('fore inside','fore','round',[(74,-48),(74,-104),(190,-100),(190,-44)],3,1,[]),
 ('thigh','thigh','round',[(60,8),(40,110),(58,190),(146,214),(320,190),(396,122),(402,56),(344,-14),(226,-50),(112,-46)],4,2,[(120,10,5),(130,60,5),(120,120,4),(120,184,4),(300,16,5),(260,72,5),(370,76,3),(300,150,4)]),
 ('thigh back','thigh','round',[(140,232),(136,330),(210,352),(338,326),(352,236),(326,208),(160,230)],3.5,1,[]),
 ('shin','shin','round',[(74,-22),(70,0),(74,22),(100,48),(256,44),(322,30),(332,0),(322,-24),(256,-34),(100,-38)],5,2,[(120,-22,6),(120,24,6),(290,-18,5),(290,20,5)]),
 ('calf','shin','round',[(70,96),(60,150),(76,184),(76,254),(112,270),(218,256),(250,206),(250,156),(218,98),(108,78)],3.5,1,[]),
 ('shaft back','shin','round',[(300,92),(284,182),(300,272),(352,268),(362,182),(352,96)],4.5,2,[(326,140,5),(326,224,5)]),
 ('shaft low','shin','round',[(359,98),(370,182),(359,266),(398,262),(402,182),(398,102)],4,1,[]),
 ('tongue','shin','round',[(338,-60),(342,0),(338,60),(384,66),(392,0),(384,-66)],4.5,1,[(364,-24,5),(364,24,5)]),
 ('foot plate','foot','profile',[(92,34),(108,92),(40,140),(6,140),(2,90),(20,58),(52,34)],5,1,[]),
 ('heel cup','foot','profile',[(-100,13),(-100,88),(-40,102),(-14,76),(-22,38),(8,13)],6,1,[]),
 ('hand back','hand','hand',[(-30,30),(-35,72),(-22,84),(24,88),(38,74),(29,30)],4.5,2,[]),
]
# plates on a joint, in the joint's own frame: outline, planes as (normal, distance from the joint), layer
CAPS=[
 ('cap',[((.26,.966,.0),67),((.985,.17,0),80),((.74,.67,0),86),((.73,.10,.67),82),((.73,.10,-.67),82),((.08,.16,.985),75),((.08,.16,-.985),75),((.12,.74,.66),89),((.12,.74,-.66),89)],2),
 ('kneecap',None,2),('elbowcap',None,2)]
KNEE=[(-66,-26),(-66,26),(-36,50),(14,50),(58,32),(74,12),(74,-12),(58,-32),(14,-50),(-36,-50)]; ELBOW=[(-44,-18),(-44,18),(-14,36),(30,30),(50,12),(50,-12),(30,-30),(-14,-36)]
SEAMS=[ # region, chart, line, half width: cut to the knit
 ('trunk','front',[(4,452),(60,446),(126,452),(204,436)],3),('trunk','back',[(92,430),(150,418),(208,400)],3),
 ('upper','round',[(206,-230),(206,-60),(214,60),(206,230)],3),('thigh','round',[(236,-70),(222,60),(240,230)],3),('fore','round',[(150,-40),(166,60),(148,176)],3),('shin','round',[(186,-60),(200,0),(186,70)],3),('foot','profile',[(62,20),(72,140)],3)]
SLOTS=[('fore','fore shell',[(58,64),(58,112),(122,106),(122,66)]),('shin','shin',[(112,-14),(112,16),(168,14),(168,-12)])] # windows in a plate, a gloss inlay lies in each
PALES=[('fore','fore shell',[(66,70),(66,75),(112,75),(112,70)]),('cap1','upper',[(51,58),(51,122),(56,122),(56,58)]),('cap2','upper',[(51,-40),(51,-6),(56,-6),(56,-40)]),('band','upper',[(222,66),(222,72),(235,72),(235,66)]),('band','upper',[(222,82),(222,88),(235,88),(235,82)]),('band','upper',[(222,98),(222,104),(235,104),(235,98)])]
SPINE=[(112,250),(262,398),(410,556)]; HW=lambda s:np.interp(s,(112,350,520,556),(60,82,84,64)) # three scales, foot and head of each; half width
# region, chart, points (typed, with the width in mm), height over what lies there, class, name of the plate it is sunk into
AB=[(132,540,9),(114,478,14),(58,384,14),(48,346,9)]; AL=[(50,328,8),(68,290,13),(104,226,13),(104,196,11),(84,138,8)]; BK=[(104,566,9),(122,522,13),(122,428,14),(172,376,14),(172,300,13),(134,222,12),(134,150,11),(152,92,7)]
LINES=[
 ('A breast','trunk','front',AB,-3,9,'breast'),('A belly','trunk','front',AL,-3,9,'*front'),('A back','trunk','back',BK,-3,9,'*back'),
 ('B cap','cap','capf',[(2,54,8),(-2,20,11),(16,-20,11),(22,-34,6)],-3,5,'cap'),
 ('B arm','upper','round',[(84,118,5),(112,104,9),(176,104,9),(212,126,5)],-3,5,'arm shell'),
 ('B fore','fore','round',[(36,8,6),(70,34,10),(124,24,10),(218,46,6)],-3,5,'fore shell'),
 ('B thigh','thigh','round',[(74,96,6),(174,46,11),(230,46,11),(380,98,6)],-3,5,'thigh'),
 ('B shin','shin','round',[(82,56,5),(108,40,9),(230,38,9),(314,24,5)],-3,5,'shin'),
 ('B foot','foot','profile',[(-10,88,5),(-6,42,8),(44,24,8),(94,22,4)],2.0,5,None),
 ('C collar','collar','collar',[(30,4,4.5),(56,4,4.5),(72,-10,4.5)],-1.5,2.5,'collar'),
 ('C hand','hand','hand',[(26,34,4),(30,60,4),(16,82,4)],3.2,2.5,None)]
def clip(l,low=206):
    """the lines of the back stop where the seat shell begins"""
    if l[2]!='back': return l
    Q=l[3]; o=[]
    for a,b in zip(Q,Q[1:]+[None]):
        if a[1]>=low: o.append(a)
        if b is not None and (a[1]>=low)!=(b[1]>=low): t=(a[1]-low)/(a[1]-b[1]); o.append(tuple(round(x+(y-x)*t,1) for x,y in zip(a,b)))
    return l[:3]+(o,)+tuple(l[4:]) if len(o)>1 else None
def rider(who):
    """the same grooves on every rider; only which of them burn is his own"""
    rest=[l for l in LINES if not l[0].startswith('A ')]; f=lambda Q,s=(1,-1),on='*front':('A x','trunk','front',Q,-3,9,on,s); b=lambda Q,s=(1,-1):('A y','trunk','back',Q,-3,9,'*back',s)
    A=dict(ICE=[f(AB),f(AL),b(BK)],
     RED=[f([(132,540,9),(114,478,14),(96,446,14)]),f([(78,416,14),(58,384,14),(48,346,9)]),f([(50,328,8),(68,290,13),(82,266,13)]),f([(98,238,13),(104,226,13),(104,196,11),(84,138,8)]),b([(104,566,9),(122,522,13),(122,462,14)]),b([(126,424,14),(172,376,14),(172,340,13)]),b([(166,286,13),(134,222,12)]),b([(134,184,11),(134,150,11),(152,92,7)])],
     AMBER=[f([(56,506,8),(112,502,14),(112,474,14),(58,384,14),(48,346,9)]),f(AL),b([(100,470,9),(122,506,14),(122,428,14),(172,376,14),(172,300,13),(134,222,12),(134,150,11),(152,92,7)])],
     BLUE=[f(AL),f([(66,398,14),(58,384,14),(48,346,9)]),b([(172,376,14),(172,300,14),(134,222,14),(134,150,13),(152,92,8)])],
     GREEN=[f(AB),f(AL),b(BK),f([(140,466,7),(92,388,7)]),f([(100,300,7),(128,244,7)]),b([(100,520,7),(100,418,7),(150,366,7),(150,318,7)]),b([(138,276,7),(112,216,7),(112,160,7)])],
     ROSE=[f(AB,(-1,)),f(AL,(-1,)),b(BK,(-1,)),f([(132,540,9),(114,478,14),(96,446,14)],(1,)),b([(104,566,9),(122,522,13),(122,462,14)],(1,)),b([(134,184,11),(134,150,11),(152,92,7)],(1,))])
    return [clip(l) for l in rest+A[who] if clip(l)]
RULE=dict(kneecap=1,elbowcap=1,cap=1,upper=55,fore=46,thigh=85,shin=58,trunk=1,foot=1,hand=1)
# ---- the planes: found once, on the man standing
PL={}
def base_man():
    import poses; m=Man(poses.STAND)
    for name,reg,ch,Q,h,L,pt in PANELS:
        out=[]
        for a,b,e in pt:
            if reg=='trunk': sg=1 if ch=='front' else -1; n_=lambda A,s:np.array([np.interp(s,m.S,A[:,k]) for k in range(3)]); o=m.on(b,a,0); f=n_(m.Fr,b)*sg; rk='trunk'; ax=lambda q:(n_(m.X,b),n_(m.T,b),n_(m.Fr,b)); org=(a,b,0)
            else:
                A,W,f0,u0=m.sides['R'][reg]; an=b/RULE[reg]; o=A+W*a; f=f0*np.cos(an)+u0*np.sin(an); rk=reg+'R'; ax=lambda q:(u0,W,f0)
            t=np.arange(0,260,1.); d=ask(m,o+f*t[:,None])[1][rk][0]; k=np.argmax(d>0); q=o+f*t[k]; r=lambda p:ask(m,p)[1][rk][0].astype(float); g=(r(q+np.eye(3)*4)-r(q-np.eye(3)*4))/8; g/=np.linalg.norm(g); _,R=ask(m,q[None]); loc=np.array([float(R[rk][j][0]) for j in (1,2,3)]); out.append((np.array([g@v for v in ax(0)]),loc,e))
        PL[name]=out
    # the ridge the scales of the spine lie on
    S=np.arange(100,570,2.); best=[]
    for s in S:
        y=[]
        for x in (0,16,32,46):
            o=m.on(s,x,0); f=-np.array([np.interp(s,m.S,m.Fr[:,k]) for k in range(3)]); t=np.arange(20,200,1.); d=ask(m,o+f*t[:,None])[1]['trunk'][0]; y.append(t[np.argmax(d>0)])
        best.append(max(y))
    PL['ridge']=(S,np.convolve(np.pad(best,8,'edge'),np.ones(17)/17,'valid'))
def fold(u,s,v,planes,r=3):
    G=None
    for n,q,e in planes: g=((u-q[0])*n[0]+(s-q[1])*n[1]+(v-q[2])*n[2]-e).astype(F); G=g if G is None else smax(G,g,r)
    return G
def capbody(R):
    d,o,a,f=R; G=None
    for n,e in CAPS[0][1]: g=(o*n[0]+a*n[1]+f*n[2]-e).astype(F); G=g if G is None else smax(G,g,6)
    return G
def capedge(R):
    d,o,a,f=R; return smax(smax(-50+.30*np.abs(f)-a-.10*o,-12-.10*a-.08*np.abs(f)-o,5),-(a+80),4)
def tops(D,R,names=None):
    """how high every plate stands: minus = under its surface"""
    T={}
    for name,reg,ch,Q,h,L,pt in PANELS:
        if names and name not in names: continue
        for rk in ([reg] if reg=='trunk' else [reg+'R',reg+'L']):
            if rk not in R: continue
            d,u,s,v=R[rk]; G=fold(np.abs(u) if reg=='trunk' else u,s,v,PL[name]) if pt else None
            T[name,rk]=D-h if G is None else np.maximum(smin(G,D-max(1.5,h-3),4),D-(15 if name in('seat','keel','haunch') else 24))
    for n in 'RL':
        if not names or 'cap' in names: T['cap','cap'+n]=np.minimum(capbody(R['cap'+n]),np.maximum(D-5,capbody(R['cap'+n])-9))
    return T
def collar(R):
    d,u,s,v=R['trunk']; t=s-566; hi=636-.30*v; return smax(d-7.5,np.maximum(np.maximum(566-.12*v-s,s-hi),np.abs(u)-100+(s-585)*.35),5),hi-s
def knee(R,which):
    d,u,s,v=R[which] # u aside, s along, v out
    P=[((0,0,1),69),((0,-.50,.866),71),((0,.42,.907),73),((.66,.10,.745),66),((-.66,.10,.745),66)] if 'knee' in which else [((0,0,1),52),((0,-.5,.866),54),((0,.5,.866),56),((.75,0,.66),48),((-.75,0,.66),48)]
    G=None
    for n,e in P: g=(u*n[0]+s*n[1]+v*n[2]-e).astype(F); G=g if G is None else smax(G,g,3)
    return G
def toe(R):
    d,u,s,y=R; P=[((0,.97,.24),205),((.86,.51,0),130),((-.86,.51,0),118),((0,.36,.93),106),((.42,.34,.84),108),((-.42,.34,.84),104)]; G=None
    for n,e in P: g=(u*n[0]+s*n[1]+y*n[2]-e).astype(F); G=g if G is None else smax(G,g,4)
    return G
def shapes(man,P):
    if not PL: base_man()
    D,R=ask(man,P); far=lambda:np.full(len(P),1e3,F); LAY={k:far() for k in (1,2,3,4,5)}; names=[k for k in R if 'cap' not in k]; dist=np.stack([R[k][0] for k in names]); two=np.partition(dist,1,axis=0)[:2]; lo=dist.argmin(0); T=tops(D,R)
    def own(k): i=names.index(k); o=np.where(lo==i,two[1],two[0]); return (dist[i]-o)*.5+5
    seen={}
    def at(reg,ch,rk):
        q=(rk,ch)
        if q not in seen: seen[q]=chart(ch,R[rk],RULE[reg])
        return seen[q]
    def signed(reg,ch,rk,Q):
        a,b,c=at(reg,ch,rk); d=poly(a,b,Q)
        if ch=='round':
            C=2*np.pi*RULE[reg]
            if max(q[1] for q in Q)-min(q[1] for q in Q)<C: d=np.minimum(d,np.minimum(poly(a,b-C,Q),poly(a,b+C,Q)))
        return d,c
    def along(reg,ch,rk,Q):
        a,b,c=at(reg,ch,rk); Q=[q[:2] for q in Q]; d=way(a,b,Q)
        if ch=='round': C=2*np.pi*RULE[reg]; d=np.minimum(d,np.minimum(way(a,b-C,Q),way(a,b+C,Q)))
        return np.where(c>14,1e3,d)
    put=lambda L,d:LAY.__setitem__(L,np.minimum(LAY[L],d))
    for reg in ('trunk','upper','fore','thigh','shin','foot','hand'):
        for rk in ([reg] if reg=='trunk' else [reg+'R',reg+'L']):
            O=own(rk); cut=far(); can=far(); cp=None
            for r,c,Q,w in SEAMS:
                if r==reg: cut=np.minimum(cut,along(r,c,rk,Q)-w)
            for l in LINES:
                if l[1]==reg: can=np.minimum(can,along(l[1],l[2],rk,l[3])-(max(q[2] for q in l[3])/2+2.5))
            for n,r,c,Q,h,L,pt in PANELS:
                if r!=reg: continue
                sd,beyond=signed(r,c,rk,Q); sd=smax(sd,beyond,4) if c!='round' else sd; off=O-(12 if n in('hip',) else 22 if n in ('breast','blade') else 999 if n in ('seat','keel') else 30 if n=='haunch' else 45 if n in('shaft back','shaft low','tongue') else 0); sd=smax(sd,off,5)
                if n=='arm shell': sd=smax(sd,-capedge(R['cap'+rk[-1]])+18-1e3*0,3) if False else sd
                top=T[n,rk]; e=5 if L!=2 else 6; d=smax(top,sd,e)
                d=smax(d,-(cut),2) if n not in('keel',) else d
                d=smax(d,-smax(can,-(top+3.4),1),1.6)
                for r2,pn,Q2 in SLOTS:
                    if pn==n: w,_=signed(reg,'round',rk,Q2); d=smax(d,-smax(w,-(top+4.5),1),1.6); put(4,np.maximum(smax(top+3.2,w+1.2,1.5),-(D+4)))
                for r2,pn,Q2 in PALES:
                    if pn==n: w,_=signed(reg,'round',rk,Q2); put(5,np.maximum(smax(top+2.0,w,1),-(D+4)))
                put(L,np.maximum(d,-(D+14)))
    # the spine: three scales like roof tiles, flat on top, sides broken down; each ends in a step of ten
    d,u,s,v=R['trunk']; ax=np.abs(u); rg=np.interp(s,*PL['ridge']).astype(F); r0=T['x']=None
    for j,(a,b) in enumerate(SPINE):
        va,vb=np.interp(a+6,*PL['ridge'])+17,np.interp(b-6,*PL['ridge'])+7; mid=(a+b)/2; vm=max((va+vb)/2,np.interp(np.arange(a+10,b-10,6),*PL['ridge']).max()+6 if j==1 else 0)
        h=np.interp(s,(a,b),(va,vb)).astype(F); t=smax(-v-h,.93*(-v-h)+.36*(ax-36),4); t=smax(t,.62*(-v-h)+.78*(ax-HW(s)+13).astype(F),4); t=smin(t,D-4,4); e=smax(np.maximum(a+ .18*ax-s, s-b-.18*ax),ax-HW(s).astype(F),3); q=np.maximum(smax(smax(t,e,5),v+10,3),-(D+14)); put(1 if j!=9 else 2,q)
    T.pop('x')
    # a pale strip at the foot of the spine
    put(5,np.maximum(smax(D-5,np.maximum(np.maximum(100-s+.18*ax,s-105-.18*ax),np.maximum(ax-52,v+10)),1),-(D+4)))
    # shoulder: cap, gap with a gloss ring, arm shell
    for n in 'RL':
        c=R['cap'+n]; top=T['cap','cap'+n]; d=smax(smax(top,capedge(c),6),-(D+10),2); d=smax(d,-(c[2]+90),3)
        _,o,a,f=c; w=way(o,a,[q[:2] for q in LINES[3][3]]); can=np.where(f>18,w-8,1e3); d=smax(d,-smax(can,-(top+3.4),1),1.6); put(2,d)
        d,u,s,v=R['upper'+n]; ring=smax(D-3,np.maximum(40-s,s-62),2); put(4,np.maximum(np.maximum(ring,-(D+4)),own('upper'+n)-8)); 
        band=smax(D-6.6,np.maximum(219-s,s-238),2); a_=np.arctan2(u,v)*55; put(4,np.maximum(np.maximum(band,np.abs(a_-85)-46),-(D+4)))
        for nm,pn,Q in PALES:
            if pn=='upper': put(5,np.maximum(smax(D-(7.8 if nm=='band' else 4.4),poly(s,a_,Q),1),-(D+4)))
        # yoke: a strap on the chest bone, 20 wide, over the gap
        d,u,s,v=R['trunk']; sg=1 if n=='R' else -1; x=u*sg; yk=smax(D-7,np.abs(x-148-(560-np.clip(s,430,580))*.10)-12,5); yk=np.maximum(smax(yk,np.maximum(452-s,s-640),4),-(D+14)); put(1,np.maximum(yk,-x+60))
        # knee, elbow, toe
        for w,Q,h in (('kneecap',KNEE,7),('elbowcap',ELBOW,6)):
            G=knee(R,w+n); _,u2,s2,v2=R[w+n]; sd=smax(poly(s2,u2,Q),14-v2,4); put(2,np.maximum(smax(np.maximum(smin(G,D-h,4),D-20),sd,6),-(D+14)))
        d,u,s,y=R['foot'+n]; G=smin(toe(R['foot'+n]),D-4,4); sd=smax(np.maximum(108+.25*np.abs(y-50)-s,13-y),D-22,2); put(2,np.maximum(smax(G,sd,5),-(D+16)))
        sl=smax(np.minimum(d-3,smax(toe(R['foot'+n]),108-s,3)-1.5),np.maximum(y-16,-y),2.5); put(3,sl)
        e,x,s,z=R['hand'+n]; hx=z; cu=smax(e-6,np.abs(s-6)-13,3); put(1,np.maximum(cu,-(e+9)))
        for i,fx in enumerate((30,9.5,-11,-30)): put(1,np.maximum(smax(e-2.6,np.maximum(poly(hx,s,[(fx-7,93),(fx-7,112),(fx+7,112),(fx+7,93)]) if not man.sides[n]['grip'] else np.maximum(np.abs(hx-fx)-7,np.abs(s-88)-9),-x-2),1.4),-(e+9)))
    c,under=collar(R); g=np.abs(under-26)-2.5; put(1,np.maximum(smax(c,-smax(g,-(R['trunk'][0]-5),1),1.5),-(D+14)))
    return np.stack([D,LAY[1],LAY[2],LAY[3],LAY[4],LAY[5]],1),R,lo,names
def ribs(D,R,lo,names):
    """where the knit shows ribs, and which way they run"""
    n=len(D); ph=np.zeros(n,F); m=np.zeros(n,F); ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
    for i,k in enumerate(names):
        q=lo==i; d,u,s,v=R[k]; r=k[:-1] if k!='trunk' else k; ph[q]=s[q]
        if r=='trunk': f=ss(100,112,s)*ss(222,210,s)*ss(60,90,np.abs(u))
        elif r=='upper': f=ss(232,242,s)
        elif r=='fore': f=ss(46,34,s)
        elif r=='thigh': f=np.maximum(ss(366,378,s),ss(70,40,s)*ss(-10,30,v))
        elif r=='shin': f=ss(72,60,s)*ss(30,0,v)
        elif r=='foot': f=ss(50,60,v)*ss(40,10,s)
        else: f=np.zeros(n,F)
        m[q]=f[q]
    return ph,m
REACH=dict(trunk=250,upper=110,fore=90,hand=46,thigh=130,shin=100,foot=78,cap=110,collar=110)
def surf(man,on,rk,p):
    D,R=ask(man,p)
    if on is None: return D
    if on=='collar': return R['trunk'][0]-7.5
    T=tops(D,R); 
    if on in('*back','*front'): return np.minimum.reduce([t for (n,k),t in T.items() if n in ('breast','ribs','blade','back rib','hip back')]+[R['trunk'][0]-2.5])
    return T[on,rk]
def ribbon(man,Ls=LINES):
    """every light as its own thin strip, laid on the plate it is sunk into"""
    if not PL: base_man()
    out=[]
    for row in Ls:
        n,reg,ch,Q,lift,cl,on=row[:7]; sides=row[7] if len(row)>7 else (1,-1); Q=np.array(Q,float); seg=np.hypot(*np.diff(Q[:,:2],axis=0).T); t=np.concatenate([[0],np.cumsum(seg)]); T=np.unique(np.concatenate([np.arange(0,t[-1],5),t])); T=T[np.concatenate([[True],np.diff(T)>1.2])]; T[-1]=t[-1]; a,b,w=(np.interp(T,t,Q[:,i]) for i in range(3))
        for sg in sides:
            m=np.array([sg,1,1]); side='R' if sg>0 else 'L'; J=[]
            if reg in('trunk','collar'):
                fr=np.stack([np.interp(b if reg=='trunk' else 610+b,man.S,man.Fr[:,k]) for k in range(3)],1)
                if reg=='trunk': J.append((np.array([man.on(s,x*sg,0) for x,s in zip(a,b)]),fr*(1 if ch=='front' else -1),sg))
                else: an=np.radians(a); X=np.array([man.on(610,1,0)-man.on(610,0,0)]); J.append((np.array([man.on(612+y,0,0) for y in b]),fr*np.cos(an)[:,None]+X*np.sin(an)[:,None]*sg,sg))
            else:
                A,W,f0,u0=man.sides[side][reg]
                if ch=='profile': J=[((A+W*a[:,None]+f0*(b-ANK)[:,None])*m,np.tile(u0*m*q,(len(a),1)),sg*q) for q in (1,-1)]
                elif ch=='hand': J.append(((A+W*b[:,None]+u0*a[:,None])*m,np.tile(f0*m,(len(a),1)),sg))
                elif ch=='capf': J.append(((A+u0*a[:,None]+W*b[:,None])*m,np.tile(f0*m,(len(a),1)),sg))
                else: an=b/RULE[reg]; J.append(((A+W*a[:,None])*m,(f0*np.cos(an)[:,None]+u0*np.sin(an)[:,None])*m,sg))
            for o,f,s_ in J: out.append((lambda p,on=on,rk=reg+side:surf(man,on,rk,p),o,f,w,lift,cl,s_,REACH[reg]))
    V=[];Fc=[];cls=[];c=0
    for ds,o,f,w,l,cl,sg,rc in out:
        P,q=strip(ds,o,f,w,l,sg,rc); V.append(P); Fc.append(q+c); cls+= [cl]*len(q); c+=len(P)
    return np.concatenate(V),np.concatenate(Fc),np.array(cls,float)
def strip(ds,o,f,w,l,sg,rc):
    k=len(o); st=np.linspace(1,0,45); hit=np.zeros(k); done=np.zeros(k,bool); every=np.concatenate([o+f*(t*rc) for t in st]); d=ds(every).reshape(45,k)-l
    for j in range(1,45): h=(d[j]<0)&~done; hit[h]=st[j]*rc; done|=h
    lo,hi=hit,hit+rc/44
    for _ in range(9): mid=(lo+hi)/2; d=ds(o+f*mid[:,None])-l; lo=np.where(d<0,mid,lo); hi=np.where(d<0,hi,mid)
    C=o+f*((lo+hi)/2)[:,None]; g=lambda p:ds(np.concatenate([p+e for e in np.eye(3)*2.5]+[p-e for e in np.eye(3)*2.5])).reshape(6,-1); G=lambda p:(lambda q:(q[:3]-q[3:]).T/5)(g(p)); N=G(C); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    t=np.gradient(C,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; s=np.cross(N,t); s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-9; sk=np.zeros(k); sk[0]=.45; sk[-1]=-.45; X=np.concatenate([C+s*(e*w/2)[:,None]+t*(sk*w*e*sg*.9)[:,None] for e in (-1,-.5,0,.5,1)])
    for _ in range(3): q=G(X); X=X-q*((ds(X)-l)/np.maximum((q*q).sum(1),.2))[:,None]
    return X,np.array([(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i) for j in range(4) for i in range(k-1)])
NAMES=('base','panel','plate','matt','gloss','pale')
def build(pose,box,out,h=2.4,what='solid',tile=None,who='ICE'):
    man=Man(pose); t=time.time()
    if what=='lines': P,Fc,cl=ribbon(man,rider(who)); np.savez(out,P=P,F=Fc,c=cl); print(out,len(P),round(time.time()-t,1)); return
    G,lo,_=nets(lambda P:shapes(man,P)[0],box,h,tile=tile); res={}
    from scipy.ndimage import map_coordinates
    for n,g in zip(NAMES,G):
        V,Fc=skin(g,lo,h)
        if tile: # each slice keeps only its own faces, so that no seam shows
            n1=int(np.ceil((box[1][1]-box[0][1])/h))+1; e=np.linspace(0,n1-1,tile[1]+1).astype(int); y=V[Fc,1].astype(np.float64).mean(1); Fc=Fc[(y>=box[0][1]+e[tile[0]]*h if tile[0] else y>-1e9)&(y<box[0][1]+e[tile[0]+1]*h if tile[0]<tile[1]-1 else y<1e9)]; us,iv=np.unique(Fc,return_inverse=True); V=V[us]; Fc=iv.reshape(-1,4)
        gx=np.gradient(np.clip(g,-60,60)); q=(V-lo)/h; N=np.stack([map_coordinates(c,q.T,order=1,mode='nearest') for c in gx],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; res[n+'P']=V; res[n+'F']=Fc.astype(np.int32); res[n+'N']=N.astype(F)
    ph=[];m=[]
    for i in range(0,len(res['baseP']),300000): D,R=ask(man,res['baseP'][i:i+300000]); d=np.stack([R[k][0] for k in R if 'cap' not in k]); a,b=ribs(D,R,d.argmin(0),[k for k in R if 'cap' not in k]); ph.append(a); m.append(b)
    np.savez(out,ph=np.concatenate(ph) if ph else np.zeros(0),m=np.concatenate(m) if m else np.zeros(0),**res); print(out,{n:len(res[n+'P']) for n in NAMES},round(time.time()-t,1))
