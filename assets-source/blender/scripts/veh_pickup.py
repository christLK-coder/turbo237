import math
from t237lib import *


def plantain(p, a, b, r=1.25, n=3):
    """Plantain bunch lying from a (stalk end) to b: dark stalk + n lumpy green 'hands'."""
    a = Vector(a); b = Vector(b)
    d = (b - a)
    p.tube([a - d * 0.22, b + d * 0.05], 0.22, mat="dark", segs=4)
    for k in range(n):
        t = (k + 0.5) / n
        c = a + d * t
        p.ball(r * (1.0 - 0.16 * k), c, mat="plantain", scale=(1.0, 1.0, 0.82), sub=1, rot=(0.6 * k, 0.4 * k, k))


def build():
    p = Veh("pickup", seed=9)
    P = "paint"
    WR, WW, WX, WY = 3.4, 2.9, 8.7, 5.1
    HW = 5.9
    AR = WR + 0.7

    # ---------- lower body (hood + cab base + bed block) ----------
    ra = arch(-WX, WR, AR, 3.0, n=6)
    fa = arch(WX, WR, AR, 3.0, n=6)
    prof = [(-13.6, 3.4, "dark")] + [(x, z, "dark") for (x, z) in ra] + [(x, z, "dark") for (x, z) in fa]
    prof += [(13.6, 3.4), (14.2, 4.6), (14.2, 7.7), (13.5, 8.6), (6.8, 9.1), (-2.4, 9.1), (-13.9, 9.0), (-14.2, 8.6), (-14.2, 4.4)]

    def dform(v):
        t = max(0.0, min(1.0, (v.x - 8.5) / 5.5))
        if v.z > 8.3 and v.x > 5.5:
            v.z += 0.4 * (1 - (v.y / HW) ** 2)
        v.y *= 1 - 0.08 * t * t
        return v
    slab(p, prof, HW, P, c=0.9, d=0.8, steps=2, inner=(0,), deform=dform)
    p.box((23.0, 6.8, 3.4), (0, 0, 2.5), mat="dark")

    # ---------- cab ----------
    zb, zt = 9.1, 13.3
    base = [(-2.6, -5.4, zb), (7.2, -5.4, zb), (7.2, 5.4, zb), (-2.6, 5.4, zb)]
    top = [(-2.2, -4.75, zt), (3.9, -4.75, zt), (3.9, 4.75, zt), (-2.2, 4.75, zt)]
    loft(p, [base, top], "glass")
    for b, t in zip(base, top):
        p.tube([b, t], 0.62, mat=P, segs=5)
    roof = [(-2.8, 13.0), (4.4, 13.0), (4.7, 13.5), (3.8, 14.0), (-2.2, 14.0), (-3.0, 13.5)]
    slab(p, roof, 5.25, P, c=0.85, d=0.45, steps=2)
    # roof light bar
    p.box((1.0, 8.6, 0.6), (2.2, 0, 14.0), mat="dark", bevel=0.15)
    for y in (-3.3, -1.1, 1.1, 3.3):
        p.cyl(0.95, 0.9, (2.3, y, 15.1), rot=(0, R(90), 0), mat="dark", segs=8, c=True)
        p.cyl(0.78, 0.3, (2.85, y, 15.1), rot=(0, R(90), 0), mat="light_front", segs=8, c=True)

    # ---------- bed walls + tailgate ----------
    for sy in (-1, 1):
        p.box((11.6, 1.0, 1.5), (-8.4, sy * 5.3, 8.9), mat=P, bevel=0.3)
        p.box((11.2, 0.5, 0.4), (-8.4, sy * 5.3, 10.4), mat="dark", bevel=0.1)
    p.box((1.0, 11.6, 1.5), (-13.7, 0, 8.9), mat=P, bevel=0.3)
    p.box((0.3, 6.5, 2.6), (-14.25, 0, 5.5), mat="dark", bevel=0.1)       # tailgate inset panel
    p.box((10.8, 9.6, 0.3), (-8.3, 0, 9.0), mat="dark")                   # bed floor

    # ---------- cargo ----------
    # sacks against the cab
    p.ball(1.0, (-4.6, -2.3, 10.4), mat="sack", scale=(1.7, 2.2, 1.25), sub=1)
    p.ball(1.0, (-4.7, 2.2, 10.4), mat="sack", scale=(1.7, 2.1, 1.25), sub=1, rot=(0, 0, 0.5))
    p.ball(1.0, (-5.0, 0.1, 12.2), mat="sack", scale=(1.6, 2.3, 1.15), sub=1, rot=(0.2, 0.1, 1.2))
    # jerrycans (right side)
    for k, x in enumerate((-7.7, -9.5)):
        p.box((1.5, 2.3, 2.7), (x, -3.2, 9.3), mat="light_front", bevel=0.3, rot=(0, 0, 0.12 * k))
        p.cyl(0.3, 0.4, (x, -3.9, 12.0), mat="dark", segs=5)
        p.box((0.35, 1.1, 0.35), (x, -2.9, 12.0), mat="dark")
    # spare tyre lying flat (left side)
    p.cyl(2.5, 1.5, (-9.0, 2.2, 9.3), mat="tyre", segs=12, bevel=0.4)
    p.cyl(1.4, 0.3, (-9.0, 2.2, 10.6), mat="rim", segs=10)
    p.cyl(0.6, 0.3, (-9.0, 2.2, 10.4), mat="dark", segs=6)
    # plantain bunches on top
    plantain(p, (-12.6, -2.8, 10.6), (-10.9, 1.2, 12.0), r=1.5)
    plantain(p, (-12.3, 3.6, 10.3), (-11.6, 0.4, 10.2), r=1.35)
    plantain(p, (-7.2, -0.6, 12.4), (-9.4, 2.6, 12.0), r=1.4)
    # rope net
    for x, zt_ in ((-5.2, 13.5), (-8.3, 13.6), (-11.3, 13.4)):
        p.tube([(x, -5.3, 10.5), (x, -3.0, zt_ - 0.6), (x, 0, zt_), (x, 3.0, zt_ - 0.6), (x, 5.3, 10.5)], 0.14, mat="dark", segs=3)
    for y in (-2.2, 2.2):
        p.tube([(-3.2, y, 11.6), (-5.2, y, 13.3), (-8.3, y, 13.35), (-11.3, y, 13.1), (-13.6, y, 10.5)], 0.14, mat="dark", segs=3)

    # ---------- wheels, flares, sills ----------
    p.wheels4(WR, WW, WX, -WX, WY, segs=12, rimr=0.6, capr=0.26)
    for sx in (-1, 1):
        for sy in (-1, 1):
            flare(p, sx * WX, sy * (HW - 0.15), WR, AR + 0.3, 1.3, "dark", a0=2, a1=178, flat=0.5)
    for sy in (-1, 1):
        p.box((8.6, 1.3, 0.6), (0, sy * 5.9, 2.9), mat="rim", bevel=0.2)
        p.box((1.0, 0.3, 0.35), (1.6, sy * 5.95, 7.9), mat="dark")
        p.box((1.1, 1.8, 1.5), (6.6, sy * 6.3, zb + 0.2), mat="dark", bevel=0.3)
        p.box((0.5, 2.6, 2.6), (-13.0, sy * 5.0, 1.2), mat="dark")          # mud flaps

    # ---------- front ----------
    p.box((0.6, 6.6, 2.6), (14.05, 0, 5.3), mat="dark", bevel=0.2)
    for k in range(3):
        p.box((0.3, 6.0, 0.28), (14.4, 0, 5.75 + k * 0.72), mat="rim")
    for sy in (-1, 1):
        p.box((0.8, 2.1, 1.9), (13.9, sy * 4.3, 5.9), rot=(0, 0, R(sy * 10)), mat="light_front", bevel=0.35)
    p.box((2.0, 12.2, 2.0), (13.9, 0, 2.9), mat="dark", bevel=0.5)
    p.box((0.5, 5.0, 1.1), (14.8, 0, 3.2), mat="rim", bevel=0.15)

    # ---------- rear ----------
    for sy in (-1, 1):
        p.box((0.6, 2.0, 4.0), (-14.1, sy * 4.6, 4.9), mat="dark", bevel=0.25)
        p.box((0.6, 1.4, 2.4), (-14.3, sy * 4.6, 6.1), mat="light_rear", bevel=0.25)
        p.box((0.6, 1.4, 0.8), (-14.3, sy * 4.6, 5.2), mat="light_front", bevel=0.12)
    p.box((1.6, 12.2, 1.5), (-14.0, 0, 2.9), mat="rim", bevel=0.4)
    p.box((0.3, 3.0, 1.0), (-14.82, 0, 3.15), mat="dark")
    p.cyl(0.45, 1.3, (-14.2, -3.6, 2.1), rot=(0, R(90), 0), mat="dark", segs=6, c=True)
    return p.finish()
