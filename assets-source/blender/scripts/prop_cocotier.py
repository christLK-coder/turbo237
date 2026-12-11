import math
from t237lib import *


def build(offset_x=0.0):
    """Coconut palm: thin, tall, strongly leaning S-curve trunk, few long arching fronds, green coconuts."""
    p = Prop("cocotier", seed=17)
    rng = p.rng
    H = 54.5

    def path(t):
        return Vector((15.5 * math.sin(math.pi * t * 0.84) ** 1.25, -3.0 * math.sin(math.pi * t) * (1 - t * 0.4), H * t))

    # ---------- swollen base with root stubs ----------
    p.tube([(0, 0, 0), (0, 0, 2.3), path(0.07), path(0.11)], [4.2, 3.7, 2.8, 2.3], mat="trunk_dark", segs=8)
    for i in range(5):
        a = i * 1.257 + 0.2
        p.tube([(4.6 * math.cos(a), 4.6 * math.sin(a), 0.7), (2.6 * math.cos(a), 2.6 * math.sin(a), 1.5)], [0.6, 0.9], mat="trunk_dark", segs=4)
    # ---------- slender ringed trunk ----------
    N = 12
    ts = [0.05 + 0.95 * k / N for k in range(N + 1)]
    rad = [2.35 - 0.95 * (k / N) for k in range(N + 1)]
    rad[-1] = 1.9
    p.tube([path(t) for t in ts], rad, mat="trunk", segs=7)
    for k in range(1, N, 1):
        if k % 3 == 0:
            continue
        a = path(ts[k] - 0.008); b = path(ts[k] + 0.008)
        p.tube([a, b], rad[k] * 1.13, mat="trunk_dark", segs=7)

    top = path(1.0)
    tdir = (path(1.0) - path(0.96)).normalized()
    c = top + tdir * 1.5
    p.ball(2.6, top + tdir * 0.6, mat="trunk_dark", scale=(1, 1, 1.2), sub=1)
    # ---------- coconuts ----------
    for i in range(6):
        a = i * 1.047 + 0.3
        p.ball(1.55, top + Vector((2.5 * math.cos(a), 2.5 * math.sin(a), -1.4 - (i % 2) * 1.5)), mat="fruit_green" if i % 3 else "fruit_yellow",
               scale=(1, 1, 1.2), sub=1, rot=(0, 0, a))

    # ---------- few, long, arching fronds ----------
    fr = lambda t: math.sin(math.pi * min(1.0, 0.07 + t * 0.93) ** 0.8) ** 0.6
    specs = [  # yaw deg, e0 deg, bend deg, L
        (10, 34, 118, 25), (52, 52, 132, 24), (98, 30, 110, 24), (146, 56, 128, 23), (190, 28, 120, 25),
        (236, 50, 134, 24), (282, 36, 112, 24), (326, 58, 126, 23),
    ]
    for k, (yaw, e0, bend, L) in enumerate(specs):
        a = R(yaw + rng.uniform(-8, 8))
        o = c + Vector((math.cos(a), math.sin(a), 0)) * 1.2
        blade(p, o, a, R(e0), R(bend), L, 4.3, "leaf" if k % 2 == 0 else "leaf_dark", n=13, prof=fr, cup=0.75, rib=0.4, pw=1.35,
              zig=0.38, roll=R(rng.uniform(-10, 10)))
    # young upright fronds + one dead frond hanging along the trunk
    blade(p, c, R(70), R(82), R(38), 17, 2.6, "leaf_light", n=7, prof=fr, cup=0.7, rib=0.35, zig=0.35)
    blade(p, c, R(220), R(74), R(55), 15, 2.4, "leaf_light", n=7, prof=fr, cup=0.7, rib=0.35, zig=0.35)
    blade(p, top - tdir * 1.5 + Vector((-1.2, 0.8, 0)), R(160), R(-35), R(50), 15, 2.4, "trunk", n=7, prof=fr, cup=0.9, rib=0.3, pw=0.8, zig=0.35)
    return p.finish(offset_x)
