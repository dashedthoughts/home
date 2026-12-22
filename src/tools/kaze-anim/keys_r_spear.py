from clips_k_r_spear import *
LOOK = LOOKS['r_spear']
_K = {'G': (G, 30), 'pull': (PULL, 40), 'thr': (C['slash1']['poses'][6], 260), 'lowb': (LOWB, 60), 'moon': (C['slash2']['poses'][8], 60), 'skim': (C['slash3']['poses'][10], 200), 'over': (C['heavy']['poses'][9], 60), 'flat': (C['heavy']['poses'][17], 60),
 'spring': (C['heavy']['poses'][4], 60), 'high': (C['heavy']['poses'][13], 60), 'dive': (C['counter']['poses'][7], 260), 'aim': (AIM, 60), 'stab': (STAB, 100), 'wheel': (C['guard']['poses'][3], 30), 'mast': (C['gale']['poses'][10], 100), 'kneel': (C['dead']['poses'][20], 30)}
KEYS = {k: (tk([(0, d)], 1)[0], v) for k, (d, v) in _K.items()}
