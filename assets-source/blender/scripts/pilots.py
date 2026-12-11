"""TURBO 237 - the 8 pilot busts (fictional characters).

Each pilot = collection 'pilot_<id>' with two objects '<id>_head' and '<id>_torso' (exported as 'head' / 'torso').
Both origins are the NECK BASE; the face looks +X. Every head shares the skull / neck of t237lib (SKULL_C, SKULL_R,
NECK_R) so that any head can be mounted on a vehicle's 'pilot_head'.
Materials are named '<id>.<name>' in the .blend and exported as '<name>' ('paint' = white, recoloured by the game).

    import pilots; pilots.build_all(); pilots.export_all()
"""
import math, os
import bpy, bmesh
from mathutils import Vector, Matrix
from t237lib import *
from t237lib import _At, _tris

OUT = r"C:\Users\USER\Downloads\turbo237\public\models\pilots"
IDS = ["tonton", "mama", "sapeur", "piment", "dj", "coach", "mamie", "capitaine"]
PX, PSTEP = -90.0, 8.0        # where the busts stand in the .blend (removed at export)

C = Vector(SKULL_C)
RX, RY, RZ = SKULL_R
SQ = 2.5                      # > 2: slightly boxy skull

COMMON = {"white": (0xF6F3EA, 0.5), "dark": (0x1D1917, 0.6), "mouth": (0x6E1B19, 0.7), "paint": (0xFFFFFF, 0.6)}


# ---------------------------------------------------------------- skull surface
def dirv(az, el):
    a, e = R(az), R(el)
    return Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))


def sdir(d, lift=0.0):
    """Point of the skull surface in direction d (from the skull centre), pushed out by lift."""
    d = Vector(d).normalized()
    k = (abs(d.x) ** SQ + abs(d.y) ** SQ + abs(d.z) ** SQ) ** (-1.0 / SQ)
    jaw = 1.0 + 0.07 * max(0.0, -d.z)
    pt = C + Vector((RX * d.x * k * jaw, RY * d.y * k * jaw, RZ * d.z * k))
    if lift:
        pt += Vector((d.x / RX, d.y / RY, d.z / RZ)).normalized() * lift
    return pt


def S(az, el, lift=0.0):
    return sdir(dirv(az, el), lift)


def UV(az0, el0, u, v, lift=0.0, roll=0.0):
    """Surface point at arc offsets (u = towards the character's left, v = up) from (az0, el0)."""
    if roll:
        c, s = math.cos(R(roll)), math.sin(R(roll))
        u, v = u * c - v * s, u * s + v * c
    el = el0 + math.degrees(v / RZ)
    az = az0 + math.degrees(u / (RY * max(0.3, math.cos(R(el)))))
    return S(az, el, lift)


def frame(az, el, lift=0.0, roll=0.0):
    """Matrix at a surface point: local X = character's left, Y = up, Z = outwards."""
    d = dirv(az, el)
    n = Vector((d.x / RX, d.y / RY, d.z / RZ)).normalized()
    x = Vector((0, 0, 1)).cross(n)
    x = Vector((0, 1, 0)) if x.length < 1e-4 else x.normalized()
    y = n.cross(x)
    m = Matrix((x, y, n)).transposed().to_4x4()
    m.translation = sdir(d, lift)
    if roll:
        m = m @ Matrix.Rotation(R(roll), 4, 'Z')
    return m


def at(p, m):
    return _At(p, m)


def ell(ru, rv, n=8, cu=0.0, cv=0.0, a0=0.0, a1=360.0):
    full = abs(a1 - a0) >= 360
    m = n if full else n + 1
    return [(cu + ru * math.cos(R(a0 + (a1 - a0) * i / n)), cv + rv * math.sin(R(a0 + (a1 - a0) * i / n))) for i in range(m)]


# ---------------------------------------------------------------- builder
class Bust(Prop):
    def __init__(s, pid, colors):
        Prop.__init__(s, "pilot_" + pid)
        s.pid = pid
        s.colors = dict(COMMON); s.colors.update(colors)
        s.off = Vector((PX, IDS.index(pid) * PSTEP, 0))
        s.objs = {}

    def pm(s, name):
        full = s.pid + "." + name
        m = bpy.data.materials.get(full) or bpy.data.materials.new(full)
        m.use_nodes = True
        hexc, rough = s.colors[name]
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        col = srgb(hexc)
        b.inputs["Base Color"].default_value = (*col, 1)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = 0.0
        m.diffuse_color = (*col, 1)
        return m

    def part(s, name, build, sharp=62):
        s.objs[name] = vpart(s, s.pid + "_" + name, (0, 0, 0), build, sharp=sharp, matfn=s.pm)

    def done(s):
        bpy.data.meshes.remove(s.tmp)
        return s.objs


# ---------------------------------------------------------------- shared head pieces
def hairgrid(front=45.0, temple=22.5, side=0.0, back=-22.5):
    """Hairline for skull(hair=...): thresholds per 30-degree column (front 0/30, temple 60, side 90/120, back)."""
    def f(a):
        a = abs(a)
        return front if a < 45 else temple if a < 75 else side if a < 135 else back
    return f


def skull(p, mat="skin", segs=12, rings=8, hair=None, hairmat="dark"):
    """Shared skull + neck stub. hair: fn(az) -> elevation above which the skull faces get `hairmat`
    (short hair painted on the skull, no extra triangles)."""
    bm = bmesh.new()
    top = bm.verts.new(S(0, 90)); bot = bm.verts.new(S(0, -90))
    rr = []
    for j in range(1, rings):
        el = 90 - 180 * j / rings
        rr.append([bm.verts.new(S(360 * (i + 0.5) / segs, el)) for i in range(segs)])
    m0 = p.mi(mat); m1 = p.mi(hairmat) if hair else m0
    def F(vs, i, j):
        f = bm.faces.new(vs)
        a = 360.0 * (i + 1) / segs
        a = a - 360 if a > 180 else a
        e = 90 - 180 * (j + 0.5) / rings
        f.material_index = m1 if (hair and e > hair(a)) else m0
    for i in range(segs):
        k = (i + 1) % segs
        F((top, rr[0][i], rr[0][k]), i, 0)
        F((bot, rr[-1][k], rr[-1][i]), i, rings - 1)
        for j in range(len(rr) - 1):
            F((rr[j][i], rr[j + 1][i], rr[j + 1][k], rr[j][k]), i, j + 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.add(bm, mat, keep=True)
    p.cyl(NECK_R, 1.0, (0, 0, -0.1), mat=mat, segs=8)      # neck stub (top hidden in the skull)


def decal(p, az, el, pts, mat, lift=0.03, dome=0.05, roll=0.0, depth=0.5):
    """Convex outline (u, v) laid on the skull: domed front fan + hidden back fan (closed)."""
    n = len(pts)
    cu = sum(q[0] for q in pts) / n; cv = sum(q[1] for q in pts) / n
    bm = bmesh.new()
    b = [bm.verts.new(UV(az, el, u, v, lift, roll)) for u, v in pts]
    c = bm.verts.new(UV(az, el, cu, cv, lift + dome, roll))
    a = bm.verts.new(UV(az, el, cu, cv, -depth, roll))
    for i in range(n):
        k = (i + 1) % n
        bm.faces.new((c, b[i], b[k])); bm.faces.new((a, b[k], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.add(bm, mat)


def strip(p, az, el, top, bot, mat, lift=0.05, roll=0.0, depth=0.5, bulge=0.0):
    """Band between two (u, v) polylines of the same length (crescents, arcs, straps). Ends may coincide."""
    n = len(top)
    bm = bmesh.new()
    L = [lift + bulge * math.sin(math.pi * i / (n - 1)) for i in range(n)]
    T = [bm.verts.new(UV(az, el, top[i][0], top[i][1], L[i], roll)) for i in range(n)]
    B = [T[i] if (abs(top[i][0] - bot[i][0]) + abs(top[i][1] - bot[i][1])) < 1e-5 else
         bm.verts.new(UV(az, el, bot[i][0], bot[i][1], L[i], roll)) for i in range(n)]
    for i in range(n - 1):
        vs = []
        for v in (T[i], T[i + 1], B[i + 1], B[i]):
            if v not in vs: vs.append(v)
        if len(vs) >= 3: bm.faces.new(vs)
    loop = []
    for v in T + list(reversed(B)):
        if v not in loop: loop.append(v)
    mu = sum(q[0] for q in top + bot) / (2 * n); mv = sum(q[1] for q in top + bot) / (2 * n)
    a = bm.verts.new(UV(az, el, mu, mv, -depth, roll))
    m = len(loop)
    for i in range(m):
        bm.faces.new((a, loop[(i + 1) % m], loop[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.add(bm, mat)


def curve(w, corner, top_c, bot_c, n=5, skew=0.0):
    """Mouth-like outline: corners at +-w (height corner), centre heights top_c / bot_c. Returns (top, bot)."""
    top = []; bot = []
    for i in range(n):
        t = -1 + 2 * i / (n - 1)
        k = 1 - t * t
        top.append((w * t, corner + (top_c - corner) * k + skew * t))
        bot.append((w * t, corner + (bot_c - corner) * k + skew * t))
    return top, bot


def shell(p, mat, low, lift=0.08, segs=12, rings=3, high=None, pole=None, rim=-0.15, phase=0.5):
    """Cap (high=None) or band (high given) hugging the skull. low / high: elevation in degrees or fn(az);
    lift: number or fn(az, el); pole: 3x3 rotation of the cap axis (default +Z)."""
    fl = low if callable(low) else (lambda a: low)
    fh = (high if callable(high) else (lambda a: high)) if high is not None else None
    ft = lift if callable(lift) else (lambda a, e: lift)
    def P(az, el, lf):
        d = dirv(az, el)
        if pole is not None:
            d = pole @ d
        return sdir(d, lf)
    def naz(i):
        a = 360.0 * (i + phase) / segs
        return a - 360 if a > 180 else a
    bm = bmesh.new()
    cols = []
    for i in range(segs):
        a = naz(i)
        e1 = fl(a); e0 = fh(a) if fh else 90.0
        col = []
        j0 = 0 if fh else 1
        for j in range(j0, rings + 1):
            e = e0 + (e1 - e0) * j / rings
            col.append(bm.verts.new(P(a, e, ft(a, e))))
        col.append(bm.verts.new(P(a, e1, rim)))          # hidden inner rim (bottom)
        if fh:
            col.insert(0, bm.verts.new(P(a, e0, rim)))   # hidden inner rim (top)
        cols.append(col)
    m = len(cols[0])
    for i in range(segs):
        k = (i + 1) % segs
        for j in range(m - 1):
            bm.faces.new((cols[i][j], cols[i][j + 1], cols[k][j + 1], cols[k][j]))
        if fh:
            bm.faces.new((cols[i][m - 1], cols[i][0], cols[k][0], cols[k][m - 1]))
    if not fh:
        top = bm.verts.new(P(0, 90, ft(0, 90)))
        ctr = bm.verts.new(C)
        for i in range(segs):
            k = (i + 1) % segs
            bm.faces.new((top, cols[i][0], cols[k][0]))
            bm.faces.new((ctr, cols[k][m - 1], cols[i][m - 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.add(bm, mat)


def eye(p, side, az=21, el=6, ru=0.36, rv=0.44, pup=0.24, look=(0.05, 0.0), hl=True, white="white", cheek=None):
    """White + pupil + highlight. cheek = material of a lower lid pushed up over the eye (smiling eyes)."""
    a = side * az
    decal(p, a, el, ell(ru, rv, 10), white, lift=0.03, dome=0.07)
    cu = -side * look[0]; cv = look[1]
    decal(p, a, el, ell(pup, pup * 1.15, 8, cu=cu, cv=cv), "dark", lift=0.105, dome=0.03)
    if hl:
        decal(p, a, el, ell(pup * 0.42, pup * 0.42, 4, cu=cu + pup * 0.35, cv=cv + pup * 0.45), white, lift=0.15, dome=0.0)
    if cheek:
        decal(p, a, el, ell(ru * 1.3, rv * 0.62, 8, cv=-rv * 1.05), cheek, lift=0.17, dome=0.03)


def brow(p, side, az=21, el=27, w=0.8, h=0.2, t=0.18, tilt=0.0, mat="dark"):
    with at(p, frame(side * az, el, t / 2 - 0.04, side * tilt)):
        p.box((w, h, t), mat=mat, c=True)


def nose(p, size=0.36, el=-9, mat="skin"):
    p.ball(1.0, S(0, el, size * 0.3), mat=mat, scale=(size, size * 1.2, size * 0.95), sub=1)


def ears(p, el=-4, size=0.42, mat="skin"):
    for sy in (1, -1):
        p.ball(1.0, S(sy * 92, el, 0.02), mat=mat, scale=(size * 0.7, size * 0.5, size), sub=1, rot=(0, 0, R(sy * 15)))


def smile(p, w, corner, top_c, bot_c, el=-38, az=0, mat="mouth", lift=0.05, n=5, skew=0.0, bulge=0.0):
    top, bot = curve(w, corner, top_c, bot_c, n, skew)
    strip(p, az, el, top, bot, mat, lift=lift, bulge=bulge)


def moustache(p, mat, el=-23, r=0.3, drop=18, spread=38, segs=6):
    for sy in (1, -1):
        p.tube([S(sy * 2, el, r * 0.5), S(sy * spread * 0.42, el - 2, r * 0.75), S(sy * spread * 0.8, el - drop * 0.5, r * 0.6),
                S(sy * spread, el - drop, r * 0.3)], [r * 0.95, r * 1.1, r * 0.8, r * 0.2], mat=mat, segs=segs)


def hoop(p, centre, r, mat, thick=0.07, n=6, yaw=0.0, segs=4):
    """Ring hanging in a vertical plane turned by yaw (deg) around Z; the seam is at the top."""
    c = Vector(centre)
    d = Vector((math.cos(R(yaw)), math.sin(R(yaw)), 0))
    pts = [c + d * (r * math.sin(2 * math.pi * i / n)) + Vector((0, 0, r * math.cos(2 * math.pi * i / n))) for i in range(n + 1)]
    p.tube(pts, thick, mat=mat, segs=segs)


def hairline(front, side, back, f0=62.0, b0=125.0):
    """Hair-cap lower limit: `front` up to |az| < f0, `side` up to b0, `back` beyond (smoothly blended)."""
    def f(a):
        a = abs(a)
        if a < f0 - 12: return front
        if a < f0 + 12: return front + (side - front) * (a - f0 + 12) / 24
        if a < b0 - 15: return side
        if a < b0 + 15: return side + (back - side) * (a - b0 + 15) / 30
        return back
    return f


# ---------------------------------------------------------------- shared torso pieces
TRINGS = [(-2.6, 1.35, 2.2), (-1.9, 1.5, 2.55), (-1.1, 1.45, 2.6), (-0.5, 1.2, 2.05), (-0.15, 0.82, 1.0), (0.0, 0.62, 0.66)]
TCX = -0.1


def tsurf(az, z, lift=0.0, w=1.0):
    """Point of the standard torso surface (az: 0 = chest, 90 = left shoulder)."""
    rs = TRINGS
    z = max(rs[0][0], min(rs[-1][0], z))
    for i in range(len(rs) - 1):
        if z <= rs[i + 1][0]:
            t = (z - rs[i][0]) / (rs[i + 1][0] - rs[i][0])
            rx = rs[i][1] + (rs[i + 1][1] - rs[i][1]) * t; ry = rs[i][2] + (rs[i + 1][2] - rs[i][2]) * t
            break
    return Vector((TCX + (rx + lift) * math.cos(R(az)), (ry * w + lift) * math.sin(R(az)), z))


def torso(p, mat, w=1.0, n=10):
    k = 1.0 / math.sin(math.pi * (n // 4) * 2 / n) if n % 4 else 1.0      # so that the widest vertices reach ry
    loft(p, [ring_z(z, rx, ry * w * k, n, cx=TCX) for z, rx, ry in TRINGS], mat)


def band(p, mat, z0, r0, z1, r1, n=10, cx=TCX, squash=0.95):
    """Ring (collar, hat band): r = half-width across Y, squash = X / Y ratio."""
    r0 = r0 if isinstance(r0, tuple) else (r0 * squash, r0)
    r1 = r1 if isinstance(r1, tuple) else (r1 * squash, r1)
    loft(p, [ring_z(z0, r0[0], r0[1], n, cx=cx), ring_z(z1, r1[0], r1[1], n, cx=cx)], mat)


def rings(p, mat, prof, n=12, cx=0.0):
    """Lathe-like loft: prof = [(z, rx, ry) or (z, r)]."""
    loft(p, [ring_z(q[0], q[1], q[2] if len(q) > 2 else q[1], n, cx=cx) for q in prof], mat)


# ================================================================ 1. TONTON BENSKIN
def tonton():
    p = Bust("tonton", {"skin": (0x6E4428, 0.8), "hair": (0xD9D5CB, 0.9), "helmet": (0xF7A814, 0.45), "jacket": (0x2B5FA8, 0.85)})

    def head():
        skull(p, hair=hairgrid(45, 22.5, -22.5, -22.5), hairmat="hair"); ears(p, size=0.46); nose(p, 0.44, el=-7)
        for sy in (1, -1):
            eye(p, sy, el=6, ru=0.35, rv=0.42, cheek="skin")
            brow(p, sy, el=25.5, w=0.85, h=0.26, t=0.22, tilt=-9, mat="hair")
        moustache(p, "hair", el=-21, r=0.32, drop=20, spread=42)
        smile(p, 0.8, 0.14, 0.1, -0.44, el=-45, lift=0.04)
        smile(p, 0.66, 0.12, 0.08, -0.2, el=-44.5, mat="white", lift=0.09)
        # too-small open-face helmet perched on top
        with p.at((0.1, 0, 3.16), rot=(R(6), R(-9), 0)):
            rings(p, "helmet", [(-0.08, 1.4), (0.1, 1.44), (0.6, 1.3), (1.0, 0.95), (1.24, 0.45)], n=10)
            rings(p, "dark", [(-0.16, 1.5), (0.06, 1.52)], n=10)
            prof = [(1.49, 0.06), (1.35, 0.62), (0.99, 1.04), (0.47, 1.29), (-0.47, 1.29), (-0.99, 1.04), (-1.35, 0.62), (-1.49, 0.06)]
            p.tube([(x, 0, z) for x, z in prof], 0.36, mat="paint", segs=4, flat=0.22)
            p.box((0.5, 0.9, 0.1), (1.62, 0, -0.1), rot=(0, R(12), 0), mat="dark")      # tiny peak
        # chin strap
        p.tube([S(78, 40, 0.04), S(66, -10, 0.05), S(40, -62, 0.05), S(0, -84, 0.05), S(-40, -62, 0.05), S(-66, -10, 0.05), S(-78, 40, 0.04)],
               0.09, mat="dark", segs=4)

    def body():
        torso(p, "jacket")
        band(p, "hair", -0.32, 1.02, 0.2, 0.84)                          # cream wool collar
        fan = [tsurf(34, -0.16, 0.05), tsurf(16, -0.8, 0.05), tsurf(0, -1.5, 0.05), tsurf(-16, -0.8, 0.05), tsurf(-34, -0.16, 0.05)]
        p.mesh([tsurf(0, -0.6, 0.1)] + fan + [(0, 0, -0.8)],
               [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5), (0, 5, 1), (6, 2, 1), (6, 3, 2), (6, 4, 3), (6, 5, 4), (6, 1, 5)], "helmet")
        for z in (-1.75, -2.2):
            p.ball(0.14, tsurf(0, z, 0.02), mat="dark", sub=1)
    p.part("head", head); p.part("torso", body)
    return p.done()


# ================================================================ 2. MAMA MAKALA
def mama():
    p = Bust("mama", {"skin": (0x7B4A2B, 0.8), "wrap": (0xF58A12, 0.85), "gold": (0xF6C231, 0.4), "cheek": (0xA8402F, 0.8),
                      "dress": (0xC2257C, 0.85)})

    def head():
        skull(p, hair=hairgrid(45, 22.5, -22.5, -22.5)); ears(p, el=-8, size=0.38); nose(p, 0.4, el=-10)
        for sy in (1, -1):
            p.ball(0.5, S(sy * 37, -24, -0.14), mat="cheek", scale=(1, 1, 0.95), sub=1)
            eye(p, sy, el=5, ru=0.36, rv=0.46, pup=0.25)
            brow(p, sy, el=24, w=0.72, h=0.16, t=0.14, tilt=-10)
            hoop(p, (0.2, sy * 2.0, 1.05), 0.48, "gold", thick=0.085, yaw=sy * 55, n=8)
        smile(p, 0.7, 0.2, 0.12, -0.34, el=-40, lift=0.04, mat="cheek")
        smile(p, 0.56, 0.17, 0.1, -0.12, el=-40, mat="white", lift=0.09)
        # big headwrap, tilted back, with a top knot
        with p.at((0.2, 0, 2.55), rot=(0, R(-12), 0)):
            rings(p, "wrap", [(0.0, 1.78, 1.8), (0.55, 1.98, 2.0), (1.25, 1.95, 1.97), (1.8, 1.5, 1.55), (2.1, 0.8, 0.85)])
            rings(p, "paint", [(-0.07, 1.86, 1.88), (0.38, 2.0, 2.02)])
            p.ball(0.42, (0.7, 0, 1.95), mat="wrap", sub=1)
            for sy in (1, -1):
                p.cyl(0.14, 0.88, (0.7, sy * 0.25, 1.95), rot=(R(-sy * 42), R(8), 0), mat="wrap", r2=0.48, segs=5, scale=(0.45, 1, 1))

    def body():
        torso(p, "dress")
        band(p, "skin", -0.62, (1.22, 1.7), -0.06, (0.72, 0.8))            # bare neckline
        for sy in (1, -1):
            p.ball(0.95, (TCX, sy * 2.05, -1.25), mat="dress", scale=(1.0, 0.85, 0.9), sub=1)   # puff sleeves
        n = 8
        pts = [tsurf(360 * i / n, -0.42 - 0.2 * (1 + math.cos(2 * math.pi * i / n)), 0.02) * 1.0 for i in range(n + 1)]
        pts = [Vector((TCX + (q.x - TCX) * 0.86, q.y * 0.78, q.z)) for q in pts]
        p.tube(pts, 0.09, mat="gold", segs=4)
    p.part("head", head); p.part("torso", body)
    return p.done()


# ================================================================ 3. GRAND SAPEUR
def sapeur():
    p = Bust("sapeur", {"skin": (0x5E3B24, 0.8), "suit": (0x7A2FB0, 0.7), "shirt": (0xF4EFE2, 0.8)})

    def head():
        skull(p, hair=hairgrid(45, 22.5, 0, -22.5)); ears(p); nose(p, 0.36, el=-8)
        lens = [(-0.5, 0.3), (0.5, 0.3), (0.47, -0.12), (0.26, -0.38), (-0.26, -0.38), (-0.47, -0.12)]
        for sy in (1, -1):
            decal(p, sy * 21, 7, lens, "dark", lift=0.13, dome=0.03)
            decal(p, sy * 21, 7, [(0.1, 0.2), (0.34, 0.2), (0.24, 0.02), (0.0, 0.02)], "white", lift=0.185, dome=0.0)
            t = [(-0.62 + 1.24 * i / 3, 0.07) for i in range(4)]; b = [(u, -0.07) for u, v in t]
            strip(p, sy * 62, 10, t, b, "dark", lift=0.06)
        with at(p, frame(0, 12, 0.1)):
            p.box((0.5, 0.12, 0.1), mat="dark", c=True)
        brow(p, 1, el=29.5, w=0.75, h=0.17, tilt=12)
        brow(p, -1, el=26, w=0.75, h=0.17, tilt=-2)
        smile(p, 0.52, 0.12, 0.0, -0.2, el=-38, az=5, mat="dark", lift=0.05, skew=0.13)      # confident smirk
        smile(p, 0.38, 0.1, 0.0, -0.1, el=-37.5, az=6, mat="white", lift=0.085, skew=0.1)
        with p.at(S(0, -66, -0.08), rot=(0, R(162), 0)):
            p.cone(0.26, 0.7, mat="dark", segs=5, scale=(0.8, 1, 1))      # goatee
        # small trilby, tipped forward and to one side
        with p.at((0.32, 0, 3.2), rot=(R(-7), R(8), 0)):
            rings(p, "suit", [(-0.02, 1.82, 1.68), (0.1, 1.84, 1.7), (0.16, 1.26, 1.2), (0.62, 1.18, 1.1), (1.02, 1.08, 0.96), (0.9, 0.5, 0.25)])
            rings(p, "paint", [(0.14, 1.32, 1.26), (0.46, 1.26, 1.19)])

    def body():
        torso(p, "suit")
        fan = [tsurf(40, -0.14, 0.05), tsurf(20, -0.9, 0.05), tsurf(0, -1.9, 0.05), tsurf(-20, -0.9, 0.05), tsurf(-40, -0.14, 0.05)]
        p.mesh([tsurf(0, -0.7, 0.1)] + fan + [(0, 0, -0.9)],
               [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5), (0, 5, 1), (6, 2, 1), (6, 3, 2), (6, 4, 3), (6, 5, 4), (6, 1, 5)], "shirt")
        c = tsurf(0, -0.42, 0.22)
        p.box((0.3, 0.3, 0.34), c, mat="paint", c=True)
        for sy in (1, -1):
            p.cyl(0.1, 0.62, c + Vector((0, sy * 0.1, 0)), rot=(R(-sy * 90), 0, 0), mat="paint", r2=0.42, segs=4, scale=(0.5, 1, 1))
        p.box((0.12, 0.55, 0.3), tsurf(48, -1.25, 0.0) + Vector((0, 0, 0)), rot=(0, 0, R(48)), mat="shirt")       # pocket square
    p.part("head", head); p.part("torso", body)
    return p.done()


# ================================================================ 4. PETIT PIMENT
def piment():
    p = Bust("piment", {"skin": (0x93603A, 0.8), "shirt": (0xE2331F, 0.8), "bead": (0xF8C81E, 0.5), "bead2": (0x1FB6D6, 0.5)})

    def head():
        skull(p, hair=hairgrid(22.5, 0, -22.5, -22.5)); ears(p, size=0.38); nose(p, 0.28, el=-10)
        eye(p, 1, el=4, ru=0.4, rv=0.5, pup=0.28, look=(0.1, 0.02))
        eye(p, -1, el=4, ru=0.4, rv=0.5, pup=0.28, look=(-0.06, 0.02))
        brow(p, 1, el=29, w=0.7, h=0.14, t=0.14, tilt=14)
        brow(p, -1, el=24.5, w=0.7, h=0.14, t=0.14, tilt=4)
        smile(p, 0.6, 0.1, 0.08, -0.3, el=-39, az=3, lift=0.04, skew=0.1)
        smile(p, 0.47, 0.09, 0.06, -0.1, el=-38.5, az=3, mat="white", lift=0.09, skew=0.1)
        # cap worn backwards (player colour)
        pole = Matrix.Rotation(R(-18), 3, 'Y')
        shell(p, "paint", 22, lift=0.17, rings=3, pole=pole)
        p.ball(0.17, sdir(pole @ Vector((0, 0, 1)), 0.2), mat="dark", sub=1)
        decal(p, 0, 43, ell(0.5, 0.36, 6, a0=0, a1=180), "dark", lift=0.2, dome=0.0)     # adjuster opening
        with p.at(S(180, 3, 0.1) + Vector((0.25, 0, 0.0)), rot=(0, R(-14), 0)):
            p.cyl(1.2, 0.13, mat="paint", segs=8, c=True)                                  # peak, pointing back
        # braids with beads
        for az in (64, 104, 148, -148, -104, -64):
            d = Vector((math.cos(R(az)), math.sin(R(az)), 0))
            p0 = S(az, -6, 0.0)
            p1 = Vector((C.x, 0, 1.2)) + d * 2.0
            p2 = Vector((C.x, 0, 0.62)) + d * 2.05
            p.tube([p0, p1, p2], [0.2, 0.2, 0.17], mat="dark", segs=4)
            p.cyl(0.25, 0.22, p2 + Vector((0, 0, -0.2)), mat="bead", segs=4, rot=(0, 0, R(az)))
            p.cyl(0.2, 0.2, p2 + Vector((0, 0, -0.38)), mat="bead2", segs=4, rot=(0, 0, R(az)))

    def body():
        torso(p, "shirt", w=0.9)
        band(p, "white", -0.3, 0.98, 0.02, 0.8)
        for sy in (1, -1):
            p.tube([tsurf(sy * 90, -0.45, 0.1, 0.9), tsurf(sy * 90, -1.1, 0.15, 0.9), tsurf(sy * 90, -1.9, 0.15, 0.9)], 0.2, mat="white", segs=4, flat=0.3)
    p.part("head", head); p.part("torso", body)
    return p.done()


# ================================================================ 5. DJ NDOLE
def dj():
    p = Bust("dj", {"skin": (0x52321F, 0.8), "hoodie": (0x12A8A2, 0.85), "lid": (0x3B2214, 0.8), "gold": (0xF6C231, 0.4)})

    def head():
        skull(p, hair=hairgrid(45, 22.5, -22.5, -22.5)); nose(p, 0.38, el=-9)
        for sy in (1, -1):
            eye(p, sy, el=5, ru=0.37, rv=0.42, pup=0.23, look=(0.03, -0.1), hl=False)
            decal(p, sy * 21, 5, ell(0.41, 0.47, 4, a0=0, a1=180) , "lid", lift=0.17, dome=0.0)
            brow(p, sy, el=25.5, w=0.78, h=0.17, tilt=-5)
        smile(p, 0.56, 0.13, 0.03, -0.14, el=-39, az=0, lift=0.05)
        smile(p, 0.42, 0.1, 0.03, -0.04, el=-39, az=0, mat="white", lift=0.085)
        # short dreadlocks
        for az, el in ((0, 60), (38, 47), (-38, 47), (52, 72), (-52, 72), (180, 68), (142, 58), (-142, 58), (124, 30), (-124, 30),
                       (180, 34), (154, 4), (-154, 4), (180, -4)):
            p0 = S(az, el, -0.05); p1 = S(az, el, 0.78) + Vector((0.12 if abs(az) < 90 else -0.05, 0, -0.18))
            p.tube([p0, p1], [0.28, 0.2], mat="dark", segs=5)
        # big headphones (cups = player colour)
        pts = [(0.2, 2.02 * math.sin(R(a)), 2.0 + 2.0 * math.cos(R(a))) for a in range(-90, 91, 30)]
        p.tube(pts, 0.2, mat="dark", segs=4, flat=0.45)
        for sy in (1, -1):
            p.cyl(0.82, 0.62, (0.2, sy * 2.05, 1.95), rot=(R(90), 0, 0), mat="paint", segs=8, c=True)
            p.cyl(0.42, 0.14, (0.2, sy * 2.4, 1.95), rot=(R(90), 0, 0), mat="dark", segs=6, c=True)

    def body():
        torso(p, "hoodie")
        p.ball(1.0, (-1.0, 0, -0.42), mat="hoodie", scale=(0.85, 1.55, 0.7), sub=1)       # hood
        band(p, "hoodie", -0.4, 1.12, 0.12, 0.9)
        for sy in (1, -1):
            p.tube([tsurf(sy * 22, -0.3, 0.06), tsurf(sy * 14, -1.2, 0.08)], 0.07, mat="white", segs=4)
        n = 8
        pts = [tsurf(360 * i / n, -0.5 - 0.42 * (1 + math.cos(2 * math.pi * i / n)), 0.05) for i in range(n + 1)]
        pts = [Vector((q.x, q.y * 0.6, q.z)) for q in pts]
        p.tube(pts[1:-1], 0.08, mat="gold", segs=3)      # chain (open at the front, under the medallion)
        p.cyl(0.3, 0.12, tsurf(0, -1.55, 0.1), rot=(0, R(80), 0), mat="gold", segs=6, c=True)
    p.part("head", head); p.part("torso", body)
    return p.done()


# ================================================================ 6. COACH SIFFLET
def coach():
    p = Bust("coach", {"skin": (0x8E5A34, 0.75), "suit": (0x1E6FD4, 0.8), "whistle": (0xF6C231, 0.4), "tongue": (0xE45A6A, 0.7)})

    def head():
        skull(p, segs=16, rings=10); ears(p, size=0.5); nose(p, 0.44, el=-7)
        for sy in (1, -1):
            eye(p, sy, el=2, ru=0.38, rv=0.46, pup=0.2, look=(0.06, 0.0))
        brow(p, 1, az=20, el=27.5, w=0.95, h=0.32, t=0.28, tilt=4)
        brow(p, -1, az=20, el=25.5, w=0.95, h=0.32, t=0.28, tilt=-3)
        # shouting mouth: flat top, round bottom (a cheering yell rather than a snarl)
        decal(p, 0, -30, ell(0.68, 0.72, 6, a0=180, a1=360), "mouth", lift=0.04, dome=0.0)
        t = [(-0.56 + 1.12 * i / 3, -0.03) for i in range(4)]; b = [(u, -0.2) for u, v in t]
        strip(p, 0, -30, t, b, "white", lift=0.09)
        decal(p, 0, -30, ell(0.36, 0.2, 6, cv=-0.48), "tongue", lift=0.08, dome=0.04)
        # headband with knot and tails at the back (player colour)
        pole = Matrix.Rotation(R(-6), 3, 'Y')
        shell(p, "paint", 33, lift=0.1, high=48, rings=1, pole=pole)
        k = S(180, 34, 0.2)
        p.ball(0.26, k, mat="paint", sub=1)
        for sy in (1, -1):
            p.tube([k, k + Vector((-0.5, sy * 0.38, -0.25)), k + Vector((-0.8, sy * 0.62, -0.95))], [0.14, 0.24, 0.2], mat="paint", segs=4, flat=0.3)

    def body():
        torso(p, "suit")
        band(p, "suit", -0.4, 1.12, 0.3, 0.9)
        band(p, "white", 0.24, 0.93, 0.4, 0.9)
        n = 6
        pts = [tsurf(360 * i / n, -0.45 - 0.45 * (1 + math.cos(2 * math.pi * i / n)), 0.05) for i in range(n + 1)]
        pts = [Vector((q.x, q.y * 0.62, q.z)) for q in pts]
        p.tube(pts, 0.06, mat="dark", segs=3)
        c = tsurf(0, -1.5, 0.22)
        p.cyl(0.27, 0.34, c, rot=(R(90), 0, 0), mat="whistle", segs=6, c=True)
        p.box((0.2, 0.3, 0.42), c + Vector((0.0, 0.0, 0.3)), mat="whistle", c=True)
    p.part("head", head); p.part("torso", body)
    return p.done()


# ================================================================ 7. MAMIE TURBO
def mamie():
    p = Bust("mamie", {"skin": (0x7D5135, 0.8), "hair": (0xDEDDE2, 0.85), "frame": (0xD23A2E, 0.5), "lens": (0x9FD6EC, 0.25),
                       "cloth": (0x8F6AC2, 0.85)})

    def head():
        skull(p); ears(p, size=0.4); nose(p, 0.3, el=-11)
        shell(p, "hair", hairline(41, -8, -18), lift=0.13, rings=4)
        p.ball(0.74, (-0.8, 0, 3.72), mat="hair", scale=(1, 1, 0.9), sub=2)        # bun
        for sy in (1, -1):
            eye(p, sy, az=22, el=4, ru=0.27, rv=0.33, pup=0.17, look=(0.03, 0.0), hl=False)
            n = 8
            p.tube([UV(sy * 22, 4, 0.55 * math.sin(2 * math.pi * i / n), 0.55 * math.cos(2 * math.pi * i / n), 0.14) for i in range(n + 1)],
                   0.075, mat="frame", segs=3)
            t = [(-0.3, 0.05), (0.3, 0.05)]; b = [(u, -0.05) for u, v in t]
            strip(p, sy * 58, 6, t, b, "frame", lift=0.06)
            p.ball(0.3, S(sy * 40, -26, -0.08), mat="skin", sub=1)
        with at(p, frame(0, 6, 0.14)):
            p.box((0.36, 0.1, 0.1), mat="frame", c=True)
        smile(p, 0.5, 0.14, 0.0, -0.13, el=-40, mat="dark", lift=0.05)
        # aviator goggles pushed up on the forehead, strap in the player colour
        pole = Matrix.Rotation(R(-20), 3, 'Y')
        shell(p, "paint", 23, lift=0.17, high=34, rings=1, pole=pole)
        for sy in (1, -1):
            with at(p, frame(sy * 23, 50, 0.0)):
                p.cyl(0.46, 0.42, (0, 0, -0.05), mat="dark", segs=6)
                p.cyl(0.35, 0.08, (0, 0, 0.36), mat="lens", segs=6)
        with at(p, frame(0, 51, 0.16)):
            p.box((0.3, 0.2, 0.16), mat="dark", c=True)

    def body():
        torso(p, "cloth", w=0.84)
        band(p, "white", -0.55, (1.15, 1.45), -0.02, (0.74, 0.8))                 # lace collar
        p.ball(0.22, tsurf(0, -0.62, 0.05), mat="frame", sub=1)                    # brooch
        for z in (-1.3, -1.9):
            p.ball(0.13, tsurf(0, z, 0.02), mat="white", sub=1)
    p.part("head", head); p.part("torso", body)
    return p.done()


# ================================================================ 8. CAPITAINE WOURI
def capitaine():
    p = Bust("capitaine", {"skin": (0x6B4227, 0.8), "hair": (0xD6D4CD, 0.9), "straw": (0xE6C56C, 0.9), "shirt": (0x284C82, 0.85),
                           "vest": (0xF26A1B, 0.7)})

    def head():
        skull(p, hair=hairgrid(45, 45, 0, -22.5), hairmat="hair"); ears(p, size=0.44); nose(p, 0.46, el=-8)
        # beard: cap around a pole pointing down and forward
        pole = Matrix.Rotation(R(160), 3, 'Y')
        ang = lambda a: 30 + 22 * (1 - math.cos(R(a))) / 2 + 36 * math.sin(R(a)) ** 2
        shell(p, "hair", lambda a: 90 - ang(a), lift=lambda a, e: 0.14 + 0.16 * max(0.0, (e - 20) / 70), rings=3, pole=pole)
        moustache(p, "hair", el=-22, r=0.3, drop=14, spread=36)
        smile(p, 0.5, 0.12, 0.02, -0.2, el=-41, mat="dark", lift=0.3)
        smile(p, 0.36, 0.1, 0.02, -0.06, el=-41, mat="white", lift=0.34, n=3)
        for sy in (1, -1):
            p.ball(0.46, S(sy * 36, -19, -0.14), mat="skin", sub=1)
            t = []; b = []
            for i in range(5):
                tt = -1 + i / 2
                t.append((0.36 * tt, 0.2 * (1 - tt * tt) + 0.02)); b.append((0.36 * tt, 0.2 * (1 - tt * tt) - (0.1 if abs(tt) < 0.99 else -0.02)))
            strip(p, sy * 21, 5, t, b, "dark", lift=0.05)
            brow(p, sy, el=23, w=0.82, h=0.24, t=0.24, tilt=-13, mat="hair")
        # wide straw hat, tipped back
        with p.at((0.2, 0, 2.92), rot=(0, R(-8), 0)):
            rings(p, "straw", [(0.05, 1.25), (-0.34, 2.56), (-0.2, 2.6), (0.2, 1.58), (0.85, 1.42), (1.14, 0.88)])
            rings(p, "paint", [(0.06, 1.68), (0.52, 1.55)])

    def body():
        torso(p, "shirt")
        rings(p, "vest", [(-2.58, 1.62, 1.85), (-1.9, 1.76, 1.95), (-1.0, 1.7, 1.9), (-0.5, 1.36, 1.5), (-0.36, 1.0, 1.1)], n=10, cx=TCX)
        p.box((0.2, 0.36, 2.0), (TCX + 1.72, 0, -1.5), mat="dark", c=True)
        band(p, "shirt", -0.4, 1.05, 0.12, 0.86)
    p.part("head", head); p.part("torso", body)
    return p.done()


BUILDERS = {"tonton": tonton, "mama": mama, "sapeur": sapeur, "piment": piment, "dj": dj, "coach": coach, "mamie": mamie,
            "capitaine": capitaine}


def build(pid):
    print(pid)
    return BUILDERS[pid]()


def build_all():
    for pid in IDS:
        build(pid)


def tint(hexc=0xFFFFFF):
    """Preview: colour every pilot 'paint' material (tint() restores white). Always restore before exporting."""
    for m in bpy.data.materials:
        if m.name.endswith(".paint"):
            b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Base Color"].default_value = (*srgb(hexc), 1)


def pexport(pid, outdir=OUT):
    """Export <outdir>/<pid>.glb: objects 'head' + 'torso' at the origin, materials without the '<pid>.' prefix."""
    tint()
    obs = [bpy.data.objects[pid + "_head"], bpy.data.objects[pid + "_torso"]]
    os.makedirs(outdir, exist_ok=True)
    keep = [(o, o.name, o.location.copy()) for o in obs]
    mats = []
    for o in obs:
        for m in o.data.materials:
            if m not in mats: mats.append(m)
    moved = []
    for m in mats:
        short = m.name.split(".", 1)[1]
        other = bpy.data.materials.get(short)
        if other is not None:
            other.name = "__keep__" + short
            moved.append((other, short))
        m.name = short
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in obs:
        o.location = (0, 0, 0)
        o.name = o.name.split("_", 1)[1]
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    path = os.path.join(outdir, pid + ".glb")
    try:
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                                  export_cameras=False, export_lights=False, export_animations=False, export_texcoords=False)
    finally:
        for o, nm, loc in keep:
            o.name = nm; o.location = loc
        for m in mats:
            m.name = pid + "." + m.name
        for other, short in moved:
            other.name = short
    return path


def export_all(outdir=OUT):
    for pid in IDS:
        vcheck(pexport(pid, outdir))


# ---------------------------------------------------------------- verification helpers (not exported)
def mount(vid, x0=200.0, step=14.0):
    """Preview: one linked copy of vehicle <vid> per pilot, each with that pilot's head at the pilot_head origin.
    Everything goes into collection '_fit_<vid>' under two empties '_fitroot_<vid>_a' / '_b'. Remove with unmount()."""
    name = "_fit_" + vid
    unmount(vid)
    col = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(col)
    src = [o for o in bpy.data.collections[vid].objects if not o.name.endswith("pilot_head")]
    base = bpy.data.objects[vid + "_body"].location.copy()
    neck = bpy.data.objects[vid + "_pilot_head"].location - base
    for half, ids in (("a", IDS[:4]), ("b", IDS[4:])):
        e = bpy.data.objects.new("_fitroot_%s_%s" % (vid, half), None); col.objects.link(e)
        e.location = Vector((x0, (IDS.index(ids[0]) + 1.5) * step, 0))
        for pid in ids:
            off = Vector((0, (IDS.index(pid) - IDS.index(ids[0]) - 1.5) * step, 0))
            for o in src:
                d = bpy.data.objects.new("_fit_%s_%s_%s" % (vid, pid, o.name), o.data); col.objects.link(d)
                d.location = o.location - base + off; d.parent = e
            d = bpy.data.objects.new("_fit_%s_%s_head" % (vid, pid), bpy.data.objects[pid + "_head"].data); col.objects.link(d)
            d.location = neck + off; d.parent = e


def unmount(vid=None):
    for col in list(bpy.data.collections):
        if col.name.startswith("_fit_") and (vid is None or col.name == "_fit_" + vid):
            for o in list(col.objects):
                bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(col)


def fit(vids=("benskin", "buggy")):
    """Every pilot head at the pilot_head origin of each vehicle: intersections with the body (the neck stub inside the
    collar is expected and ignored) and smallest clearance of the head (above the chin) to the body."""
    from mathutils.bvhtree import BVHTree
    def tree(ob, mtx):
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(mtx); bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.faces.ensure_lookup_table()
        return BVHTree.FromBMesh(bm, epsilon=0.0), bm
    for vid in vids:
        body = bpy.data.objects[vid + "_body"]
        tb, bmb = tree(body, Matrix.Identity(4))
        neck = bpy.data.objects[vid + "_pilot_head"].location - body.location
        for pid in IDS:
            th, bmh = tree(bpy.data.objects[pid + "_head"], Matrix.Translation(neck))
            bad = []
            for a, b in th.overlap(tb):
                c = bmh.faces[a].calc_center_median() - neck
                if not (c.z < 0.9 and math.hypot(c.x, c.y) < 0.75):
                    bad.append(tuple(round(x, 2) for x in c))
            md = 99.0; mp = None
            for v in bmh.verts:
                l = v.co - neck
                if l.z < 0.9: continue
                r = tb.find_nearest(v.co)
                if r[3] is not None and r[3] < md: md = r[3]; mp = (tuple(round(x, 2) for x in l), tuple(round(x, 2) for x in r[0]))
            print(f"{vid} + {pid}: intersections={len(bad)} {bad[:3]} clearance={md:.2f} head_local={mp[0]} body={mp[1]}")
            bmh.free()
        bmb.free()
