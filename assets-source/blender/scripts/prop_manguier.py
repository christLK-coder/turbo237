import math
from t237lib import *


def build(offset_x=0.0):
    p = Prop("manguier", seed=58)
    rng = p.rng
    # ---------- trunk: thick, twisting, flared roots ----------
    p.tube([(0, 0, 0), (0, 0, 1.6), (0.9, 0.4, 4.5), (-0.9, 0.6, 9.0), (0.7, -0.5, 13.5), (0.3, 0, 17.0)],
           [5.4, 4.3, 3.6, 3.25, 3.4, 3.9], mat="trunk", segs=8)
    for i in range(6):
        a = i * 1.047 + 0.35 + rng.uniform(-0.15, 0.15)
        L = rng.uniform(7.0, 9.0)
        c, s = math.cos(a), math.sin(a)
        p.tube([(L * c, L * s, 0.95), (L * 0.62 * c, L * 0.62 * s, 1.3), (3.4 * c, 3.4 * s, 3.2), (2.0 * c + 0.4, 2.0 * s, 7.5)],
               [0.55, 1.35, 1.5, 0.9], mat="trunk_dark" if i % 2 else "trunk", segs=5)
    # knot + bark ridges
    p.ball(1.5, (-3.3, -1.8, 9.5), mat="trunk_dark", scale=(0.7, 1, 1.1))
    p.ball(1.1, (2.9, -2.2, 12.0), mat="trunk_dark", scale=(0.8, 0.8, 1.2))

    # ---------- main branches ----------
    F = (0.3, 0, 15.5)
    p.tube([F, (-6.0, -1.0, 20.5), (-12.0, 1.0, 24.5), (-16.5, 2.0, 28.5)], [2.9, 2.4, 1.9, 1.3], mat="trunk", segs=7)
    p.tube([F, (5.5, 1.5, 21.0), (10.5, 3.5, 25.5), (15.0, 3.0, 29.0)], [2.8, 2.3, 1.8, 1.2], mat="trunk", segs=7)
    p.tube([F, (1.0, -4.0, 22.0), (2.0, -7.0, 27.0), (0.5, -5.0, 32.0)], [2.6, 2.0, 1.6, 1.1], mat="trunk_dark", segs=6)
    p.tube([(0.3, 0, 16.0), (-2.0, 5.5, 22.0), (-3.0, 10.0, 27.5)], [2.4, 1.8, 1.2], mat="trunk_dark", segs=6)
    # secondary limbs peeking under the canopy
    p.tube([(-12.0, 1.0, 24.5), (-10.5, -6.0, 26.0), (-9.5, -9.0, 28.0)], [1.2, 1.0, 0.7], mat="trunk", segs=5)
    p.tube([(10.5, 3.5, 25.5), (11.5, -3.5, 26.0), (12.0, -7.0, 27.5)], [1.2, 1.0, 0.7], mat="trunk", segs=5)

    # ---------- canopy: overlapping lumpy leaf masses ----------
    masses = [  # loc, r, scale, mat, sub
        ((0.0, 0.5, 35.5), 11.5, (1.25, 1.15, 0.82), "leaf", 3),
        ((-14.5, 0.5, 29.5), 9.6, (1.1, 1.05, 0.78), "leaf_dark", 3),
        ((14.0, 2.0, 30.5), 9.8, (1.08, 1.05, 0.8), "leaf_dark", 2),
        ((2.5, -11.0, 29.0), 8.4, (1.15, 1.0, 0.8), "leaf", 2),
        ((-2.0, 12.0, 30.0), 9.0, (1.2, 1.0, 0.8), "leaf_dark", 2),
        ((-10.0, -9.5, 26.5), 6.8, (1.1, 1.0, 0.8), "leaf_dark", 2),
        ((12.0, -8.0, 26.0), 6.4, (1.1, 1.0, 0.82), "leaf", 2),
        ((11.0, 11.0, 27.5), 7.0, (1.1, 1.0, 0.8), "leaf", 2),
        ((-12.0, 10.0, 27.5), 7.2, (1.1, 1.0, 0.8), "leaf", 2),
        ((-7.5, -3.0, 39.5), 6.6, (1.15, 1.05, 0.75), "leaf_light", 2),
        ((7.0, 3.0, 40.3), 6.2, (1.15, 1.05, 0.75), "leaf_light", 2),
        ((-20.0, -3.5, 25.5), 4.6, (1.1, 1.0, 0.8), "leaf", 2),
        ((20.0, -1.5, 26.0), 4.4, (1.1, 1.0, 0.8), "leaf_light", 2),
        ((1.0, -4.5, 42.0), 4.6, (1.2, 1.1, 0.7), "leaf_light", 2),
    ]
    for k, (loc, r, sc, m, sub) in enumerate(masses):
        blob(p, r, loc, m, scale=sc, sub=sub, amp=0.2 if sub == 3 else 0.16, freq=1.5 if sub == 3 else 1.2, seed=k + 1,
             rot=(0, 0, k * 0.9), flat=-0.35)

    # ---------- hanging mangoes ----------
    fruit = ("fruit_orange", "fruit_yellow", "fruit_orange", "fruit_yellow")
    spots = [(-17.0, -6.0, 22.6), (-11.5, -13.5, 22.2), (-6.0, -12.0, 23.0), (0.5, -15.5, 23.6), (6.5, -14.0, 23.2), (12.0, -12.5, 21.8),
             (17.5, -6.5, 22.6), (21.0, 2.0, 23.4), (-22.0, 1.5, 23.0), (-4.0, -6.0, 24.8), (7.0, -5.5, 24.0),
             (14.0, 9.5, 22.6), (-12.5, 12.0, 22.6), (2.0, 15.5, 24.0)]
    for k, (x, y, z) in enumerate(spots):
        L = 0.8 + (k % 3) * 0.8
        p.tube([(x, y, z + 2.2), (x + 0.15, y, z - L)], 0.14, mat="trunk_dark", segs=3)
        p.ball(1.3, (x + 0.2, y, z - L - 1.3), mat=fruit[k % 4], scale=(0.82, 0.82, 1.2), rot=(R(8 * (k % 3 - 1)), R(10), k))
        if k % 4 == 0:
            p.tube([(x + 0.6, y + 0.5, z + 2.0), (x + 1.1, y + 0.7, z - L + 0.6)], 0.12, mat="trunk_dark", segs=3)
            p.ball(1.15, (x + 1.2, y + 0.8, z - L - 0.5), mat=fruit[(k + 1) % 4], scale=(0.82, 0.82, 1.2), rot=(0, R(-12), 0))

    # ---------- a bench in the shade (people always sit under the mango tree) ----------
    with p.at((2.0, -9.5, 0), rot=(0, 0, R(-7))):
        p.box((11.0, 2.8, 0.7), (0, 0, 3.0), mat="wood", bevel=0.2)
        for x in (-4.3, 4.3):
            p.box((0.9, 2.3, 3.0), (x, 0, 0), mat="wood", taper=(1, 0.85))
    return p.finish(offset_x, sharp=62)
