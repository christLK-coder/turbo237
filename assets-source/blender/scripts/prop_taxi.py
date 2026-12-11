import math
from t237lib import *


def fender(p, x, y, zc, r, w, mat, a0=12, a1=168, n=6):
    pts = [(x - r * math.cos(R(a0 + (a1 - a0) * k / (n - 1))), y, zc + r * math.sin(R(a0 + (a1 - a0) * k / (n - 1)))) for k in range(n)]
    rad = [w * 0.8] + [w] * (n - 2) + [w * 0.8]
    p.tube(pts, rad, mat=mat, segs=6, flat=0.4)


def build(offset_x=0.0):
    p = Prop("taxi", seed=12)
    Y = "paint_yellow"
    WR, WW, WX, WY = 2.45, 1.8, 7.7, 4.85

    # ---------- lower body (lofted cross-sections, rear -> front) ----------
    st = [(-12.7, 4.2, 3.4, 6.7, 0.9), (-11.9, 4.9, 2.5, 7.5, 1.2), (-7.0, 5.1, 2.1, 7.75, 1.3), (-0.5, 5.15, 2.1, 7.7, 1.3),
          (5.2, 5.1, 2.1, 7.5, 1.3), (10.9, 4.9, 2.4, 6.75, 1.2), (12.3, 4.5, 3.0, 6.2, 1.0), (12.75, 4.1, 3.5, 5.6, 0.7)]
    loft(p, [ring_x(x, hw, zb, zt, ct=ct, cb=0.7) for (x, hw, zb, zt, ct) in st], Y)

    # ---------- greenhouse: dark glass block + yellow pillars + roof ----------
    B = [(-7.6, 4.55), (5.9, 4.55)]      # base x range, half width
    T = [(-5.4, 3.75), (2.3, 3.75)]      # top
    zb, zt = 7.45, 10.75
    base = [(B[0][0], -B[0][1], zb), (B[1][0], -B[1][1], zb), (B[1][0], B[1][1], zb), (B[0][0], B[0][1], zb)]
    top = [(T[0][0], -T[0][1], zt), (T[1][0], -T[1][1], zt), (T[1][0], T[1][1], zt), (T[0][0], T[0][1], zt)]
    loft(p, [base, top], "glass_dark")
    for b, t in zip(base, top):
        p.tube([b, t], 0.5, mat=Y, segs=4)
    for sy in (-1, 1):
        p.tube([(-1.0, sy * 4.6, zb), (-1.4, sy * 3.82, zt)], 0.48, mat=Y, segs=4)
        # window sill rails
        p.box((13.7, 0.5, 0.5), (-0.85, sy * 4.6, zb - 0.2), mat=Y)
    p.box((8.9, 8.3, 0.8), (-1.55, 0, zt - 0.35), mat=Y, bevel=0.3)
    # taxi roof sign
    p.box((1.5, 3.2, 0.35), (-1.2, 0, zt + 0.42), mat="dark")
    p.box((1.3, 3.0, 1.15), (-1.2, 0, zt + 0.7), mat="bulb", bevel=0.3, taper=(0.8, 0.85))
    # wipers + antenna
    p.tube([(5.4, -2.6, zb + 0.25), (5.0, 0.2, zb + 0.55)], 0.12, mat="dark", segs=3)
    p.tube([(-6.8, 3.2, zb + 0.2), (-8.6, 3.4, zb + 4.2)], 0.09, mat="dark", segs=3)

    # ---------- wheels, wells, fender flares ----------
    for sx in (-1, 1):
        for sy in (-1, 1):
            x = sx * WX + 0.2
            p.cyl(WR + 0.5, 1.2, (x, sy * 4.6, WR + 0.6), rot=(R(90), 0, 0), mat="dark", segs=10, c=True)
            wheel_y(p, WR, WW, (x, sy * WY, WR), side=sy)
            fender(p, x, sy * (WY + 0.05), WR + 0.1, WR + 0.75, 1.1, Y)

    # ---------- bumpers ----------
    p.box((1.7, 10.4, 1.7), (12.35, 0, 2.3), mat="dark", bevel=0.45)
    p.box((1.7, 10.4, 1.7), (-12.35, 0, 2.5), mat="dark", bevel=0.45)
    for sy in (-1, 1):
        p.box((2.2, 0.8, 1.5), (11.2, sy * 4.75, 2.4), mat="dark", bevel=0.3)
        p.box((2.2, 0.8, 1.5), (-11.3, sy * 4.75, 2.6), mat="dark", bevel=0.3)
    # side rub strips + sills
    for sy in (-1, 1):
        p.box((9.6, 0.35, 0.55), (0.2, sy * 5.18, 4.5), mat="dark")
        p.box((10.4, 0.5, 0.7), (0.2, sy * 4.95, 2.0), mat="dark")
        # door handles
        p.box((0.9, 0.25, 0.3), (2.2, sy * 5.2, 6.0), mat="chrome")
        p.box((0.9, 0.25, 0.3), (-4.6, sy * 5.2, 6.05), mat="chrome")
        # mirrors
        p.box((0.9, 1.3, 0.9), (5.0, sy * 5.35, zb + 0.1), mat=Y, bevel=0.2)
        p.box((0.15, 1.0, 0.6), (4.5, sy * 5.4, zb + 0.25), mat="glass_dark")

    # ---------- front face ----------
    p.box((0.5, 4.6, 1.15), (12.45, 0, 4.35), mat="dark", bevel=0.15)
    for k in range(2):
        p.box((0.25, 4.2, 0.2), (12.75, 0, 4.6 + k * 0.45), mat="chrome")
    for sy in (-1, 1):
        p.box((0.8, 2.3, 1.25), (12.2, sy * 3.25, 4.3), rot=(0, 0, R(-sy * 14)), mat="bulb", bevel=0.25)
        p.box((0.7, 0.9, 0.8), (12.0, sy * 4.25, 4.45), rot=(0, 0, R(-sy * 40)), mat="fruit_orange")
    p.box((0.2, 3.2, 1.0), (13.25, 0.3, 2.6), rot=(0, 0, R(2)), mat="bulb")
    # hood ornament line
    p.box((6.0, 0.3, 0.12), (9.0, 0, 7.02), rot=(0, R(8.5), 0), mat="chrome")

    # ---------- rear face ----------
    for sy in (-1, 1):
        p.box((0.6, 2.6, 1.3), (-12.45, sy * 3.2, 5.0), rot=(0, 0, R(sy * 12)), mat="light_red", bevel=0.2)
    p.box((0.25, 3.0, 0.5), (-12.72, 0, 5.4), mat="chrome")
    p.box((0.2, 3.2, 1.0), (-13.25, 0, 2.9), mat="bulb")
    # exhaust
    p.cyl(0.3, 1.2, (-12.6, -3.0, 1.9), rot=(0, R(90), 0), mat="chrome", segs=5, c=True)
    return p.finish(offset_x)
