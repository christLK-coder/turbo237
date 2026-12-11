import math
from t237lib import *


def build():
    p = Veh("v8", seed=4)
    P = "paint"
    WR, WW, WX, WY = 3.5, 2.9, 7.5, 5.0
    HW = 5.9
    AR = WR + 0.7

    # ---------- lower body ----------
    ra = arch(-WX, WR, AR, 3.1, n=6)
    fa = arch(WX, WR, AR, 3.1, n=6)
    prof = [(-12.0, 3.4, "dark")] + [(x, z, "dark") for (x, z) in ra] + [(x, z, "dark") for (x, z) in fa]
    prof += [(12.0, 3.4), (12.5, 4.6), (12.5, 7.9), (11.9, 8.9), (4.6, 9.4), (-12.0, 9.5), (-12.5, 8.9), (-12.5, 4.4)]

    def dform(v):
        t = max(0.0, min(1.0, (abs(v.x) - 8.0) / 4.5))
        if v.z > 8.5:
            v.z += 0.35 * (1 - (v.y / HW) ** 2)
        v.y *= 1 - 0.07 * t * t
        return v
    slab(p, prof, HW, P, c=0.9, d=0.8, steps=2, inner=(0,), deform=dform)
    p.box((21.0, 6.8, 3.4), (0, 0, 2.6), mat="dark")

    # ---------- tall boxy greenhouse ----------
    zb, zt = 9.5, 13.9
    base = [(-12.2, -5.45, zb), (5.0, -5.45, zb), (5.0, 5.45, zb), (-12.2, 5.45, zb)]
    top = [(-11.7, -4.9, zt), (2.6, -4.9, zt), (2.6, 4.9, zt), (-11.7, 4.9, zt)]
    loft(p, [base, top], "glass")
    for b, t in zip(base, top):
        p.tube([b, t], 0.62, mat=P, segs=5)
    for sy in (-1, 1):
        for x, w in ((-1.6, 0.55), (-7.4, 0.7)):
            p.tube([(x, sy * 5.5, zb), (x - 0.25, sy * 4.95, zt)], w, mat=P, segs=4)
    roof = [(-12.2, 13.6), (3.1, 13.6), (3.4, 14.1), (2.6, 14.6), (-11.6, 14.6), (-12.4, 14.1)]
    slab(p, roof, 5.4, P, c=0.8, d=0.45, steps=2)
    # roof rails + cross bars
    for sy in (-1, 1):
        p.tube([(-10.8, sy * 4.3, 14.5), (-10.2, sy * 4.3, 15.35), (0.8, sy * 4.3, 15.35), (1.6, sy * 4.3, 14.5)], 0.28, mat="chrome", segs=5)
    for x in (-8.2, -1.6):
        p.tube([(x, -4.3, 15.35), (x, 4.3, 15.35)], 0.22, mat="dark", segs=4)

    # ---------- wheels, flared arches, side steps ----------
    p.wheels4(WR, WW, WX, -WX, WY, segs=12, rimr=0.6, capr=0.24, cap="chrome")
    for sx in (-1, 1):
        for sy in (-1, 1):
            flare(p, sx * WX, sy * (HW - 0.15), WR, AR + 0.35, 1.35, "dark", a0=2, a1=178, flat=0.5)
    for sy in (-1, 1):
        p.box((7.0, 1.5, 0.6), (0, sy * 5.9, 3.0), mat="chrome", bevel=0.2)
        p.box((7.6, 0.4, 1.0), (0, sy * 5.92, 5.4), mat="dark", bevel=0.12)
        p.box((1.0, 0.3, 0.35), (2.6, sy * 5.95, 8.2), mat="chrome")
        p.box((1.0, 0.3, 0.35), (-3.6, sy * 5.95, 8.2), mat="chrome")
        p.box((1.1, 1.7, 1.5), (4.5, sy * 6.3, zb + 0.2), mat="dark", bevel=0.3)

    # ---------- front: grille, lights, bumper, bull bar, snorkel ----------
    p.box((0.6, 6.4, 2.7), (12.35, 0, 5.6), mat="dark", bevel=0.2)
    for k in range(3):
        p.box((0.3, 5.8, 0.3), (12.7, 0, 6.05 + k * 0.75), mat="chrome")
    for sy in (-1, 1):
        p.box((0.8, 2.2, 2.0), (12.25, sy * 4.3, 6.2), rot=(0, 0, R(sy * 8)), mat="light_front", bevel=0.35)
    p.box((2.0, 12.0, 2.0), (12.1, 0, 3.0), mat="dark", bevel=0.5)
    # bull bar
    for sy in (-1, 1):
        p.tube([(12.9, sy * 2.6, 3.3), (13.75, sy * 2.6, 4.4), (13.75, sy * 2.6, 8.3), (12.6, sy * 2.6, 9.3)], 0.36, mat="chrome", segs=5)
        p.tube([(13.75, sy * 2.6, 6.4), (13.3, sy * 5.3, 6.4), (12.3, sy * 5.9, 6.3)], 0.3, mat="chrome", segs=5)
        p.cyl(0.8, 0.5, (13.9, sy * 1.2, 8.6), rot=(0, R(90), 0), mat="light_front", segs=8, c=True)
        p.cyl(0.9, 0.5, (13.7, sy * 1.2, 8.6), rot=(0, R(90), 0), mat="dark", segs=8, c=True)
    p.tube([(13.75, -2.6, 8.0), (13.75, 2.6, 8.0)], 0.34, mat="chrome", segs=5)
    p.tube([(13.75, -2.6, 4.8), (13.75, 2.6, 4.8)], 0.34, mat="chrome", segs=5)
    # snorkel (right side A pillar)
    p.tube([(8.2, -5.75, 8.6), (6.4, -6.2, 9.6), (3.7, -5.75, 14.3), (3.6, -5.7, 15.6)], 0.45, mat="dark", segs=5)
    p.box((1.6, 1.1, 1.1), (3.9, -5.7, 15.4), mat="dark", bevel=0.25)

    # ---------- rear: tall lights, bumper, spare wheel, exhaust ----------
    for sy in (-1, 1):
        p.box((0.7, 2.1, 5.2), (-12.3, sy * 4.55, 4.9), mat="dark", bevel=0.3)
        p.box((0.7, 1.5, 3.4), (-12.5, sy * 4.55, 6.3), mat="light_rear", bevel=0.3)
        p.box((0.7, 1.5, 0.9), (-12.5, sy * 4.55, 5.2), mat="light_front", bevel=0.15)
    p.box((2.0, 12.0, 2.0), (-12.0, 0, 3.0), mat="dark", bevel=0.5)
    p.box((0.4, 5.0, 0.9), (-12.95, 0, 3.7), mat="chrome", bevel=0.1)
    with p.at((-12.95, 0.6, 7.7), rot=(0, R(90), 0)):
        p.cyl(3.0, 1.7, (0, 0, 0), mat="tyre", segs=12, bevel=0.42, c=True)
        p.cyl(1.9, 0.35, (0, 0, -0.9), mat="paint", segs=12, c=True)
        p.cyl(0.6, 0.3, (0, 0, -1.15), mat="chrome", segs=6, c=True)
    p.box((0.5, 0.5, 2.0), (-12.5, 0.6, 5.0), mat="dark")
    for sy in (-1, 1):
        p.cyl(0.5, 1.2, (-12.75, sy * 3.9 - 0.3, 2.35), rot=(0, R(90), 0), mat="chrome", segs=6, c=True)
    # rear wiper + high stop light
    p.box((0.4, 3.4, 0.45), (-12.2, 0, 13.3), mat="light_rear", bevel=0.1)
    return p.finish()
