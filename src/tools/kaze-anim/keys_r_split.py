from clips_k_r_split import *
LOOK = LOOKS['r_split']
_K = {'G': (G, 30), 'coil': (COIL, 40), 'sky': (SKY, 120), 'back': (BACK, 60), 'flat': (FLAT, 260), 'gone': (GONE, 60), 'wall': (WALL, 30), 'bow': (BOW, 60), 'heave': (HEAVE, 60)}
KEYS = {k: (tk([(0, d)], 1)[0], v) for k, (d, v) in _K.items()}
