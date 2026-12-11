import math
from t237lib import *


def frond(p, origin, yaw, e0, bend, L, W, mat, n=11):
    d = Vector((math.cos(yaw), math.sin(yaw), 0)); Z = Vector((0, 0, 1)); side = Z.cross(d)
    pos = Vector(origin)
    verts = []; faces = []
    ds = L / (n - 1)
    for i in range(n):
        t = i / (n - 1)
        e = e0 - bend * t ** 1.25
        tang = d * math.cos(e) + Z * math.sin(e)
        nrm = -d * math.sin(e) + Z * math.cos(e)
        w = W * (math.sin(math.pi * min(1, 0.08 + t * 0.92) ** 0.75) ** 0.7)
        if i % 2 == 1:
            w *= 0.66
        if i == n - 1:
            w = 0.25
        if i == 0:
            w = 0.6
        sp = pos + nrm * (0.45 * w * 0.5)
        verts += [sp, pos + side * w - nrm * 0.42 * w + tang * (0.9 if i % 2 == 0 else 0), pos - side * w - nrm * 0.42 * w + tang * (0.9 if i % 2 == 0 else 0), pos - nrm * (0.35 + 0.1 * w)]
        pos = pos + tang * ds
    for i in range(n - 1):
        a = i * 4; b = a + 4
        faces += [(a, b, b + 1, a + 1), (a, a + 2, b + 2, b), (a + 3, a + 1, b + 1, b + 3), (a + 3, b + 3, b + 2, a + 2)]
    faces += [(0, 1, 3), (0, 3, 2)]
    e = (n - 1) * 4
    faces += [(e, e + 3, e + 1), (e, e + 2, e + 3)]
    p.mesh(verts, faces, mat)


def build(offset_x=0.0):
    p = Prop("palmier", seed=9)
    rng = p.rng
    H = 50.0
    def path(t):
        return Vector((10.5 * t ** 1.9 - 1.5 * math.sin(math.pi * t), 2.2 * math.sin(math.pi * t * 0.9), H * t))
    # flared root base
    p.tube([(0, 0, 0.0), (0, 0, 1.2), path(0.05)], [5.6, 4.6, 3.6], mat="trunk_dark", segs=9)
    for i in range(5):
        a = i * 1.257 + 0.3
        p.tube([(5.4 * math.cos(a), 5.4 * math.sin(a), 0.75), (3.6 * math.cos(a), 3.6 * math.sin(a), 1.2), (2.2 * math.cos(a), 2.2 * math.sin(a), 3.4)], [0.7, 1.0, 0.7], mat="trunk_dark", segs=5)
    # trunk: stacked cups
    N = 15
    for k in range(N):
        t0 = 0.03 + (k / N) * 0.97; t1 = 0.03 + ((k + 1) / N) * 0.97 + 0.012
        r = 3.5 - 1.5 * (k / N) + (0.5 if k == N - 1 else 0)
        a = path(t0); b = path(min(t1, 1.0))
        m = "trunk" if k % 2 == 0 else "trunk_dark"
        p.tube([a, a.lerp(b, 0.12), b], [r * 0.86, r * 1.16, r * 0.9], mat="trunk", segs=9)
        # dark ring lip
        p.tube([a.lerp(b, 0.02), a.lerp(b, 0.16)], [r * 1.2, r * 1.2], mat="trunk_dark", segs=9)
    top = path(1.0)
    tdir = (path(1.0) - path(0.95)).normalized()
    # crown heart
    p.ball(3.6, top + tdir * 1.0, mat="trunk_dark", scale=(1, 1, 1.15), sub=2)
    # nut clusters
    for i in range(6):
        a = i * 1.047 + 0.4
        p.ball(1.7, top + Vector((3.3 * math.cos(a), 3.3 * math.sin(a), -1.6 - (i % 2) * 1.2)), mat="fruit_orange", scale=(1, 1, 1.15))
    c = top + tdir * 2.2
    # fronds: lower drooping ring, middle ring, upper tuft
    rings = [(9, R(8), R(78), 27, 5.6), (8, R(34), R(88), 26, 5.4), (5, R(64), R(95), 21, 4.6)]
    for ri, (cnt, e0, bend, L, W) in enumerate(rings):
        for i in range(cnt):
            yaw = 2 * math.pi * (i + 0.5 * ri) / cnt + rng.uniform(-0.18, 0.18)
            frond(p, c + Vector((math.cos(yaw), math.sin(yaw), 0)) * 1.6 + Vector((0, 0, ri * 0.8)), yaw, e0 + rng.uniform(-0.12, 0.12), bend + rng.uniform(-0.15, 0.15),
                  L * rng.uniform(0.88, 1.1), W * rng.uniform(0.9, 1.08), "leaf" if (i + ri) % 2 == 0 else "leaf_dark")
    p.cone(1.0, 9, c + Vector((0, 0, 1.5)), rot=(R(6), R(8), 0), mat="leaf", segs=5)
    return p.finish(offset_x)
