"""The last cut of a fight, one for each thing he carries. Each is the same sentence: he comes in low, it is over in two drawings, and then nobody moves:
only the cloth and the hair go on, until they too have finished the arc. seg3: coming, the cut, after it. hold: the second of the great still drawing.
beats: [he comes, the cut, he is still, he straightens]."""
import numpy as np
from clips_ren import clip, mk, REST
def fin(P, S, secs, at, ph=0.):
    """at: the drawings that are painted and how long each is held, in three rows: coming, cut, after"""
    c = clip(P, seg=list(zip(S, secs)), seg3=list(S), ev=S[0]); A, B, D = at; t = secs[0]+secs[1]; k = secs[2]/sum(d for _, d in D)
    n, a = sum(S), S[0]; c['air'] = [float(np.interp(i, [0, a-3, a, a+S[1]+7, n-14, n], [190, 120, 230, 215, 60, 50])) for i in range(n)]      # the wind he makes: the scarf flies out over the cut and takes a long time to come down
    c['at'] = A+B+D; c['ph'] = ph; c['hold'] = round(t+.02, 3); c['beats'] = [0., round(secs[0], 3), round(t, 3), round(t+k*sum(d for _, d in D[:2]), 3)]; return c
