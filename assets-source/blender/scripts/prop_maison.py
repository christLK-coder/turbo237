import math
from t237lib import *


def build(offset_x=0.0):
    p = Prop("maison", seed=21)
    rng = p.rng
    FY = -6.75
    # plinth + veranda floor + steps
    p.box((57, 26.5, 1.6), (0, 6, 0), mat="concrete", bevel=0.35, jitter=0.12)
    p.box((58.5, 12.5, 1.5), (0, -12.4, 0), mat="concrete", bevel=0.35, jitter=0.12)
    p.box((13, 3.6, 0.8), (-8, -19.6, 0), rot=(0, 0, R(-1.5)), mat="concrete", bevel=0.25)

    # walls
    p.box((54, 1.5, 20), (0, FY, 0), mat="wall")
    p.box((54, 1.5, 20), (0, 18.75, 0), mat="wall")
    for sx in (-1, 1):
        p.prism([(-7.5, 0), (19.5, 0), (19.5, 20), (6, 30.2), (-7.5, 20)], 1.5, loc=(sx * 26.25, 0, 0), rot=(0, 0, R(90)), mat="wall")
    p.box((55.5, 1.3, 3.4), (0, FY - 0.6, 1.2), mat="wall", bevel=0.4, taper=(0.995, 0.55), jitter=0.1)
    p.box((6.0, 0.35, 5.0), (-21.5, FY - 0.78, 11.5), rot=(0, R(5), 0), mat="wall", bevel=0.15, jitter=0.3)
    p.box((4.0, 0.35, 6.5), (4.2, FY - 0.78, 12.0), rot=(0, R(-4), 0), mat="wall", bevel=0.15, jitter=0.3)
    for r in range(3):
        for c in range(3):
            p.box((1.9, 0.3, 0.9), (21.5 + c * 2.1 + (1.0 if r % 2 else 0) - 1.4, FY - 0.84, 5.2 + r * 1.1), mat="concrete", bevel=0.1)
    # dark interior core (keeps windows/door dark)
    p.box((50, 22, 19), (0, 6, 0.6), mat="dark")

    # door (ajar) with frame
    DX = -8
    for x in (DX - 5.3, DX + 5.3):
        p.box((1.0, 2.0, 16.4), (x, FY - 0.1, 1.5), mat="wood", bevel=0.15)
    p.box((11.8, 2.0, 1.1), (DX, FY - 0.1, 17.4), mat="wood", bevel=0.15)
    p.box((9.6, 0.4, 15.9), (DX, FY - 0.62, 1.5), mat="dark")
    with p.at((DX - 4.8, FY - 0.85, 1.6), rot=(0, 0, R(-22))):
        p.box((9.4, 0.65, 15.6), (4.7, 0, 0), mat="paint_blue", bevel=0.12)
        for z in (2.8, 8.0, 13.0):
            p.box((9.0, 0.35, 1.0), (4.7, -0.4, z), mat="wood")
        p.ball(0.55, (8.3, -0.7, 7.6), mat="fabric_yellow")

    # windows: frame + dark pane + bars + shutters
    def window(cx, open_l, open_r):
        w, h, z0 = 9.0, 8.5, 7.6
        p.box((w, 0.4, h), (cx, FY - 0.62, z0), mat="dark")
        for x in (cx - w / 2 - 0.4, cx + w / 2 + 0.4):
            p.box((0.9, 1.9, h + 1.6), (x, FY - 0.1, z0 - 0.8), mat="wood", bevel=0.15)
        p.box((w + 2.4, 2.3, 0.9), (cx, FY - 0.25, z0 - 1.0), mat="wood", bevel=0.2)
        p.box((w + 1.7, 1.9, 0.9), (cx, FY - 0.1, z0 + h), mat="wood", bevel=0.15)
        for k in range(1, 4):
            p.tube([(cx - w / 2 + k * w / 4, FY - 0.95, z0), (cx - w / 2 + k * w / 4, FY - 0.95, z0 + h)], 0.18, mat="metal", segs=4)
        for side, ang in ((-1, open_l), (1, open_r)):
            with p.at((cx + side * (w / 2), FY - 1.1, z0), rot=(0, 0, R(-side * ang))):
                p.box((w / 2, 0.5, h), (-side * w / 4, 0, 0), mat="paint_blue", bevel=0.1)
                for z in (1.2, h - 2.0):
                    p.box((w / 2 - 0.5, 0.3, 0.8), (-side * w / 4, -0.35, z), mat="wood")
    window(-20, 165, 150)
    window(13.5, 170, 12)

    # veranda: posts, beam, low wall, bench
    PY = -17.3
    for x in (-27.5, -14.5, -1.5, 27.5):
        lx = rng.uniform(-0.5, 0.5)
        p.cyl(1.2, 1.0, (x, PY, 1.4), mat="concrete", segs=8, bevel=0.2)
        p.tube([(x, PY, 1.5), (x + lx, PY, 8), (x, PY, 15.6)], [0.95, 0.8, 0.85], mat="wood", segs=7)
    p.box((57.5, 1.3, 1.4), (0, PY, 15.2), rot=(0, R(0.6), 0), mat="wood", bevel=0.2)
    for x in (-27.5, 27.5):
        p.box((1.2, 11.5, 1.3), (x, -11.8, 16.3), rot=(R(17), 0, 0), mat="wood")
    # low parapet wall on the right bays
    p.box((28, 1.6, 5.2), (13, PY + 0.1, 1.4), mat="wall", bevel=0.3, jitter=0.12)
    p.box((29, 2.2, 0.7), (13, PY + 0.1, 6.6), mat="concrete", bevel=0.2)
    p.box((1.6, 9.8, 5.2), (27, -12.2, 1.4), mat="wall", bevel=0.3)
    # flower pots on parapet
    for (x, s) in ((5.0, 1.0), (10.5, 0.8), (21.5, 1.1)):
        p.cyl(0.9 * s, 1.5 * s, (x, PY, 6.95), mat="roof_tin", r2=1.25 * s, segs=7)
        for i in range(5):
            a = i * 1.257 + x
            p.cone(0.55 * s, 2.6 * s, (x + 0.4 * math.cos(a) * s, PY + 0.4 * math.sin(a) * s, 8.2 * 1.0 + 0.2), rot=(R(28) * math.sin(a), -R(28) * math.cos(a), 0), mat="fabric_yellow" if i == 0 else "paint_blue" if False else "wood", segs=4)
    # bench on the veranda
    with p.at((15.5, -9.3, 1.5), rot=(0, 0, R(3))):
        p.box((12, 3.0, 0.8), (0, 0, 4.0), mat="wood", bevel=0.25)
        for x in (-4.8, 4.8):
            p.box((0.9, 2.6, 4.1), (x, 0, 0), mat="wood", taper=(1, 0.8))
        p.box((12, 0.7, 3.2), (0, 1.5, 6.0), rot=(R(-10), 0, 0), mat="wood", bevel=0.2)

    # water barrel + gutter pipe at left corner
    bx, by = -24.0, -11.0
    p.cyl(3.0, 7.6, (bx, by, 1.5), mat="paint_blue", segs=12, bevel=0.35)
    for z in (3.6, 6.9):
        pts = [(bx + 3.05 * math.cos(a), by + 3.05 * math.sin(a), z) for a in [i * math.pi / 6 for i in range(13)]]
        p.tube(pts, 0.28, mat="paint_blue", segs=4, caps=False)
    p.cyl(2.6, 0.2, (bx, by, 8.95), mat="metal", segs=12)
    p.cyl(1.6, 1.4, (bx + 4.4, by - 1.8, 1.5), mat="fabric_yellow", r2=2.0, segs=9)   # bucket
    p.tube([(-30.2, -19.6, 15.6), (-29.0, -19.6, 15.0), (-25.0, -12.5, 13.5), (-24.2, -11.2, 9.2)], 0.45, mat="metal", segs=6)
    # gutter along veranda eave
    p.tube([(-30.6, -19.9, 15.7), (30.6, -19.9, 16.1)], 0.6, mat="metal", segs=5)

    # roof: main gable (ridge along X) + shallower veranda roof, corrugated sheets
    ridge_y, ridge_z = 6.0, 31.6
    for side in (-1, 1):
        run, rise = 15.0, 10.6
        ln = math.hypot(run, rise) + 0.6
        ang = math.atan2(rise, run) * (1 if side < 0 else -1)
        cy = ridge_y + side * run / 2
        cz = ridge_z - rise / 2 + 0.2
        for k in range(4):
            x = -23.4 + k * 15.6
            p.sheet(16.4, ln + rng.uniform(-0.5, 0.7), loc=(x + rng.uniform(-0.2, 0.2), cy, cz + (0.3 if k % 2 else 0)), rot=(ang, 0, R(rng.uniform(-0.8, 0.8))), ridges=7, amp=0.4, thick=0.35)
    # ridge cap
    p.prism([(-1.9, -1.1), (0, 0.5), (1.9, -1.1), (1.9, -1.5), (0, 0.1), (-1.9, -1.5)][:3] + [(0, -0.5)] if False else [(-2.0, -1.2), (2.0, -1.2), (0, 0.55)], 63.5, loc=(0, ridge_y, ridge_z + 0.75), rot=(0, 0, R(90)), mat="roof_tin")
    # purlin ends at gables
    for y in (-7.5, -1, ridge_y, 13, 19.5):
        z = ridge_z - abs(y - ridge_y) * 10.6 / 15.0 - 1.0
        p.box((62.5, 1.0, 1.1), (0, y, z), mat="wood", c=True)
    # veranda roof
    v_ang = R(17)
    vl = 13.6
    for k in range(4):
        x = -23.4 + k * 15.6
        p.sheet(16.4, vl + rng.uniform(-0.4, 0.6), loc=(x, -13.4, 18.0 + (0.3 if k % 2 == 0 else 0)), rot=(v_ang, 0, R(rng.uniform(-0.8, 0.8))), ridges=7, amp=0.4, thick=0.35)
    # patch + stones on roof
    p.sheet(9, 8, loc=(14, -1.5, 26.9), rot=(math.atan2(10.6, 15.0), 0, R(10)), ridges=4, amp=0.4, thick=0.2)
    p.ball(1.3, (-12, -14, 18.6), mat="concrete", scale=(1.2, 1, 0.6))
    p.ball(1.1, (22, -11, 19.5), mat="concrete", scale=(1, 1.2, 0.6))

    # satellite dish on a pole at the right gable
    p.tube([(28.2, 12, 14), (28.6, 12, 26), (29.2, 12, 32.5)], 0.4, mat="metal", segs=5)
    with p.at((29.2, 11.6, 33.0), rot=(R(55), 0, R(-35))):
        p.cyl(0.8, 1.3, (0, 0, 0), mat="metal", r2=4.2, segs=12)
        p.cyl(4.2, 0.25, (0, 0, 1.3), mat="metal", segs=12)
        p.tube([(0, -3.6, 1.3), (0, -1.5, 4.4), (0, 0, 5.0)], 0.18, mat="dark", segs=4)
        p.box((0.8, 0.8, 1.2), (0, 0, 4.6), mat="dark")
    # power cable drooping from gable to the edge
    p.tube([(-27.2, 6, 28.5), (-31, 4, 26.6), (-35, 2, 26.2)], 0.16, mat="dark", segs=4)
    # clothes line on the left side
    p.tube([(-27.2, 14, 14), (-33.5, 14, 13.2)], 0.12, mat="dark", segs=4)
    p.tube([(-33.5, 14, 0), (-33.7, 14, 14.0)], [0.55, 0.45], mat="wood", segs=6)
    p.box((2.6, 0.25, 4.2), (-29.2, 14, 9.5), rot=(0, R(4), 0), mat="fabric_yellow")
    p.box((2.0, 0.25, 3.0), (-31.8, 14, 10.4), rot=(0, R(-5), 0), mat="paint_blue")
    return p.finish(offset_x)
