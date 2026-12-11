import math
from t237lib import *


def arm(p, sleeve, fore, hand, r=0.55):
    """Short cloth sleeve + bare forearm + mitten hand."""
    p.tube(sleeve, [r * 1.5, r * 1.35], mat="cloth", segs=5)
    p.tube(fore, [r, r * 0.95, r * 0.9][:len(fore)], mat="skin", segs=5)
    p.ball(r * 1.3, hand, mat="skin", scale=(1, 1, 1.1))


def face(p, z, y, dx=0.68):
    for sx in (-1, 1):
        p.box((0.34, 0.3, 0.55), (sx * dx, y, z), mat="dark", c=True)


def build(offset_x=0.0):
    p = Prop("personnage_a", seed=3)
    with p.at(scale=1.01):
        # shoes
        for sx in (-1, 1):
            p.box((1.35, 2.6, 0.85), (sx * 1.08, -0.4, 0), rot=(0, 0, R(-sx * 8)), mat="dark", taper=(0.85, 0.8))
            # legs
            cx = sx * 1.05
            loft(p, [ring_z(0.6, 0.8, 0.85, 6, cx), ring_z(2.6, 0.9, 0.95, 6, cx), ring_z(4.7, 1.05, 1.12, 6, cx * 0.95)], "pants")
        # torso (tintable shirt, worn loose)
        loft(p, [ring_z(4.0, 2.0, 1.45, 8), ring_z(5.4, 2.12, 1.6, 8, 0, -0.1), ring_z(7.0, 2.25, 1.45, 8), ring_z(7.9, 1.9, 1.2, 8), ring_z(8.2, 0.8, 0.7, 8)], "cloth")
        # head + cap
        with p.at((0, 0, 9.85), rot=(R(-3), R(4), 0)):
            p.ball(1.88, (0, 0, 0), mat="skin", scale=(1.0, 0.95, 1.03), sub=2)
            face(p, -0.05, -1.68)
            p.box((0.5, 0.5, 0.5), (0, -1.85, -0.55), mat="skin", c=True)                      # nose
            for sx in (-1, 1):
                p.box((0.4, 0.7, 0.9), (sx * 1.86, 0.1, -0.2), mat="skin", c=True)             # ears
            p.cyl(1.96, 1.3, (0, 0.05, 0.6), mat="cap", r2=1.4, segs=8)
            p.box((2.7, 1.9, 0.28), (0, -2.3, 0.6), rot=(R(-8), 0, 0), mat="cap")
        # arms: one relaxed, one raised (cheering)
        arm(p, [(2.0, 0, 7.6), (3.0, 0.05, 6.6)], [(2.9, 0.05, 6.7), (3.5, 0, 5.9), (3.9, -0.5, 4.9)], (4.0, -0.6, 4.5))
        arm(p, [(-2.0, 0, 7.6), (-3.15, -0.1, 7.1)], [(-3.05, -0.1, 7.15), (-4.0, -0.5, 7.4), (-4.35, -1.0, 8.8)], (-4.45, -1.1, 9.3))
    return p.finish(offset_x, sharp=75)
