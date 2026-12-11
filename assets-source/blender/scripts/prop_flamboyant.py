import math
from t237lib import *


def build(offset_x=0.0):
    """Flamboyant (flame tree): low twisting trunk, wide flat umbrella, green below, red-orange flowers on top."""
    p = Prop("flamboyant", seed=73)
    rng = p.rng
    # ---------- twisting trunk + surface roots ----------
    p.tube([(0, 0, 0), (0, 0, 1.5), (1.3, 0.5, 4.5), (-1.0, 0.2, 8.0), (0.6, -0.6, 11.5), (0.2, 0, 14.0)],
           [5.0, 4.0, 3.3, 3.0, 3.1, 3.4], mat="trunk", segs=7)
    for i in range(5):
        a = i * 1.257 + 0.5 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(6.5, 8.5)
        c, s = math.cos(a), math.sin(a)
        p.tube([(L * c, L * s, 0.7), (L * 0.55 * c, L * 0.55 * s, 1.2), (2.4 * c, 2.4 * s, 4.2)], [0.5, 1.25, 1.1],
               mat="trunk_dark" if i % 2 else "trunk", segs=4)
    p.ball(1.3, (-2.6, -1.6, 7.6), mat="trunk_dark", scale=(0.7, 1, 1.1))

    # ---------- spreading multi-branch crown (branches flatten out under the canopy) ----------
    F = (0.3, 0, 12.5)
    limbs = [
        ([F, (-7.0, -2.0, 18.5), (-15.0, -3.5, 22.5), (-23.0, -3.0, 24.5)], [2.7, 2.1, 1.5, 0.8], "trunk", 6),
        ([F, (6.5, 2.0, 18.0), (14.0, 4.0, 22.5), (22.5, 3.0, 24.5)], [2.6, 2.0, 1.5, 0.8], "trunk", 6),
        ([F, (2.0, -5.5, 18.5), (5.0, -12.0, 23.0), (6.0, -17.0, 25.0)], [2.3, 1.8, 1.2, 0.7], "trunk_dark", 5),
        ([(0.3, 0, 13.0), (-2.5, 5.5, 19.0), (-5.0, 12.0, 23.5), (-5.0, 16.0, 25.0)], [2.2, 1.7, 1.1, 0.7], "trunk_dark", 5),
        ([(-7.0, -2.0, 18.5), (-9.5, -8.0, 22.0), (-12.0, -13.0, 24.5)], [1.4, 1.1, 0.6], "trunk", 4),
        ([(6.5, 2.0, 18.0), (9.0, 9.0, 22.5), (13.0, 13.5, 24.5)], [1.4, 1.1, 0.6], "trunk", 4),
    ]
    for pts, rad, m, sg in limbs:
        p.tube(pts, rad, mat=m, segs=sg)

    # ---------- canopy: flat green underlayer ----------
    green = [  # loc, r, scale, mat, sub
        ((0.0, 0.0, 28.0), 1.0, (19.0, 15.5, 6.0), "leaf", 3),
        ((-19.5, -3.0, 26.6), 1.0, (10.2, 9.4, 4.8), "leaf_dark", 2),
        ((19.0, 3.0, 26.8), 1.0, (10.4, 9.8, 4.8), "leaf_dark", 2),
        ((6.0, -15.0, 26.6), 1.0, (10.0, 7.6, 4.4), "leaf_dark", 2),
        ((-6.0, 15.0, 27.0), 1.0, (10.5, 7.8, 4.4), "leaf", 2),
        ((-12.0, -13.5, 26.2), 1.0, (7.6, 6.2, 3.4), "leaf", 2),
        ((14.0, 13.0, 26.4), 1.0, (7.8, 6.2, 3.4), "leaf_dark", 2),
    ]
    for k, (loc, r, sc, m, sub) in enumerate(green):
        blob(p, r, loc, m, scale=sc, sub=sub, amp=0.2 if sub >= 2 else 0.12, freq=1.7, seed=k + 3, rot=(0, 0, k * 0.8), flat=-0.3)

    # ---------- flower masses on top ----------
    red = [
        ((-1.0, 0.5, 32.2), (15.5, 12.0, 4.8), "flower_red", 3),
        ((-18.5, -3.5, 29.6), (8.8, 7.8, 4.0), "flower_orange", 2),
        ((18.0, 3.5, 30.0), (9.0, 8.2, 4.0), "flower_red", 2),
        ((6.5, -13.5, 29.6), (8.6, 6.2, 3.6), "flower_orange", 1),
        ((-6.5, 13.5, 30.0), (9.0, 6.4, 3.6), "flower_red", 1),
        ((7.5, 3.0, 35.4), (7.4, 6.2, 3.0), "flower_orange", 2),
        ((-11.5, -12.5, 28.8), (6.0, 5.0, 2.6), "flower_red", 1),
        ((13.0, 12.5, 29.0), (6.2, 5.0, 2.6), "flower_orange", 1),
    ]
    for k, (loc, sc, m, sub) in enumerate(red):
        blob(p, 1.0, loc, m, scale=sc, sub=sub, amp=0.22 if sub >= 2 else 0.12, freq=1.8, seed=k + 20, rot=(0, 0, k * 1.1), flat=-0.25)

    # ---------- long dark seed pods hanging under the canopy ----------
    for k, (x, y) in enumerate(((-16.0, -8.5), (-8.0, -13.0), (12.0, -11.0), (20.0, -3.5), (-22.0, 1.5), (2.0, -17.5))):
        L = 3.6 + (k % 3) * 0.9
        p.box((0.9, 0.35, L), (x, y, 24.6 - L - (k % 2) * 0.4), rot=(R(6 * (k % 3 - 1)), R(8 * (k % 2) - 4), k * 0.9), mat="trunk_dark", taper=(0.6, 1))

    # ---------- fallen petals carpet ----------
    for k, (x, y, r) in enumerate(((7.5, -6.0, 2.6), (-8.5, -4.5, 2.1), (-3.0, -10.0, 1.7), (11.5, 3.5, 1.8), (-6.0, 8.0, 2.2), (3.0, 10.5, 1.5))):
        p.cone(r, 0.45, (x, y, 0), mat="flower_red" if k % 2 == 0 else "flower_orange", segs=6, scale=(1.25, 0.9, 1), rot=(0, 0, k * 0.7))
    return p.finish(offset_x, sharp=62)
