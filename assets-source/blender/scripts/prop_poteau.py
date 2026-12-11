import math
from t237lib import *


def build(offset_x=0.0):
    """Wooden utility pole, leaning, crossarm + insulators, transformer, sagging cable stubs, pasted posters."""
    p = Prop("poteau", seed=77)
    top = Vector((1.3, 0.4, 33.0))
    p.tube([(0, 0, 0), (0.5, 0.15, 16.0), top], [1.25, 1.05, 0.8], mat="wood_dark", segs=6)
    d = top.normalized()
    # crossarm (across the road axis) + brace
    A = Vector((1.15, 0.35, 29.6))
    with p.at(A, rot=(R(-4), R(2), 0)):
        p.box((0.9, 10.5, 0.9), (0, 0.4, 0), mat="wood", c=True)
        p.box((0.45, 4.6, 0.45), (0.55, -1.9, -1.7), rot=(R(-38), 0, 0), mat="wood", c=True)
        ins = [(-4.4, 0.45), (-1.9, 0.45), (2.6, 0.45), (5.0, 0.45)]
        for (y, z) in ins:
            p.box((0.8, 0.8, 1.2), (0, y, z), mat="glass", taper=(0.55, 0.55))
    # transformer can on a bracket
    with p.at((1.0, 1.9, 21.0), rot=(R(-2), R(2), 0)):
        p.cyl(1.7, 4.2, mat="metal", segs=7)
        p.box((1.3, 1.3, 0.8), (0, 0, 4.2), mat="glass", taper=(0.5, 0.5))
    # sagging cable stubs: they end in the air ~6 units from the pole
    cab = [(-4.4, -1, 5.8, 1.5), (-1.9, -1, 6.3, 2.1), (5.0, -1, 6.0, 1.8),
           (-4.4, 1, 6.2, 1.9), (2.6, 1, 5.7, 1.4), (5.0, 1, 6.3, 2.3)]
    for (y, sx, L, sag) in cab:
        s = A + Vector((0, y + 0.4, 1.5))
        p.tube([s, s + Vector((sx * L * 0.5, 0.15, -sag * 0.75)), s + Vector((sx * L, 0.3, -sag))], 0.2, mat="dark", segs=3)
    # service drop to the transformer + a hanging coil
    p.tube([A + Vector((0, 3.0, 1.2)), (2.6, 2.6, 27.5), (1.3, 2.2, 25.6)], 0.14, mat="dark", segs=3)
    with p.at((1.0, -0.2, 26.3), rot=(R(90), 0, R(80))):
        pts = [(1.3 * math.cos(a), 1.3 * math.sin(a), 0) for a in [i * math.pi / 3 for i in range(7)]]
        p.tube(pts, 0.17, mat="dark", segs=3, caps=False)
    # pasted posters at the base (wrap the front)
    p.box((2.5, 0.25, 3.2), (0.18, -1.12, 5.2), rot=(R(1), R(-3), R(6)), mat="fabric_yellow")
    p.box((2.1, 0.25, 2.6), (0.3, -1.05, 8.8), rot=(R(1), R(5), R(-10)), mat="wall")
    p.box((0.25, 2.0, 2.6), (1.35, 0.1, 6.6), rot=(R(4), R(2), 0), mat="wall")
    return p.finish(offset_x)
