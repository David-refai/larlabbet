"""What is left of the first cuts (2026-12-23): the denim shorts, and the hem of a skirt laid as rows of points, which dresses.py uses.
build.py reads PIECES at the end: (name, function, material, what it hides, {more}), the arguments of wearit()."""
from clothes import *

def gridhem(p, m, n, k=2):
    """the same for a skirt laid as rows of n points: the inside goes up behind the edge to the row k higher, column by column"""
    V, N = p["V"], p["N"]; L = np.arange((m - 1) * n, m * n); U = L - k * n; P, Q = V[L], V[U] - N[U] * .0042; R1 = P - N[L] * .0024 + unit(Q - P) * .002
    return inside(p, L, [(lambda q: R1, .30), (lambda q: (R1 + Q) / 2 - N[L] * .0006, .18), (lambda q: Q, .12)])
PIECES = [
    ("bot-jshorts", bot_shorts, "denim", [], dict(of="bot-shorts", seam=[0, 0, 17])),
]
