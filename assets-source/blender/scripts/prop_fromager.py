import math
from t237lib import *


def buttress(p, yaw, L, H, w, r_in, mat):
    """Big plank root: thin wedge whose crest sweeps up concavely from the ground to the trunk."""
    xs = [L, L * 0.62 + r_in * 0.38, L * 0.3 + r_in * 0.7, r_in]
    rings = []
    for k, x in enumerate(xs):
        u = (x - r_in) / (L - r_in)
        zt = 0.5 + (H - 0.5) * (1 - u) ** 2.3
        ww = w * (0.45 + 0.55 * (1 - u))
        side = 0.5 * math.sin(k * 1.3)   # slight snake
        rings.append([(x, -ww + side, 0.0), (x, ww + side, 0.0), (x, ww * 0.45 + side, zt), (x, -ww * 0.45 + side, zt)])
    loft(p, rings, mat, rot=(0, 0, yaw))


def build(offset_x=0.0):
    """Fromager / kapok: giant pale column on buttress roots, horizontal branch tiers, small high leaf clumps."""
    p = Prop("fromager", seed=91)
    rng = p.rng
    TP = "trunk_pale"
    # ---------- tall straight trunk ----------
    p.tube([(0, 0, 0), (0, 0, 9), (0.3, 0.1, 24), (-0.2, 0.2, 42), (0.2, -0.1, 58), (0.0, 0.0, 69), (0.3, 0.2, 75)],
           [5.4, 4.5, 3.9, 3.5, 3.0, 2.3, 1.3], mat=TP, segs=8)
    # ---------- buttress roots ----------
    for i in range(6):
        a = i * 1.047 + 0.25 + rng.uniform(-0.18, 0.18)
        buttress(p, a, rng.uniform(11.5, 15.0), rng.uniform(15.0, 21.0), rng.uniform(1.1, 1.5), 3.2, TP)
    # bark rings / scars on the column
    for z, r in ((27.5, 3.95), (40.0, 3.7)):
        p.cyl(r, 0.7, (0.1, 0.15, z), mat="trunk", segs=8)
    p.ball(1.5, (-3.3, -1.6, 33.0), mat="trunk", scale=(0.6, 1, 1.2))

    # ---------- horizontal branch tiers with leaf clumps ----------
    tiers = [(46.0, 4, 15.0, 0.35, 1.7, 6.8), (56.5, 4, 12.5, 1.15, 1.45, 6.2), (66.0, 3, 9.0, 0.1, 1.15, 5.6)]
    mats = ("leaf", "leaf_dark", "leaf_light")
    k = 0
    for (z, n, L, ph, r0, cr) in tiers:
        for i in range(n):
            a = ph + 2 * math.pi * i / n + rng.uniform(-0.2, 0.2)
            Li = L * rng.uniform(0.88, 1.1)
            c, s = math.cos(a), math.sin(a)
            dz = rng.uniform(-0.8, 1.2)
            p.tube([(0, 0, z - 1.5), (Li * 0.4 * c, Li * 0.4 * s, z + 1.2 + dz * 0.3), (Li * 0.75 * c, Li * 0.75 * s, z + 1.6 + dz), (Li * c, Li * s, z + 3.2 + dz)],
                   [r0 * 1.25, r0, r0 * 0.75, r0 * 0.4], mat=TP, segs=4)
            blob(p, 1.0, (Li * c, Li * s, z + 4.6 + dz), mats[k % 3], scale=(cr * 1.12, cr, cr * 0.52), sub=2, amp=0.16, freq=1.4,
                 seed=k + 5, rot=(0, 0, a), flat=-0.3)
            k += 1
    # crown
    blob(p, 1.0, (0.3, 0.2, 73.6), "leaf", scale=(9.6, 8.8, 4.2), sub=3, amp=0.2, freq=1.6, seed=40, flat=-0.3)

    # ---------- a liana hanging from the lowest tier + kapok pods ----------
    p.tube([(9.0, 4.0, 47.0), (10.0, 4.5, 36.0), (8.6, 3.6, 27.0), (9.4, 4.2, 20.5)], [0.3, 0.26, 0.24, 0.16], mat="leaf_dark", segs=3)
    for (x, y, z) in ((-9.5, -5.5, 44.0), (4.0, -11.0, 43.6), (-6.0, 8.5, 54.5), (9.0, -3.0, 54.0)):
        p.ball(0.9, (x, y, z), mat="trunk", scale=(0.75, 0.75, 1.8))
    return p.finish(offset_x, sharp=62)
