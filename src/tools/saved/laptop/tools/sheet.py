import sys; from PIL import Image
n=sys.argv[1]; I=[int(x) for x in sys.argv[2].split(',')]; w,h=(960,540) if n[0]=='w' else (840,600)
S=Image.new('RGB',(2*w,-(-len(I)//2)*h))
for k,i in enumerate(I): S.paste(Image.open(f'out/film/{n}/s{i}.png').convert('RGB').resize((w,h),Image.LANCZOS),((k%2)*w,k//2*h))
S.save(f'out/film/sheet-{n}.jpg',quality=88)
