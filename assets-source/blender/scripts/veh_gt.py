import math
from t237lib import *


def build():
    p = Veh("gt", seed=6)
    P = "paint"
    FR, FW, FX, FY = 2.7, 2.7, 8.2, 5.25      # front wheels
    RR, RW, RX, RY = 3.05, 3.4, -7.9, 5.05    # rear wheels (bigger, wider)
    HW = 6.3

    # ---------- body: low wedge, fenders higher than hood / deck centre ----------
    ra = arch(RX, RR, RR + 0.6, 1.8, n=6)
    fa = arch(FX, FR, FR + 0.55, 1.8, n=6)
    top = [(13.1, 3.5), (11.6, 5.1), (8.4, 6.25), (4.0, 6.55), (-5.5, 6.9), (-8.0, 7.2), (-11.6, 7.2), (-12.7, 6.6)]
    prof = [(-12.4, 2.4, "dark")] + [(x, z, "dark") for (x, z) in ra] + [(x, z, "dark") for (x, z) in fa]
    prof += [(12.5, 1.9), (13.25, 2.5)] + top + [(-13.0, 4.4), (-12.8, 2.8)]

    def dform(v):
        a = abs(v.y) / HW
        if v.z > 4.4:
            # hood and rear deck dip between the fenders
            dip = 1.15 if v.x > 2.5 else (0.75 if v.x < -4.5 else 0.95)
            k = min(1.0, (v.z - 4.4) / 1.6)
            v.z -= dip * k * (1 - a ** 2.5)
        t = max(0.0, min(1.0, (v.x - 6.0) / 7.0))
        tr = max(0.0, min(1.0, (-v.x - 9.0) / 4.0))
        v.y *= (1 - 0.16 * t * t) * (1 - 0.06 * tr)
        return v
    slab(p, prof, HW, P, c=1.1, d=0.9, steps=2, inner=(0.62, 0.3, 0), deform=dform)
    p.box((21.0, 7.0, 2.6), (0, 0, 1.5), mat="dark")

    # racing stripe: dark band with yellow pinstripes, hugging hood and deck
    def strip(pts, hw, mat, off=0.0, lift=0.1):
        poly = [(x, z + lift) for (x, z) in pts] + [(x, z - 0.6) for (x, z) in reversed(pts)]
        slab(p, poly, hw, mat, c=0.02, d=0.0, steps=1,
             deform=lambda v: dform(Vector((v.x, v.y + off, v.z))))
    hood = [(12.9, 3.75), (11.6, 5.1), (8.4, 6.25), (4.6, 6.5)]
    deck = [(-6.6, 6.95), (-8.0, 7.2), (-11.6, 7.2), (-12.6, 6.65)]
    for seg in (hood, deck):
        strip(seg, 1.25, "dark")
        for sy in (-1, 1):
            strip(seg, 0.22, "accent", off=sy * 1.75)

    # ---------- cabin ----------
    zb, zt = 5.2, 8.55
    base = [(-7.0, -4.85, zb), (4.8, -4.85, zb), (4.8, 4.85, zb), (-7.0, 4.85, zb)]
    topq = [(-3.3, -3.6, zt), (0.9, -3.6, zt), (0.9, 3.6, zt), (-3.3, 3.6, zt)]
    loft(p, [base, topq], "glass")
    for b, t in zip(base, topq):
        p.tube([b, t], 0.5, mat=P, segs=5)
    roof = [(-3.9, 8.3), (1.4, 8.3), (1.65, 8.6), (0.8, 9.05), (-3.2, 9.05), (-4.1, 8.65)]
    slab(p, roof, 4.0, P, c=0.8, d=0.4, steps=2)
    p.box((4.6, 2.5, 0.25), (-1.25, 0, 8.95), mat="dark")
    for sy in (-1, 1):
        p.box((4.6, 0.44, 0.25), (-1.25, sy * 1.75, 8.95), mat="accent")
        # mirrors
        p.box((0.9, 1.5, 0.8), (3.6, sy * 5.6, 6.3), mat=P, bevel=0.22)
        p.box((0.5, 0.6, 0.5), (3.7, sy * 5.0, 6.0), mat="dark")

    # ---------- wheels + flares ----------
    kw = dict(segs=12, rimr=0.7, capr=0.2, spoke2="dark", cap="accent")
    p.wheel("wheel_fl", FR, FW, (FX, FY, FR), side=1, **kw)
    p.wheel("wheel_fr", FR, FW, (FX, -FY, FR), side=-1, **kw)
    p.wheel("wheel_rl", RR, RW, (RX, RY, RR), side=1, **kw)
    p.wheel("wheel_rr", RR, RW, (RX, -RY, RR), side=-1, **kw)
    for sy in (-1, 1):
        flare(p, FX, sy * (HW - 0.75), FR, FR + 0.85, 0.85, "dark", a0=6, a1=174, flat=0.45)
        flare(p, RX, sy * (HW - 0.2), RR, RR + 0.9, 1.0, "dark", a0=6, a1=174, flat=0.5)
        # side skirts + intakes ahead of the rear wheels
        p.box((8.6, 0.9, 0.8), (0.3, sy * 6.0, 1.5), mat="dark", bevel=0.2)
        p.box((2.6, 0.8, 1.9), (-2.9, sy * 6.2, 3.3), mat="dark", bevel=0.3, shear=(-0.8, 0))
        p.box((3.4, 0.5, 0.35), (1.6, sy * 6.33, 4.5), mat="dark")

    # ---------- front: splitter, intakes, lights ----------
    p.box((2.6, 12.0, 0.45), (12.3, 0, 1.25), mat="dark", bevel=0.12)
    p.box((0.7, 5.6, 1.1), (12.95, 0, 2.1), mat="dark", bevel=0.2)
    for sy in (-1, 1):
        p.box((0.7, 1.7, 0.9), (12.6, sy * 4.1, 2.2), rot=(0, 0, R(sy * 22)), mat="dark", bevel=0.15)
        p.box((2.3, 1.7, 0.5), (11.5, sy * 3.9, 4.35), rot=(0, R(38), R(sy * 14)), mat="light_front", bevel=0.15)
        # splitter end plates
        p.box((1.6, 0.35, 1.1), (12.2, sy * 5.8, 1.3), mat="dark")
    # hood vents
    for sy in (-1, 1):
        p.box((2.2, 1.0, 0.3), (7.2, sy * 2.6, 5.45), rot=(0, R(5), 0), mat="dark")

    # ---------- rear: wing, light bar, diffuser, twin exhausts ----------
    wing = [(-13.2, 10.0), (-10.3, 9.5), (-10.2, 9.85), (-13.1, 10.6)]
    slab(p, wing, 6.0, "dark", c=0.3, d=0.1, steps=1)
    for sy in (-1, 1):
        p.box((3.3, 0.45, 2.3), (-11.5, sy * 6.15, 8.8), mat=P, bevel=0.15, shear=(-0.5, 0))
        p.box((1.3, 0.5, 3.4), (-11.4, sy * 3.2, 6.4), mat="dark", shear=(-0.6, 0))
    p.box((0.6, 11.0, 1.5), (-12.75, 0, 4.7), mat="dark", bevel=0.2)
    p.box((0.5, 4.3, 0.8), (-13.0, 3.1, 5.05), mat="light_rear", bevel=0.2)
    p.box((0.5, 4.3, 0.8), (-13.0, -3.1, 5.05), mat="light_rear", bevel=0.2)
    p.box((0.5, 1.6, 0.6), (-13.0, 0, 5.15), mat="accent", bevel=0.1)
    p.box((1.6, 9.4, 1.7), (-12.4, 0, 1.4), mat="dark", bevel=0.3)
    for y in (-2.9, -1.45, 1.45, 2.9):
        p.box((1.5, 0.28, 1.2), (-12.7, y * 1.25, 1.3), mat="dark")
    for sy in (-1, 1):
        p.cyl(0.62, 1.5, (-12.7, sy * 0.8, 3.75), rot=(0, R(90), 0), mat="chrome", segs=8, c=True)
        p.cyl(0.42, 0.2, (-13.42, sy * 0.8, 3.75), rot=(0, R(90), 0), mat="dark", segs=8, c=True)
    return p.finish()
