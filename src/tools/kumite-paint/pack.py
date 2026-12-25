# python3 tools/kumite-paint/pack.py <png> <webp>   the sheet at 900 by 1100, under 90 KB
import sys, os
from PIL import Image
a = Image.open(sys.argv[1]).convert('RGBa').resize((900, 1100), Image.LANCZOS).convert('RGBA'); q = 90
while True:
    a.save(sys.argv[2], 'WEBP', quality=q, method=6, alpha_quality=80)
    if os.path.getsize(sys.argv[2]) < 89000: break
    q -= 3
print(sys.argv[2], q, os.path.getsize(sys.argv[2]))
