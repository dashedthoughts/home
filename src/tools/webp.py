#!/usr/bin/env python3
"""Small WebP pictures beside the JPGs (the JPGs stay: share cards and old links use them).
   python3 tools/webp.py          makes what is missing or older than its JPG
decks:  p-01.webp (1600 wide), p-01-800.webp, p-01-160.webp for the strip of pages, and of the first page p-01-480.webp for the card. All are cut from the large JPG.
arcade: <id>-960.webp, <id>-480.webp (<id>-1920.webp comes from arcade-shots.cjs --fine 2).  covers: cover-800.webp.  the home still: media/poster.webp
photos: media/photos/<name>-800.webp, -1200 and -1600 for the strip on a big or a fine screen (the photo opened whole is the original)."""
import glob, os, re, sys
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
jobs = []
for f in sorted(glob.glob('cases/*/*/p-*.jpg')):
    if not f.endswith('-800.jpg'):
        b = f[:-4]; jobs += [(f, b + '.webp', None, 84), (f, b + '-800.webp', 800, 84), (f, b + '-160.webp', 160, 74)]
        if re.fullmatch('p-0*1', os.path.basename(b)): jobs.append((f, b + '-480.webp', 480, 84))  # the first page stands small on the home page's card
for f in sorted(glob.glob('media/arcade/*.jpg')):
    b = f[:-4]; jobs += [(f, b + '-960.webp', None, 84), (f, b + '-480.webp', 480, 84)]
for f in sorted(glob.glob('cases/*/cover.jpg')):
    jobs += [(f, f[:-4] + '-800.webp', 800, 84), (f, f[:-4] + '-480.webp', 480, 84)]
jobs.append(('poster.jpg', 'media/poster.webp', None, 70))
os.makedirs('media/photos', exist_ok=True)
for f in sorted(glob.glob('photos/*')):
    if f.lower().endswith(('.jpg', '.jpeg', '.png')): jobs += [(f, f'media/photos/{os.path.basename(f)}-{w}.webp', w, 82) for w in (800, 1200, 1600)]
n = a = 0
for src, out, w, q in jobs:
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src) and '-f' not in sys.argv: continue
    im = Image.open(src).convert('RGB')
    if w and im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(out, 'WEBP', quality=q, method=6)
    if not w and os.path.getsize(out) > os.path.getsize(src) * 0.85: im.save(out, 'WEBP', quality=q - 8, method=6)  # a page of photographs
    n += 1; a += os.path.getsize(out)
print(n, 'pictures,', a // 1024, 'KB')
