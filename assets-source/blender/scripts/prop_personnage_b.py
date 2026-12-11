import math
from t237lib import *
from prop_personnage_a import arm, face


def build(offset_x=0.0):
    p = Prop("personnage_b", seed=4)
    with p.at(scale=0.95):
        # sandals peeking out under the hem
        for sx in (-1, 1):
            p.box((1.2, 2.2, 0.6), (sx * 0.95, -1.0, 0), rot=(0, 0, R(-sx * 7)), mat="dark", taper=(0.85, 0.8))
        # long dress / pagne (tintable)
        loft(p, [ring_z(0.45, 2.35, 1.95, 8), ring_z(2.8, 2.05, 1.65, 8, 0.1), ring_z(5.2, 2.0, 1.6, 8), ring_z(6.6, 1.55, 1.25, 8),
                 ring_z(7.7, 1.95, 1.4, 8, 0, -0.1), ring_z(8.35, 1.7, 1.15, 8), ring_z(8.6, 0.75, 0.65, 8)], "cloth")
        # head, head-wrap
        with p.at((0, 0, 10.05), rot=(0, R(-2), 0)):
            p.ball(1.72, (0, 0, 0), mat="skin", scale=(1.0, 0.95, 1.03), sub=2)
            face(p, -0.05, -1.52, dx=0.62)
            p.box((0.45, 0.45, 0.45), (0, -1.68, -0.5), mat="skin", c=True)
            p.cyl(1.8, 1.15, (0, 0.05, 0.75), mat="fabric_yellow", r2=1.6, segs=8)
            p.box((1.5, 0.9, 1.0), (0.9, 1.5, 0.9), rot=(R(20), 0, R(25)), mat="fabric_yellow", taper=(0.5, 0.6))
        # basin of fruit
        with p.at((0.15, 0, 11.85), rot=(0, R(3), 0)):
            p.cyl(2.0, 1.05, (0, 0, 0), mat="plastic_blue", r2=3.15, segs=10)
            for (x, y, z, m) in ((-1.4, -0.6, 1.0, "fruit_orange"), (0.3, -1.4, 1.0, "fruit_red"), (1.5, 0.2, 1.0, "fruit_orange"),
                                 (-0.2, 1.3, 1.0, "fruit_red"), (0.1, -0.1, 1.6, "fruit_orange")):
                p.ball(0.9, (x, y, z), mat=m)
        # arms: one steadies the basin, one rests on the hip
        arm(p, [(1.75, 0, 8.15), (2.75, 0, 7.75)], [(2.65, 0, 7.8), (3.6, -0.2, 8.9), (3.2, -0.3, 11.3)], (3.15, -0.3, 11.8), r=0.5)
        arm(p, [(-1.75, 0, 8.15), (-2.7, 0.1, 7.4)], [(-2.6, 0.1, 7.45), (-3.2, 0.25, 6.3), (-2.35, -0.5, 5.75)], (-2.15, -0.6, 5.65), r=0.5)
    return p.finish(offset_x, sharp=75)
