import math
from t237lib import *


def build(offset_x=0.0):
    p = Prop("boutique", seed=7)
    rng = p.rng
    FY = -9.25  # front wall centre y

    # plinth + step
    p.box((47.5, 27.5, 1.5), (0, 2.4, 0), mat="concrete", bevel=0.35, jitter=0.15)
    p.box((12, 4.2, 0.85), (-14.5, -12.6, 0), rot=(0, 0, R(2)), mat="concrete", bevel=0.25)

    # walls (all "wall")
    p.box((44, 1.5, 20), (0, 13.25, 0), mat="wall")
    for sx in (-1, 1):
        p.prism([(-10, 0), (14, 0), (14, 20), (-10, 24)], 1.5, loc=(sx * 21.25, 0, 0), rot=(0, 0, R(90)), mat="wall")
    p.box((3, 1.5, 24), (-20.5, FY, 0), mat="wall")
    p.box((6, 1.5, 24), (-7, FY, 0), mat="wall")
    p.box((4, 1.5, 24), (20, FY, 0), mat="wall")
    p.box((9, 1.5, 7.5), (-14.5, FY, 16.5), mat="wall")
    p.box((22, 1.5, 9), (7, FY, 0), mat="wall")
    p.box((22, 1.5, 5), (7, FY, 19), mat="wall")
    # buttress-like thickened base (hand-built feel) and plaster patches
    p.box((45.5, 1.2, 3.2), (0, FY - 0.55, 0.6), mat="wall", bevel=0.4, taper=(0.99, 0.6), jitter=0.12)
    p.box((5.0, 0.35, 6.0), (-6.8, FY - 0.75, 15.5), rot=(0, R(4), 0), mat="wall", bevel=0.15, jitter=0.3)
    p.box((3.2, 0.35, 4.0), (20.2, FY - 0.75, 12.5), rot=(0, R(-6), 0), mat="wall", bevel=0.15, jitter=0.3)
    # exposed blocks low on right
    for r in range(3):
        for c in range(2):
            p.box((1.75, 0.3, 0.85), (18.9 + c * 1.95 + (0.9 if r % 2 else 0) - 0.4, FY - 0.82, 4.3 + r * 1.05), mat="concrete", bevel=0.1)

    # dark interior
    p.box((41, 18, 22.5), (0, 2.6, 0.5), mat="dark")

    # door frame + ajar door
    for x in (-19.2, -9.8):
        p.box((0.9, 2.0, 15.6), (x, FY - 0.1, 1.4), mat="wood", bevel=0.15)
    p.box((10.6, 2.0, 1.0), (-14.5, FY - 0.1, 16.5), mat="wood", bevel=0.15)
    with p.at((-18.75, FY - 0.2, 1.5), rot=(0, 0, R(14))):
        p.box((8.5, 0.6, 14.9), (4.25, 0, 0), mat="paint_blue", bevel=0.12)
        for z in (2.5, 7.5, 12.3):
            p.box((8.1, 0.35, 0.9), (4.25, -0.4, z), mat="wood")
        p.ball(0.5, (7.5, -0.7, 7.0), mat="dark")

    # counter opening frame
    for x in (-4.2, 18.2):
        p.box((0.9, 2.0, 10.6), (x, FY - 0.1, 8.8), mat="wood", bevel=0.15)
    p.box((23.6, 2.0, 0.9), (7, FY - 0.1, 19.0), mat="wood", bevel=0.15)
    # fold-down counter flap + chains
    with p.at((7, -10.2, 8.7), rot=(R(-4), 0, R(-1))):
        p.box((22.2, 5.6, 0.85), (0, -2.8, 0), mat="wood", bevel=0.25)
        for x in (-7, 0, 7):
            p.box((0.5, 5.2, 0.4), (x, -2.8, -0.4), mat="wood_dark" if False else "wood")
    for x in (-3.6, 17.6):
        p.tube([(x, -15.2, 9.3), (x, -10.3, 18.6)], 0.2, mat="dark", segs=4)
    # shelves + goods
    cols = ["fabric_yellow", "paint_blue", "roof_tin", "concrete", "fabric_yellow", "paint_blue"]
    for z in (12.4, 15.8):
        p.box((21.6, 1.8, 0.45), (7, -7.4, z), mat="wood")
        x = -3.2
        while x < 16.6:
            w = rng.uniform(1.1, 2.0); h = rng.uniform(1.4, 2.5)
            m = rng.choice(cols)
            if rng.random() < 0.3:
                p.cyl(w * 0.45, h, (x + w / 2, -7.6, z + 0.45), mat=m, segs=7)
            else:
                p.box((w, 1.2, h), (x + w / 2, -7.6, z + 0.45), mat=m, bevel=0.1)
            x += w + rng.uniform(0.15, 0.6)
    # hanging sachet strips in the opening
    for x in (-1.5, 2.2, 11.5, 15.3):
        n = rng.choice((3, 4, 4))
        for k in range(n):
            p.box((1.15, 0.2, 1.0), (x + rng.uniform(-0.08, 0.08), -9.7, 17.8 - k * 1.12), rot=(R(rng.uniform(-8, 8)), 0, R(rng.uniform(-10, 10))),
                  mat=("fabric_yellow", "paint_blue", "roof_tin")[(k + int(x)) % 3], c=True)
    # things on the counter: bottles + basin of fruit
    def bottle(x, y, z, s=1.0):
        p.cyl(0.6 * s, 1.9 * s, (x, y, z), mat="dark", segs=7)
        p.cyl(0.6 * s, 0.9 * s, (x, y, z + 1.9 * s), mat="dark", r2=0.24 * s, segs=7)
        p.cyl(0.24 * s, 0.9 * s, (x, y, z + 2.8 * s), mat="dark", segs=6)
        p.cyl(0.32 * s, 0.25 * s, (x, y, z + 3.7 * s), mat="fabric_yellow", segs=6)
    for (x, y) in ((-1.8, -12.6), (-0.3, -13.6), (1.0, -12.3)):
        bottle(x, y, 9.35)
    p.cyl(1.9, 1.3, (13.5, -13.2, 9.1), mat="paint_blue", r2=2.5, segs=10)
    for (dx, dy, dz) in ((0, 0, 0.5), (1.0, 0.6, 0.2), (-1.0, 0.5, 0.2), (0.2, -1.0, 0.2), (-0.7, -0.7, 0.3), (0.9, -0.6, 0.3)):
        p.ball(0.75, (13.5 + dx, -13.2 + dy, 10.4 + dz), mat="fabric_yellow")
    # bread loaves
    for i in range(3):
        p.ball(0.8, (6.2 + i * 1.3, -13.0 - 0.3 * (i % 2), 9.75), mat="wood", scale=(0.7, 1.5, 0.6), rot=(0, 0, R(20)))

    # crates of drinks by the door
    def crate(x, y, z, rz, tops=True):
        with p.at((x, y, z), rot=(0, 0, R(rz))):
            p.box((4.4, 3.3, 2.5), mat="fabric_yellow", bevel=0.2)
            p.box((3.8, 2.7, 0.3), (0, 0, 2.35), mat="dark")
            if tops:
                for i in range(4):
                    for j in range(3):
                        p.cyl(0.3, 0.9, (-1.35 + i * 0.9, -0.85 + j * 0.85, 2.3), mat="dark", segs=5)
    crate(-6.6, -13.2, 0, 6, tops=False)
    crate(-6.9, -13.0, 2.5, -8)
    crate(-2.0, -12.9, 0, -4)
    # small bench
    with p.at((22.0, -14.5, 0), rot=(0, 0, R(82))):
        p.box((9, 2.6, 0.7), (0, 0, 4.2), mat="wood", bevel=0.2)
        for x in (-3.5, 3.5):
            p.box((0.8, 2.2, 4.3), (x, 0, 0), mat="wood", taper=(1, 0.8))

    # awning: striped fabric, on leaning poles
    ang = R(22)
    L = 10.4
    with p.at((0, -10.0, 22.0), rot=(ang, R(1.2), 0)):
        n = 8; w = 47.5 / n
        for i in range(n):
            x = -47.5 / 2 + w * (i + 0.5)
            m = "fabric_yellow" if i % 2 == 0 else "dark"
            sag = -0.25 if i in (2, 5) else 0
            p.box((w, L, 0.4), (x, -L / 2, sag), mat=m, c=True)
            m2 = "dark" if i % 2 == 0 else "fabric_yellow"
            p.prism([(-w / 2, 0), (w / 2, 0), (w / 2, -1.2), (0, -2.3), (-w / 2, -1.2)], 0.35, loc=(x, -L - 0.1, 0.1), rot=(-ang, 0, 0), mat=m2)
        p.tube([(-24, -L + 0.2, -0.5), (24, -L + 0.2, -0.5)], 0.45, mat="wood", segs=6)
        for sx in (-1, 1):
            p.tube([(sx * 23.0, -L + 0.2, -0.5), (sx * 23.0, -0.2, -0.5)], 0.4, mat="wood", segs=5)
    ey = -10.0 - L * math.cos(ang) + 0.2; ez = 22.0 - L * math.sin(ang) - 0.4
    p.tube([(-22.9, ey, ez + 0.9), (-23.8, ey - 0.9, 0)], [0.55, 0.7], mat="wood", segs=7)
    p.tube([(22.9, ey, ez - 0.1), (23.3, ey - 0.5, 0)], [0.55, 0.7], mat="wood", segs=7)

    # hanging bulb + plantain bunch under awning
    p.tube([(-14.5, -15.5, 19.6), (-14.4, -15.5, 17.3)], 0.12, mat="dark", segs=4)
    p.cyl(0.4, 0.6, (-14.4, -15.5, 16.8), mat="dark", segs=6)
    p.ball(0.85, (-14.4, -15.5, 16.2), mat="fabric_yellow")
    p.tube([(20.5, ey + 0.6, ez + 0.2), (20.5, ey + 0.6, ez - 1.6)], 0.14, mat="dark", segs=4)
    for k in range(7):
        a = k * 2.4
        zz = ez - 1.8 - k * 0.55
        p.tube([(20.5, ey + 0.6, zz), (20.5 + 1.1 * math.cos(a), ey + 0.6 + 1.1 * math.sin(a), zz - 0.5), (20.5 + 1.3 * math.cos(a), ey + 0.6 + 1.3 * math.sin(a), zz - 1.9)],
               [0.35, 0.48, 0.25], mat="fabric_yellow", segs=5)

    # sign board above the awning
    with p.at((0.6, -10.5, 26.6), rot=(R(3), R(2.2), 0)):
        p.box((30, 0.8, 7.8), (0, 0, 0), mat="wood", bevel=0.25, c=True)
        p.sign(28.2, 6.2, (0, -0.47, 0))
        for x in (-11, 11):
            p.box((1.0, 1.0, 6), (x, 0.8, -3.5), mat="wood", c=True)

    # roof: rafters + 3 misaligned corrugated sheets, sloping to the back
    sl = R(-9.5)
    for x in (-20, -12, -4, 4, 12, 20):
        p.box((1.0, 27.5 + rng.uniform(-0.6, 0.8), 1.2), (x, 3.9, 22.28), rot=(sl, 0, 0), mat="wood", c=True)
    specs = [(-17.0, 28.0, 0.0, 0.8), (0.3, 29.0, 0.45, -0.7), (17.3, 27.5, 0.05, 1.0)]
    for (x, ln, dz, rz) in specs:
        p.sheet(18.2, ln, loc=(x, 4.3 + rng.uniform(-0.4, 0.4), 23.75 + dz), rot=(sl, R(rng.uniform(-0.8, 0.8)), R(rz)), ridges=8, amp=0.36, thick=0.35)
    # patch sheet, tyre and stones holding the roof down
    p.sheet(8.5, 9, loc=(-13, 8, 24.0), rot=(sl, 0, R(14)), ridges=4, amp=0.36, thick=0.2)
    with p.at((9.5, 5.5, 24.25), rot=(sl, 0, 0)):
        pts = [(2.3 * math.cos(a), 2.3 * math.sin(a), 0) for a in [i * math.pi / 5 for i in range(11)]]
        p.tube(pts, 0.8, mat="dark", segs=6, caps=False)
    p.ball(1.3, (-18.5, -2, 25.1), mat="concrete", scale=(1.2, 1, 0.6))
    p.ball(1.1, (20, 11, 22.9), mat="concrete", scale=(1, 1.3, 0.6))
    p.ball(1.0, (4, -5, 25.6), mat="concrete", scale=(1.3, 1, 0.6))
    return p.finish(offset_x)
