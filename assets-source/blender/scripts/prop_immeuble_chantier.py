import math
from t237lib import *
from prop_immeuble import shutter


def rebars(p, x, y, z, h, rng, n=4, d=0.75):
    """Starter bars sticking up out of a column head."""
    for k in range(n):
        dx = d if k in (0, 1) else -d
        dy = d if k in (0, 3) else -d
        hh = h * rng.uniform(0.75, 1.1)
        bx, by = rng.uniform(-0.9, 0.9), rng.uniform(-0.9, 0.9)
        p.tube([(x + dx, y + dy, z - 0.3), (x + dx + bx * 0.25, y + dy + by * 0.25, z + hh * 0.6), (x + dx + bx, y + dy + by, z + hh)], 0.2, mat="rust", segs=3)


def build(offset_x=0.0):
    p = Prop("immeuble_chantier", seed=47)
    rng = p.rng
    FY, BY = -7.0, 17.0
    HX = 24.0
    Z0 = 1.0
    F1, F2 = 18.0, 34.0
    ST = 1.2
    TOP = 50.0                       # top of the raw columns
    CX = (-22.6, -7.5, 7.5, 22.6)
    CY = (FY + 1.3, 5.0, BY - 1.3)
    BAYS = (-15.0, 0.0, 15.0)

    # ---------- ground pad ----------
    p.box((56, 38, Z0), (0, 0, 0), mat="concrete", bevel=0.35, jitter=0.2)

    # ---------- two finished floors ----------
    p.box((HX * 2, BY - FY, F2 - Z0), (0, (FY + BY) / 2, Z0), mat="wall")
    for x in CX:
        for y in (CY[0], CY[2]):
            p.box((2.8, 2.8, F2 - Z0), (x + (0.6 if x > 0 else -0.6) * (abs(x) > 20), y + (-0.6 if y < 5 else 0.6), Z0), mat="concrete")
    for z in (F1, F2):
        p.box((HX * 2 + 1.6, BY - FY + 1.6, ST), (0, (FY + BY) / 2, z), mat="concrete")
    # bare block patch on the right side wall (plaster never finished)
    p.box((0.5, 13.0, 9.5), (HX + 0.05, 5.5, F1 + ST), mat="block")
    p.box((0.5, 7.0, 4.0), (HX + 0.05, 2.5, F1 + ST + 9.5), mat="block")
    p.box((0.5, 3.0, 2.0), (HX + 0.05, 10.5, F1 + ST + 9.5), mat="block")

    # ground floor front
    SW, SH = 11.6, 10.0
    cx = BAYS[0]
    p.box((SW + 1.4, 1.5, 1.5), (cx, FY - 0.5, Z0 + SH), mat="metal", bevel=0.25)
    shutter(p, cx, Z0, SW, SH, FY - 0.55, mat="metal")
    p.box((22.0, 1.2, 4.2), (-7.5, FY - 0.7, 12.9), mat="dark")
    p.sign(21.2, 3.5, (-7.5, FY - 1.38, 15.0))
    # door (wood) in the middle bay
    cx = BAYS[1]
    p.box((5.6, 0.4, 10.6), (cx - 1.5, FY - 0.15, Z0), mat="dark")
    with p.at((cx - 4.3, FY - 0.5, Z0), rot=(0, 0, R(-18))):
        p.box((5.4, 0.45, 10.4), (2.7, 0, 0), mat="wood")
        for z in (2.0, 8.0):
            p.box((5.0, 0.3, 0.9), (2.7, -0.35, z), mat="wood_dark" if False else "dark")
    # right bay: raw opening, boarded up with planks
    cx = BAYS[2]
    p.box((11.0, 0.4, 11.0), (cx, FY - 0.15, Z0), mat="dark")
    for k, (z, a, w) in enumerate(((2.2, 4, 12.6), (5.4, -6, 12.2), (8.6, 3, 12.8))):
        p.box((w, 0.4, 1.5), (cx + (0.3 if k % 2 else -0.3), FY - 0.6, Z0 + z), rot=(0, R(a), 0), mat="wood")
    p.box((1.4, 0.4, 13.0), (cx - 2.0, FY - 0.95, Z0 + 0.2), rot=(0, R(-24), 0), mat="wood")

    # first floor front: door + windows
    zf = F1 + ST
    p.box((5.2, 0.4, 10.4), (BAYS[0] - 2.5, FY - 0.15, zf), mat="dark")
    with p.at((BAYS[0] - 5.1, FY - 0.5, zf), rot=(0, 0, R(-40))):
        p.box((5.0, 0.4, 10.2), (2.5, 0, 0), mat="wood")
    p.box((5.0, 0.4, 5.4), (BAYS[0] + 5.0, FY - 0.15, zf + 4.4), mat="dark")
    p.box((6.4, 1.2, 0.7), (BAYS[0] + 5.0, FY - 0.4, zf + 3.7), mat="concrete")
    # middle window with wooden shutters
    wx = BAYS[1]
    p.box((6.0, 0.4, 5.6), (wx, FY - 0.15, zf + 4.4), mat="dark")
    p.box((7.6, 1.2, 0.7), (wx, FY - 0.4, zf + 3.7), mat="concrete")
    for side, ang in ((-1, 160), (1, 35)):
        with p.at((wx + side * 3.0, FY - 0.6, zf + 4.4), rot=(0, 0, R(-side * ang))):
            p.box((3.0, 0.4, 5.6), (-side * 1.5, 0, 0), mat="wood")
    # right bay: big raw opening, closed with a rusty tin sheet
    p.box((9.0, 0.4, 8.0), (BAYS[2], FY - 0.15, zf + 2.6), mat="dark")
    with p.at((BAYS[2] + 1.4, FY - 0.75, zf + 6.0), rot=(R(90), R(-5), 0)):
        p.sheet(7.0, 7.4, mat="rust", ridges=5, amp=0.22, thick=0.25)
    # balcony over left + middle bays, half-built block parapet
    p.box((35.5, 6.0, ST), (-7.2, FY - 3.0, F1), mat="concrete", bevel=0.2)
    RY = FY - 5.4
    for k, (x0, x1, h) in enumerate(((-24.8, -15.0, 4.4), (-15.0, -9.0, 3.2), (-9.0, -4.5, 1.8), (-4.5, -1.5, 0.9))):
        p.box((x1 - x0, 1.1, h), ((x0 + x1) / 2, RY, zf), mat="block")
    p.box((1.1, 4.6, 4.4), (-24.3, FY - 2.7, zf), mat="block")
    p.box((2.0, 1.2, 0.9), (-13.0, RY - 0.1, zf + 3.2), rot=(0, 0, R(14)), mat="block")
    for x in (2.0, 9.5):
        rebars(p, x, RY, zf, 4.5, rng, n=2, d=0.4)

    # side + back windows
    for zz in (Z0 + 3.5, F1 + ST):
        for y in (0.0, 10.5):
            p.box((0.4, 5.0, 5.4), (-HX - 0.05, y, zz + 4.4), mat="dark")
            p.box((1.2, 6.4, 0.7), (-HX - 0.3, y, zz + 3.7), mat="concrete")
        for x in (-14, 2, 15):
            p.box((5.0, 0.4, 5.4), (x, BY + 0.05, zz + 4.4), mat="dark")
    p.box((0.4, 5.0, 5.4), (HX + 0.05, 9.0, Z0 + 7.9), mat="dark")

    # ---------- unfinished top floor ----------
    ZT = F2 + ST
    for ix, x in enumerate(CX):
        for iy, y in enumerate(CY):
            xx = x + (0.6 if x > 0 else -0.6) * (abs(x) > 20)
            yy = y + (-0.6 if iy == 0 else 0.6 if iy == 2 else 0)
            h = TOP - ZT
            if ix == 3 and iy == 0:
                h -= 5.0                      # one column never reached full height
            p.box((2.6, 2.6, h), (xx, yy, ZT), mat="concrete", taper=(0.97, 0.97))
            left = ix <= 1
            if left:
                # slab already cast on the left half: short starter stubs above it
                p.box((2.6, 2.6, 2.4), (xx, yy, TOP + 1.2), mat="concrete")
                rebars(p, xx, yy, TOP + 3.6, 6.5, rng)
            else:
                rebars(p, xx, yy, ZT + h, 6.5, rng)
    # ring beams
    BH = 1.8
    yb = CY[2] + 0.6
    p.box((HX * 2 + 1.4, 2.2, BH), (0, yb, TOP - BH), mat="concrete")
    p.box((2.2, BY - FY + 1.0, BH), (-HX + 0.6, (FY + BY) / 2, TOP - BH), mat="concrete")
    p.box((2.2, BY - FY + 1.0, BH), (CX[1], (FY + BY) / 2, TOP - BH), mat="concrete")
    p.box((2.2, 12.0, BH), (CX[2], 11.6, TOP - BH), mat="concrete")
    p.box((2.2, BY - 5.0 + 1.6, BH), (HX - 0.6, (5.0 + BY) / 2 + 0.3, TOP - BH), mat="concrete")
    p.box((17.0, 2.2, BH), (-15.0, CY[0] - 0.6, TOP - BH), mat="concrete")
    # top slab on the left half (overhangs a bit, rough edge)
    p.box((18.6, BY - FY + 2.6, 1.3), (-15.0, (FY + BY) / 2, TOP), mat="concrete", jitter=0.15)
    p.box((1.6, BY - FY + 2.9, 2.0), (-5.2, (FY + BY) / 2, TOP - 0.6), mat="wood")     # formwork board left in place
    # formwork props under the slab
    for (x, y) in ((-19, -1), (-11, -1.5), (-19, 10), (-11, 10.5), (-15, 4.5)):
        p.tube([(x + rng.uniform(-0.6, 0.6), y, ZT), (x, y + rng.uniform(-0.5, 0.5), TOP)], 0.42, mat="wood", segs=4)
    # block walls in progress
    def wall_x(x0, x1, y, hs):
        n = len(hs)
        for k, h in enumerate(hs):
            a = x0 + (x1 - x0) * k / n; b = x0 + (x1 - x0) * (k + 1) / n
            p.box((b - a, 1.5, h), ((a + b) / 2, y, ZT), mat="block")
    wall_x(CX[0] + 0.7, CX[1], yb, (TOP - BH - ZT,))
    wall_x(CX[1], CX[2], yb, (12.6, 10.0, 7.4, 4.8))
    wall_x(CX[2], CX[3] + 0.6, yb, (3.6, 3.6, 2.4, 1.2))
    wall_x(CX[0] + 0.7, CX[1], CY[0] - 0.6, (4.6, 4.6, 3.4, 2.2))
    wall_x(CX[2], CX[3] + 0.6, CY[0] - 0.6, (1.2, 2.4, 2.4))
    for k, h in enumerate((TOP - BH - ZT, 9.0, 6.4)):
        y0 = BY - 0.8 - (k + 1) * 6.0
        p.box((1.5, 6.0, h), (-HX + 0.6, y0 + 3.0, ZT), mat="block")
    # loose blocks + a bucket on the slab edge
    for (x, y, a) in ((11.0, 0.5, 12), (13.4, 1.4, -20), (12.0, 0.9, 40)):
        p.box((2.2, 1.1, 1.0), (x, y, ZT + (1.0 if a == 40 else 0)), rot=(0, 0, R(a)), mat="block")
    p.cyl(0.9, 1.5, (4.0, -3.0, ZT), mat="rust", r2=1.2, segs=7)

    # ---------- wooden scaffolding on the right side ----------
    SX0, SX1 = HX + 1.9, HX + 4.6
    ys = (-8.5, 3.0, 14.5)
    for i, y in enumerate(ys):
        for j, x in enumerate((SX0, SX1)):
            top = (54.0, 49.5, 56.5)[i] - j * 2.0
            lean = rng.uniform(-0.5, 0.5)
            p.tube([(x + lean, y + rng.uniform(-0.4, 0.4), 0.2), (x, y, 25), (x - lean * 0.6, y + rng.uniform(-0.5, 0.5), top)], [0.52, 0.46, 0.36], mat="wood", segs=5)
        for z in (12.5, 24.5, 37.0, 46.5):
            p.tube([(SX0 - 2.2, y, z), (SX1 + 1.0, y + rng.uniform(-0.3, 0.3), z + rng.uniform(-0.4, 0.4))], 0.34, mat="wood", segs=4)
    for x in (SX0, SX1):
        for z in (13.0, 25.0, 37.5, 47.0):
            p.tube([(x, ys[0] - 1.6, z + rng.uniform(-0.4, 0.4)), (x, ys[2] + 1.6, z + rng.uniform(-0.4, 0.4))], 0.34, mat="wood", segs=4)
    p.tube([(SX1 + 0.4, ys[0], 1.0), (SX1 + 0.4, ys[1], 24.0)], 0.32, mat="wood", segs=4)
    p.tube([(SX1 + 0.4, ys[2], 13.5), (SX1 + 0.4, ys[1], 37.0)], 0.32, mat="wood", segs=4)
    # plank decks
    for (z, y0, y1) in ((37.9, -9.5, 15.5), (25.4, -3.0, 15.0)):
        for k, x in enumerate((SX0 + 0.1, SX0 + 1.45, SX0 + 2.8)):
            p.box((1.2, y1 - y0 + rng.uniform(-2.0, 1.0), 0.35), (x, (y0 + y1) / 2 + rng.uniform(-0.8, 0.8), z + k * 0.04), rot=(0, 0, R(rng.uniform(-1.5, 1.5))), mat="wood")
    # ladder leaning on the front
    lx = 20.0
    for dx in (-1.3, 1.3):
        p.tube([(lx + dx, FY - 9.0, Z0), (lx + dx, FY - 1.2, F1 + ST + 2.5)], 0.28, mat="wood", segs=4)
    for k in range(7):
        t = 0.1 + k * 0.125
        p.box((2.9, 0.4, 0.4), (lx, FY - 9.0 + 7.8 * t, Z0 + (F1 + ST + 2.5 - Z0) * t), mat="wood", c=True)

    # ---------- building site clutter ----------
    # cement bags on a pallet
    with p.at((-2.5, FY - 7.5, Z0), rot=(0, 0, R(-8))):
        p.box((8.4, 5.6, 0.5), (0, 0, 0), mat="wood")
        for (x, y, z, a) in ((-2.0, -1.2, 0.5, 2), (2.0, -1.1, 0.5, -3), (-2.0, 1.3, 0.5, -2), (2.1, 1.3, 0.5, 4),
                             (-1.9, 0.1, 1.85, 92), (2.0, 0.0, 1.85, 88), (0.2, 0.1, 3.2, 8)):
            p.box((3.9, 2.4, 1.35), (x, y, z), rot=(0, 0, R(a)), mat="concrete", bevel=0.4, jitter=0.08)
    # pile of concrete blocks
    with p.at((-17.0, FY - 8.0, Z0), rot=(0, 0, R(6))):
        for lz, cnt, off in ((0, 4, 0), (1.25, 4, 0.0), (2.5, 3, 1.3), (3.75, 2, 0.4)):
            for k in range(cnt):
                p.box((2.5, 4.6, 1.2), (-4.2 + off + k * 2.65, rng.uniform(-0.2, 0.2), lz), rot=(0, 0, R(rng.uniform(-4, 4))), mat="block")
        p.box((2.5, 4.6, 1.2), (8.0, 0.8, 0.5), rot=(R(20), 0, R(35)), mat="block")
    # gravel heap
    p.cone(5.2, 3.6, (11.0, FY - 8.0, Z0 - 0.1), mat="block", segs=8, scale=(1.15, 0.9, 1))
    p.tube([(12.5, FY - 9.5, Z0 + 1.2), (15.5, FY - 12.0, Z0 + 4.6)], 0.22, mat="wood", segs=4)       # shovel handle
    p.box((1.6, 0.3, 2.0), (12.0, FY - 9.1, Z0 + 0.6), rot=(R(-40), 0, R(-40)), mat="metal")
    # wheelbarrow
    with p.at((-9.5, FY - 9.8, Z0), rot=(0, 0, R(28))):
        p.box((4.6, 3.4, 1.9), (0, 0, 1.5), mat="rust", taper=(1.25, 1.2), bevel=0.2)
        p.cyl(1.15, 0.7, (3.4, 0, 1.15), rot=(R(90), 0, 0), mat="dark", segs=8, c=True)
        for sy in (-1.4, 1.4):
            p.tube([(3.4, sy * 0.4, 1.15), (0, sy, 1.6), (-5.0, sy * 1.15, 2.7)], 0.2, mat="wood", segs=4)
            p.box((0.3, 0.3, 1.6), (-1.6, sy, 0), mat="metal")
    return p.finish(offset_x)
