# the five moments on one sheet
import os
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/'; N=['1-040','2-150','3-350','4-700','5-1300']; g=8; o=Image.new('RGB',(1280*2+g*3,720*3+g*4),(4,6,8))
for i,n in enumerate(N): o.paste(Image.open(D+n+'.png').convert('RGB'),(g+(i%2)*(1280+g) if i<4 else (o.width-1280)//2,g+(i//2)*(720+g)))
o.save(D+'sheet.jpg',quality=90)
