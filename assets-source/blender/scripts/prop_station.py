import math
from t237lib import *


def tyre(p, loc, rot=(0, 0, 0), R0=2.5, r=1.0):
    with p.at(loc, rot=rot):
        pts = [(R0 * math.cos(a), R0 * math.sin(a), 0) for a in [i * math.pi / 4 for i in range(9)]]
        p.tube(pts, r, mat="dark", segs=4, caps=False)


def drum(p, loc, mat, rot=(0, 0, 0)):
    with p.at(loc, rot=rot):
        p.cyl(2.3, 6.6, mat=mat, segs=10, bevel=0.3)
        for z in (2.0, 4.3):
            p.cyl(2.5, 0.45, (0, 0, z), mat=mat, segs=8)
        p.cyl(0.5, 0.3, (1.1, 0.3, 6.55), mat="dark", segs=5)


def pump(p, x, y, s):
    with p.at((x, y, 1.9), rot=(0, 0, R(2.5 * s))):
        p.box((5.4, 3.8, 0.9), mat="dark", bevel=0.2)
        p.box((4.8, 3.3, 8.6), (0, 0, 0.8), mat="paint", bevel=0.55)
        p.box((5.3, 3.7, 1.7), (0, 0, 9.3), mat="paint_red", bevel=0.5, taper=(0.9, 0.9))
        for sy in (-1, 1):
            # display window, price digits, red stripe
            p.box((3.5, 0.3, 2.3), (0, sy * 1.6, 6.3), mat="glass_dark", bevel=0.1)
            for k in range(3 if sy < 0 else 0):
                p.box((0.7, 0.2, 0.45), (-1.0 + k * 1.0, sy * 1.75, 7.6), mat="wall")
            p.box((4.9, 0.25, 0.8), (0, sy * 1.58, 4.6), mat="paint_red")
            p.box((2.2, 0.3, 2.0), (-0.6, sy * 1.6, 1.7), mat="dark", bevel=0.1)
        # hose: out of the top side, loops down, back up to the holster
        hx = s * 2.4
        p.box((1.0, 2.0, 2.4), (hx, -0.3, 4.4), mat="dark", bevel=0.2)
        p.tube([(hx, 0.9, 8.6), (hx + s * 1.5, 0.9, 9.6), (hx + s * 2.6, 0.5, 7.0), (hx + s * 2.3, 0.0, 3.4),
                (hx + s * 1.3, -0.5, 2.9), (hx + s * 0.8, -0.8, 5.0)], 0.32, mat="dark", segs=5)
        p.box((0.9, 2.6, 0.9), (hx + s * 0.75, -1.5, 5.3), rot=(R(-28), 0, 0), mat="paint_red", bevel=0.2)


def build(offset_x=0.0):
    p = Prop("station", seed=31)
    rng = p.rng
    # ---------- forecourt slab + pump island ----------
    p.box((68, 58, 0.8), (0, -1, 0), mat="concrete", bevel=0.3)
    IY = -15.5
    p.box((48, 8.5, 1.3), (0, IY, 0.7), mat="wall", bevel=0.5)
    for sx in (-1, 1):
        p.box((2.2, 8.7, 1.45), (sx * 21.5, IY, 0.7), mat="dark", bevel=0.3)
        for dy in (-2.6, 2.6):
            p.cyl(0.75, 3.6, (sx * 25.6, IY + dy, 0.8), mat="paint_red", segs=7, bevel=0.25)

    # ---------- two chunky pillars ----------
    for sx in (-1, 1):
        x = sx * 15.5
        p.box((6.4, 6.4, 2.6), (x, IY, 1.9), mat="concrete", bevel=0.6)
        p.box((4.8, 4.8, 18.6), (x, IY, 3.6), mat="wall", bevel=0.7)
        p.box((5.2, 5.2, 1.7), (x, IY, 9.5), mat="paint_red", bevel=0.3)
        p.box((6.6, 6.6, 1.5), (x, IY, 20.6), mat="concrete", bevel=0.5, taper=(1.15, 1.15))

    # ---------- canopy ----------
    with p.at((0, IY, 21.7)):
        p.box((56, 27, 8.0), mat="paint", bevel=0.6)
        p.box((56.5, 27.5, 0.9), (0, 0, 0.5), mat="paint_red")
        p.box((57, 28, 0.7), (0, 0, 7.75), mat="dark", bevel=0.2)
        p.box((51, 22, 0.6), (0, 0, -0.35), mat="concrete")
        for (x, y) in ((-17, -4), (17, -4), (0, 3)):
            p.box((6.0, 2.6, 0.5), (x, y, -0.75), mat="wall", bevel=0.15)
        p.sign(26, 6.4, (0, -13.56, 4.45))
    # gutter pipe down one pillar
    p.tube([(18.6, IY + 2.0, 21.6), (18.6, IY + 2.0, 3.0), (19.6, IY + 2.6, 2.2)], 0.4, mat="dark", segs=5)

    # ---------- pumps ----------
    pump(p, -6.2, IY, -1)
    pump(p, 6.4, IY, 1)
    # oil cans display + bin on the island
    for k in range(3):
        p.cyl(0.75, 1.9, (-0.9 + k * 1.0, IY - 2.2 + (k % 2) * 0.9, 1.95), mat=("paint_blue", "paint_red", "paint_blue")[k], segs=6, bevel=0.2)
    p.cyl(1.3, 3.6, (0.3, IY + 2.0, 1.9), mat="paint_blue", r2=1.6, segs=8)
    p.cyl(1.35, 0.3, (0.3, IY + 2.0, 5.4), mat="dark", segs=8)

    # ---------- kiosk ----------
    with p.at((3, 17.5, 0.8), rot=(0, 0, R(-1.5))):
        p.box((34, 20, 17), mat="wall", bevel=0.4)
        p.box((34.7, 20.7, 3.4), mat="paint_red", bevel=0.3)
        p.box((38, 24.5, 1.3), (0, -1.4, 17), mat="concrete", bevel=0.4)
        p.box((34.6, 20.6, 1.0), (0, 0, 18.2), mat="wall", bevel=0.3)
        FY = -10.0
        # door
        p.box((8.2, 0.7, 11.2), (-10.5, FY - 0.1, 0), mat="dark")
        with p.at((-14.0, FY - 0.35, 0.3), rot=(0, 0, R(-16))):
            p.box((7.0, 0.5, 10.3), (3.5, 0, 0), mat="paint_blue", bevel=0.12)
            p.box((5.2, 0.3, 3.4), (3.5, -0.3, 5.6), mat="glass_dark")
            p.ball(0.45, (6.2, -0.5, 4.6), mat="dark")
        p.box((9.6, 3.4, 0.7), (-10.5, FY - 1.6, 0), mat="concrete", bevel=0.2)
        # window with serving sill
        p.box((16.4, 0.8, 7.6), (6.5, FY - 0.1, 3.0), mat="dark", bevel=0.15)
        p.box((15.0, 0.5, 6.2), (6.5, FY - 0.4, 3.7), mat="glass_dark")
        p.box((0.6, 0.5, 6.2), (6.5, FY - 0.6, 3.7), mat="wall")
        p.box((15.0, 0.5, 0.6), (6.5, FY - 0.6, 6.6), mat="wall")
        p.box((17.4, 2.4, 0.7), (6.5, FY - 1.0, 2.4), mat="concrete", bevel=0.2)
        # sign board
        p.box((23.6, 0.6, 6.9), (0.5, FY - 0.2, 10.25), rot=(0, R(1.0), 0), mat="dark", bevel=0.2)
        p.sign(22, 5.5, (0.5, FY - 0.58, 13.7), rot=(0, R(1.0), 0))
        # AC unit on the side + its drip pipe
        p.box((1.8, 5.2, 3.6), (17.6, -3.0, 10.0), mat="concrete", bevel=0.3)
        p.box((0.3, 3.4, 2.4), (18.5, -3.0, 10.6), mat="dark")
        # black water tank on the roof
        with p.at((-8.5, 3.0, 18.3)):
            p.box((8.6, 8.6, 0.8), mat="concrete", bevel=0.2)
            p.cyl(3.7, 5.0, (0, 0, 0.8), mat="dark", segs=10, bevel=0.4)
            for z in (2.2, 3.8):
                p.cyl(3.9, 0.5, (0, 0, z), mat="dark", segs=10)
            p.ball(3.5, (0, 0, 5.7), mat="dark", scale=(1, 1, 0.42), sub=1)
            p.cyl(0.9, 0.6, (0, 0, 6.9), mat="paint_blue", segs=6)
        p.tube([(-5.0, 3.0, 19.4), (-2.5, 3.0, 19.2), (-2.5, -9.0, 19.0)], 0.3, mat="dark", segs=4)
        # wall lamp above the door
        p.box((2.2, 1.6, 0.9), (-10.5, FY - 0.9, 11.6), mat="concrete", bevel=0.2)

    # ---------- price totem ----------
    with p.at((-29.0, -23.5, 0.8), rot=(0, R(2.2), R(-9))):
        p.box((7.0, 3.4, 1.8), mat="concrete", bevel=0.4)
        p.box((6.2, 1.9, 22.5), (0, 0, 1.6), mat="wall", bevel=0.35)
        p.box((7.4, 2.6, 5.6), (0, 0, 19.0), mat="paint", bevel=0.5)
        p.box((7.5, 2.7, 0.8), (0, 0, 18.6), mat="paint_red")
        for k, z in enumerate((4.6, 9.0, 13.4)):
            p.box((5.2, 2.3, 3.4), (0, 0, z), mat="glass_dark", bevel=0.2)
            p.box((1.2, 0.2, 1.4), (-1.7, -1.2, z + 1.0), mat=("paint_red", "paint_blue", "paint_red")[k], bevel=0.05)
            for j in range(3):
                p.box((0.6, 0.2, 1.7), (-0.2 + j * 0.9, -1.2, z + 0.85), mat="wall")

    # ---------- oil drums (right of kiosk) ----------
    drum(p, (26.0, 9.0, 0.8), "paint_blue", rot=(0, 0, 0.4))
    drum(p, (30.4, 12.6, 0.8), "paint_red", rot=(0, R(3), 1.9))
    drum(p, (26.6, 16.6, 3.2), "paint_blue", rot=(R(90), 0, R(28)))
    p.box((1.6, 1.0, 0.9), (24.6, 13.4, 0.8), rot=(0, 0, R(28)), mat="concrete")
    # jerrycan + funnel on a drum
    p.box((2.0, 1.2, 2.6), (26.0, 9.0, 7.4), rot=(0, 0, R(20)), mat="paint_red", bevel=0.3)
    p.cyl(0.3, 0.5, (26.4, 9.2, 10.0), mat="dark", segs=5)

    # ---------- tyre stack (left of kiosk) ----------
    tx, ty = -21.5, 9.5
    for k in range(4):
        tyre(p, (tx + rng.uniform(-0.4, 0.4), ty + rng.uniform(-0.4, 0.4), 1.8 + k * 1.95), rot=(R(rng.uniform(-3, 3)), R(rng.uniform(-3, 3)), k * 0.5))
    tyre(p, (-26.5, 12.0, 3.9), rot=(R(90), 0, R(72)), R0=2.6)
    tyre(p, (-18.5, 4.5, 1.8), rot=(R(4), 0, 0), R0=2.3)
    return p.finish(offset_x)
