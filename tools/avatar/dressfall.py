"""the bodices of the dresses, cut larger than the body and let fall in the cloth simulation (tailor.py), like the approved T-shirt and hoodie:
roomy, a little longer than the body so that it blouses over the waist band, and short sleeves that stand off the arm. python3 dressfall.py [name] keeps cache/<name>.npz"""
import sys
from tailor import top, keep, OVAL
POPLIN = dict(thick=.0030, bend=(24., 46.), rub=2., damp=4.)          # a woven cotton: a little stiffer than jersey, so fewer and larger folds
ALL = {"bodice": lambda: top(fine=1, hem=.800, sleeve=.190, oval=OVAL, ease=.022, drop=.010, belly=.0, long=.0, crook=.0, arm=(.066, .064, .063), cuff=0, waist=.012, **POPLIN)}
if __name__ == "__main__":
    for n in sys.argv[1:] or ALL: c = ALL[n](); keep(n, c); print(n, len(c.v), "points", flush=True)
