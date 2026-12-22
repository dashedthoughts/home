"""The camera. The rig is posed side-on; the drawing is made from a low lens a little in front of the fighter,
so what comes at you looms and what trails falls away. `cam` turns the view (degrees), `lens` is how near the eye is (0 flat .. 1 in his face)."""
import numpy as np
CAM, LENS, EYE = 14., .2, 17.   # a long lens: heads and hats keep their true size
def view(P): return P.get('cam', CAM), min(P.get('lens', LENS), .28), P['x']
def project(A, P):
    """world points (n, 3) -> what the eye sees, still in units; z stays usable for depth"""
    A = np.asarray(A, float); a, l, cx = view(P); 
    if a == 0 and l == 0: return A
    c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); x, y, z = A[..., 0]-cx, A[..., 1], A[..., 2]
    X = x*c-z*s; Z = x*s+z*c; k = 1.
    if l > 0: D = 40.+46./l; k = D/np.maximum(D-Z, D*.42)
    return np.stack([cx+X*k, EYE+(y-EYE)*k, Z], -1)
def turn(N, P):
    a = np.radians(view(P)[0]); c, s = np.cos(a), np.sin(a); return np.stack([N[..., 0]*c-N[..., 2]*s, N[..., 1], N[..., 0]*s+N[..., 2]*c], -1)
