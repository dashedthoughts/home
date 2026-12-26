# the png files of stills.cjs as small webp. python stills.py <folder of the png files> <media/kumite>
from PIL import Image
import sys, os
for i in ('ganji', 'suzu', 'sayo'):
    for k in ('bust', 'stand', 'vs'):
        a = Image.open(f'{sys.argv[1]}/{i}-s-{k}.png').convert('RGBA'); f = f'{sys.argv[2]}/{i}-s-{k}.webp'; a.save(f, 'WEBP', quality=76, alpha_quality=70, method=6); print(i, k, a.size, os.path.getsize(f))
