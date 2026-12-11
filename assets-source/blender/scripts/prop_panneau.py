import math
from t237lib import *


def build(offset_x=0.0):
    """Advertising billboard: two chunky posts with bracing, yellow frame, top lights, catwalk. Sign 42 x 21."""
    p = Prop("panneau", seed=3)
    ZS = 26.0          # bottom of the picture
    W, Hh = 42.0, 21.0
    # posts on concrete feet
    for sx in (-1, 1):
        p.box((5.0, 5.0, 2.2), (sx * 12.5, 2.4, 0), mat="concrete", taper=(0.8, 0.8))
        p.box((2.8, 2.8, ZS + Hh - 1.5), (sx * 12.5, 2.4, 1.8), mat="metal", bevel=0.45, taper=(0.85, 0.85))
        # back strut
        p.tube([(sx * 12.5, 10.0, 0.15), (sx * 12.5, 2.8, 30.0)], 0.6, mat="metal", segs=4)
    # X bracing between the posts
    p.tube([(-12.5, 2.2, 4.0), (12.5, 2.2, 23.0)], 0.5, mat="metal", segs=4)
    p.tube([(12.5, 2.7, 4.0), (-12.5, 2.7, 23.0)], 0.5, mat="metal", segs=4)
    # board + frame (slight tilt forward)
    with p.at((0, 0, ZS + Hh / 2), rot=(0, 0, 0)):
        p.box((W + 2.4, 1.2, Hh + 2.4), (0, 0.7, 0), mat="dark", c=True)
        for sz in (-1, 1):
            p.box((W + 3.0, 1.6, 1.3), (0, 0.5, sz * (Hh / 2 + 0.75)), mat="paint_yellow", c=True)
        for sx in (-1, 1):
            p.box((1.3, 1.6, Hh + 0.3), (sx * (W / 2 + 0.85), 0.5, 0), mat="paint_yellow", c=True)
        p.sign(W, Hh, (0, 0.08, 0))
        # top lights on goose-neck arms
        for x in (-14, 0, 14):
            p.tube([(x, 0.8, Hh / 2 + 1.0), (x, -3.2, Hh / 2 + 3.0)], 0.3, mat="dark", segs=3)
            p.box((2.6, 1.6, 0.9), (x, -3.6, Hh / 2 + 2.5), rot=(R(-30), 0, 0), mat="dark", taper=(0.7, 0.7), c=True)
            p.box((1.8, 1.0, 0.3), (x, -3.75, Hh / 2 + 2.0), rot=(R(-30), 0, 0), mat="bulb", c=True)
    # catwalk under the board + rail
    p.box((W + 1.0, 3.4, 0.6), (0, -2.0, ZS - 2.6), mat="metal")
    for x in (-20.5, 20.5):
        p.box((0.45, 0.45, 3.6), (x, -3.4, ZS - 2.2), mat="dark")
    p.box((W + 1.0, 0.45, 0.45), (0, -3.4, ZS + 1.3), mat="dark")
    for sx in (-1, 1):
        p.box((1.0, 3.4, 1.0), (sx * 12.5, -0.3, ZS - 3.4), mat="metal")
    return p.finish(offset_x)
