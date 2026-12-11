import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, Euler

R = math.radians


def srgb(h):
    r = ((h >> 16) & 255) / 255; g = ((h >> 8) & 255) / 255; b = (h & 255) / 255
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))


# name: (hex, roughness, metallic)
PALETTE = {
    "wall": (0xEBC98E, 0.9, 0),
    "roof_tin": (0xB4582F, 0.7, 0.25),
    "roof_tin_light": (0xD08A4A, 0.7, 0.25),
    "wood": (0x9A6230, 0.9, 0),
    "wood_dark": (0x6B4020, 0.9, 0),
    "concrete": (0xB8AE9C, 0.95, 0),
    "dark": (0x26211F, 0.8, 0),
    "sign": (0xF6F0DC, 0.8, 0),
    "metal": (0x9AA3AB, 0.45, 0.7),
    "fabric_yellow": (0xF7C51E, 0.9, 0),
    "fabric_red": (0xD9402B, 0.9, 0),
    "fabric_blue": (0x2E86D6, 0.9, 0),
    "paint_blue": (0x2476C9, 0.75, 0),
    "paint_red": (0xD63A2A, 0.6, 0),
    "paint_yellow": (0xF7C51E, 0.7, 0),
    "plastic_blue": (0x1F9AD6, 0.6, 0),
    "fruit_yellow": (0xF4D024, 0.8, 0),
    "fruit_green": (0x5FAE2E, 0.8, 0),
    "fruit_red": (0xE23B26, 0.7, 0),
    "fruit_orange": (0xF28A1E, 0.8, 0),
    "leaf": (0x3FA034, 0.85, 0),
    "leaf_dark": (0x2A7A2C, 0.85, 0),
    "trunk": (0x9B7245, 0.95, 0),
    "trunk_dark": (0x74522F, 0.95, 0),
    "glass": (0xBFE6F2, 0.15, 0),
    "bulb": (0xFFF1A8, 0.3, 0),
    "chrome": (0xD5DADF, 0.25, 0.9),
}


def M(name):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    m.use_nodes = True
    hexc, rough, metal = PALETTE[name]
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    col = srgb(hexc)
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if name == "bulb":
        try:
            b.inputs["Emission Color"].default_value = (*col, 1)
            b.inputs["Emission Strength"].default_value = 1.5
        except Exception:
            pass
    m.diffuse_color = (*col, 1)
    return m


def TRS(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    if isinstance(scale, (int, float)):
        scale = (scale, scale, scale)
    return Matrix.Translation(Vector(loc)) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1))


class _At:
    def __init__(s, p, m): s.p = p; s.m = m
    def __enter__(s): s.p.stack.append(s.p.stack[-1] @ s.m)
    def __exit__(s, *a): s.p.stack.pop()


class Prop:
    def __init__(s, name, seed=1):
        s.name = name
        s.bm = bmesh.new()
        s.mats = []
        s.tmp = bpy.data.meshes.new("_tmp")
        s.stack = [Matrix.Identity(4)]
        s.signs = []
        s.rng = random.Random(seed)
        # clear previous
        col = bpy.data.collections.get(name)
        if col:
            for o in list(col.objects):
                me = o.data
                bpy.data.objects.remove(o, do_unlink=True)
                if me and me.users == 0:
                    bpy.data.meshes.remove(me)
        else:
            col = bpy.data.collections.new(name)
            bpy.context.scene.collection.children.link(col)
        s.col = col

    def at(s, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        return _At(s, TRS(loc, rot, scale))

    def mi(s, mat):
        if mat not in s.mats:
            s.mats.append(mat)
        return s.mats.index(mat)

    def add(s, bm, mat, mtx=None, keep=False):
        m = s.stack[-1] @ mtx if mtx is not None else s.stack[-1]
        bm.transform(m)
        i = s.mi(mat)
        for f in bm.faces:
            if not keep:
                f.material_index = i
            f.smooth = True
        bm.to_mesh(s.tmp)
        bm.free()
        s.bm.from_mesh(s.tmp)

    # ---------- primitives (loc = centre of base unless c=True) ----------
    def box(s, size, loc=(0, 0, 0), rot=(0, 0, 0), mat="wood", bevel=0.0, taper=(1, 1), jitter=0.0, c=False, shear=(0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        sx, sy, sz = size
        for v in bm.verts:
            top = v.co.z > 0
            v.co.x *= sx * (taper[0] if top else 1)
            v.co.y *= sy * (taper[1] if top else 1)
            v.co.z = v.co.z * sz + (0 if c else sz / 2)
            if top:
                v.co.x += shear[0]; v.co.y += shear[1]
            if jitter:
                v.co += Vector((s.rng.uniform(-jitter, jitter), s.rng.uniform(-jitter, jitter), s.rng.uniform(-jitter, jitter)))
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, offset_type='OFFSET', segments=1, profile=0.5, affect='EDGES', clamp_overlap=True)
        s.add(bm, mat, TRS(loc, rot))

    def cyl(s, r, h, loc=(0, 0, 0), rot=(0, 0, 0), mat="wood", r2=None, segs=10, bevel=0.0, c=False, scale=(1, 1, 1)):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h)
        if not c:
            bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
        if bevel > 0:
            edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5]
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, offset_type='OFFSET', segments=1, profile=0.5, affect='EDGES', clamp_overlap=True)
        s.add(bm, mat, TRS(loc, rot, scale))

    def cone(s, r, h, loc=(0, 0, 0), rot=(0, 0, 0), mat="wood", segs=10, scale=(1, 1, 1)):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=True, segments=segs, radius1=r, radius2=0.0, depth=h)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        s.add(bm, mat, TRS(loc, rot, scale))

    def ball(s, r, loc=(0, 0, 0), mat="fruit_red", scale=(1, 1, 1), sub=1, rot=(0, 0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
        s.add(bm, mat, TRS(loc, rot, scale))

    def dome(s, r, h, loc=(0, 0, 0), rot=(0, 0, 0), mat="fabric_yellow", segs=8, rings=3, thick=0.0, mat2=None):
        """Parasol / dome: closed shell, base radius r, height h. droop pushes rim verts between ribs down."""
        bm = bmesh.new()
        top = bm.verts.new((0, 0, h))
        prev = None
        ringsv = []
        for j in range(1, rings + 1):
            t = j / rings
            rr = r * math.sin(t * math.pi / 2) ** 0.9
            zz = h * math.cos(t * math.pi / 2)
            ring = []
            for i in range(segs):
                a = 2 * math.pi * i / segs
                ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), zz)))
            ringsv.append(ring)
        m1 = s.mi(mat); m2 = s.mi(mat2 or mat)
        def F(i, vs):
            f = bm.faces.new(vs); f.material_index = m1 if i % 2 == 0 else m2
        for i in range(segs):
            F(i, (top, ringsv[0][i], ringsv[0][(i + 1) % segs]))
        for j in range(rings - 1):
            for i in range(segs):
                F(i, (ringsv[j][i], ringsv[j + 1][i], ringsv[j + 1][(i + 1) % segs], ringsv[j][(i + 1) % segs]))
        bot = bm.verts.new((0, 0, h * 0.55))
        last = ringsv[-1]
        low = [bm.verts.new((v.co.x * 0.97, v.co.y * 0.97, v.co.z - max(thick, 0.3))) for v in last]
        for i in range(segs):
            F(i, (last[i], low[i], low[(i + 1) % segs], last[(i + 1) % segs]))
            F(i, (low[i], bot, low[(i + 1) % segs]))
        s.add(bm, mat, TRS(loc, rot), keep=True)

    def tube(s, points, r, mat="metal", segs=6, caps=True, flat=1.0):
        pts = [Vector(p) for p in points]
        n = len(pts)
        rad = r if isinstance(r, (list, tuple)) else [r] * n
        bm = bmesh.new()
        tang = [(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(n)]
        t = tang[0]
        up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        nrm = (up - t * up.dot(t)).normalized()
        rings = []
        for i in range(n):
            t = tang[i]
            nrm = (nrm - t * nrm.dot(t)).normalized()
            b = t.cross(nrm)
            ring = []
            for k in range(segs):
                a = 2 * math.pi * k / segs
                ring.append(bm.verts.new(pts[i] + (nrm * math.cos(a) * flat + b * math.sin(a)) * rad[i]))
            rings.append(ring)
        for i in range(n - 1):
            for k in range(segs):
                bm.faces.new((rings[i][k], rings[i][(k + 1) % segs], rings[i + 1][(k + 1) % segs], rings[i + 1][k]))
        if caps:
            bm.faces.new(list(reversed(rings[0])))
            bm.faces.new(rings[-1])
        s.add(bm, mat)

    def sheet(s, width, length, loc=(0, 0, 0), rot=(0, 0, 0), mat="roof_tin", ridges=10, amp=0.45, thick=0.5):
        """Corrugated sheet: x = width (corrugated profile), y = length, origin at centre."""
        bm = bmesh.new()
        n = ridges * 2
        tops0, tops1, bot0, bot1 = [], [], [], []
        for i in range(n + 1):
            x = -width / 2 + width * i / n
            z = amp if i % 2 == 0 else -amp
            tops0.append(bm.verts.new((x, -length / 2, z)))
            tops1.append(bm.verts.new((x, length / 2, z)))
            bot0.append(bm.verts.new((x, -length / 2, -amp - thick)))
            bot1.append(bm.verts.new((x, length / 2, -amp - thick)))
        for i in range(n):
            bm.faces.new((tops0[i], tops0[i + 1], tops1[i + 1], tops1[i]))
            bm.faces.new((tops0[i + 1], tops0[i], bot0[i], bot0[i + 1]))
            bm.faces.new((tops1[i], tops1[i + 1], bot1[i + 1], bot1[i]))
        bm.faces.new((bot0[0], bot0[n], bot1[n], bot1[0])) if False else None
        # bottom: single quad using end verts + side quads
        bm.faces.new((bot0[0], bot1[0], bot1[n], bot0[n]))
        bm.faces.new((tops0[0], tops1[0], bot1[0], bot0[0]))
        bm.faces.new((tops1[n], tops0[n], bot0[n], bot1[n]))
        s.add(bm, mat, TRS(loc, rot))

    def prism(s, pts, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat="wall", bevel=0.0):
        """Convex polygon given in local XZ plane, extruded along +Y by depth (centred on y)."""
        bm = bmesh.new()
        a = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
        b = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
        n = len(pts)
        bm.faces.new(a)
        bm.faces.new(list(reversed(b)))
        for i in range(n):
            bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, offset_type='OFFSET', segments=1, profile=0.5, affect='EDGES', clamp_overlap=True)
        s.add(bm, mat, TRS(loc, rot))

    def mesh(s, verts, faces, mat, loc=(0, 0, 0), rot=(0, 0, 0), solid=0.0):
        bm = bmesh.new()
        vs = [bm.verts.new(v) for v in verts]
        for f in faces:
            bm.faces.new([vs[i] for i in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if solid:
            bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=solid)
        s.add(bm, mat, TRS(loc, rot))

    def sign(s, w, h, loc, rot=(0, 0, 0)):
        """Flat quad facing local -Y, centred at loc. Separate object, material 'sign', UV 0..1."""
        s.signs.append((w, h, s.stack[-1] @ TRS(loc, rot)))

    # ---------- finish ----------
    def finish(s, offset_x=0.0, sharp=50):
        bm = s.bm
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.faces.index_update()
        seen = set(); flip = []
        for f0 in bm.faces:
            if f0.index in seen: continue
            stack = [f0]; seen.add(f0.index); vol = 0; isl = []
            while stack:
                f = stack.pop(); isl.append(f); v = f.verts
                for i in range(1, len(v) - 1):
                    vol += v[0].co.dot(v[i].co.cross(v[i + 1].co))
                for e in f.edges:
                    for g in e.link_faces:
                        if g.index not in seen: seen.add(g.index); stack.append(g)
            if vol < 0: flip += isl
        if flip:
            bmesh.ops.reverse_faces(bm, faces=flip)
            print("flipped islands faces:", len(flip))
        me = bpy.data.meshes.new(s.name)
        bm.to_mesh(me)
        bm.free()
        bpy.data.meshes.remove(s.tmp)
        for mn in s.mats:
            me.materials.append(M(mn))
        ob = bpy.data.objects.new(s.name, me)
        s.col.objects.link(ob)
        me.set_sharp_from_angle(angle=R(sharp))
        mod = ob.modifiers.new("wn", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
        mod.weight = 60
        with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
            bpy.ops.object.modifier_apply(modifier=mod.name)
        for k, (w, h, mtx) in enumerate(s.signs):
            sm = bpy.data.meshes.new("sign_" + s.name)
            sb = bmesh.new()
            vs = [sb.verts.new(mtx @ Vector(p)) for p in ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))]
            f = sb.faces.new(vs)
            uv = sb.loops.layers.uv.new("UVMap")
            for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
                l[uv].uv = c
            sb.to_mesh(sm); sb.free()
            sm.materials.append(M("sign"))
            so = bpy.data.objects.new("sign_" + s.name + ("" if k == 0 else str(k)), sm)
            s.col.objects.link(so)
            so.parent = ob
        ob.location.x = offset_x
        me.calc_loop_triangles()
        tris = len(me.loop_triangles) + 2 * len(s.signs)
        xs = [v.co for v in me.vertices]
        mn = Vector((min(v.x for v in xs), min(v.y for v in xs), min(v.z for v in xs)))
        mx = Vector((max(v.x for v in xs), max(v.y for v in xs), max(v.z for v in xs)))
        print(f"{s.name}: tris={tris} dims={mx.x-mn.x:.1f}x{mx.y-mn.y:.1f}x{mx.z-mn.z:.1f} min={tuple(round(a,1) for a in mn)} max={tuple(round(a,1) for a in mx)} mats={s.mats + (['sign'] if s.signs else [])}")
        return ob


def export(name, outdir):
    ob = bpy.data.objects[name]
    os.makedirs(outdir, exist_ok=True)
    keep = ob.location.copy()
    ob.location = (0, 0, 0)
    kids = list(ob.children)
    names = [k.name for k in kids]
    for i, k in enumerate(kids):
        k.name = "sign" if i == 0 else f"sign{i+1}"
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    for k in kids:
        k.select_set(True)
    bpy.context.view_layer.objects.active = ob
    path = os.path.join(outdir, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_cameras=False, export_lights=False, export_animations=False)
    ob.location = keep
    for k, n in zip(kids, names):
        k.name = n
    me = ob.data
    me.calc_loop_triangles()
    print(f"{name}.glb {os.path.getsize(path)/1024:.1f} KB tris={len(me.loop_triangles) + 2*len(kids)}")


# ======================================================================
# LOT 2 additions (buildings, vehicles, characters, mango tree)
# ======================================================================
PALETTE.update({
    "glass_dark": (0x1C2730, 0.25, 0),
    "light_red": (0xE0281E, 0.5, 0),
    "skin": (0x70452A, 0.85, 0),
    "cloth": (0xFFFFFF, 0.9, 0),       # tintable (characters)
    "paint": (0xFFFFFF, 0.6, 0),       # tintable (minibus body)
    "pants": (0x2F4C80, 0.9, 0),
    "cap": (0xD9402B, 0.85, 0),
    "rust": (0x8C3A1E, 0.85, 0.2),
    "block": (0x7C7874, 0.95, 0),
    "leaf_light": (0x66BA3C, 0.85, 0),
})


def loft(p, rings, mat, caps=True, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    """Skin a list of closed rings (same vertex count each) into a closed shell."""
    bm = bmesh.new()
    vr = [[bm.verts.new(v) for v in ring] for ring in rings]
    n = len(rings[0])
    for i in range(len(vr) - 1):
        for k in range(n):
            bm.faces.new((vr[i][k], vr[i][(k + 1) % n], vr[i + 1][(k + 1) % n], vr[i + 1][k]))
    if caps:
        bm.faces.new(list(reversed(vr[0])))
        bm.faces.new(vr[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.add(bm, mat, TRS(loc, rot, scale))


def ring_x(x, hw, zb, zt, ct=1.0, cb=0.6, tw=1.0):
    """8-point chamfered rectangle in the YZ plane at station x (vehicle cross-section).
    hw half-width, zb/zt bottom/top, ct/cb top/bottom chamfer, tw top-width factor."""
    return [(x, -hw + cb, zb), (x, hw - cb, zb), (x, hw, zb + cb), (x, hw * tw, zt - ct),
            (x, hw * tw - ct, zt), (x, -hw * tw + ct, zt), (x, -hw * tw, zt - ct), (x, -hw, zb + cb)]


def ring_z(z, rx, ry, n=6, cx=0.0, cy=0.0, phase=0.0):
    """n-gon ellipse ring in the XY plane at height z (characters, trunks)."""
    return [(cx + rx * math.cos(phase + 2 * math.pi * k / n), cy + ry * math.sin(phase + 2 * math.pi * k / n), z) for k in range(n)]


def blob(p, r, loc, mat, scale=(1, 1, 1), sub=2, amp=0.2, freq=1.3, seed=0, rot=(0, 0, 0), flat=None):
    """Lumpy leaf mass: icosphere displaced by low-frequency noise. flat = z fraction (-1..1) below which the
    underside is squashed."""
    from mathutils import noise
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    off = Vector((seed * 7.31, seed * 3.17, seed * 5.53))
    for v in bm.verts:
        d = v.co.normalized()
        k = 1.0 + amp * noise.noise(d * freq + off) * 2.0
        co = d * k
        if flat is not None and co.z < flat:
            co.z = flat + (co.z - flat) * 0.35
        v.co = co * r
    p.add(bm, mat, TRS(loc, rot, scale))


def wheel_y(p, r, w, loc, tyre="dark", hub="chrome", segs=12, side=1):
    """Car wheel, axle along Y, centred at loc. side = +1/-1: which side the hubcap faces."""
    with p.at(loc, rot=(R(90), 0, 0)):
        p.cyl(r, w, (0, 0, 0), mat=tyre, segs=segs, bevel=r * 0.14, c=True)
        p.cyl(r * 0.62, 0.3, (0, 0, -side * (w / 2 + 0.05)), mat=hub, segs=10, c=True)
        p.cyl(r * 0.2, 0.3, (0, 0, -side * (w / 2 + 0.3)), mat=tyre, segs=6, c=True)


def run(name, outdir=None, offset_x=0.0):
    """Reload and build prop_<name>; export when outdir is given."""
    import importlib, sys
    mod = importlib.import_module("prop_" + name)
    importlib.reload(mod)
    ob = mod.build(offset_x)
    if outdir:
        export(name, outdir)
    return ob


# ======================================================================
# LOT 3 additions (station, hatchback, tropical plants, street furniture)
# ======================================================================
PALETTE.update({
    "flower_red": (0xE8371C, 0.8, 0),
    "flower_orange": (0xF66A1C, 0.8, 0),
    "bud_purple": (0x7A2B5E, 0.8, 0),
    "trunk_pale": (0xCDBFA2, 0.95, 0),
    "sack": (0xD9C592, 0.95, 0),
    "cloth_dark": (0x3A3632, 0.9, 0),
    "stem_green": (0x8FB84A, 0.85, 0),
})


def blade(p, origin, yaw, e0, bend, L, W, mat, n=8, prof=None, notch=None, cup=0.4, rib=0.35, pw=1.25, roll=0.0,
          zig=0.0, rib_mat=None, rib_w=0.45, tip=0.25):
    """Leaf / frond as a closed diamond-section shell (has thickness, no double-sided reliance).
    origin: base point; yaw: heading; e0: start elevation (rad); bend: total droop (rad); L length; W half-width.
    prof(t) -> width factor; notch {(station, side): factor} tears the edge; cup: how far edges hang below the rib;
    zig: alternate stations narrower (palm leaflets); roll: sideways tilt (rad)."""
    d = Vector((math.cos(yaw), math.sin(yaw), 0)); Z = Vector((0, 0, 1)); side0 = Z.cross(d)
    pos = Vector(origin)
    verts = []; faces = []
    ds = L / (n - 1)
    notch = notch or {}
    if prof is None:
        prof = lambda t: math.sin(math.pi * min(1, 0.1 + t * 0.9) ** 0.8) ** 0.7
    for i in range(n):
        t = i / (n - 1)
        e = e0 - bend * t ** pw
        tang = d * math.cos(e) + Z * math.sin(e)
        nrm0 = -d * math.sin(e) + Z * math.cos(e)
        side = side0 * math.cos(roll) + nrm0 * math.sin(roll)
        nrm = nrm0 * math.cos(roll) - side0 * math.sin(roll)
        w = W * prof(t)
        if zig and i % 2 == 1:
            w *= (1 - zig)
        if i == n - 1:
            w = min(w, tip)
        if i == 0:
            w = min(w, max(0.5, W * 0.12))
        wl = w * notch.get((i, 0), 1.0); wr = w * notch.get((i, 1), 1.0)
        adv = tang * (0.9 if (zig and i % 2 == 0) else 0)
        verts += [pos + nrm * (0.2 * w), pos + side * wl - nrm * cup * wl + adv, pos - side * wr - nrm * cup * wr + adv,
                  pos - nrm * (rib + 0.08 * w)]
        pos = pos + tang * ds
    for i in range(n - 1):
        a = i * 4; b = a + 4
        faces += [(a, b, b + 1, a + 1), (a, a + 2, b + 2, b), (a + 3, a + 1, b + 1, b + 3), (a + 3, b + 3, b + 2, a + 2)]
    faces += [(0, 1, 3), (0, 3, 2)]
    e = (n - 1) * 4
    faces += [(e, e + 3, e + 1), (e, e + 2, e + 3)]
    p.mesh(verts, faces, mat)
    if rib_mat:
        rv = []; rf = []
        for i in range(n):
            top = verts[i * 4]; c = verts[i * 4 + 3]
            l = verts[i * 4 + 1]; r_ = verts[i * 4 + 2]
            k = 1.0 - i / (n - 1) * 0.75
            up = (top - c).normalized()
            dl = (l - top); dr = (r_ - top)
            fl = min(1.0, rib_w * k / max(dl.length, 1e-4)); fr = min(1.0, rib_w * k / max(dr.length, 1e-4))
            rv += [top + up * rib_w * 0.9 * k, top + dl * fl - up * 0.04, top + dr * fr - up * 0.04]
        for i in range(n - 1):
            a = i * 3; b = a + 3
            rf += [(a, b, b + 1, a + 1), (a, a + 2, b + 2, b), (a + 1, b + 1, b + 2, a + 2)]
        rf += [(0, 1, 2), ((n - 1) * 3, (n - 1) * 3 + 2, (n - 1) * 3 + 1)]
        p.mesh(rv, rf, rib_mat)
    return pos


def export3(name, outdir):
    """Lot-3 export: sign children are named 'sign', 'sign.001', ... in the GLB."""
    ob = bpy.data.objects[name]
    os.makedirs(outdir, exist_ok=True)
    keep = ob.location.copy()
    ob.location = (0, 0, 0)
    kids = sorted(ob.children, key=lambda k: k.name)
    names = [k.name for k in kids]
    for i, k in enumerate(kids):
        k.name = "sign" if i == 0 else "sign.%03d" % i
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    for k in kids:
        k.select_set(True)
    bpy.context.view_layer.objects.active = ob
    path = os.path.join(outdir, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_cameras=False, export_lights=False, export_animations=False)
    ob.location = keep
    for k, n in zip(kids, names):
        k.name = n
    me = ob.data
    me.calc_loop_triangles()
    d = ob.dimensions
    print(f"{name}.glb {os.path.getsize(path)/1024:.1f} KB tris={len(me.loop_triangles) + 2*len(kids)} dims={d.x:.1f}x{d.y:.1f}x{d.z:.1f} mats={[m.name for m in me.materials] + (['sign'] if kids else [])}")


def run3(name, outdir=None, offset_x=0.0):
    import importlib
    mod = importlib.import_module("prop_" + name)
    importlib.reload(mod)
    ob = mod.build(offset_x)
    if outdir:
        export3(name, outdir)
    return ob
