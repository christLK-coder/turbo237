import math
from t237lib import *


def build(offset_x=0.0):
    """Pousse-pousse: two-wheeled wooden hand cart, loaded, handles (rear, -X) resting on their stand."""
    p = Prop("charrette", seed=63)
    rng = p.rng
    ZB = 4.7
    with p.at((0, 0, 0), rot=(0, R(-2.0), 0)):
        # ---------- flatbed, rails, front board ----------
        p.box((13.0, 7.0, 0.8), (1.5, 0, ZB), mat="wood", bevel=0.2)
        for sy in (-1, 1):
            p.box((12.6, 0.5, 1.3), (1.5, sy * 3.3, ZB + 0.8), rot=(0, 0, R(sy * 0.8)), mat="wood_dark")
        p.box((0.6, 7.0, 2.6), (7.8, 0, ZB + 0.6), rot=(0, R(8), 0), mat="wood", bevel=0.12)
        # ---------- handles + crossbar, resting on a stand ----------
        for sy in (-1, 1):
            p.tube([(-4.6, sy * 2.6, ZB - 0.35), (-11.2, sy * 3.0, ZB + 0.9)], [0.48, 0.38], mat="wood", segs=5)
            p.box((0.6, 0.6, ZB + 0.2), (-9.3, sy * 3.0, 0.5), rot=(R(-sy * 7), R(6), 0), mat="wood_dark")
        p.box((0.5, 6.4, 0.5), (-9.1, 0, 2.2), mat="wood_dark")
        p.tube([(-10.6, -3.1, ZB + 0.8), (-10.6, 3.1, ZB + 0.8)], 0.3, mat="metal", segs=4)
        # front rest leg
        p.box((0.7, 0.7, ZB - 0.6), (7.0, 0, 0.75), rot=(0, R(-10), 0), mat="wood_dark")

        # ---------- load: sacks, jerrycan, plantain bunch ----------
        sacks = [((3.6, -1.2, ZB + 0.75), (5.6, 3.4, 2.1), 8), ((3.2, 1.9, ZB + 0.75), (5.2, 2.9, 2.0), -6), ((-1.8, 0.2, ZB + 0.75), (3.6, 5.6, 2.2), 4),
                 ((3.0, 0.4, ZB + 2.7), (5.4, 3.6, 2.0), -14)]
        for k, (loc, size, rz) in enumerate(sacks):
            p.box(size, loc, rot=(R(rng.uniform(-4, 4)), R(rng.uniform(-4, 4)), R(rz)), mat="sack", bevel=0.65, jitter=0.12)
        p.box((0.7, 0.8, 0.9), (5.9, 0.2, ZB + 3.6), rot=(0, R(25), R(-14)), mat="sack")     # tied sack ear
        p.tube([(3.2, -3.5, ZB + 1.0), (3.0, -1.6, ZB + 4.6), (2.9, 1.8, ZB + 4.75), (3.0, 3.5, ZB + 1.0)], 0.16, mat="dark", segs=3)
        # jerrycan
        with p.at((-2.2, -1.4, ZB + 2.95), rot=(0, 0, R(22))):
            p.box((2.6, 1.5, 3.0), mat="plastic_blue", bevel=0.35)
            p.box((1.2, 0.5, 0.5), (-0.3, 0, 3.0), mat="plastic_blue")
            p.cyl(0.3, 0.5, (0.85, 0, 2.95), mat="dark", segs=5)
        # plantain bunch lying on top
        with p.at((-1.6, 2.1, ZB + 3.6), rot=(R(8), R(74), R(20))):
            p.tube([(0, 0, -1.4), (0, 0, 3.6)], [0.3, 0.42], mat="wood_dark", segs=3)
            for tier in range(2):
                z = 0.2 + tier * 1.5
                for i in range(5):
                    a = 2 * math.pi * i / 5 + tier * 0.6
                    c, s = math.cos(a), math.sin(a)
                    p.tube([(0.3 * c, 0.3 * s, z + 0.5), (1.05 * c, 1.05 * s, z + 0.1), (1.2 * c, 1.2 * s, z - 1.3)], [0.42, 0.6, 0.28], mat="fruit_green", segs=3)

    # ---------- two big wheels (old car tyres on rusty hubs) ----------
    WR = 3.25
    p.tube([(1.2, -4.6, WR), (1.2, 4.6, WR)], 0.4, mat="metal", segs=4)
    for sy in (-1, 1):
        with p.at((1.2, sy * 4.25, WR), rot=(R(90 + sy * 2.5), 0, 0)):
            p.cyl(WR, 1.3, mat="dark", segs=10, bevel=0.5, c=True)
            p.cyl(WR * 0.55, 0.4, (0, 0, -sy * 0.6), mat="rust", segs=8, c=True)
            p.cyl(0.5, 0.5, (0, 0, -sy * 0.85), mat="metal", segs=5, c=True)
    return p.finish(offset_x)
