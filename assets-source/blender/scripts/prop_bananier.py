import math
from t237lib import *


def build(offset_x=0.0):
    p = Prop("bananier", seed=44)
    rng = p.rng
    # ---------- fleshy pseudo-stem with dried sheaths at the base ----------
    path = [(0, 0, 0), (0.0, 0.0, 3.0), (0.7, 0.2, 8.5), (1.0, 0.0, 13.6)]
    p.tube(path, [2.9, 2.6, 2.1, 1.7], mat="stem_green", segs=6)
    p.tube([(0, 0, 0), (0, 0, 1.4), (0.2, 0.1, 4.2)], [3.5, 3.3, 2.3], mat="trunk", segs=6)
    top = Vector((1.0, 0.0, 13.2))

    # ---------- big broad drooping leaves (closed shells with a raised pale rib) ----------
    paddle = lambda t: min(1.0, 1.25 * math.sin(math.pi * min(1.0, 0.16 + t * 0.84) ** 0.6) ** 0.4)
    leaves = [  # yaw deg, e0 deg, bend deg, L, W, notches
        (-100, 50, 128, 16.0, 5.0, {(3, 0): 0.4, (4, 1): 0.55}),
        (-42, 62, 122, 15.0, 4.7, {(3, 1): 0.4}),
        (12, 44, 136, 15.5, 4.9, {(2, 0): 0.5, (4, 0): 0.45}),
        (68, 66, 112, 14.5, 4.6, {(3, 1): 0.45}),
        (122, 48, 132, 15.5, 4.9, {(4, 0): 0.45, (2, 1): 0.55}),
        (176, 70, 108, 14.5, 4.5, {(3, 0): 0.45}),
        (-152, 54, 126, 15.0, 4.7, {(4, 1): 0.5}),
    ]
    for k, (yaw, e0, bend, L, W, notch) in enumerate(leaves):
        a = R(yaw)
        o = top + Vector((math.cos(a), math.sin(a), 0)) * 0.9 + Vector((0, 0, (k % 3) * 0.5))
        blade(p, o, a, R(e0), R(bend), L, W, ("leaf", "leaf_light", "leaf")[k % 3], n=6, prof=paddle, notch=notch,
              cup=0.28, rib=0.3, pw=1.6, roll=R(rng.uniform(-14, 14)), rib_mat="stem_green", rib_w=0.6, tip=W * 0.42)
    # young rolled leaf pointing up + one dead leaf hanging along the stem
    p.cone(0.85, 11.0, top + Vector((0, 0, 0.5)), rot=(R(5), R(-7), 0), mat="leaf_light", segs=5)
    blade(p, top + Vector((-0.9, 0.9, -0.8)), R(125), R(-10), R(75), 11.5, 2.2, "trunk", n=4, cup=0.5, rib=0.25, pw=0.8)

    # ---------- hanging bunch: stalk, three hands of bananas, purple bud ----------
    stalk = [top + Vector((0.6, -0.9, 0.0)), Vector((2.7, -3.8, 14.0)), Vector((3.7, -5.6, 11.6)), Vector((3.9, -6.0, 4.6))]
    p.tube(stalk, [0.55, 0.5, 0.45, 0.3], mat="stem_green", segs=3)
    cx, cy = 3.85, -5.9
    for tier, (z, rr, col) in enumerate(((10.3, 1.5, "fruit_yellow"), (8.7, 1.75, "fruit_yellow"), (7.2, 1.5, "fruit_green"))):
        for i in range(4):
            a = 2 * math.pi * i / 4 + tier * 0.8
            c, s = math.cos(a), math.sin(a)
            p.tube([(cx + 0.35 * c, cy + 0.35 * s, z - 0.6), (cx + rr * c, cy + rr * s, z - 0.2), (cx + rr * 0.95 * c, cy + rr * 0.95 * s, z + 1.8)],
                   [0.5, 0.75, 0.35], mat=col, segs=3)
    p.ball(1.1, (3.95, -6.05, 3.7), mat="bud_purple", scale=(0.85, 0.85, 1.5), rot=(R(8), 0, 0))
    return p.finish(offset_x, sharp=60)
