import math
from t237lib import *


def shutter(p, cx, z0, w, h, y, mat="metal", ridges=6):
    """Roller shutter facing -Y, horizontal ribs. Bottom centre at (cx, y, z0)."""
    with p.at((cx, y, z0 + h / 2), rot=(R(90), 0, 0)):
        p.sheet(h, w, loc=(0, 0, 0), rot=(0, 0, R(90)), mat=mat, ridges=ridges, amp=0.28, thick=0.3)


def ac_unit(p, loc, rot=(0, 0, 0)):
    with p.at(loc, rot=rot):
        p.box((4.4, 2.2, 2.8), (0, 0, 0), mat="metal", bevel=0.3)
        p.cyl(1.05, 0.3, (-0.7, -1.15, 1.4), rot=(R(90), 0, 0), mat="dark", segs=8, c=True)
        p.box((0.9, 0.2, 1.8), (1.5, -1.15, 0.5), mat="dark")
        p.box((0.4, 2.0, 0.4), (-1.5, 0.2, -0.4), mat="dark")
        p.box((0.4, 2.0, 0.4), (1.5, 0.2, -0.4), mat="dark")


def dish(p, base, top, rot, r=3.0):
    p.tube([base, top], 0.32, mat="metal", segs=5)
    with p.at(top, rot=rot):
        p.cyl(0.6, 1.0, (0, 0, 0), mat="metal", r2=r, segs=10)
        p.cyl(r, 0.22, (0, 0, 1.0), mat="metal", segs=10)
        p.tube([(0, -r * 0.85, 1.0), (0, -r * 0.3, 3.2), (0, 0, 3.6)], 0.15, mat="dark", segs=3)
        p.box((0.7, 0.7, 0.9), (0, 0, 3.3), mat="dark")


def build(offset_x=0.0):
    p = Prop("immeuble", seed=31)
    rng = p.rng
    FY = -9.0            # front wall plane
    BY = 19.5            # back wall plane
    Z0 = 1.2             # plinth top
    F1, F2, RF = 17.5, 33.0, 48.5   # slab undersides
    ST = 1.2             # slab thickness
    BAYS = (-18.6, 0.0, 18.6)

    # ---------- sidewalk plinth ----------
    p.box((62, 40, Z0), (0, 0, 0), mat="concrete", bevel=0.35, jitter=0.12)
    p.box((16, 3.0, 0.6), (0.5, -18.2, 0.0), rot=(0, 0, R(-1.2)), mat="concrete", bevel=0.2)

    # ---------- main body ----------
    p.box((56, BY - FY, RF - Z0 + 0.4), (0, (FY + BY) / 2, Z0), mat="wall")
    # concrete frame: columns + slab bands
    for x in (-27.4, -9.3, 9.3, 27.4):
        p.box((2.6, 2.6, RF - Z0), (x, FY + 0.6, Z0), mat="concrete")
    for x in (-27.4, 27.4):
        p.box((2.6, 2.6, RF - Z0), (x, BY - 0.6, Z0), mat="concrete")
    for z in (F1, F2):
        p.box((57.4, BY - FY + 1.4, ST), (0, (FY + BY) / 2, z), mat="concrete")

    # ---------- ground floor: three shops ----------
    SW, SH = 14.0, 10.0
    for i, cx in enumerate(BAYS):
        # shutter housing box above each opening
        p.box((SW + 1.4, 1.5, 1.5), (cx, FY - 0.5, Z0 + SH), mat="metal", bevel=0.25)
        # side guides
        for sx in (-1, 1):
            p.box((0.6, 0.9, SH), (cx + sx * (SW / 2 + 0.2), FY - 0.3, Z0), mat="metal")
    shutter(p, BAYS[0], Z0, SW, SH, FY - 0.55, mat="metal")
    shutter(p, BAYS[2], Z0, SW, SH, FY - 0.55, mat="paint_blue")
    # padlock boxes
    p.box((1.0, 0.5, 0.9), (BAYS[0], FY - 1.1, Z0 + 0.5), mat="dark", bevel=0.12)
    p.box((1.0, 0.5, 0.9), (BAYS[2] + 0.4, FY - 1.1, Z0 + 0.5), mat="dark", bevel=0.12)
    # middle shop: open, shutter half rolled up
    cx = BAYS[1]
    p.box((SW, 0.5, SH), (cx, FY - 0.2, Z0), mat="dark")
    shutter(p, cx, Z0 + SH - 2.6, SW, 2.6, FY - 0.6, mat="metal", ridges=2)
    # counter + goods
    p.box((9.5, 2.4, 3.6), (cx - 1.6, FY - 1.5, Z0), mat="paint_blue", bevel=0.25)
    p.box((10.2, 3.0, 0.5), (cx - 1.6, FY - 1.5, Z0 + 3.6), mat="concrete", bevel=0.12)
    for k, (dx, m, s) in enumerate(((-4.6, "fabric_red", 1.0), (-2.6, "fabric_yellow", 1.25), (-0.4, "fabric_red", 0.9), (1.6, "fabric_yellow", 1.0))):
        p.cyl(0.75, 2.0 * s, (cx + dx, FY - 1.6, Z0 + 4.1), mat=m, segs=6, r2=0.6)
    # shelves at the back of the shop (read as stock)
    for z, m in ((5.6, "fabric_yellow"), (7.2, "fabric_red")):
        p.box((7.5, 0.4, 1.0), (cx + 2.2, FY - 0.5, Z0 + z), mat=m)
    p.box((2.4, 0.4, 2.4), (cx - 4.4, FY - 0.5, Z0 + 5.0), mat="paint_blue")
    # stacked drink crates on the sidewalk
    with p.at((cx + 5.3, FY - 3.0, Z0), rot=(0, 0, R(8))):
        p.box((3.2, 2.4, 1.8), (0, 0, 0), mat="fabric_red", bevel=0.2)
        p.box((3.2, 2.4, 1.8), (0.15, 0.1, 1.85), rot=(0, 0, R(-7)), mat="fabric_yellow", bevel=0.2)
        p.box((3.2, 2.4, 1.8), (-0.1, 0, 3.7), rot=(0, 0, R(5)), mat="fabric_red", bevel=0.2)
    p.box((3.2, 2.4, 1.8), (cx + 9.3, FY - 3.4, Z0), rot=(0, 0, R(-14)), mat="fabric_yellow", bevel=0.2)
    # bench in front of the closed left shop
    with p.at((BAYS[0] + 1.0, FY - 3.4, Z0), rot=(0, 0, R(-3))):
        p.box((10, 2.4, 0.6), (0, 0, 2.6), mat="concrete")
        for x in (-4, 4):
            p.box((0.8, 2.0, 2.6), (x, 0, 0), mat="concrete")
    # gas bottles by the right shop
    for k, (dx, m) in enumerate(((-4.5, "fabric_red"), (-2.3, "paint_blue"))):
        p.cyl(1.0, 2.8, (BAYS[2] + dx + 11, FY - 2.6 - k * 0.5, Z0), mat=m, segs=8, bevel=0.3)
        p.cyl(0.45, 0.6, (BAYS[2] + dx + 11, FY - 2.6 - k * 0.5, Z0 + 2.8), mat="metal", segs=6)

    # sign band over the shops
    p.box((52.5, 1.6, 4.6), (0, FY - 0.9, 12.75), mat="dark")
    p.sign(51.5, 3.8, (0, FY - 1.78, 15.05))

    # ---------- upper floors ----------
    def door(cx, z, ajar):
        w, h = 5.2, 10.6
        p.box((w, 0.4, h), (cx, FY - 0.15, z), mat="dark")
        p.box((w + 1.4, 0.8, 0.9), (cx, FY - 0.3, z + h), mat="concrete")
        with p.at((cx - w / 2, FY - 0.55, z), rot=(0, 0, R(-ajar))):
            p.box((w * 0.5, 0.4, h - 0.3), (w * 0.25, 0, 0.1), mat="paint_blue")
        with p.at((cx + w / 2, FY - 0.55, z), rot=(0, 0, R(ajar * 0.25))):
            p.box((w * 0.5, 0.4, h - 0.3), (-w * 0.25, 0, 0.1), mat="paint_blue")

    def window(cx, z, a1, a2):
        w, h = 5.6, 5.6
        p.box((w, 0.4, h), (cx, FY - 0.15, z), mat="dark")
        p.box((w + 1.6, 1.3, 0.7), (cx, FY - 0.45, z - 0.7), mat="concrete")
        p.box((w + 1.2, 0.8, 0.7), (cx, FY - 0.3, z + h), mat="concrete")
        for side, ang in ((-1, a1), (1, a2)):
            with p.at((cx + side * w / 2, FY - 0.6, z), rot=(0, 0, R(-side * ang))):
                p.box((w / 2, 0.4, h), (-side * w / 4, 0, 0), mat="paint_blue")

    for fi, zf in enumerate((F1 + ST, F2 + ST)):
        for bi, cx in enumerate(BAYS):
            flip = 1 if (fi + bi) % 2 == 0 else -1
            door(cx - flip * 4.0, zf, (35, 0, 60, 12, 0, 25)[fi * 3 + bi])
            window(cx + flip * 4.2, zf + 4.2, (165, 150, 20, 170, 160, 175)[fi * 3 + bi], (160, 15, 170, 140, 165, 30)[fi * 3 + bi])
        # balcony slab
        p.box((59, 6.0, ST), (0, FY - 3.0, zf - ST), mat="concrete", bevel=0.2)
        # brackets under the balcony
        for x in (-27.4, -9.3, 9.3, 27.4):
            p.prism([(0, 0), (5.2, 0), (0, -2.6)], 1.6, loc=(x, FY - 0.6, zf - ST), rot=(0, 0, R(-90)), mat="concrete")

    # floor 1 balcony: metal railing with bars
    zb = F1 + ST
    RY = FY - 5.5
    p.box((58.6, 0.7, 0.6), (0, RY, zb + 4.9), mat="metal")
    p.box((58.6, 0.45, 0.4), (0, RY, zb + 0.7), mat="metal")
    nb = 21
    for k in range(nb):
        x = -28.6 + 57.2 * k / (nb - 1)
        big = k % 5 == 0
        p.box((0.9, 0.9, 5.2) if big else (0.36, 0.36, 4.2), (x, RY, zb if big else zb + 0.8), mat="concrete" if big else "metal")
    for sx in (-1, 1):
        p.box((0.6, 5.0, 0.6), (sx * 28.9, FY - 2.9, zb + 4.9), mat="metal")
        p.box((0.36, 0.36, 4.9), (sx * 28.9, FY - 2.9, zb), mat="metal")
    # floor 2 balcony: solid parapet (tintable) with a concrete cap
    zb = F2 + ST
    p.box((58.4, 1.0, 4.4), (0, RY + 0.1, zb), mat="wall")
    p.box((59.2, 1.7, 0.6), (0, RY + 0.1, zb + 4.4), mat="concrete")
    for sx in (-1, 1):
        p.box((1.0, 5.0, 4.4), (sx * 28.7, FY - 2.9, zb), mat="wall")
        p.box((1.7, 5.6, 0.6), (sx * 28.7, FY - 2.9, zb + 4.4), mat="concrete")
    # flower pots on the parapet cap
    for (x, s) in ((-22.0, 1.0), (-19.2, 0.75), (9.0, 0.9)):
        p.cyl(0.8 * s, 1.4 * s, (x, RY + 0.1, zb + 5.0), mat="fabric_red", r2=1.15 * s, segs=6)
        p.ball(1.25 * s, (x, RY + 0.1, zb + 5.0 + 2.1 * s), mat="paint_blue" if False else "fabric_yellow", scale=(1, 1, 0.8))

    # ---------- laundry ----------
    cols = ("fabric_yellow", "fabric_red", "paint_blue", "sign")
    # cloths draped over the top-floor parapet
    for (x, w, h, m, a) in ((-12.5, 4.2, 4.6, "fabric_red", 2), (-7.6, 3.4, 3.4, "fabric_yellow", -3), (-3.2, 3.0, 5.2, "paint_blue", 1.5),
                            (17.5, 5.5, 3.8, "fabric_yellow", -2), (23.2, 3.2, 4.8, "fabric_red", 3)):
        p.box((w, 1.9, h), (x, RY + 0.1, zb + 5.15 - h), rot=(0, R(a), 0), mat=m, bevel=0.2)
    # clothes line across the first-floor balcony
    zb = F1 + ST
    LY = RY + 1.3
    p.tube([(-27.4, LY, zb + 9.6), (-18, LY, zb + 9.0), (-9.3, LY, zb + 9.5), (0, LY, zb + 8.9), (9.3, LY, zb + 9.5)], 0.13, mat="dark", segs=3)
    for (x, kind, m, a) in ((-24.5, "shirt", "fabric_yellow", 3), (-20.6, "pants", "paint_blue", -2), (-16.6, "cloth", "fabric_red", 2),
                            (-12.8, "shirt", "paint_blue", -4), (-5.6, "cloth", "fabric_yellow", 2), (-1.2, "shirt", "fabric_red", -3), (3.6, "pants", "paint_blue", 3)):
        z = zb + 9.15
        if kind == "shirt":
            p.box((2.6, 0.3, 3.4), (x, LY, z - 3.4), rot=(0, R(a), 0), mat=m)
            p.box((4.4, 0.3, 1.2), (x, LY, z - 1.3), rot=(0, R(a), 0), mat=m)
        elif kind == "pants":
            p.box((2.6, 0.3, 1.4), (x, LY, z - 1.4), rot=(0, R(a), 0), mat=m)
            for dx in (-0.75, 0.75):
                p.box((1.1, 0.3, 3.4), (x + dx, LY, z - 4.7), rot=(0, R(a), 0), mat=m)
        else:
            p.box((3.4, 0.3, 4.4), (x, LY, z - 4.4), rot=(0, R(a), 0), mat=m)

    # ---------- AC units ----------
    ac_unit(p, (BAYS[1] + 4.2, FY - 1.2, F1 + ST + 11.0))
    ac_unit(p, (BAYS[2] - 4.2, FY - 1.2, F2 + ST + 11.0), rot=(0, R(2), 0))
    ac_unit(p, (-29.2, 4, F2 + ST + 2.0), rot=(0, 0, R(-90)))
    ac_unit(p, (29.2, 11, F1 + ST + 2.5), rot=(0, 0, R(90)))

    # ---------- side + back windows ----------
    for sx in (-1, 1):
        for zf in (F1 + ST, F2 + ST):
            for y in (-1.0, 11.5):
                if sx == -1 and zf > F2 and y < 0:
                    yy = y
                p.box((0.4, 5.0, 5.4), (sx * 28.05, y, zf + 4.4), mat="dark")
                p.box((1.2, 6.4, 0.7), (sx * 28.3, y, zf + 3.7), mat="concrete")
                p.box((0.5, 2.5, 5.4), (sx * 28.3, y + 3.8, zf + 4.4), mat="paint_blue")
    for zf in (Z0 + 3, F1 + ST, F2 + ST):
        for x in (-17, 0, 17):
            p.box((5.0, 0.4, 5.4), (x, BY + 0.05, zf + 4.4), mat="dark")
    p.box((6.0, 0.4, 11.0), (8.5, BY + 0.05, Z0), mat="paint_blue")

    # ---------- drain pipes + cables ----------
    px = -25.2
    p.tube([(px, FY - 0.9, RF + 0.2), (px, FY - 0.9, F2 + ST + 0.4), (px, FY - 5.0, F2 - 0.6), (px - 0.2, FY - 1.0, F2 - 2.4),
            (px - 0.2, FY - 1.0, F1 + ST + 0.4), (px, FY - 5.0, F1 - 0.6), (px, FY - 1.0, F1 - 2.4), (px + 0.3, FY - 1.0, Z0 + 0.6), (px + 0.3, FY - 2.6, Z0 + 0.1)],
           0.5, mat="metal", segs=5)
    p.tube([(28.9, 16.5, RF + 0.2), (28.9, 16.5, Z0 + 1.0), (30.2, 16.5, Z0 + 0.2)], 0.5, mat="metal", segs=5)
    for z in (F1 - 1, F2 - 1, 8):
        p.box((0.6, 1.5, 0.5), (28.6, 16.5, z), mat="metal")
    # electric meter box + drooping cables on the right side
    p.box((0.8, 3.0, 3.6), (28.3, -4.5, Z0 + 6.0), mat="metal", bevel=0.15)
    p.tube([(28.4, -4.5, Z0 + 9.6), (28.6, -4.8, F1 + 4), (29.4, -6.0, F2 + 2.0), (31.0, -8.0, F2 + 1.0)], 0.14, mat="dark", segs=3)

    # ---------- roof ----------
    RT = RF + ST
    p.box((58.4, BY - FY + 2.4, ST), (0, (FY + BY) / 2, RF), mat="concrete", bevel=0.25)
    PH = 3.4
    p.box((57.2, 1.2, PH), (0, FY - 0.3, RT), mat="wall")
    p.box((57.2, 1.2, PH), (0, BY + 0.3, RT), mat="wall")
    for sx in (-1, 1):
        p.box((1.2, BY - FY - 0.6, PH), (sx * 28.0, (FY + BY) / 2, RT), mat="wall")
    # parapet cap
    p.box((58.2, 1.9, 0.5), (0, FY - 0.3, RT + PH), mat="concrete")
    p.box((58.2, 1.9, 0.5), (0, BY + 0.3, RT + PH), mat="concrete")
    for sx in (-1, 1):
        p.box((1.9, BY - FY + 2.5, 0.5), (sx * 28.0, (FY + BY) / 2, RT + PH), mat="concrete")

    # water tank on a stand
    tx, ty = -16.0, 9.0
    for dx in (-3.0, 3.0):
        for dy in (-3.0, 3.0):
            p.box((0.6, 0.6, 3.0), (tx + dx, ty + dy, RT), mat="metal")
    p.box((8.2, 8.2, 0.5), (tx, ty, RT + 3.0), mat="metal")
    p.cyl(4.0, 5.4, (tx, ty, RT + 3.5), mat="paint_blue", segs=12, bevel=0.6)
    for z in (1.6, 3.6):
        p.cyl(4.2, 0.5, (tx, ty, RT + 3.5 + z), mat="paint_blue", segs=12)
    p.cyl(1.5, 0.5, (tx + 0.8, ty - 0.6, RT + 8.9), mat="dark", segs=8, bevel=0.15)
    p.tube([(tx + 3.8, ty - 1.0, RT + 4.2), (tx + 5.8, ty - 1.0, RT + 4.2), (tx + 5.8, ty - 1.0, RT + 0.2)], 0.3, mat="metal", segs=4)

    # stair hut
    hx, hy = 15.5, 11.0
    p.box((10.5, 9.0, 6.2), (hx, hy, RT), mat="wall", bevel=0.3)
    p.box((12.0, 10.6, 0.8), (hx, hy - 0.2, RT + 6.1), rot=(R(-4), 0, 0), mat="concrete", bevel=0.2)
    p.box((3.6, 0.4, 5.0), (hx - 1.5, hy - 4.6, RT), mat="dark")
    with p.at((hx - 3.3, hy - 4.8, RT), rot=(0, 0, R(-50))):
        p.box((3.5, 0.35, 4.9), (1.75, 0, 0), mat="paint_blue")
    # TV antenna on the hut
    p.tube([(hx + 3.5, hy + 2, RT + 6.6), (hx + 3.7, hy + 2, RT + 10.0)], 0.18, mat="metal", segs=3)
    for k, z in enumerate((7.6, 8.6, 9.6)):
        p.box((4.2 - k * 0.9, 0.22, 0.22), (hx + 3.6, hy + 2, RT + z), rot=(0, 0, R(20)), mat="metal")

    # satellite dishes
    dish(p, (-26.0, FY + 1.4, RT), (-26.0, FY + 1.2, RT + 5.4), (R(52), 0, R(-30)), r=3.2)
    dish(p, (3.0, FY + 1.4, RT), (3.2, FY + 1.2, RT + 4.6), (R(48), 0, R(25)), r=2.6)
    # roof clothes line with a sheet
    p.tube([(-8.5, 15, RT), (-8.6, 15, RT + 6.2)], 0.25, mat="metal", segs=4)
    p.tube([(-8.6, 15, RT + 6.0), (-0.5, 13.5, RT + 5.4), (10.2, 11.5, RT + 5.9)], 0.12, mat="dark", segs=3)
    p.box((5.6, 0.3, 4.2), (-3.4, 14.05, RT + 1.3), rot=(0, 0, R(-10)), mat="fabric_yellow")
    p.box((3.0, 0.3, 3.4), (2.4, 13.0, RT + 2.1), rot=(0, 0, R(-10)), mat="fabric_red")
    return p.finish(offset_x)
