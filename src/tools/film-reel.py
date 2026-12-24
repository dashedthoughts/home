#!/usr/bin/env python3
"""The home film once more as single pictures in one file, for a phone that refuses to start any video (iPhone, Low Power Mode).
   python3 tools/film-reel.py [quality]    media/drive/<name>.h264.mp4 -> media/drive/<name>.reel, played by src/lib/reel.js
The file: how many pictures, pictures a second, then the length of each one (32 bit, little end first), then the WebP pictures themselves.
Same length and same loop as the film, so the speedometer's numbers fit. Run it again whenever the film is made again: a longer film gets
softer pictures, then fewer of them a second, until each file is under 2.5 MB."""
import glob, io, os, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'media', 'drive')
Q, OUT, MOST = int(sys.argv[1]) if len(sys.argv) > 1 else 25, os.environ.get('OUT', D), 2.5 * 1024 * 1024
SIZE = {'tall': (616, 440), 'wide': (712, 400)}
def small(f, q): b = io.BytesIO(); Image.open(f).convert('RGB').save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def cut(film, w, h, fps, q):
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['ffmpeg', '-v', 'error', '-i', film, '-vf', f'fps={fps},scale={w}:{h}:flags=lanczos', f'{t}/%04d.png'], check=True)
        with ThreadPoolExecutor(3) as pool: return list(pool.map(lambda f: small(f, q), sorted(glob.glob(f'{t}/*.png'))))
for film in sorted(glob.glob(os.path.join(D, '*.h264.mp4'))):
    name = os.path.basename(film).split('.')[0]; w, h = SIZE[name[:4]]
    for fps, q in [(15, Q), (15, max(5, Q - 6)), (12, max(5, Q - 6)), (12, max(5, Q - 12)), (10, max(5, Q - 15))]:
        pics = cut(film, w, h, fps, q)
        if sum(map(len, pics)) <= MOST: break
    with open(os.path.join(OUT, name + '.reel'), 'wb') as f: f.write(struct.pack(f'<{len(pics) + 2}I', len(pics), fps, *map(len, pics)) + b''.join(pics))
    print(name, len(pics), 'pictures,', fps, 'a second, quality', q, round(sum(map(len, pics)) / 1024), 'KB')
