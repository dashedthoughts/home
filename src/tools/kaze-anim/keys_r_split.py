from clips_k_r_split import *
LOOK = LOOKS['r_split']
_K = {'wall': (WALL, 30), 'jolt': (C['block']['poses'][2], 60), 'j0': (J0, 60), 'tuck': (TUCK, 60), 'fall': (FALLZ, 60), 'stalk0': (C['stalk']['poses'][0], 150), 'stalk6': (C['stalk']['poses'][7], 150), 'run': (C['runsword']['poses'][23], 255)}
KEYS = {k: ((tk([(0, d)], 1)[0] if 'fk' not in d else d), v) for k, (d, v) in _K.items()}
