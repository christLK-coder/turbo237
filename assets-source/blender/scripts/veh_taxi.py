import math
from t237lib import *


def build():
    p = Veh("taxi", seed=12)
    Y = "taxi_yellow"
    WR, WW, WX, WY = 2.95, 2.5, 7.7, 4.75
    HW = 5.55
    AR = WR + 0.75

    # ---------- lower body: side profile extruded across the width ----------
    ra = arch(-WX, WR, AR, 2.3, n=6)
    fa = arch(WX, WR, AR, 2.3, n=6)
    prof = [(-12.2, 2.7, "dark")] + [(x, z, "dark") for (x, z) in ra[:-1]] + [(ra[-1][0], ra[-1][1], "dark")]
    prof += [(x, z, "dark") for (x, z) in fa[:-1]] + [(fa[-1][0], fa[-1][1], "dark")]
    prof += [(12.3, 2.7), (12.95, 3.7), (12.95, 5.7), (12.3, 6.75), (9.5, 7.25), (6.2, 7.6), (-7.6, 7.75),
             (-11.6, 7.55), (-12.6, 6.9), (-12.95, 5.6), (-12.9, 3.6)]

    def dform(v):
        ax = abs(v.x)
        t = max(0.0, min(1.0, (ax - 7.5) / 5.5))
        k = 1 - 0.13 * t * t
        k *= 1 - 0.012 * max(0.0, v.z - 5.0)
        if v.z > 6.0:
            v.z += 0.4 * (1 - (v.y / HW) ** 2)
        v.y *= k
        return v
    slab(p, prof, HW, Y, c=1.0, d=0.9, steps=2, inner=(0.55, 0), deform=dform)
    # chassis filler between the arches (hides the see-through tunnel)
    p.box((22.0, 6.6, 3.2), (0, 0, 2.0), mat="dark")

    # ---------- greenhouse ----------
    zb, zt = 7.85, 11.3
    B = (-7.9, 6.3, 5.0)       # x rear, x front, half width
    T = (-5.5, 2.7, 4.2)
    base = [(B[0], -B[2], zb), (B[1], -B[2], zb), (B[1], B[2], zb), (B[0], B[2], zb)]
    top = [(T[0], -T[2], zt), (T[1], -T[2], zt), (T[1], T[2], zt), (T[0], T[2], zt)]
    loft(p, [base, top], "glass")
    for b, t in zip(base, top):
        p.tube([b, t], 0.55, mat=Y, segs=5)
    for sy in (-1, 1):
        p.tube([(-0.9, sy * 5.05, zb), (-1.3, sy * 4.25, zt)], 0.5, mat=Y, segs=4)
    roof = [(-6.2, 11.0), (3.3, 11.0), (3.55, 11.45), (2.7, 11.95), (-5.4, 12.0), (-6.35, 11.5)]

    def rform(v):
        if v.z > 11.6:
            v.z += 0.3 * (1 - (v.y / 4.7) ** 2)
        return v
    slab(p, roof, 4.7, Y, c=0.8, d=0.45, steps=2, inner=(0,), deform=rform)

    # ---------- roof sign (player colour) ----------
    p.box((2.0, 4.6, 0.4), (1.2, 0, 12.2), mat="dark", bevel=0.12)
    p.box((1.6, 4.2, 1.7), (1.2, 0, 12.5), mat="paint", bevel=0.4, taper=(0.75, 0.86))
    p.box((1.75, 2.2, 0.7), (1.2, 0, 13.0), mat="dark", bevel=0.1)

    # ---------- roof rack + tied bundle ----------
    for sy in (-1, 1):
        p.tube([(-5.9, sy * 3.5, 12.0), (-5.9, sy * 3.5, 12.75), (-0.6, sy * 3.5, 12.75), (-0.6, sy * 3.5, 12.0)], 0.2, mat="rim", segs=4)
    for x in (-5.9, -3.25, -0.6):
        p.tube([(x, -3.5, 12.75), (x, 3.5, 12.75)], 0.17, mat="rim", segs=4)
    p.ball(1.0, (-3.3, 0.1, 13.95), mat="cargo", scale=(2.5, 3.0, 1.35), sub=2)
    p.ball(1.0, (-2.3, -1.2, 14.75), mat="rim", scale=(1.3, 1.5, 0.9), sub=1)
    for x in (-4.4, -2.2):
        p.tube([(x, -3.5, 12.8), (x, -2.6, 14.5), (x, 0.1, 15.38), (x, 2.7, 14.5), (x, 3.5, 12.8)], 0.14, mat="dark", segs=4)

    # ---------- wheels + flares ----------
    p.wheels4(WR, WW, WX, -WX, WY, cap="paint", capr=0.34, spoke2="dark")
    for sx in (-1, 1):
        for sy in (-1, 1):
            flare(p, sx * WX, sy * (HW - 0.25), WR, AR + 0.3, 1.0, Y, a0=4, a1=176)

    # ---------- bumpers (chunky, dark) ----------
    for sx, z in ((1, 2.2), (-1, 2.4)):
        p.box((2.0, 10.6, 1.9), (sx * 11.98, 0, z), mat="dark", bevel=0.55)
        for sy in (-1, 1):
            p.box((2.6, 1.0, 1.7), (sx * 11.3, sy * 4.95, z + 0.1), mat="dark", bevel=0.4)
    for sy in (-1, 1):
        # sills, door stripe (player colour), handles, mirrors
        p.box((7.6, 0.6, 0.9), (0, sy * 5.45, 2.1), mat="dark", bevel=0.2)
        p.box((7.4, 0.3, 1.35), (0, sy * 5.6, 4.45), mat="paint", bevel=0.1)
        p.box((0.9, 0.3, 0.32), (2.4, sy * 5.6, 6.6), mat="dark")
        p.box((0.9, 0.3, 0.32), (-3.6, sy * 5.6, 6.6), mat="dark")
        p.box((1.0, 1.5, 1.0), (5.3, sy * 5.75, zb + 0.1), mat=Y, bevel=0.25)
        p.box((0.15, 1.1, 0.65), (4.78, sy * 5.8, zb + 0.28), mat="glass")

    # ---------- front face ----------
    p.box((0.5, 4.4, 1.5), (12.75, 0, 4.1), mat="dark", bevel=0.2)
    for k in range(3):
        p.box((0.25, 4.0, 0.18), (13.02, 0, 4.35 + k * 0.42), mat="rim")
    for sy in (-1, 1):
        p.cyl(1.25, 0.7, (12.5, sy * 3.55, 4.95), rot=(0, R(90), R(sy * 10)), mat="rim", segs=10, c=True)
        p.cyl(1.0, 0.75, (12.6, sy * 3.55, 4.95), rot=(0, R(90), R(sy * 10)), mat="light_front", segs=10, c=True)
        p.box((0.5, 0.9, 0.6), (12.85, sy * 3.9, 2.9), mat="light_front", bevel=0.1)
    p.box((0.2, 3.0, 1.0), (12.9, 0, 2.55), mat="rim")
    p.tube([(6.2, -2.8, zb + 0.1), (5.7, 0.3, zb + 0.5)], 0.13, mat="dark", segs=3)

    # ---------- rear face (the race view) ----------
    for sy in (-1, 1):
        p.box((0.7, 2.5, 1.7), (-12.78, sy * 3.5, 5.0), mat="light_rear", bevel=0.3)
        p.box((0.75, 0.9, 0.7), (-12.86, sy * 2.6, 5.5), mat="light_front", bevel=0.12)
    p.box((0.4, 4.3, 1.25), (-12.92, 0, 5.2), mat="paint", bevel=0.12)       # player colour band on the boot
    p.box((0.2, 3.0, 1.0), (-12.9, 0, 2.75), mat="rim")
    p.box((1.2, 6.6, 0.3), (-11.5, 0, 7.85), mat=Y, bevel=0.1)            # boot lip spoiler
    p.cyl(0.45, 1.2, (-12.4, -3.1, 2.0), rot=(0, R(90), 0), mat="rim", segs=6, c=True)
    p.tube([(-7.2, 3.6, 7.8), (-9.4, 3.9, 12.6)], 0.1, mat="dark", segs=3)   # antenna
    return p.finish()
