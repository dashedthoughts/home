import sys
from PIL import Image
a=[Image.open(f'out/{k}.png').convert('RGB') for k in sys.argv[2:]]; h=max(i.height for i in a); W=Image.new('RGB',(sum(i.width for i in a),h)); x=0
for i in a: W.paste(i,(x,0)); x+=i.width
W.save(sys.argv[1])
