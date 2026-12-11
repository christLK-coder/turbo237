import math
from t237lib import *


def build(offset_x=0.0):
    p = Prop("benskin", seed=5)
    WR = 2.05   # tyre centre-line radius
    TR = 0.8    # tyre tube radius
    AX = WR + TR
    RX, FX = -4.6, 4.8

    def wheel(x):
        with p.at((x, 0, AX), rot=(R(90), 0, 0)):
            pts = [(WR * math.cos(a), WR * math.sin(a), 0) for a in [i * math.pi / 7 for i in range(15)]]
            p.tube(pts, TR, mat="dark", segs=6, caps=False)
            p.cyl(WR - 0.45, 0.35, (0, 0, 0), mat="chrome", segs=14, c=True)
            p.cyl(0.75, 1.5, (0, 0, 0), mat="metal", segs=8, c=True)

    with p.at((0, 0.55, 0.02), rot=(R(9), 0, 0)):
        wheel(RX); wheel(FX)
        # frame
        p.tube([(RX, 0, AX), (-1.6, 0, 2.6), (1.6, 0, 2.5), (3.1, 0, 6.4)], 0.42, mat="dark", segs=6)
        p.tube([(RX, 0, AX), (-3.4, 0, 5.2), (-0.5, 0, 5.3), (3.1, 0, 6.4)], 0.42, mat="dark", segs=6)
        p.tube([(-1.6, 0, 2.6), (-1.2, 0, 5.2)], 0.38, mat="dark", segs=6)
        # engine block + cylinder with fins
        p.box((2.9, 2.3, 1.9), (0.1, 0, 2.0), mat="metal", bevel=0.4)
        with p.at((0.8, 0, 3.6), rot=(0, R(22), 0)):
            for k in range(4):
                p.box((1.9, 2.1, 0.28), (0, 0, k * 0.42), mat="metal")
            p.box((1.4, 1.6, 1.8), (0, 0, 0), mat="dark")
        p.cyl(0.95, 0.5, (-0.6, -1.25, 2.9), rot=(R(90), 0, 0), mat="chrome", segs=9, c=True)
        # tank, seat, side panel
        p.ball(1.0, (1.25, 0, 6.2), mat="paint_red", scale=(2.5, 1.45, 1.3), sub=2)
        p.cyl(0.4, 0.3, (1.6, 0, 7.35), mat="chrome", segs=7)
        p.box((6.4, 2.2, 1.15), (-2.9, 0, 5.55), rot=(0, R(-3), 0), mat="dark", bevel=0.4, taper=(0.97, 0.8))
        p.box((2.6, 2.5, 1.7), (-1.6, 0, 3.9), mat="paint_red", bevel=0.4, taper=(1.15, 1))
        # rear rack + fender + tail light + plate
        p.tube([(-5.2, 0.9, 6.2), (-7.4, 0.9, 6.5), (-7.4, -0.9, 6.5), (-5.2, -0.9, 6.2)], 0.2, mat="metal", segs=4)
        fa = [math.radians(a) for a in (20, 55, 90, 125, 160)]
        p.tube([(RX - (AX + 0.25) * math.cos(a), 0, AX + (AX + 0.25) * math.sin(a)) for a in fa], [0.9, 1.0, 1.0, 1.0, 0.9], mat="paint_red", segs=6, flat=0.28)
        p.box((0.5, 1.3, 0.8), (-7.6, 0, 4.9), mat="paint_red", bevel=0.15)
        p.box((0.2, 2.2, 1.5), (-7.75, 0, 3.2), rot=(0, R(-12), 0), mat="paint_yellow")
        # shocks
        for sy in (-1.15, 1.15):
            p.tube([(RX + 0.2, sy, AX + 0.2), (-3.6, sy, 5.3)], 0.3, mat="chrome", segs=5)
        # front fork, fender, handlebar, headlight, mirrors
        for sy in (-0.95, 0.95):
            p.tube([(FX, sy, AX), (3.0, sy, 7.3)], 0.34, mat="chrome", segs=5)
        fa = [math.radians(a) for a in (35, 70, 105, 140)]
        p.tube([(FX - (AX + 0.25) * math.cos(a), 0, AX + (AX + 0.25) * math.sin(a)) for a in fa], [0.9, 1.0, 1.0, 0.9], mat="paint_red", segs=6, flat=0.28)
        p.tube([(2.7, -2.6, 8.2), (2.9, -1.2, 8.0), (3.0, 0, 7.6), (2.9, 1.2, 8.0), (2.7, 2.6, 8.2)], 0.24, mat="chrome", segs=5)
        for sy in (-1, 1):
            p.tube([(2.7, sy * 1.9, 8.2), (2.65, sy * 3.0, 8.25)], 0.38, mat="dark", segs=6)
            p.tube([(2.8, sy * 1.6, 8.1), (2.4, sy * 2.2, 9.6)], 0.12, mat="dark", segs=4)
            p.cyl(0.6, 0.2, (2.4, sy * 2.2, 9.9), rot=(0, R(80), 0), mat="chrome", segs=7, c=True)
        p.cyl(1.0, 1.3, (3.9, 0, 7.0), rot=(0, R(90), 0), mat="dark", r2=1.15, segs=9, c=True)
        p.cyl(0.95, 0.25, (4.6, 0, 7.0), rot=(0, R(90), 0), mat="paint_yellow", segs=9, c=True)
        p.box((0.9, 1.6, 0.9), (3.2, 0, 7.5), mat="dark", bevel=0.2)
        # exhaust
        p.tube([(0.8, -1.1, 2.4), (-1.0, -1.45, 1.9), (-3.4, -1.55, 2.2)], 0.32, mat="chrome", segs=6)
        p.tube([(-3.2, -1.55, 2.2), (-7.0, -1.6, 3.0)], [0.6, 0.7], mat="chrome", segs=7)
        # footpegs + side stand
        p.tube([(-0.8, -1.9, 2.0), (-0.8, 1.9, 2.0)], 0.2, mat="dark", segs=4)
        p.tube([(-0.4, -1.0, 1.9), (0.2, -2.3, 0.42)], 0.22, mat="metal", segs=4)
        # helmet resting on the seat
        p.ball(1.25, (-3.9, 0.1, 7.55), mat="paint_yellow", scale=(1.1, 1, 0.95), sub=2)
        p.box((0.5, 1.5, 0.6), (-2.75, 0.1, 7.2), mat="dark", bevel=0.1)
    return p.finish(offset_x)
