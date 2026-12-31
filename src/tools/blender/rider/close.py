"""The close black suit of the second rider (see pattern.py), our own cut: satin panels, matt stretch parts between them, thin seams that follow the body, light armour at shoulder, elbow and knee, a belt. No mark, no emblem.
main = the satin black, second = the accent colour (thin piping), the rest is the matt dark."""
from pattern import Sheet
def sheets():
    def piece(s, pts, kind, shine=0.6, bend=True, **k): d, w = s.area(pts, bend); s.cloth(d, kind, shine); s.seam(d, w, **{**dict(deep=0.0010, wide=0.0013, stitch=0, puff=0.0006), **k}); return d
    def pipe(s, pts, wide=0.0016, bend=True): s.pipes.append(pts); d, w = s.line(pts, bend); s.cloth(d - wide, 'second', 0.5); s.fine += 0.0011 * (d < wide)
    t = Sheet('trunk'); t.main[:] = 1; t.shine[:] = 0.6
    d = piece(t, [(58, 0.98), (122, 0.98), (116, 1.12), (108, 1.24), (96, 1.315), (80, 1.290), (68, 1.17)], None, 0.12); t.ribs(d, 0.0075, 0.0009)      # stretch at the side
    d = piece(t, [(196, 0.98), (146, 0.98), (142, 1.07), (156, 1.145), (196, 1.165)], None, 0.12); t.ribs(d, 0.0075, 0.0010)                             # small of the back
    d = piece(t, [(196, 1.190), (173, 1.196), (167, 1.290), (164, 1.390), (170, 1.462), (196, 1.470)], None, 0.40); t.plate(d, 0.0040, 0.006, 0.02); t.ribs(d, 0.030, 0.0022)        # flat guard over the spine
    pipe(t, [(38, 1.482), (50, 1.425), (58, 1.350), (60, 1.220), (70, 1.120), (90, 1.053)]); pipe(t, [(149, 1.478), (143, 1.420), (135, 1.300), (132, 1.140), (136, 1.053)])                            # from the collar down to the belt
    d, w = t.line([(-14, 1.480), (60, 1.484), (120, 1.492), (196, 1.498)]); t.cloth(1.482 + 0.018 * t.D / 180 - t.T, None, 0.2); t.seam(d, w, stitch=0)   # the collar
    d, w = t.line([(0, 0.99), (0, 1.53)], False); t.cloth(d - 0.0055, None, 0.2); t.seam(d - 0.0055, w, stitch=0); t.fine += (d < 0.0026) * (0.0010 + 0.0006 * (abs((w / 0.004) % 1 - 0.5) > 0.22))  # zip
    a = Sheet('arm'); a.main[:] = 1; a.shine[:] = 0.6
    d = piece(a, [(120, -0.10), (240, -0.10), (234, 0.21), (228, 0.42), (132, 0.42), (126, 0.21)], None, 0.12); a.ribs(d, 0.0075, 0.0008)                 # inside, stretch
    d, w = a.oval((0, -0.055), (0.056, 0.066)); a.cloth(d, None, 0.45); a.seam(d, w, stitch=0); a.plate(d, 0.0040, 0.010, 0.03)                            # shoulder
    d, w = a.oval((-62, 0.182), (0.029, 0.052)); a.cloth(d, None, 0.45); a.seam(d, w, stitch=0); a.plate(d, 0.0045, 0.008, 0.02)                           # elbow
    pipe(a, [(6, 0.022), (12, 0.110), (20, 0.200), (14, 0.300), (4, 0.42)]); a.folds((86, 0.19), (0.045, 0.030), 6, 0.016, 0.0012, 4)
    l = Sheet('leg'); l.main[:] = 1; l.shine[:] = 0.6
    d = piece(l, [(128, 1.10), (232, 1.10), (226, 0.90), (214, 0.70), (150, 0.70), (138, 0.90)], None, 0.12)                                              # inside of the thigh, grips the tank
    d = piece(l, [(-150, 0.570), (-95, 0.582), (-40, 0.570), (-42, 0.460), (-95, 0.446), (-150, 0.460)], None, 0.12); l.ribs(d, 0.0085, 0.0012)           # hollow of the knee
    d = piece(l, [(50, 0.582), (92, 0.596), (132, 0.580), (136, 0.500), (116, 0.420), (92, 0.404), (68, 0.420), (48, 0.500)], None, 0.45); l.plate(d, 0.0055, 0.012, 0.03)   # knee
    pipe(l, [(-2, 1.021), (-4, 0.93), (6, 0.78), (14, 0.640), (4, 0.500), (-6, 0.400), (-2, 0.30)])                                                       # down the outside
    d, w = l.line([(-190, 1.036), (190, 1.036)], False); q = d - 0.019; l.cloth(q, None, 0.3); l.seam(q, w, stitch=0); l.plate(q, 0.0040, 0.003)          # belt
    d, w = l.area([(146, 1.054), (215, 1.054), (215, 1.018), (146, 1.018)], False); l.cloth(d, 'main', 0.9); l.plate(d, 0.0060, 0.003)                    # its buckle
    l.folds((100, 0.925), (0.070, 0.030), -26, 0.020, 0.0012, 7); l.folds((-90, 0.835), (0.07, 0.020), 4, 0.018, 0.0010, 12)
    return dict(trunk=t, arm=a, leg=l)
