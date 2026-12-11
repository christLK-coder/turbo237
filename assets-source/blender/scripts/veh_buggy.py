import math
from t237lib import *


def build():
    p = Veh("buggy", seed=8)
    P = "paint"
    FR, FW, FX, FY = 2.7, 2.2, 8.3, 5.5       # small front tyres
    RR, RW, RX, RY = 3.75, 4.0, -7.2, 5.9     # fat rear tyres
    HW = 3.9

    # ---------- tub (boat-like, open cockpit) ----------
    prof = [(-7.6, 2.7, "dark"), (6.6, 2.4, "dark"), (10.9, 3.3), (11.5, 4.3), (10.7, 5.2), (4.4, 6.9), (3.3, 6.7),
            (2.7, 4.4, "dark"), (-3.5, 4.2, "dark"), (-4.4, 7.7), (-5.7, 7.7), (-7.8, 5.9), (-8.4, 4.1)]

    def dform(v):
        t = max(0.0, min(1.0, (v.x - 3.0) / 8.5))
        tr = max(0.0, min(1.0, (-v.x - 5.0) / 3.5))
        v.y *= (1 - 0.5 * t * t) * (1 - 0.12 * tr)
        return v
    slab(p, prof, HW, P, c=1.2, d=0.8, steps=2, deform=dform)
    # side pods (dark running boards) + nose accent
    for sy in (-1, 1):
        p.box((7.4, 1.6, 0.9), (-0.6, sy * 4.3, 2.6), mat="dark", bevel=0.3)
    p.box((0.5, 3.0, 0.5), (4.1, 0, 6.85), mat="dark")
    # seat + steering wheel
    p.box((1.0, 4.6, 4.6), (-3.75, 0, 4.4), rot=(0, R(-12), 0), mat="dark", bevel=0.35)
    p.tube([(3.2, 0, 6.6), (1.7, 0, 7.5)], 0.2, mat="dark", segs=4)
    p.cyl(1.05, 0.3, (1.6, 0, 7.55), rot=(0, R(60), 0), mat="dark", segs=8, c=True)

    # ---------- driver (head = separate object "pilot_head", origin at the neck base) ----------
    rider(p, hip=(-2.3, 5.1), neck=(-2.9, 9.5), hands=[(1.35, 0.95, 7.7), (1.35, -0.95, 7.7)],
           feet=[(2.3, 1.1, 4.6), (2.3, -1.1, 4.6)], knee=(1.0, 6.1), jacket="accent", pants="dark", helmet="paint",
           goggles=True, elbow_out=0.7)

    # ---------- roll cage (bright tube) ----------
    C = "chrome"
    p.tube([(-4.9, -3.75, 4.6), (-5.2, -3.3, 12.6), (-5.2, -2.6, 13.5), (-5.2, 2.6, 13.5), (-5.2, 3.3, 12.6), (-4.9, 3.75, 4.6)], 0.42, mat=C, segs=6)
    p.tube([(4.0, -3.1, 6.2), (2.0, -3.1, 12.2), (2.0, -2.5, 13.0), (2.0, 2.5, 13.0), (2.0, 3.1, 12.2), (4.0, 3.1, 6.2)], 0.38, mat=C, segs=6)
    for sy in (-1, 1):
        p.tube([(2.0, sy * 2.6, 13.0), (-5.2, sy * 2.7, 13.5)], 0.36, mat=C, segs=5)
        p.tube([(-5.2, sy * 3.2, 12.8), (-10.6, sy * 2.6, 6.4)], 0.36, mat=C, segs=5)
        p.tube([(-10.6, sy * 2.6, 6.4), (-8.2, sy * 3.2, 3.6)], 0.36, mat=C, segs=5)
        p.tube([(-4.9, sy * 3.75, 7.6), (3.2, sy * 3.35, 7.0)], 0.3, mat=C, segs=5)       # side bars
    p.tube([(-10.6, -2.6, 6.4), (-10.6, 2.6, 6.4)], 0.36, mat=C, segs=5)
    # roof lights
    for y in (-1.5, 1.5):
        p.cyl(0.95, 0.9, (2.0, y, 14.2), rot=(0, R(90), 0), mat="dark", segs=8, c=True)
        p.cyl(0.78, 0.3, (2.5, y, 14.2), rot=(0, R(90), 0), mat="light_front", segs=8, c=True)

    # ---------- exposed rear engine ----------
    p.box((3.4, 3.8, 2.2), (-8.4, 0, 3.6), mat="rim", bevel=0.4)
    for sy in (-1, 1):
        with p.at((-8.3, sy * 1.2, 5.6), rot=(R(-sy * 28), 0, 0)):
            p.box((2.6, 1.5, 1.7), (0, 0, 0), mat="dark", bevel=0.2)
            for k in range(3):
                p.box((2.9, 1.8, 0.22), (0, 0, 0.3 + k * 0.5), mat="rim")
    p.cyl(1.15, 1.1, (-8.3, 0, 7.4), mat="chrome", segs=9, bevel=0.3)        # air filter
    p.cyl(0.5, 0.5, (-8.3, 0, 8.5), mat="dark", segs=6)
    p.cyl(1.3, 0.6, (-10.2, 0, 4.6), rot=(0, R(90), 0), mat="dark", segs=9, c=True)      # fan pulley
    for sy in (-1, 1):
        # megaphone exhausts sweeping up and back
        p.tube([(-8.6, sy * 2.2, 4.6), (-10.4, sy * 2.9, 4.8), (-10.95, sy * 3.0, 6.4), (-11.25, sy * 3.1, 9.2)],
               [0.45, 0.5, 0.6, 0.9], mat=C, segs=7)
        # tail lights on the cage
        p.box((0.6, 1.3, 1.0), (-10.9, sy * 2.0, 6.5), mat="dark", bevel=0.15)
        p.box((0.5, 1.0, 0.7), (-11.15, sy * 2.0, 6.65), mat="light_rear", bevel=0.15)

    # ---------- suspension ----------
    for sy in (-1, 1):
        p.tube([(7.2, sy * 1.6, 3.6), (FX, sy * (FY - 1.0), FR)], 0.3, mat="dark", segs=4)
        p.tube([(9.6, sy * 1.0, 3.6), (FX, sy * (FY - 1.0), FR)], 0.3, mat="dark", segs=4)
        p.tube([(7.9, sy * 1.6, 5.6), (FX, sy * (FY - 1.3), FR + 0.6)], 0.42, mat="accent", segs=6)   # front shock
        p.tube([(RX, sy * (RY - 1.9), RR), (-5.4, sy * 3.4, 3.4)], 0.42, mat="dark", segs=5)        # trailing arm
        p.tube([(RX + 0.3, sy * 3.5, RR + 0.4), (-6.6, sy * 3.0, 8.6)], 0.5, mat="accent", segs=6)    # rear shock
        # fenders (player colour)
        flare(p, FX, sy * FY, FR, FR + 0.55, 1.25, P, a0=35, a1=150, n=5, flat=0.28)
        flare(p, RX, sy * RY, RR, RR + 0.6, 2.2, P, a0=50, a1=165, n=6, flat=0.2)
        p.tube([(FX - 0.6, sy * 2.2, 5.0), (FX - 0.4, sy * (FY - 0.6), 5.75)], 0.22, mat="dark", segs=4)
        p.tube([(-6.4, sy * 3.3, 7.0), (RX, sy * (RY - 1.2), RR + 4.1)], 0.25, mat="dark", segs=4)
    p.tube([(RX, -RY + 1.8, RR), (RX, RY - 1.8, RR)], 0.55, mat="dark", segs=6)
    p.tube([(FX, -FY + 0.9, FR), (FX, FY - 0.9, FR)], 0.3, mat="dark", segs=4)

    # ---------- nose: bug-eye headlights + nerf bar ----------
    for sy in (-1, 1):
        p.cyl(1.0, 1.2, (9.3, sy * 1.45, 6.3), rot=(0, R(84), 0), mat="chrome", r2=1.15, segs=9, c=True)
        p.cyl(0.95, 0.3, (9.95, sy * 1.45, 6.37), rot=(0, R(84), 0), mat="light_front", segs=9, c=True)
        p.tube([(9.0, sy * 1.45, 5.0), (9.2, sy * 1.45, 5.9)], 0.25, mat="dark", segs=4)
    p.tube([(9.8, -2.0, 3.0), (11.5, -1.8, 3.2), (11.6, -1.6, 4.8), (11.6, 1.6, 4.8), (11.5, 1.8, 3.2), (9.8, 2.0, 3.0)], 0.3, mat=C, segs=5)

    # ---------- whip antenna + pennant ----------
    p.tube([(-5.4, 3.4, 12.6), (-6.0, 3.5, 16.5), (-7.2, 3.6, 20.2)], [0.14, 0.11, 0.08], mat="dark", segs=4)
    p.prism([(0, 0), (-3.2, -0.75), (0, -1.6)], 0.16, loc=(-7.15, 3.6, 20.2), rot=(0, R(8), 0), mat="accent")

    # ---------- wheels ----------
    kw = dict(segs=12, spoke2="dark", cap="accent")
    p.wheel("wheel_fl", FR, FW, (FX, FY, FR), side=1, rimr=0.58, capr=0.22, **kw)
    p.wheel("wheel_fr", FR, FW, (FX, -FY, FR), side=-1, rimr=0.58, capr=0.22, **kw)
    p.wheel("wheel_rl", RR, RW, (RX, RY, RR), side=1, rimr=0.5, capr=0.2, knob=0.08, dish=1.3, **kw)
    p.wheel("wheel_rr", RR, RW, (RX, -RY, RR), side=-1, rimr=0.5, capr=0.2, knob=0.08, dish=1.3, **kw)
    return p.finish()
