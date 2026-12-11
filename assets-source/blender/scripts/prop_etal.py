import math
from t237lib import *


def heap(p, c, r, mat, base=6, spread=None, scale=(1, 1, 1), layers=3):
    x, y, z = c
    sp = spread or r * 1.9
    rng = p.rng
    def b(dx, dy, dz):
        p.ball(r * rng.uniform(0.9, 1.1), (x + dx + rng.uniform(-.1, .1) * r, y + dy + rng.uniform(-.1, .1) * r, z + dz), mat=mat, scale=scale,
               rot=(rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3)))
    b(0, 0, r * 0.8)
    for i in range(base):
        a = 2 * math.pi * i / base
        b(sp * math.cos(a), sp * math.sin(a), r * 0.75)
    if layers > 1:
        for i in range(3):
            a = 2 * math.pi * i / 3 + 0.5
            b(sp * 0.55 * math.cos(a), sp * 0.55 * math.sin(a), r * 2.2)
    if layers > 2:
        b(0, 0, r * 3.5)


def hand(p, c, rz, mat, n=5, ln=3.4, r=0.5, tilt=0.0):
    with p.at(c, rot=(tilt, 0, rz)):
        for i in range(n):
            a = (i - (n - 1) / 2) * 0.33
            ca, sa = math.cos(a), math.sin(a)
            pts = [(0, 0, 0.3), (sa * ln * 0.35, -ca * ln * 0.35, 0.1 + r), (sa * ln * 0.7, -ca * ln * 0.7, r * 1.4), (sa * ln, -ca * ln, r * 2.4)]
            p.tube(pts, [r * 0.55, r, r, r * 0.4], mat=mat, segs=5)


def pineapple(p, c, s=1.0, rz=0.0, lean=0.0):
    with p.at(c, rot=(lean, 0, rz), scale=s):
        p.ball(1.35, (0, 0, 1.7), mat="fruit_orange", scale=(1, 1, 1.35))
        for i in range(6):
            a = i * math.pi / 3
            p.cone(0.5, 2.3, (0.25 * math.cos(a), 0.25 * math.sin(a), 3.1), rot=(R(32) * math.sin(a), -R(32) * math.cos(a), 0), mat="fruit_green", segs=4)
        p.cone(0.5, 2.6, (0, 0, 3.2), mat="fruit_green", segs=4)


def basin(p, c, r=3.0, h=1.6, mat="plastic_blue"):
    x, y, z = c
    p.cyl(r * 0.72, h, (x, y, z), mat=mat, r2=r, segs=12)
    pts = [(x + r * math.cos(a), y + r * math.sin(a), z + h) for a in [i * math.pi / 6 for i in range(13)]]
    p.tube(pts, 0.28, mat=mat, segs=5, caps=False)


def build(offset_x=0.0):
    p = Prop("etal", seed=11)
    rng = p.rng
    # posts (crooked)
    posts = [(-12.5, -6.5, 15.3), (9.0, -6.3, 14.8), (-12.2, 6.8, 19.0), (9.3, 6.5, 18.6)]
    for (x, y, h) in posts:
        lx = rng.uniform(-0.6, 0.6); ly = rng.uniform(-0.4, 0.4)
        p.tube([(x + lx, y + ly, 0), (x + lx * 0.2 + 0.3, y, h * 0.5), (x, y, h)], [0.75, 0.62, 0.55], mat="wood", segs=7)
    # top frame
    p.tube([(-13.2, -6.5, 15.1), (9.8, -6.3, 14.6)], 0.42, mat="wood", segs=6)
    p.tube([(-13.0, 6.8, 18.8), (10.0, 6.5, 18.4)], 0.42, mat="wood", segs=6)
    p.tube([(-12.4, -7.5, 14.9), (-12.1, 7.8, 19.2)], 0.38, mat="wood", segs=6)
    p.tube([(9.1, -7.3, 14.4), (9.4, 7.5, 18.8)], 0.38, mat="wood", segs=6)
    # canopy: sagging patched cloth
    nx, ny = 6, 4
    X0, X1, Y0, Y1 = -14.5, 11.0, -8.8, 8.2
    def cz(u, v):
        return 15.2 + v * 4.2 - 1.1 * math.sin(math.pi * u) * math.sin(math.pi * v) - 0.25 * u
    verts = []; faces = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u = i / nx; v = j / ny
            edge = (i in (0, nx)) or (j in (0, ny))
            verts.append((X0 + (X1 - X0) * u + (rng.uniform(-.5, .5) if edge else 0), Y0 + (Y1 - Y0) * v + (rng.uniform(-.5, .5) if edge else 0),
                          cz(u, v) + (-0.7 if (j == 0 and i % 2 == 1) else 0)))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    p.mesh(verts, faces, "fabric_red", solid=0.45)
    sl = math.atan2(4.2, Y1 - Y0)
    for (u, v, w, d, m, rz) in ((0.25, 0.35, 5.5, 4.2, "fabric_yellow", 12), (0.72, 0.68, 4.5, 5.0, "plastic_blue", -8), (0.8, 0.2, 3.4, 3.0, "fabric_yellow", 25)):
        p.box((w, d, 0.3), (X0 + (X1 - X0) * u, Y0 + (Y1 - Y0) * v, cz(u, v) + 0.12), rot=(sl, 0, R(rz)), mat=m, c=True, jitter=0.25)

    # table
    TZ = 6.6
    for k, y in enumerate((-4.6, -2.3, 0.0, 2.3)):
        p.box((19.5 + rng.uniform(-0.8, 0.8), 2.15, 0.8), (-2.0 + rng.uniform(-0.4, 0.4), y, TZ - 0.8), rot=(0, 0, R(rng.uniform(-1.2, 1.2))), mat="wood", bevel=0.2)
    for (x, y) in ((-10.5, -4.3), (6.5, -4.2), (-10.3, 2.2), (6.6, 2.4)):
        p.tube([(x + rng.uniform(-.5, .5), y, 0), (x, y, TZ - 0.8)], [0.7, 0.6], mat="wood", segs=6)
    p.box((17.5, 0.7, 1.1), (-2, -4.4, 3.0), rot=(0, R(4), 0), mat="wood")
    p.box((0.7, 7.0, 1.0), (-10.4, -1.0, 2.4), mat="wood")
    p.box((0.7, 7.0, 1.0), (6.55, -1.0, 2.4), mat="wood")

    # produce on the table
    basin(p, (-8.2, -1.6, TZ), r=2.9, h=1.3)
    heap(p, (-8.2, -1.6, TZ + 0.9), 0.82, "fruit_red", base=6, spread=1.5)
    heap(p, (-2.2, -2.6, TZ), 0.95, "fruit_orange", base=5, spread=1.75, scale=(0.85, 1.2, 0.85), layers=2)
    hand(p, (2.2, 0.2, TZ), R(15), "fruit_yellow", n=5)
    hand(p, (4.6, -0.8, TZ), R(-20), "fruit_green", n=5)
    hand(p, (3.4, -1.8, TZ + 0.9), R(4), "fruit_yellow", n=4, tilt=R(8))
    pineapple(p, (-4.6, 1.6, TZ), 1.0, 0.3, R(4))
    pineapple(p, (-1.6, 1.9, TZ), 0.9, 1.2, R(-6))
    pineapple(p, (-7.4, 2.2, TZ + 0.0), 0.85, 2.0, R(8))
    heap(p, (6.0, 1.6, TZ), 0.7, "fruit_green", base=5, spread=1.3, layers=2)

    # parasol beside, over basins on the ground
    px, py = 13.2, -3.0
    p.cyl(2.0, 1.3, (px, py + 4.0, 0), mat="wood", segs=8, bevel=0.3)
    p.tube([(px, py + 4.0, 0), (px - 0.5, py + 3.2, 9), (px - 1.6, py + 1.6, 16.8)], 0.42, mat="wood", segs=6)
    with p.at((px - 1.7, py + 1.4, 14.4), rot=(R(10), R(-9), 0)):
        p.dome(8.4, 3.4, mat="fabric_yellow", mat2="fabric_red", segs=8, rings=2, thick=0.4)
        p.ball(0.6, (0, 0, 3.6), mat="wood")
    basin(p, (13.0, -5.5, 0), r=3.6, h=2.0)
    heap(p, (13.0, -5.5, 1.5), 0.9, "fruit_yellow", base=6, spread=1.8, scale=(0.85, 1.2, 0.85))
    basin(p, (17.6, 0.2, 0), r=3.2, h=1.8)
    heap(p, (17.6, 0.2, 1.3), 0.8, "fruit_red", base=6, spread=1.55)
    # big plantain bunch leaning on the front-left post
    with p.at((-14.6, -8.8, 1.7), rot=(R(-14), R(10), 0)):
        p.tube([(0, 0, 0), (0, 0, 8.2), (0.4, 0, 9.6)], [0.55, 0.5, 0.4], mat="fruit_green", segs=5)
        for t in range(4):
            for i in range(5):
                a = i * 2 * math.pi / 5 + t * 0.6
                c, s_ = math.cos(a), math.sin(a)
                z = 1.2 + t * 1.75
                p.tube([(c * 0.4, s_ * 0.4, z + 1.0), (c * 1.5, s_ * 1.5, z + 0.3), (c * 1.9, s_ * 1.9, z - 1.0), (c * 1.6, s_ * 1.6, z - 2.2)], [0.4, 0.6, 0.6, 0.3], mat="fruit_green", segs=5)
    # bench
    with p.at((-2.5, 6.2, 0), rot=(0, 0, R(-4))):
        p.box((11, 3.0, 0.8), (0, 0, 4.0), mat="wood", bevel=0.25)
        for x in (-4.2, 4.2):
            p.box((0.9, 2.6, 4.1), (x, 0, 0), rot=(0, R(-4 if x < 0 else 5), 0), mat="wood", taper=(1, 0.8))
        p.box((8.4, 0.6, 0.9), (0, 0, 1.6), mat="wood")
    return p.finish(offset_x)
