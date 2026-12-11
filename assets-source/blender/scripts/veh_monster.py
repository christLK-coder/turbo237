import math
from t237lib import *


def build():
    p = Veh("monster", seed=3)
    P = "paint"
    WR, WW, WX, WY = 5.6, 4.8, 8.3, 7.3
    HW = 5.1
    Z0 = 9.2                      # body floor height

    # ---------- body (pick-up shell perched high) ----------
    ra = arch(-WX, 6.9, 4.6, Z0, n=4)
    fa = arch(WX, 6.9, 4.6, Z0, n=4)
    prof = [(-11.6, Z0 + 0.3, "dark")] + [(x, z, "dark") for (x, z) in ra] + [(x, z, "dark") for (x, z) in fa]
    prof += [(11.6, Z0 + 0.3), (12.2, 10.4), (12.2, 12.6), (11.6, 13.4), (5.4, 13.9), (-11.9, 13.9), (-12.2, 13.4), (-12.2, 10.2)]

    def dform(v):
        t = max(0.0, min(1.0, (v.x - 7.0) / 5.0))
        if v.z > 13.0 and v.x > 4.5:
            v.z += 0.35 * (1 - (v.y / HW) ** 2)
        v.y *= 1 - 0.07 * t * t
        return v
    slab(p, prof, HW, P, c=0.9, d=0.8, steps=2, inner=(0,), deform=dform)

    # cab
    zb, zt = 13.9, 17.2
    base = [(-2.6, -4.65, zb), (5.8, -4.65, zb), (5.8, 4.65, zb), (-2.6, 4.65, zb)]
    top = [(-2.2, -4.05, zt), (2.9, -4.05, zt), (2.9, 4.05, zt), (-2.2, 4.05, zt)]
    loft(p, [base, top], "glass")
    for b, t in zip(base, top):
        p.tube([b, t], 0.58, mat=P, segs=5)
    roof = [(-2.8, 16.9), (3.4, 16.9), (3.7, 17.4), (2.9, 17.9), (-2.2, 17.9), (-3.0, 17.4)]
    slab(p, roof, 4.5, P, c=0.8, d=0.45, steps=2)
    # bed walls, floor
    for sy in (-1, 1):
        p.box((9.4, 0.9, 1.3), (-7.4, sy * 4.6, 13.8), mat=P, bevel=0.28)
    p.box((0.9, 10.0, 1.3), (-11.8, 0, 13.8), mat=P, bevel=0.28)
    p.box((8.8, 8.4, 0.3), (-7.3, 0, 13.9), mat="dark")
    # hood blower (engine poking through the hood)
    p.box((3.0, 2.6, 1.3), (8.6, 0, 13.9), mat="chrome", bevel=0.3)
    p.box((2.4, 3.2, 1.0), (8.7, 0, 15.1), mat="dark", bevel=0.3, taper=(1.1, 1.0))
    p.box((0.5, 2.8, 0.7), (10.0, 0, 15.25), mat="flame", bevel=0.1)

    # ---------- roll bar with spotlights ----------
    for x in (-3.9, -6.6):
        p.tube([(x, -4.4, 14.5), (x - 0.2, -4.2, 18.6), (x - 0.2, 4.2, 18.6), (x, 4.4, 14.5)], 0.42, mat="chrome", segs=6)
    for sy in (-1, 1):
        p.tube([(-6.8, sy * 4.2, 18.4), (-10.8, sy * 4.4, 14.6)], 0.36, mat="chrome", segs=5)
    for y in (-3.0, -1.0, 1.0, 3.0):
        p.cyl(1.0, 1.1, (-3.9, y, 19.8), rot=(0, R(90), 0), mat="dark", segs=8, c=True)
        p.cyl(0.82, 0.3, (-3.25, y, 19.8), rot=(0, R(90), 0), mat="light_front", segs=8, c=True)

    # ---------- flames (fixed colour decals, thin closed solids) ----------
    fl = [(11.2, 9.9), (11.6, 13.0), (7.5, 13.4), (0.8, 13.2), (5.2, 12.3), (-1.6, 11.6), (4.6, 11.2), (0.6, 10.2), (6.4, 10.1)]
    for sy in (-1, 1):
        p.prism(fl, 0.5, loc=(0, sy * (HW - 0.12), 0), mat="flame")
    # claw-mark slashes on the tailgate
    for k in (-1, 0, 1):
        p.box((0.3, 0.55, 3.0), (-12.25, k * 1.5 + 0.2, 10.5), rot=(R(-18), 0, 0), mat="flame", bevel=0.1)

    # ---------- chassis + suspension ----------
    for sy in (-1, 1):
        p.box((21.0, 1.1, 1.3), (0, sy * 2.9, 7.9), mat="dark", bevel=0.2)
    for x in (-5.0, 0.0, 5.0):
        p.box((1.0, 5.8, 1.0), (x, 0, 8.0), mat="dark")
    p.box((7.0, 4.6, 1.6), (1.0, 0, 6.6), mat="dark", bevel=0.4)             # engine / transfer case
    for sx in (-1, 1):
        x = sx * WX
        p.tube([(x, -WY + 1.0, WR), (x, WY - 1.0, WR)], 0.75, mat="dark", segs=6)       # axle
        p.ball(1.7, (x, 0, WR), mat="rim", scale=(1.0, 1.15, 1.0), sub=1)               # differential
        p.tube([(x, 0, WR), (sx * 1.8, 0, 7.0)], 0.4, mat="chrome", segs=5)             # drive shaft
        for sy in (-1, 1):
            p.tube([(x, sy * 3.6, WR - 0.3), (sx * 1.6, sy * 2.9, 7.8)], 0.38, mat="chrome", segs=5)     # links
            p.tube([(x, sy * 3.9, WR + 0.5), (x - sx * 1.2, sy * 3.5, Z0 + 0.6)], 0.34, mat="chrome", segs=5)
            p.tube([(x - sx * 0.25, sy * 3.82, WR + 1.3), (x - sx * 1.1, sy * 3.53, Z0 + 0.2)], 0.72, mat="flame", segs=7)  # shock body
            p.tube([(x + sx * 1.6, sy * 3.9, WR + 0.5), (x + sx * 2.3, sy * 3.5, Z0 + 0.6)], 0.3, mat="chrome", segs=5)
            p.tube([(x + sx * 1.75, sy * 3.82, WR + 1.3), (x + sx * 2.2, sy * 3.55, Z0 + 0.2)], 0.62, mat="flame", segs=7)

    # ---------- wheels ----------
    p.wheels4(WR, WW, WX, -WX, WY, segs=16, rimr=0.5, capr=0.2, knob=0.085, dish=1.5, cap="chrome")

    # ---------- front ----------
    p.box((0.6, 5.6, 2.2), (12.05, 0, 10.6), mat="dark", bevel=0.2)
    for k in range(3):
        p.box((0.3, 5.0, 0.26), (12.4, 0, 11.0 + k * 0.6), mat="chrome")
    for sy in (-1, 1):
        p.box((0.8, 1.9, 1.7), (11.9, sy * 3.7, 11.2), rot=(0, 0, R(sy * 9)), mat="light_front", bevel=0.3)
    p.box((1.6, 10.6, 1.5), (12.0, 0, 8.9), mat="chrome", bevel=0.4)
    p.box((0.6, 6.0, 1.6), (12.3, 0, 7.4), rot=(0, R(-25), 0), mat="dark", bevel=0.15)       # skid plate

    # ---------- rear ----------
    for sy in (-1, 1):
        p.box((0.6, 1.9, 3.3), (-12.1, sy * 3.9, 10.2), mat="dark", bevel=0.25)
        p.box((0.6, 1.3, 2.0), (-12.3, sy * 3.9, 11.2), mat="light_rear", bevel=0.25)
        p.box((0.6, 1.3, 0.6), (-12.3, sy * 3.9, 10.5), mat="light_front", bevel=0.1)
        # twin stack exhausts behind the cab
        p.tube([(-3.2, sy * 5.0, 12.0), (-3.2, sy * 5.5, 14.0), (-3.4, sy * 5.5, 19.2)], [0.5, 0.55, 0.7], mat="chrome", segs=6)
    p.box((1.5, 10.6, 1.4), (-12.0, 0, 8.9), mat="chrome", bevel=0.4)
    return p.finish()
