import math
from t237lib import *
from prop_taxi import fender


def build(offset_x=0.0):
    p = Prop("minibus", seed=77)
    rng = p.rng
    P = "paint"
    WR, WW, WY = 2.6, 1.9, 5.25
    WXF, WXR = 11.2, -9.6
    HW = 6.0
    RZ = 16.2          # roof top

    # ---------- body (lofted, rear -> front) ----------
    st = [  # x, hw, zb, zt, ct, tw
        (-16.9, 5.3, 3.6, 15.3, 1.0, 0.90),
        (-16.2, HW, 2.7, RZ, 1.3, 0.90),
        (-4.0, HW, 2.6, RZ + 0.15, 1.3, 0.90),
        (8.6, HW, 2.6, RZ, 1.3, 0.90),
        (14.6, HW - 0.1, 2.6, 9.3, 1.0, 0.97),
        (16.3, 5.6, 2.9, 8.5, 1.0, 0.97),
        (16.9, 5.1, 3.6, 7.6, 0.7, 0.97),
    ]
    loft(p, [ring_x(x, hw, zb, zt, ct=ct, cb=0.7, tw=tw) for (x, hw, zb, zt, ct, tw) in st], P)

    # ---------- glazing (thin dark slabs sitting proud of the body) ----------
    ang = math.atan2(14.6 - 8.6, RZ - 9.3)
    with p.at((11.72, 0, 12.85), rot=(0, -ang, 0)):
        p.box((0.5, 9.6, 6.6), (0, 0, 0), mat="glass_dark", c=True)
        p.tube([(0.35, -3.0, -3.0), (0.35, -0.2, -0.6)], 0.13, mat="dark", segs=3)
        p.tube([(0.35, 1.0, -3.0), (0.35, 3.8, -0.6)], 0.13, mat="dark", segs=3)
    lean = math.atan2(HW * 0.10, RZ - 1.3 - 3.3)
    for sy in (-1, 1):
        with p.at((0, sy * (HW - 0.38), 12.6), rot=(sy * lean, 0, 0)):
            for (x0, x1) in ((-15.0, -9.2), (-8.6, -2.6), (-2.0, 3.8)):
                p.box((x1 - x0, 0.5, 4.2), ((x0 + x1) / 2, 0, 0), mat="glass_dark", c=True)
            # front door window (cut corner following the windscreen)
            p.prism([(4.6, -2.1), (10.9, -2.1), (8.4, 2.1), (4.6, 2.1)], 0.5, loc=(0, 0, 0), mat="glass_dark")
            # sliding door rail + rub strip
            p.box((13.0, 0.35, 0.35), (-5.0, sy * 0.12, -3.0), mat="dark", c=True)
        p.box((25.0, 0.35, 0.7), (-1.5, sy * (HW + 0.05), 6.6), mat="dark")
        p.box((0.9, 0.3, 0.35), (3.4, sy * (HW + 0.1), 9.0), mat="metal")
        p.box((0.9, 0.3, 0.35), (9.6, sy * (HW + 0.1), 8.6), mat="metal")
        # mirrors
        p.tube([(12.6, sy * 5.6, 10.6), (13.3, sy * 6.3, 11.0)], 0.16, mat="dark", segs=3)
        p.box((0.5, 1.1, 2.0), (13.4, sy * 6.35, 10.4), mat="dark")
    # rear window
    p.box((0.5, 8.4, 4.0), (-16.75, 0, 10.6), rot=(0, R(-4.4), 0), mat="glass_dark")

    # ---------- wheels ----------
    for x in (WXF, WXR):
        for sy in (-1, 1):
            p.cyl(WR + 0.5, 1.2, (x, sy * 5.45, WR + 0.6), rot=(R(90), 0, 0), mat="dark", segs=8, c=True)
            wheel_y(p, WR, WW, (x, sy * WY, WR), hub="metal", side=sy, segs=10)
            fender(p, x, sy * (WY + 0.25), WR + 0.2, WR + 0.8, 1.0, P)

    # ---------- bumpers, lights ----------
    p.box((1.6, 11.4, 1.8), (16.6, 0, 2.5), mat="dark", bevel=0.45)
    p.box((1.6, 11.4, 1.8), (-16.6, 0, 2.6), mat="dark", bevel=0.45)
    p.box((0.5, 5.4, 1.3), (16.85, 0, 5.3), mat="dark", bevel=0.15)
    for sy in (-1, 1):
        p.box((0.7, 2.3, 1.6), (16.65, sy * 3.75, 5.2), rot=(0, 0, R(-sy * 10)), mat="bulb", bevel=0.25)
        p.box((0.6, 1.3, 3.4), (-16.75, sy * 4.3, 5.2), rot=(0, 0, R(sy * 14)), mat="light_red")
    p.box((0.2, 3.2, 1.0), (17.45, 0, 2.85), mat="bulb")
    p.box((0.2, 3.2, 1.0), (-17.45, 0.4, 3.0), rot=(R(3), 0, 0), mat="bulb")
    p.box((0.3, 6.0, 0.35), (16.75, 0, 7.7), mat="metal")

    # ---------- roof rack ----------
    X0, X1, RY, RK = -14.6, 6.4, 4.7, RZ + 1.1
    p.tube([(X0, -RY, RK), (X1, -RY, RK), (X1, RY, RK), (X0, RY, RK), (X0, -RY, RK)], 0.26, mat="metal", segs=4, caps=False)
    for x in (X0 + 0.5, -7.5, -0.5, X1 - 0.5):
        p.box((0.45, RY * 2, 0.35), (x, 0, RK - 0.75), mat="metal")
        for sy in (-1, 1):
            p.box((0.4, 0.4, 1.2), (x, sy * RY, RZ - 0.15), mat="metal")
    # ladder at the back
    for sy in (-1.2, 1.2):
        p.tube([(-17.3, 3.4 + sy, 3.6), (-17.45, 3.4 + sy, 15.0), (-16.6, 3.4 + sy, RK + 0.5), (-14.6, 3.4 + sy, RK)], 0.22, mat="metal", segs=4)
    for k in range(5):
        p.box((0.35, 2.4, 0.35), (-17.33 - k * 0.025, 3.4, 5.0 + k * 2.3), mat="metal", c=True)

    # ---------- the load ----------
    L0 = RK - 0.5
    # big tarp-wrapped bundle
    p.box((8.2, 7.8, 3.3), (-9.6, 0.1, L0), rot=(0, 0, R(3)), mat="fabric_blue", bevel=0.9, jitter=0.25, taper=(0.86, 0.86))
    for x in (-12.0, -7.4):
        p.tube([(x, -4.4, L0 + 0.3), (x, -3.6, L0 + 3.2), (x + 0.2, 0, L0 + 3.55), (x, 3.7, L0 + 3.2), (x, 4.4, L0 + 0.3)], 0.14, mat="dark", segs=3)
    # travel bags
    p.box((4.6, 3.6, 2.4), (-2.8, -2.2, L0), rot=(0, 0, R(-8)), mat="light_red", bevel=0.6, jitter=0.12)
    p.box((4.0, 3.4, 2.0), (-2.6, 2.4, L0), rot=(0, 0, R(11)), mat="fabric_blue", bevel=0.5, jitter=0.12)
    p.box((3.6, 3.0, 1.7), (-3.0, 0.2, L0 + 2.2), rot=(0, R(4), R(24)), mat="bulb", bevel=0.5, jitter=0.1)
    p.box((4.2, 3.0, 1.8), (-9.2, -0.6, L0 + 3.2), rot=(0, R(-3), R(-12)), mat="light_red", bevel=0.5, jitter=0.1)
    # plantain bunches (regimes)
    for (x, y, a, s) in ((2.6, -1.9, 12, 1.05), (3.2, 2.1, -18, 0.95)):
        with p.at((x, y, L0 + 1.25 * s + (2.3 if a == 80 else 0)), rot=(0, 0, R(a))):
            blob(p, 1.35 * s, (0, 0, 0), "fruit_green", scale=(2.3, 1.0, 1.0), sub=2, amp=0.12, freq=2.2, seed=x)
            p.tube([(2.6 * s, 0, 0), (4.3 * s, 0.2, 0.5)], 0.28, mat="dark", segs=4)
            for k in range(3):
                aa = k * 1.9 + x
                p.ball(0.75 * s, ((-1.7 + k * 1.6) * s, 0.9 * math.cos(aa) * s, 0.75 * abs(math.sin(aa)) * s + 0.3), mat="fruit_green", scale=(1.5, 0.8, 0.8), rot=(0, 0, R(25)))
    return p.finish(offset_x)
