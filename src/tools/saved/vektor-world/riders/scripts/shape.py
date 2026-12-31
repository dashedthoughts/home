import math
# THE HELMET in numbers. Millimetres. x to his right, y up, f forward. 0,0,0 = the middle of the head (between the ears, eye height)
# --- slices, lying flat: height y, how far forward, how far back, half width, roundness front, roundness back  (|x/W|^n + |f/F|^n = 1)
TOP=124
ROWS=[(118.5,35,50,34,2.0,2.0),(103,70,89,59,2.05,2.05),(83,99,114,77,2.1,2.15),(59,122,129,88,2.15,2.25),(34,136,136,93.5,2.2,2.3),(9,143,137,95,2.2,2.3),(-16,144,135,94,2.15,2.3),(-41,141,127,90,2.1,2.2),(-66,134,114,83.5,2.0,2.1),(-91,124,98,73,2.0,2.0),(-116,111,81,61,2.0,2.0),(-141,96,64,49,2.0,2.0)]
# --- places on it. S = seen from the side (f, y) · F = from the front (x, y) · B = from behind (x, y) · T = from above (x, f) · C, R = on the middle line, in front or behind, y · M = on the middle line of the crown, f
RIM=[('C',-119),('F',24,-119),('S',72,-118),('S',36,-106),('S',-18,-87),('S',-60,-70),('S',-94,-50),('B',40,-44),('R',-44)]
P={} # plates: edge, how high above the slices, ridge (path, extra, how broad)
P['visor']=dict(edge=[('M',83),('T',11,82),('T',27,58),('T',35,34),('T',35,-52),('T',46,-61),('T',58.5,-42),('T',64.5,-14),('T',63,18),('F',63.5,80),('S',53,58),('S',22,48),('S',27,16),('S',53,-23),('S',74,-51),('F',46,-69),('F',18,-79),('C',-79)],e=0,mat='glass')
P['crown']=dict(edge=[('M',79),('T',9.5,78),('T',24,55.5),('T',31.5,33),('T',31.5,-55),('T',47,-66),('T',62,-44),('T',68.5,-14),('T',67,18),('F',66.5,80),('S',49.5,64),('S',15,53.5),('S',-34,43),('S',-76,33),('S',-104,36),('B',62,42),('B',40,55),('R',55)],e=3.5,mat='matt',bev=(2.2,1.6))
P['spine']=dict(edge=[('M',68),('T',6,67),('T',11,44),('T',19,18),('T',24,-30),('T',30,-88),('B',35,63),('R',60)],e=6.5,low=2,mat='matt',bev=(4,2.6),kick=(-70,-135,4),nose=(20,68,4.5))
P['side']=dict(edge=[('S',10,47),('S',17,14),('S',43,-26),('S',62,-55),('S',50,-80),('S',22,-93),('S',-22,-78),('S',-54,-61),('S',-70,-22),('S',-64,20),('S',-36,36)],e=4.5,mat='satin',ridge=([('S',-76,-4),('S',-20,-32),('S',62,-73)],3,36))
P['ear']=dict(edge=[('S',4,41),('S',9,14),('S',-10,-14),('S',-46,-14),('S',-56,8),('S',-52,24),('S',-34,30)],e=8,low=2,mat='satin',lean=(41,-14,5))
P['nape']=dict(edge=[('S',-74,26),('S',-79,-22),('S',-67,-56),('S',-98,-43),('B',40,-38),('R',-38),('R',44),('B',40,44),('B',64,34),('S',-102,29)],e=3,mat='satin',ridge=([('S',-72,4),('B',62,-4),('R',-4)],3,42))
# light, sunk between the plates: path, width at both ends, height
L=dict(temple=dict(path=[('S',18.5,34),('S',22,15),('S',48,-24.5)],w=(4.5,4.5),e=.6),
 jaw=dict(path=[('S',66,-53.5),('F',56,-69),('F',38,-77.5)],w=(2.8,1.6),e=1.6),
 tail=dict(path=[('B',9,49.5),('B',38,49.5),('B',58,38.5)],w=(3.6,2.6),e=.8),
 hair=dict(path=[('T',27.5,8),('T',28,-34),('T',33,-88)],w=(3,3),e=4.6))
PALE=dict(crown=dict(path=[('T',49,16),('T',49,-14),('T',49,-44)],w=(7,7),e=.35,on='visor'),ear=dict(path=[('S',-50,9),('S',-34,14),('S',-3,24)],w=(3,3),e=.35,on='ear'),rim=dict(path=RIM[2:],w=(3,3),e=1.2))
_s=lambda f,y,r:[('S',f+r*math.cos(i*math.pi/4),y+r*math.sin(i*math.pi/4)) for i in range(9)]
PALE['bolt']=dict(path=_s(-90,47,5),w=(1.8,1.8),e=.4,on='crown')
SLIT=dict(a=dict(path=[('S',-38,-31),('S',-22,-37)],w=(3,3),e=.3,on='side'),b=dict(path=[('S',-31,-40),('S',-15,-46)],w=(3,3),e=.3,on='side'),c=dict(path=[('S',-24,-49),('S',-8,-55)],w=(3,3),e=.3,on='side'),n=dict(path=[('B',15,20),('B',15,-16)],w=(5,5),e=.3,on='nape'))
# --- chin piece: flat planes between typed corners. Place + height above the slices
CHIN=[[('C',-83,5),('F',18,-83,5),('F',45,-73,4.5),('S',69,-59.5,4),('S',55,-84,3.5)],
      [('C',-95,8.5),('F',21,-95,8.5),('F',50,-87,6.5),('S',66,-83,5.5),('S',46,-97,3.5)],
      [('C',-116,2.5),('F',17,-116,2.5),('F',44,-116,2),('S',63,-113,1.5),('S',40,-105,1.5)]]
# --- materials: base colour, f0, roughness, coat
MAT=dict(glass=('#040506',.05,.045,1),matt=('#0c0c0f',.04,.46,0),satin=('#101114',.045,.30,0),chin=('#0f1013',.045,.32,.2),core=('#050506',.04,.6,0),pale=('#b4b9c2',.42,.36,0),edge=('#1d1e22',.05,.34,0))

SLOT_=dict(path=[('S',-47,-1),('S',-28,3),('S',0,10)],w=(11,11),e=.3,on='ear')
