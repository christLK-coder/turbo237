import math
from t237lib import *


def build(offset_x=0.0):
    p = Prop("callbox", seed=3)
    rng = p.rng
    # parasol base: old tyre filled with concrete
    bx, by = 2.6, 3.4
    pts = [(bx + 2.0 * math.cos(a), by + 2.0 * math.sin(a), 0.82) for a in [i * math.pi / 5 for i in range(11)]]
    p.tube(pts, 0.8, mat="dark", segs=6, caps=False)
    p.cyl(1.9, 1.3, (bx, by, 0), mat="concrete", segs=10)
    # pole, slightly bent, and black/yellow parasol
    top = (bx - 1.3, by - 2.2, 19.5)
    p.tube([(bx, by, 0.5), (bx - 0.3, by - 0.6, 10), top], 0.42, mat="metal", segs=6)
    with p.at((top[0], top[1], 16.6), rot=(R(9), R(-6), R(10))):
        p.dome(8.3, 3.6, mat="fabric_yellow", mat2="dark", segs=8, rings=2, thick=0.4)
        p.cone(0.9, 1.3, (0, 0, 3.4), mat="dark", segs=6)
        # valance flaps
        for i in range(8):
            a0 = 2 * math.pi * i / 8; a1 = 2 * math.pi * (i + 1) / 8; am = (a0 + a1) / 2
            w = 2 * 8.3 * math.sin(math.pi / 8) * 0.97
            p.box((w, 0.3, 1.5), (8.3 * math.cos(math.pi / 8) * 0.985 * math.cos(am), 8.3 * math.cos(math.pi / 8) * 0.985 * math.sin(am), -1.6),
                  rot=(0, 0, am + math.pi / 2), mat="fabric_yellow" if i % 2 else "dark")
        # ribs
        for i in range(8):
            a = 2 * math.pi * i / 8
            p.tube([(0.3 * math.cos(a), 0.3 * math.sin(a), 1.4), (5.6 * math.cos(a), 5.6 * math.sin(a), 0.9)], 0.14, mat="metal", segs=4)
    # kiosk cabinet (yellow box on legs), tilted a hair
    with p.at((-1.6, -1.2, 0), rot=(0, R(-1.5), R(-5))):
        for (x, y) in ((-3.3, -1.9), (3.3, -1.9), (-3.3, 1.9), (3.3, 1.9)):
            p.box((0.8, 0.8, 4.2), (x * 1.04, y * 1.04, 0), mat="wood", taper=(0.8, 0.8))
        p.box((8.2, 5.2, 4.2), (0, 0, 3.6), mat="fabric_yellow", bevel=0.4, taper=(1.03, 1.03))
        p.box((9.0, 6.0, 0.6), (0, 0, 7.75), mat="wood", bevel=0.2)
        p.box((6.6, 0.25, 2.2), (0, -2.75, 4.6), mat="dark", bevel=0.08)       # front panel band
        p.box((1.2, 0.3, 0.5), (0, -2.9, 6.9), mat="metal")                      # lock
        # sign board on two uprights
        for x in (-3.9, 3.9):
            p.box((0.6, 0.6, 5.6), (x, 2.4, 8.0), mat="wood")
        with p.at((0, 2.2, 12.0), rot=(R(-4), R(2), 0)):
            p.box((9.6, 0.6, 4.4), (0, 0, 0), mat="wood", bevel=0.2, c=True)
            p.sign(8.8, 3.6, (0, -0.36, 0))
        # phone, handset, cards, airtime tin
        p.box((2.2, 2.6, 0.9), (-2.4, -0.6, 8.3), rot=(R(-10), 0, R(12)), mat="dark", bevel=0.15, taper=(0.9, 0.85))
        p.tube([(-3.3, -1.6, 9.1), (-3.2, -0.5, 9.6), (-3.1, 0.6, 9.1)], [0.5, 0.33, 0.5], mat="dark", segs=5)
        for k in range(3):
            p.box((1.5, 1.0, 0.22), (1.0 + k * 0.1, -1.4, 8.05 + k * 0.22), rot=(0, 0, R(k * 9)), mat=("sign", "plastic_blue", "fabric_yellow")[k] if False else ("plastic_blue", "fabric_yellow", "plastic_blue")[k])
        p.cyl(0.7, 1.6, (2.9, 0.4, 8.05), mat="metal", segs=7)
        p.box((1.3, 0.9, 1.9), (0.6, 0.9, 8.05), rot=(0, 0, R(-15)), mat="plastic_blue", bevel=0.12)
    # plastic stool
    with p.at((-7.4, 3.6, 0), rot=(0, 0, R(25))):
        p.box((3.6, 3.6, 0.8), (0, 0, 4.0), mat="plastic_blue", bevel=0.3)
        p.box((2.6, 2.6, 1.0), (0, 0, 3.1), mat="plastic_blue", taper=(1.3, 1.3))
        for sx in (-1, 1):
            for sy in (-1, 1):
                p.tube([(sx * 1.9, sy * 1.9, 0), (sx * 1.25, sy * 1.25, 3.6)], [0.42, 0.5], mat="plastic_blue", segs=5)
    # second customer stool in front (wooden)
    with p.at((4.8, -5.2, 0), rot=(0, 0, R(-18))):
        p.cyl(1.7, 0.7, (0, 0, 3.4), mat="wood", segs=9, bevel=0.2)
        for i in range(3):
            a = i * 2 * math.pi / 3
            p.tube([(1.5 * math.cos(a), 1.5 * math.sin(a), 0), (0.8 * math.cos(a), 0.8 * math.sin(a), 3.4)], 0.33, mat="wood", segs=5)
    return p.finish(offset_x)
