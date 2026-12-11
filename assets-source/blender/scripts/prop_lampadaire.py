import math
from t237lib import *


def build(offset_x=0.0):
    """Street lamp: tapered pole on a concrete base, curved arm toward -Y, warm lens, banner bracket."""
    p = Prop("lampadaire", seed=5)
    # concrete base (chunky, bevelled) + collar
    p.box((3.4, 3.4, 2.6), (0, 0, 0), mat="concrete", bevel=0.5, taper=(0.82, 0.82))
    p.cyl(1.25, 0.9, (0, 0, 2.5), mat="dark", r2=0.95, segs=6)
    # pole + curved arm in one sweep (slight lean for life)
    pts = [(0, 0, 2.6), (0.25, 0, 17.0), (0.45, 0, 30.0), (0.45, -0.7, 33.6), (0.45, -3.0, 35.6), (0.45, -6.2, 36.0), (0.45, -8.0, 35.6)]
    p.tube(pts, [0.9, 0.75, 0.6, 0.55, 0.5, 0.45, 0.42], mat="metal", segs=5)
    # lamp head + warm lens
    with p.at((0.45, -7.6, 35.35), rot=(R(-8), 0, 0)):
        p.box((2.4, 4.6, 1.1), (0, 0, 0), mat="dark", bevel=0.3, taper=(0.7, 0.8), c=True)
        p.box((1.7, 3.4, 0.5), (0, -0.1, -0.7), mat="bulb", taper=(1.15, 1.1), c=True)
    # banner bracket with a little banner (toward +X)
    for z in (20.2, 27.2):
        p.box((4.2, 0.35, 0.35), (2.5, 0, z), mat="dark")
    p.box((3.3, 0.22, 6.2), (2.8, 0, 20.75), rot=(0, R(1.5), 0), mat="fabric_yellow")
    p.box((3.3, 0.24, 1.1), (2.8, 0, 22.6), rot=(0, R(1.5), 0), mat="dark")
    # junction box
    p.box((1.1, 0.8, 1.8), (0.1, -0.85, 6.0), mat="dark")
    return p.finish(offset_x)
