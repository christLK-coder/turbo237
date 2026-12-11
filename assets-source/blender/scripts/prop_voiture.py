import math
from t237lib import *


def fender(p, x, y, zc, r, w, mat, a0=10, a1=170, n=5):
    pts = [(x - r * math.cos(R(a0 + (a1 - a0) * k / (n - 1))), y, zc + r * math.sin(R(a0 + (a1 - a0) * k / (n - 1)))) for k in range(n)]
    rad = [w * 0.8] + [w] * (n - 2) + [w * 0.8]
    p.tube(pts, rad, mat=mat, segs=5, flat=0.4)


def build(offset_x=0.0):
    """Parked 90s city hatchback: two-box toy silhouette, round lamps, tall cabin, chopped tail."""
    p = Prop("voiture", seed=21)
    P = "paint"
    WR, WW, WX, WY = 2.35, 1.8, 7.0, 4.85

    # ---------- lower body (rear -> front): short nose, chopped tail ----------
    st = [(-11.5, 4.3, 3.3, 6.6, 0.9), (-10.9, 5.0, 2.4, 7.25, 1.2), (-6.0, 5.25, 2.0, 7.4, 1.3), (0.0, 5.3, 2.0, 7.35, 1.3),
          (4.6, 5.25, 2.0, 7.15, 1.3), (9.4, 5.0, 2.3, 6.2, 1.3), (11.0, 4.6, 2.9, 5.6, 1.1), (11.6, 4.1, 3.4, 5.0, 0.7)]
    loft(p, [ring_x(x, hw, zb, zt, ct=ct, cb=0.7) for (x, hw, zb, zt, ct) in st], P)

    # ---------- tall greenhouse reaching the tail ----------
    zb, zt = 7.2, 10.5
    bx0, bx1, bh = -10.7, 5.3, 4.65
    tx0, tx1, th = -9.0, 1.6, 3.95
    base = [(bx0, -bh, zb), (bx1, -bh, zb), (bx1, bh, zb), (bx0, bh, zb)]
    top = [(tx0, -th, zt), (tx1, -th, zt), (tx1, th, zt), (tx0, th, zt)]
    loft(p, [base, top], "glass_dark")
    for b, t in zip(base, top):
        p.tube([b, t], 0.55, mat=P, segs=4)
    for sy in (-1, 1):
        p.tube([(-1.6, sy * (bh + 0.05), zb), (-2.0, sy * (th + 0.05), zt)], 0.5, mat=P, segs=4)
        p.tube([(-7.2, sy * (bh + 0.05), zb), (-6.6, sy * (th + 0.05), zt)], 0.7, mat=P, segs=4)
        p.box((16.2, 0.5, 0.5), (-2.7, sy * 4.7, zb - 0.2), mat=P)
    # roof with a little rear spoiler lip
    p.box((11.6, 8.7, 0.85), (-3.7, 0, zt - 0.35), mat=P, bevel=0.32)
    p.box((1.5, 8.3, 0.45), (-9.5, 0, zt + 0.25), rot=(0, R(-10), 0), mat="dark", bevel=0.12)
    # low roof bars
    for x in (-6.2, -1.4):
        p.box((0.5, 8.9, 0.3), (x, 0, zt + 0.72), mat="dark")
    # wipers (front + rear) and antenna
    p.tube([(4.8, -2.8, zb + 0.25), (4.3, 0.3, zb + 0.6)], 0.12, mat="dark", segs=3)
    p.tube([(-10.55, 1.8, zb + 0.5), (-10.3, -1.0, zb + 0.9)], 0.12, mat="dark", segs=3)
    p.tube([(1.2, -3.0, zt + 0.4), (0.2, -3.1, zt + 1.7)], 0.09, mat="dark", segs=3)

    # ---------- wheels, wells, fender flares ----------
    for sx in (-1, 1):
        for sy in (-1, 1):
            x = sx * WX + 0.1
            p.cyl(WR + 0.5, 1.2, (x, sy * 4.7, WR + 0.6), rot=(R(90), 0, 0), mat="dark", segs=8, c=True)
            wheel_y(p, WR, WW, (x, sy * WY, WR), side=sy, segs=10)
            fender(p, x, sy * (WY + 0.15), WR + 0.1, WR + 0.8, 1.15, P)

    # ---------- chunky black bumpers ----------
    p.box((1.8, 10.5, 2.0), (11.2, 0, 2.2), mat="dark", bevel=0.5)
    p.box((1.8, 10.5, 2.0), (-11.1, 0, 2.3), mat="dark", bevel=0.5)
    for sy in (-1, 1):
        p.box((2.0, 0.8, 1.6), (10.1, sy * 4.85, 2.4), mat="dark", bevel=0.3)
        p.box((2.0, 0.8, 1.6), (-10.0, sy * 4.9, 2.5), mat="dark", bevel=0.3)
        # rub strip, sill, door handle, mirror
        p.box((9.0, 0.35, 0.6), (0.0, sy * 5.33, 4.4), mat="dark")
        p.box((9.6, 0.5, 0.7), (0.0, sy * 5.05, 1.95), mat="dark")
        p.box((0.9, 1.3, 0.9), (4.4, sy * 5.45, zb + 0.1), mat="dark", bevel=0.2)

    # ---------- friendly face: round lamps, slot grille ----------
    p.box((0.5, 3.6, 0.9), (11.45, 0, 4.2), mat="dark", bevel=0.15)
    for sy in (-1, 1):
        p.cyl(1.05, 0.7, (11.0, sy * 3.2, 4.65), rot=(0, R(90), R(-sy * 12)), mat="chrome", segs=8, c=True)
        p.cyl(0.8, 0.8, (11.1, sy * 3.2, 4.65), rot=(0, R(90), R(-sy * 12)), mat="bulb", segs=8, c=True)
        p.box((0.6, 0.9, 0.6), (11.75, sy * 4.1, 2.9), mat="fruit_orange", bevel=0.1)
    p.box((0.2, 3.0, 0.95), (12.12, 0.2, 2.65), rot=(0, 0, R(-2)), mat="bulb")

    # ---------- rear: tall lamps beside the hatch, plate, exhaust ----------
    for sy in (-1, 1):
        p.box((0.6, 1.3, 2.3), (-11.2, sy * 4.0, 4.3), rot=(0, 0, R(sy * 14)), mat="light_red", bevel=0.2)
    p.box((0.25, 1.4, 0.4), (-11.6, 0, 5.3), mat="chrome")
    p.box((0.2, 3.0, 0.95), (-12.0, 0, 2.75), mat="bulb")
    p.cyl(0.3, 1.2, (-11.4, 3.1, 1.7), rot=(0, R(90), 0), mat="chrome", segs=5, c=True)
    return p.finish(offset_x)
