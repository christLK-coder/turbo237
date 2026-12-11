import math
from t237lib import *


def build():
    p = Veh("bus", seed=21)
    P = "paint"
    T = "trim"
    WR, WW, FX, RX, WY = 3.4, 2.7, 12.0, -11.0, 5.5
    HW = 6.7
    AR = WR + 0.7

    def dform(v):
        t = max(0.0, min(1.0, (v.x - 14.0) / 5.5))
        tr = max(0.0, min(1.0, (-v.x - 16.0) / 3.5))
        v.y *= (1 - 0.1 * t * t) * (1 - 0.04 * tr * tr)
        return v

    # ---------- lower body (player colour) ----------
    ra = arch(RX, WR, AR, 3.0, n=6)
    fa = arch(FX, WR, AR, 3.0, n=6)
    prof = [(-18.8, 3.5, "dark")] + [(x, z, "dark") for (x, z) in ra] + [(x, z, "dark") for (x, z) in fa]
    prof += [(18.5, 3.4), (19.3, 4.6), (19.4, 9.6), (19.2, 10.4), (-19.0, 10.4), (-19.3, 9.6), (-19.3, 4.6)]
    slab(p, prof, HW, P, c=1.1, d=0.5, steps=2, deform=dform)
    p.box((30.0, 7.4, 3.4), (0, 0, 2.4), mat="dark")

    # ---------- window band ----------
    zb, zt = 10.4, 17.0
    bw, tw = 6.3, 5.95
    base = [(-19.0, -bw, zb), (19.1, -bw * 0.9, zb), (19.1, bw * 0.9, zb), (-19.0, bw, zb)]
    top = [(-18.7, -tw, zt), (17.3, -tw * 0.92, zt), (17.3, tw * 0.92, zt), (-18.7, tw, zt)]
    loft(p, [base, top], "glass")
    for b, t in zip(base, top):
        p.tube([b, t], 0.7, mat=T, segs=5)
    for sy in (-1, 1):
        for x in (-12.6, -6.3, 0.0, 6.3, 12.4):
            p.tube([(x, sy * (bw + 0.02), zb), (x, sy * (tw + 0.02), zt)], 0.42, mat=T, segs=4)
        # swoosh: player-colour band sweeping up to the roof at the rear
        sw = [(9.0, 0.0), (-3.0, 0.0), (-9.5, 1.6), (-14.2, 6.7), (-9.4, 6.7), (-6.6, 3.6), (-2.0, 1.5), (4.0, 0.7)]
        p.prism(sw, 0.36, loc=(0, sy * (bw + 0.03), zb - 0.05), rot=(sy * math.atan2(bw - tw, zt - zb), 0, 0), mat=P)
    # roof
    roof = [(-19.1, 16.7), (17.7, 16.7), (18.2, 17.3), (16.8, 18.4), (-18.3, 18.5), (-19.3, 17.6)]

    def rform(v):
        if v.z > 18.0:
            v.z += 0.45 * (1 - (v.y / 6.35) ** 2)
        return dform(v)
    slab(p, roof, 6.35, T, c=1.5, d=0.9, steps=2, inner=(0,), deform=rform)
    # destination board + wipers
    p.box((0.6, 7.0, 1.2), (17.75, 0, 16.75), rot=(0, R(-14), 0), mat="dark", bevel=0.15)
    p.box((0.3, 5.6, 0.6), (18.02, 0, 17.0), rot=(0, R(-14), 0), mat="light_front")
    for sy in (-1, 1):
        p.tube([(19.2, sy * 2.6, zb + 0.3), (18.7, sy * 0.6, zb + 3.2)], 0.14, mat="dark", segs=3)
        # rabbit-ear mirrors
        p.tube([(17.6, sy * 5.6, 16.6), (19.6, sy * 6.9, 16.2), (19.8, sy * 7.1, 14.6)], 0.22, mat="dark", segs=4)
        p.box((0.6, 1.3, 2.4), (19.8, sy * 7.1, 12.6), mat="dark", bevel=0.2)

    # ---------- roof rack + tarp-covered load ----------
    for sy in (-1, 1):
        p.tube([(-15.2, sy * 4.6, 18.5), (-15.2, sy * 4.6, 19.7), (5.6, sy * 4.6, 19.7), (5.6, sy * 4.6, 18.5)], 0.24, mat="rim", segs=4)
        for x in (-8.3, -1.4):
            p.tube([(x, sy * 4.6, 18.6), (x, sy * 4.6, 19.7)], 0.2, mat="rim", segs=4)
    for x in (-15.2, 5.6):
        p.tube([(x, -4.6, 19.7), (x, 4.6, 19.7)], 0.22, mat="rim", segs=4)
    blob(p, 1.0, (-5.6, 0, 20.4), "cargo", scale=(9.6, 4.3, 2.3), sub=2, amp=0.13, freq=2.2, seed=4, flat=-0.4)
    blob(p, 1.0, (-11.0, 0.4, 21.6), "cargo", scale=(3.2, 3.0, 1.6), sub=1, amp=0.12, freq=2.0, seed=2, flat=-0.5)
    for x, zz in ((-11.5, 23.1), (-6.0, 22.7), (-0.5, 22.3)):
        p.tube([(x, -4.6, 19.7), (x, -3.2, zz - 0.9), (x, 0, zz), (x, 3.2, zz - 0.9), (x, 4.6, 19.7)], 0.16, mat="dark", segs=3)

    # ---------- wheels, flares, skirts, mud flaps ----------
    p.wheels4(WR, WW, FX, RX, WY, segs=12, rimr=0.62, capr=0.3, cap="paint")
    for x in (FX, RX):
        for sy in (-1, 1):
            flare(p, x, sy * (HW - 0.2), WR, AR + 0.3, 1.15, "dark", a0=2, a1=178, flat=0.45)
            p.box((0.45, 2.9, 2.7), (x - 4.6, sy * 5.3, 0.9), mat="dark")
    for sy in (-1, 1):
        p.box((13.6, 0.5, 0.8), (0.5, sy * 6.6, 3.0), mat="dark", bevel=0.15)
        p.box((13.2, 0.35, 0.5), (0.5, sy * 6.72, 8.6), mat="rim")
        # luggage hold doors
        p.box((5.4, 0.3, 2.6), (-2.9, sy * 6.7, 4.6), mat="dark", bevel=0.1)
        p.box((5.4, 0.3, 2.6), (3.6, sy * 6.7, 4.6), mat="dark", bevel=0.1)
    # passenger door (right side, front)
    p.box((3.4, 0.3, 5.6), (16.2, -6.52, 4.4), rot=(0, 0, R(-4.5)), mat="glass", bevel=0.12)

    # ---------- front ----------
    p.box((0.6, 7.4, 2.0), (19.15, 0, 5.4), mat="dark", bevel=0.2)
    for k in range(3):
        p.box((0.3, 6.6, 0.26), (19.5, 0, 5.75 + k * 0.55), mat="rim")
    for sy in (-1, 1):
        p.box((0.8, 4.2, 2.6), (18.8, sy * 4.4, 5.1), rot=(0, 0, R(sy * 14)), mat="dark", bevel=0.3)
        for dy in (-0.95, 0.95):
            p.cyl(0.9, 0.5, (19.12 - 0.24 * dy * sy, sy * 4.4 + dy, 6.4),
                  rot=(0, R(90), R(sy * 14)), mat="light_front", segs=8, c=True)
    p.box((1.8, 13.0, 1.8), (18.9, 0, 2.6), mat="rim", bevel=0.5)
    p.box((0.3, 3.2, 1.0), (19.85, 0, 3.0), mat="dark")

    # ---------- rear (race view) ----------
    p.box((0.5, 8.4, 3.4), (-19.25, 0, 5.2), mat="dark", bevel=0.15)         # engine hatch
    for k in range(4):
        p.box((0.3, 7.4, 0.3), (-19.55, 0, 5.7 + k * 0.7), mat="rim")
    for sy in (-1, 1):
        p.box((0.6, 1.9, 5.0), (-19.15, sy * 5.3, 4.6), mat="dark", bevel=0.25)
        p.box((0.6, 1.3, 1.6), (-19.35, sy * 5.3, 7.5), mat="light_rear", bevel=0.25)
        p.box((0.6, 1.3, 1.2), (-19.35, sy * 5.3, 6.1), mat="light_front", bevel=0.2)
        p.box((0.6, 1.3, 1.0), (-19.35, sy * 5.3, 4.95), mat="light_rear", bevel=0.2)
        p.box((0.5, 1.4, 0.7), (-18.9, sy * 4.4, 17.0), mat="light_rear", bevel=0.12)
    p.box((1.8, 13.0, 1.7), (-18.9, 0, 2.7), mat="rim", bevel=0.5)
    p.box((0.3, 3.2, 1.0), (-19.85, 0, 3.0), mat="dark")
    p.cyl(0.5, 1.4, (-19.3, 4.0, 1.9), rot=(0, R(90), 0), mat="dark", segs=6, c=True)
    # ladder to the roof rack
    for y in (-3.9, -2.1):
        p.tube([(-19.7, y, 4.4), (-19.85, y, 9.8), (-19.55, y, 17.4), (-18.4, y, 19.0), (-15.2, y, 19.7)], 0.2, mat="rim", segs=4)
    for z in (6.0, 8.2, 10.4, 12.6, 14.8, 16.9):
        xx = -19.85 + max(0.0, z - 9.8) * 0.04
        p.tube([(xx, -3.9, z), (xx, -2.1, z)], 0.16, mat="rim", segs=3)
    return p.finish()
