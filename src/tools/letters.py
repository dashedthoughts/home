"""The letters of the liveries, as outlines: src/game/render/letters.js.
  python -I tools/letters.py <folder with the unpacked @fontsource packages> <out file>
Every face is under the SIL Open Font License 1.1 and has no reserved name (src/game/render/letters.LICENSE.txt). Needs fonttools, brotli, uharfbuzz.
A face is { cap: height of a capital, g: { letter: [advance, outline] }, k: { pair: kern } } on a field of 1000, y up."""
import sys, os, glob, json, re
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import uharfbuzz as hb

# only the letters the names are written with: a new name may want new ones (test/liveries.test.mjs says so)
FACES = {  # name: (package, file, letters)
    'wide': ('archivo', 'archivo-latin-900-normal', 'ABEHIKLMNORSTUY'),
    'race': ('exo-2', 'exo-2-latin-900-italic', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-'),
    'fast': ('kanit', 'kanit-latin-900-italic', 'ABDHIKMNORU'),
    'tech': ('goldman', 'goldman-latin-700-normal', 'ACDEHIJKLMNOPRSTUWYZ'),
    'fine': ('michroma', 'michroma-latin-400-normal', 'ABDEGIKOPRSTWY'),
    'post': ('dela-gothic-one', 'dela-gothic-one-latin-400-normal', 'AEGIMNORW'),
    'kana': ('dela-gothic-one', 'dela-gothic-one-japanese-400-normal-*', '鬼瓦ザンゾウ'),
}
root, out = sys.argv[1:3]
done = {}
for name, (pack, file, want) in FACES.items():
    g, k, cap = {}, {}, 0
    for path in sorted(glob.glob(os.path.join(root, pack, 'files', file + '.woff2'))):
        f = TTFont(path); cmap = f.getBestCmap(); have = [c for c in want if ord(c) in cmap and c not in g]
        if not have: continue
        s = 1000 / f['head'].unitsPerEm; gs = f.getGlyphSet(); cap = cap or round((getattr(f['OS/2'], 'sCapHeight', 0) or 700) * s)
        for c in have:
            pen = SVGPathPen(gs, ntos=lambda v: str(round(v))); gs[cmap[ord(c)]].draw(TransformPen(pen, (s, 0, 0, s, 0, 0))); g[c] = [round(gs[cmap[ord(c)]].width * s), re.sub(r'[, ]+', ' ', pen.getCommands())]
        if name != 'kana':
            f.flavor = None; tmp = out + '.ttf'; f.save(tmp); font = hb.Font(hb.Face(hb.Blob.from_file_path(tmp))); os.remove(tmp)
            def width(t):
                b = hb.Buffer(); b.add_str(t); b.guess_segment_properties(); hb.shape(font, b, {'kern': True, 'liga': False, 'calt': False}); return sum(p.x_advance for p in b.glyph_positions)
            one = {c: width(c) for c in have}
            for a in have:
                for b in have:
                    d = round((width(a + b) - one[a] - one[b]) * s)
                    if abs(d) >= 12: k[a + b] = d
    lost = [c for c in dict.fromkeys(want) if c not in g]
    if lost: print(name, 'has no', ''.join(lost))
    done[name] = {'cap': cap, 'g': g, 'k': k}
with open(out, 'w', encoding='utf8') as o:
    o.write('// Made by tools/letters.py: outlines out of six typefaces under the SIL Open Font License 1.1 (letters.LICENSE.txt). Do not edit by hand\n')
    for n, F in done.items(): o.write(f'export const {n} = ' + json.dumps(F, ensure_ascii=False, separators=(',', ':')) + ';\n')
print({n: (F['cap'], len(F['g']), len(F['k'])) for n, F in done.items()}, os.path.getsize(out))
