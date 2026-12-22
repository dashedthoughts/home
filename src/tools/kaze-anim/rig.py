"""KAZE animation rig. A person of about 100 units, built from bones, driven by numbers.
World axes: +X the way he faces (screen right), +Y up, +Z towards the viewer. His right hand is on the viewer's side.
Angles are degrees. A pose is a flat dict of numbers so that every one of them can be eased on its own curve."""
import numpy as np
D2R = np.pi / 180

def rx(a): c, s = np.cos(a*D2R), np.sin(a*D2R); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c, s = np.cos(a*D2R), np.sin(a*D2R); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c, s = np.cos(a*D2R), np.sin(a*D2R); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def unit(v): n = np.linalg.norm(v); return v/n if n > 1e-9 else v*0
# body frame columns: forward, up, right(+Z). yaw>0 turns the chest towards the viewer, pitch>0 bends forward, roll>0 leans to the viewer
def frame(yaw, pitch, roll): return ry(-yaw) @ rz(-pitch) @ rx(roll)

BODY = dict(thigh=26.5, shank=25.5, ankle=4.0, foot=8.6, toe=4.2, heel=3.2, hipw=5.0,
            waist=8.6, chest=11.6, neckb=8.6, neck=2.3, shw=10.6, shy=-1.6, upper=16.0, fore=14.0, hand=4.2, headr=5.6, girth=1.0, head=.80)

REST = dict(
    x=0., y=50., z=0., yaw=28., pitch=2., roll=0.,           # pelvis
    sb=4., st=0., sr=0.,                                     # spine: bend, twist (chest yaw relative to pelvis), side
    hp=0., hy=8., hr=0.,                                     # head: absolute pitch (+ = looks down), yaw, roll
    rfx=6., rfy=0., rfz=5., rfp=0., rfa=12., rk=10.,          # right foot: ankle over the ground point, pitch(+ = toes up), yaw out, knee out
    lfx=-8., lfy=0., lfz=-5., lfp=0., lfa=14., lk=10.,
    # hands. Polar around the shoulder, in a frame that turns with the chest yaw only: r = reach, a = angle (0 forward, 90 up, -90 down), s = sideways
    rr=20., ra=-70., rs=2., re=20.,                          # right hand; re = elbow lift
    lr=20., la=-75., ls=-2., le=20.,
    sa=-20., ss=0.,                                          # sword direction: angle in the picture plane, tilt towards the viewer
    two=1., drawn=1., grip=6.8,                               # two = left hand on the hilt, grip = distance between the hands
    saya=0.,                                                  # left hand holds the scabbard (0..1)
    hat=0., open=0., lopen=1., ropen=0.)

def ik2(a, b, l1, l2, pole):
    """joint position for a two-bone chain from a to b (b is pulled in if out of reach)"""
    d = b - a; L = np.linalg.norm(d); m = l1 + l2
    if L > m*0.9995: b = a + d*(m*0.9995/L); d = b - a; L = m*0.9995
    L = max(L, abs(l1-l2)*1.02+1e-3); u = d/np.linalg.norm(d) if np.linalg.norm(d) > 1e-6 else np.array([0,-1.,0])
    x = (l1*l1 - l2*l2 + L*L)/(2*L); h = np.sqrt(max(l1*l1 - x*x, 0))
    p = pole - u*np.dot(pole, u); p = unit(p) if np.linalg.norm(p) > 1e-6 else np.array([1.,0,0])
    return a + u*x + p*h, b

def solve(P, B=BODY):
    """pose numbers -> joints (dict of points and frames)"""
    J = {}
    # poses are written for a 51.6 leg and a 28.4 arm; other builds scale them
    kl = (B['thigh']+B['shank']+B['ankle'])/51.6; ka = (B['upper']+B['fore'])/28.4; P = dict(P)
    if 'fk' not in P: P['y'] = P['y']*kl; P['rfx'] *= kl*1.06; P['lfx'] *= kl*1.06
    P['rr'] *= ka; P['lr'] *= ka
    pel = np.array([P['x'], P['y'], P['z']]); F = frame(P['yaw'], P['pitch'], P['roll'])
    J['pel'] = pel; J['Fp'] = F
    # spine: three bends sharing the angle, twist grows upwards
    pts = [pel]; q = pel
    fr = []
    for i, (l, kb, kt) in enumerate([(B['waist'], .30, .25), (B['chest'], .75, .7), (B['neckb'], 1.0, 1.0)]):
        Fi = frame(P['yaw'] + P['st']*kt, P['pitch'] + P['sb']*kb, P['roll'] + P['sr']*kb)
        q = q + Fi[:,1]*l; pts.append(q); fr.append(Fi)
    J['spine'] = pts; J['Fw'], J['Fc'], J['Fn'] = fr
    Fc = fr[2]; J['nk'] = pts[3]
    hp = frame(P['hy'], P['hp'], P['hr']); J['Fh'] = hp
    ndir = unit(Fc[:,1]*.55 + hp[:,1]*.45 + hp[:,0]*.10); J['hdb'] = pts[3] + ndir*B['neck']   # base of the skull
    J['hd'] = J['hdb'] + hp[:,1]*B['headr']*.80 + hp[:,0]*.7
    # shoulders ride up a little with the arms
    for s, sg in (('r', 1), ('l', -1)):
        lift = max(0., P[s+'a'])/90.
        sh = pts[3] + Fc[:,1]*(B['shy'] + 1.8*lift) + Fc[:,2]*sg*B['shw']*(1-.12*lift) + Fc[:,0]*(1.0*lift)
        J[s+'sh'] = sh
    Fy = frame(P['yaw'] + P['st'], 0, 0)
    sd = np.array([np.cos(P['sa']*D2R)*np.cos(P['ss']*D2R), np.sin(P['sa']*D2R)*np.cos(P['ss']*D2R), np.sin(P['ss']*D2R)])
    J['sd'] = sd
    def polar(s, sg):
        a = P[s+'a']*D2R; r = P[s+'r']; sh = J[s+'sh']
        # the angle is read in the picture plane so arcs stay arcs on screen; sideways is the chest's own right
        return sh + np.array([np.cos(a)*r, np.sin(a)*r, 0.]) + Fy[:,2]*P[s+'s']*1.0
    def arm(s, sg, tgt):
        sh = J[s+'sh']; e = P[s+'e']
        pole = -Fy[:,1]*1.0 - Fy[:,0]*.45 + Fy[:,2]*sg*(.35 + e/40.) + Fy[:,1]*(e/60.) - Fy[:,0]*P.get(s+'b', 0.)      # b: the elbow is driven back, as it is when an arm swings
        el, w = ik2(sh, tgt, B['upper'], B['fore'], pole); J[s+'el'] = el; J[s+'wr'] = w
    rt = polar('r', 1); arm('r', 1, rt)
    J['grip'] = J['rwr'] + sd*1.2
    lt = polar('l', -1)
    if P['two'] > 0:
        lt = lt*(1-P['two']) + (J['rwr'] - sd*P['grip'])*P['two']
    # where the scabbard sits: through the sash on his left hip
    hipL = J['pel'] + J['Fw'][:,1]*(B['waist']*.72) - J['Fw'][:,2]*(7.2*B['girth']) + J['Fw'][:,0]*3.0
    J['koi'] = hipL
    sdir = unit(-J['Fw'][:,0]*.93 - J['Fw'][:,1]*.42 - J['Fw'][:,2]*.10); J['sayad'] = sdir
    if P['saya'] > 0: lt = lt*(1-P['saya']) + (hipL + sdir*1.5)*P['saya']
    arm('l', -1, lt)
    # legs
    for s, sg in (('r', 1), ('l', -1)):
        hip = pel + F[:,2]*sg*B['hipw'] - F[:,1]*1.6; J[s+'hip'] = hip
        yawf = P['yaw']*.35 + sg*P[s+'fa'] * (1 if sg > 0 else 1)
        Ff = frame(yawf, -P[s+'fp'], 0); J['F'+s] = Ff
        # the foot rolls over its ball when the heel lifts, over its heel when the toes lift
        if 'fk' in P:                                            # gait: joint angles are given, the hip carries the leg
            hp_, kn_, ak_ = P['fk'][0 if sg > 0 else 1]; a = hp_*D2R; b = (hp_-kn_)*D2R; zin = -sg*P.get('narrow', .10)
            kn = hip+unit(np.array([np.sin(a), -np.cos(a), zin]))*B['thigh']; ank = kn+unit(np.array([np.sin(b), -np.cos(b), zin*.6]))*B['shank']
            fp = hp_-kn_+ak_; yawf = sg*4.; Ff = frame(yawf, -fp, 0); J['F'+s] = Ff; J[s+'kn'], J[s+'an'] = kn, ank
            low = (ank-Ff[:,1]*B['ankle']+Ff[:,0]*B['foot']*.72)[1]; J[s+'toeup'] = min(60., -fp) if (fp < 0 and low < 3.) else 0.; continue
        gx, gy, gz = P[s+'fx'], P[s+'fy'], P[s+'fz'] + P['z']
        fp = P[s+'fp']; F0 = frame(yawf, 0, 0)
        base = np.array([gx, gy, gz])
        if fp < 0: ball = base + F0[:,0]*B['foot']*.72; ank = ball - Ff[:,0]*B['foot']*.72 + Ff[:,1]*B['ankle']
        else: hl = base - F0[:,0]*B['heel']; ank = hl + Ff[:,0]*B['heel'] + Ff[:,1]*B['ankle']
        pole = F[:,0]*1.0 + F[:,2]*sg*(P[s+'k']/45.) + np.array([.25,0,0])
        kn, ank2 = ik2(hip, ank, B['thigh'], B['shank'], pole)
        J[s+'kn'], J[s+'an'] = kn, ank2
        if np.linalg.norm(ank2-ank) > .05: J[s+'short'] = np.linalg.norm(ank2-ank)
        J[s+'toeup'] = -fp if (fp < 0 and gy < 6) else 0.    # toes stay flat while the heel rises off the ground
    return J
