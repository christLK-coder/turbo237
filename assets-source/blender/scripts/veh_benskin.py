import math
from t237lib import *


def build():
    p = Veh("benskin", seed=5)
    P = "paint"
    C = "chrome"
    WR, WW = 2.9, 1.7
    FX, RX = 6.3, -5.7

    def arc(xc, r, a0, a1, n, w, mat, flat=0.3):
        pts = [(xc + r * math.cos(R(a0 + (a1 - a0) * k / (n - 1))), 0, WR + r * math.sin(R(a0 + (a1 - a0) * k / (n - 1)))) for k in range(n)]
        p.tube(pts, [w * 0.7] + [w] * (n - 2) + [w * 0.7], mat=mat, segs=6, flat=flat)

    # ---------- frame ----------
    p.tube([(4.3, 0, 8.9), (1.0, 0, 7.2), (-2.2, 0, 6.6), (-7.4, 0, 7.0)], 0.5, mat="dark", segs=6)
    p.tube([(4.2, 0, 8.3), (2.6, 0, 3.4), (-1.4, 0, 2.5)], 0.45, mat="dark", segs=6)
    p.tube([(-1.4, 0, 2.5), (-2.2, 0, 6.6)], 0.42, mat="dark", segs=5)
    for sy in (-1, 1):
        p.tube([(-1.4, sy * 0.9, 2.7), (RX, sy * 1.05, WR)], 0.38, mat="dark", segs=5)       # swing arm
        p.tube([(RX + 0.1, sy * 1.35, WR + 0.3), (-4.0, sy * 1.35, 6.6)], 0.42, mat=C, segs=6)  # rear shocks
        p.cyl(0.6, 0.5, (RX, sy * 1.0, WR), rot=(R(90), 0, 0), mat=C, segs=6, c=True)
        p.cyl(0.55, 0.5, (FX, sy * 1.0, WR), rot=(R(90), 0, 0), mat=C, segs=6, c=True)

    # ---------- engine ----------
    p.box((3.4, 2.5, 2.3), (0.5, 0, 1.75), mat="rim", bevel=0.45)
    with p.at((1.5, 0, 4.0), rot=(0, R(20), 0)):
        p.box((1.6, 1.7, 2.0), (0, 0, 0), mat="dark")
        for k in range(4):
            p.box((2.1, 2.3, 0.26), (0, 0, 0.15 + k * 0.48), mat="rim")
    p.cyl(1.0, 0.5, (-0.4, -1.3, 2.9), rot=(R(90), 0, 0), mat=C, segs=9, c=True)
    p.cyl(1.0, 0.5, (-0.4, 1.3, 2.9), rot=(R(90), 0, 0), mat="dark", segs=9, c=True)

    # ---------- tank, seat, side panels ----------
    p.ball(1.0, (1.7, 0, 7.75), mat=P, scale=(2.8, 1.75, 1.45), sub=2)
    p.cyl(0.45, 0.3, (2.3, 0, 9.1), mat=C, segs=7)
    p.box((7.2, 2.6, 1.2), (-3.6, 0, 6.75), rot=(0, R(-2), 0), mat="dark", bevel=0.42, taper=(0.96, 0.8))
    p.box((2.8, 2.9, 2.0), (-2.0, 0, 4.3), mat=P, bevel=0.45, taper=(1.15, 1))

    # ---------- fenders (player colour) ----------
    arc(FX, WR + 0.45, 25, 150, 6, 1.25, P)
    arc(RX, WR + 0.45, 40, 185, 7, 1.3, P)

    # ---------- fork, handlebar, headlight, mirrors ----------
    for sy in (-1, 1):
        p.tube([(FX, sy * 1.15, WR), (4.2, sy * 1.15, 9.4)], 0.38, mat=C, segs=6)
        p.tube([(FX - 0.6, sy * 1.15, WR + 1.8), (4.75, sy * 1.15, 7.6)], 0.5, mat="dark", segs=6)
    p.box((1.0, 3.2, 0.6), (4.25, 0, 9.2), mat="dark", bevel=0.15)
    p.tube([(3.4, -3.1, 10.35), (3.9, -1.3, 10.2), (4.2, 0, 9.75), (3.9, 1.3, 10.2), (3.4, 3.1, 10.35)], 0.27, mat=C, segs=5)
    for sy in (-1, 1):
        p.tube([(3.45, sy * 2.2, 10.33), (3.3, sy * 3.5, 10.38)], 0.42, mat="dark", segs=6)
        p.tube([(3.8, sy * 1.7, 10.2), (3.5, sy * 2.6, 12.0)], 0.13, mat="dark", segs=4)
        p.cyl(0.75, 0.22, (3.5, sy * 2.6, 12.4), rot=(0, R(82), 0), mat=C, segs=8, c=True)
    # big headlight
    p.cyl(1.35, 1.5, (5.2, 0, 8.8), rot=(0, R(90), 0), mat="dark", r2=1.6, segs=10, c=True)
    p.cyl(1.7, 0.3, (5.95, 0, 8.8), rot=(0, R(90), 0), mat=C, segs=10, c=True)
    p.cyl(1.4, 0.25, (6.12, 0, 8.8), rot=(0, R(90), 0), mat="light_front", segs=10, c=True)
    p.box((0.9, 1.5, 0.7), (4.6, 0, 10.0), rot=(0, R(-20), 0), mat="dark", bevel=0.2)   # speedo

    # ---------- crash bars (chrome hoops either side of the engine) ----------
    for sy in (-1, 1):
        p.tube([(2.9, sy * 0.5, 5.6), (3.4, sy * 2.9, 5.0), (3.2, sy * 3.1, 2.6), (1.6, sy * 1.2, 1.7)], 0.3, mat=C, segs=5)

    # ---------- exhaust (right side) ----------
    p.tube([(1.7, -1.1, 3.6), (1.2, -1.7, 2.0), (-2.0, -1.9, 1.8), (-3.6, -1.95, 2.2)], 0.34, mat=C, segs=6)
    p.tube([(-3.4, -1.95, 2.15), (-4.2, -2.0, 2.4), (-8.6, -2.1, 3.9), (-8.9, -2.1, 4.0)], [0.4, 0.8, 0.9, 0.55], mat=C, segs=8)

    # ---------- footpegs, stand ----------
    p.tube([(0.1, -2.5, 2.3), (0.1, 2.5, 2.3)], 0.22, mat="dark", segs=4)

    # ---------- rear rack, crate, folded parasol, tail light, plate ----------
    for sy in (-1, 1):
        p.tube([(-5.6, sy * 1.5, 7.3), (-9.7, sy * 1.5, 7.5), (-9.7, sy * 1.5, 6.6), (-7.0, sy * 0.9, 6.4)], 0.2, mat=C, segs=4)
    p.box((3.4, 4.2, 2.7), (-7.9, 0, 7.6), mat="dark", bevel=0.3)
    p.box((3.6, 4.4, 0.5), (-7.9, 0, 10.0), mat="rim", bevel=0.15)
    for y in (-1.2, 1.2):
        p.box((3.5, 0.4, 2.8), (-7.9, y, 7.55), mat="rim")
    # folded parasol strapped across the crate (yellow, pointing back-left and up)
    with p.at((-7.9, 0, 10.9), rot=(R(-14), R(8), R(72))):
        p.cyl(0.62, 8.6, (0, 0, 0), rot=(0, R(90), 0), mat="accent", r2=0.3, segs=7, c=True)
        p.cyl(0.14, 10.6, (0, 0, 0), rot=(0, R(90), 0), mat="dark", segs=4, c=True)
        p.ball(0.3, (5.3, 0, 0), mat="dark", sub=1)
    p.box((0.6, 1.9, 1.3), (-9.6, 0, 5.3), mat="dark", bevel=0.2)
    p.box((0.5, 1.5, 0.9), (-9.8, 0, 5.5), mat="light_rear", bevel=0.2)
    p.box((0.2, 2.3, 1.4), (-9.5, 0, 3.7), rot=(0, R(-14), 0), mat="rim")

    # ---------- rider (head = separate object "pilot_head", origin at the neck base) ----------
    rider(p, hip=(-2.4, 8.1), neck=(-0.9, 12.5), hands=[(3.4, 2.85, 10.4), (3.4, -2.85, 10.4)],
           feet=[(0.0, 2.3, 2.4), (0.0, -2.3, 2.4)], knee=(1.2, 7.3), jacket=P, pants="dark", helmet="accent",
           elbow_out=1.0)

    # ---------- wheels ----------
    kw = dict(segs=14, both=True, rimr=0.72, capr=0.24, dish=0.5, cap="chrome", spoke2="dark")
    p.wheel("wheel_f", WR, WW, (FX, 0, WR), side=1, **kw)
    p.wheel("wheel_r", WR, WW, (RX, 0, WR), side=1, **kw)
    return p.finish()
