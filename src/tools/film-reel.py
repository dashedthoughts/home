#!/usr/bin/env python3
"""The home film once more as single pictures in one file, for a phone that refuses to start any video (iPhone, Low Power Mode).
   python3 tools/film-reel.py [quality]    media/drive/<name>.h264.mp4 -> media/drive/<name>.reel, played by src/lib/reel.js
The file: how many pictures, pictures a second, then the length of each one (32 bit, little end first), then the WebP pictures themselves.
Same length and same loop as the film, so the speedometer's numbers fit."""
import glob, os, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'media', 'drive')
FPS, Q, OUT = 15, int(sys.argv[1]) if len(sys.argv) > 1 else 25, os.environ.get('OUT', D)
SIZE = {'tall': (616, 440), 'wide': (712, 400)}
def small(f): Image.open(f).convert('RGB').save(f[:-4] + '.webp', 'WEBP', quality=Q, method=6); return open(f[:-4] + '.webp', 'rb').read()
for film in sorted(glob.glob(os.path.join(D, '*.h264.mp4'))):
    name = os.path.basename(film).split('.')[0]; w, h = SIZE[name[:4]]
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['ffmpeg', '-v', 'error', '-i', film, '-vf', f'fps={FPS},scale={w}:{h}:flags=lanczos', f'{t}/%04d.png'], check=True)
        with ThreadPoolExecutor(3) as pool: pics = list(pool.map(small, sorted(glob.glob(f'{t}/*.png'))))
    with open(os.path.join(OUT, name + '.reel'), 'wb') as f: f.write(struct.pack(f'<{len(pics) + 2}I', len(pics), FPS, *map(len, pics)) + b''.join(pics))
    print(name, len(pics), 'pictures', round(sum(map(len, pics)) / 1024), 'KB')
