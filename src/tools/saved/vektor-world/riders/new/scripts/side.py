import sys; from PIL import Image
F='/tmp/claude-0/s/358011932596/scratchpad/night/field/'; o=sys.argv[1]; H=int(sys.argv[2]); ims=[]
for a in sys.argv[3:]:
    if a=='key': i=Image.open(F+'ref/people/key.jpg').convert('RGB').crop((0,0,800,1864))
    elif a=='keytop': i=Image.open(F+'ref/people/key.jpg').convert('RGB').crop((60,0,760,760))
    elif a=='ares': i=Image.open(F+'ref/people/key.jpg').convert('RGB').crop((808,0,1658,930))
    elif a=='moto': i=Image.open(F+'ref/people/key.jpg').convert('RGB').crop((1000,960,1640,1600))
    else: i=Image.open(a).convert('RGB')
    ims.append(i.resize((int(i.width*H/i.height),H),Image.LANCZOS))
W=Image.new('RGB',(sum(i.width for i in ims)+6*len(ims),H)); x=0
for i in ims: W.paste(i,(x,0)); x+=i.width+6
W.save(F+'riders/new/private/'+o)
