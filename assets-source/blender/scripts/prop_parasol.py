import math
from t237lib import *


def build(offset_x=0.0):
    """Street vendor: big tilted parasol (tintable 'cloth' + fixed dark panels), goods table, plastic stool."""
    p = Prop("parasol", seed=29)
    # ---------- parasol ----------
    p.cyl(2.3, 1.6, (1.5, 2.6, 0), mat="cloth_dark", r2=1.9, segs=7)
    base = Vector((1.5, 2.6, 1.4)); tip = Vector((0.6, 1.2, 13.4))
    p.tube([base, tip], 0.32, mat="metal", segs=5)
    ax = (tip - base).normalized()
    rx = math.atan2(-ax.y, ax.z); ry = math.atan2(ax.x, ax.z)
    with p.at(tip - ax * 1.6, rot=(rx - R(5), ry, R(11))):
        p.dome(10.0, 3.6, (0, 0, 0), mat="cloth", mat2="cloth_dark", segs=8, rings=2, thick=0.35)
        p.cone(0.5, 1.4, (0, 0, 3.5), mat="cloth_dark", segs=4)
    # ---------- goods table ----------
    with p.at((-1.6, -2.6, 0), rot=(0, 0, R(-7))):
        p.box((10.5, 5.6, 0.6), (0, 0, 5.0), mat="wood", bevel=0.18)
        for sx in (-1, 1):
            p.box((0.7, 4.8, 5.0), (sx * 4.2, 0, 0), rot=(0, R(sx * 5), 0), mat="wood_dark", taper=(1, 0.8))
        # yellow cloth runner hanging over the front
        p.box((5.0, 0.2, 2.6), (-1.6, -2.9, 2.9), mat="fabric_yellow")
        # basin of oranges
        p.cyl(1.5, 1.1, (-2.9, 0.1, 5.6), mat="plastic_blue", r2=2.0, segs=7)
        for (dx, dy, dz) in ((0.1, 0.1, 1.0), (0.95, 0.4, 0.35), (-0.9, 0.5, 0.35), (0.1, -1.0, 0.35)):
            p.ball(0.78, (-2.9 + dx, 0.1 + dy, 6.55 + dz), mat="fruit_orange", sub=1)
        # bottles (palm oil / juice)
        for k, (x, y) in enumerate(((1.0, 1.3), (2.2, 1.6), (0.3, -0.4))):
            p.cyl(0.55, 1.9, (x, y, 5.6), mat="fabric_yellow" if k != 1 else "fruit_orange", segs=5)
            p.cone(0.55, 1.3, (x, y, 7.5), mat="cloth_dark", segs=5)
        # stacked boxes + tray
        p.box((2.2, 1.6, 1.2), (3.6, -0.4, 5.6), rot=(0, 0, R(8)), mat="plastic_blue")
        p.box((1.9, 1.4, 1.0), (3.7, -0.3, 6.8), rot=(0, 0, R(-10)), mat="fabric_yellow")
        p.box((3.0, 1.8, 0.35), (1.0, -1.7, 5.6), rot=(0, 0, R(5)), mat="wood_dark")
        for k in range(2):
            p.box((0.75, 1.3, 0.6), (0.1 + k * 0.9, -1.7, 5.9), rot=(0, 0, R(5)), mat="fruit_orange", taper=(0.7, 0.8))
    # ---------- plastic stool ----------
    with p.at((6.4, 0.6, 0), rot=(0, 0, R(18))):
        p.box((3.2, 3.2, 0.7), (0, 0, 3.4), mat="plastic_blue", bevel=0.2)
        for sx in (-1, 1):
            for sy in (-1, 1):
                p.box((0.6, 0.6, 3.5), (sx * 1.45, sy * 1.45, 0), mat="plastic_blue", shear=(-sx * 0.35, -sy * 0.35))
    return p.finish(offset_x)
