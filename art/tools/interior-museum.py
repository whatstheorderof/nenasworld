# The museum, read in by make-interiors.py (it shares Room, M and the palette there).
# A tall hall: an aquarium along the west wall for her fish and sea creatures, glass cases for her bugs on the east
# wall, fossils on pedestals in the middle, her paintings in gold frames on the back wall. Every exhibit is its own
# group named Ex_<name> (spaces and commas become _), so the game shows only what she has given; Label_<name>
# markers are where the game puts each name plaque (facing the marker's -Y).
import re
from mathutils import Matrix

def san(k): return re.sub(r'[^A-Za-z0-9]+', '_', k).strip('_')

def museum():
    R = Room('Museum')
    W, D, H = 16.0, 13.0, 7.0
    x0, x1, y0, y1 = -W / 2, W / 2, -D / 2, D / 2
    CREAM, CREAM2, LILAC, NAVYM, GOLD, IVORY, STONE = 0xf3ede0, 0xd9d0c2, 0xe8e2f0, 0x2c3157, 0xd9b24a, 0xfffaf0, 0xc9bfae

    def glass(h, name, rgb=None):   # see-through: the game makes glass_* materials clear
        m = M(h, None); m2 = m.copy(); m2.name = name
        m2.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.3; m2.diffuse_color = (*srgb(h), 0.3)   # see-through, and so never merged with a solid material
        return m2
    WATER, PANE = glass(0x5fb4e0, 'glass_water'), glass(0xdff4ff, 'glass_pane')
    def put_glass(o, mat):
        o.data.materials.clear(); o.data.materials.append(mat); return o

    # ---- the hall: checked marble floor, lilac walls over a navy wainscot with a gold line, a skylight ----
    for i in range(16):
        for j in range(13):
            R.box((x0 + i + 0.5, y0 + j + 0.5, -0.05), (1.0, 1.0, 0.1), CREAM if (i + j) % 2 else CREAM2)
    for (cx, cy, sx, sy) in ((0, y1 + 0.1, W + 0.4, 0.2), (0, y0 - 0.1, W + 0.4, 0.2), (x0 - 0.1, 0, 0.2, D), (x1 + 0.1, 0, 0.2, D)):
        R.box((cx, cy, H / 2), (sx, sy, H), LILAC)
        inx = -0.11 if cx > 0 and sx < 1 else 0.11 if cx < 0 and sx < 1 else 0; iny = -0.11 if cy > 0 and sy < 1 else 0.11 if cy < 0 and sy < 1 else 0
        R.box((cx + inx * 0.9, cy + iny * 0.9, 0.6), (sx if sx > 1 else 0.04, sy if sy > 1 else 0.04, 1.2), NAVYM)
        R.box((cx + inx * 1.0, cy + iny * 1.0, 1.22), (sx if sx > 1 else 0.08, sy if sy > 1 else 0.08, 0.06), GOLD)
        R.box((cx + inx * 1.0, cy + iny * 1.0, H - 0.25), (sx if sx > 1 else 0.3, sy if sy > 1 else 0.3, 0.3), IVORY)   # cornice
    for (cx, cy, sx, sy) in ((0, y0 + 2.6, W + 0.4, 5.2), (0, y1 - 2.6, W + 0.4, 5.2), (x0 + 2.7, 0, 5.4, 2.6), (x1 - 2.7, 0, 5.4, 2.6)):
        R.box((cx, cy, H + 0.1), (sx, sy, 0.2), IVORY)   # ceiling round a skylight in the middle
    R.box((0, 0, H + 0.05), (5.4, 2.6, 0.1), 0xcfeeff, glow='glow_window')
    for i in range(4): R.box((-2.7 + (i + 0.5) * 1.35, 0, H - 0.05), (0.1, 2.6, 0.1), IVORY)
    R.cyl((0, 1.5, 0.02), 3.4, 0.03, NAVYM, verts=32); R.cyl((0, 1.5, 0.035), 3.2, 0.03, GOLD, verts=32); R.cyl((0, 1.5, 0.05), 3.05, 0.03, 0x3a4170, verts=32)   # a round rug under the fossils

    # ---- the front doors (you leave this way), a fanlight, the doormat ----
    R.box((0, y0 + 0.02, 1.5), (2.2, 0.12, 3.0), NAVYM); R.box((0, y0 + 0.08, 1.5), (0.05, 0.1, 3.0), GOLD)
    for s in (-1, 1): R.box((s * 0.25, y0 + 0.12, 1.4), (0.06, 0.08, 0.3), GOLD); R.box((s * 1.2, y0 + 0.1, 1.6), (0.18, 0.14, 3.3), IVORY)
    R.box((0, y0 + 0.1, 3.25), (2.6, 0.14, 0.2), IVORY); R.cyl((0, y0 + 0.06, 3.35), 1.0, 0.05, 0xcfeeff, glow='glow_window', rot=(math.pi / 2, 0, 0), verts=20, r2=1.0)
    R.box((0, y0 + 0.08, 3.35), (2.2, 0.16, 0.02), IVORY)
    R.box((0, y0 + 0.9, 0.02), (2.4, 1.1, 0.04), 0x8a2a3a); R.box((0, y0 + 0.9, 0.03), (2.1, 0.85, 0.04), 0xc9445a)
    R.marker('ExitDoor', (0, y0 + 0.3, 0)); R.marker('Spawn', (0, y0 + 1.5, 0), 0)

    # ---- the front desk with a guest book and a bell, a donation box, benches and palms ----
    R.box((-4.6, y0 + 2.2, 0.55), (2.6, 0.8, 1.1), 0x8a5a3a); R.box((-4.6, y0 + 2.2, 1.12), (2.8, 0.95, 0.06), GOLD)
    R.box((-4.6, y0 + 1.79, 0.55), (2.4, 0.02, 0.8), 0x6b4429)
    R.box((-4.9, y0 + 2.2, 1.18), (0.6, 0.42, 0.06), IVORY); R.box((-4.9, y0 + 2.2, 1.215), (0.02, 0.42, 0.01), 0x8a2a3a)
    R.ball((-3.9, y0 + 2.2, 1.2), (0.12, 0.12, 0.09), GOLD); R.ball((-3.9, y0 + 2.2, 1.3), (0.03, 0.03, 0.03), GOLD)
    R.box((4.6, y0 + 2.0, 0.45), (0.8, 0.8, 0.9), NAVYM); R.box((4.6, y0 + 2.0, 1.2), (0.7, 0.7, 0.6), 0xdff4ff)
    for k in range(9): R.cyl((4.4 + (k % 3) * 0.2, y0 + 1.85 + (k // 3) * 0.15, 0.95 + (k % 2) * 0.02), 0.07, 0.02, GOLD, verts=10)
    def bench(x, y, rz):
        e = bpy.data.objects.new('bench', None); scene.collection.objects.link(e); e.parent = R.group('Room'); e.location = (x, y, 0); e.rotation_euler = (0, 0, rz)
        for (lx, ly, lz, sx, sy, sz, c) in ((0, 0, 0.45, 2.2, 0.6, 0.1, 0x8a5a3a), (-0.95, 0, 0.22, 0.12, 0.5, 0.44, NAVYM), (0.95, 0, 0.22, 0.12, 0.5, 0.44, NAVYM)):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(lx, ly, lz)); o = bpy.context.object; o.scale = (sx, sy, sz); o.data.materials.append(M(c)); o.parent = e
    bench(-4.6, 1.4, math.pi / 2); bench(4.6, 1.4, math.pi / 2)
    for (x, y) in ((x0 + 0.6, y0 + 0.6), (x1 - 0.6, y0 + 0.6), (x0 + 0.6, y1 - 0.6), (x1 - 0.6, y1 - 0.6)):
        R.cyl((x, y, 0.35), 0.32, 0.7, NAVYM, r2=0.26, verts=10); R.cyl((x, y, 0.72), 0.34, 0.06, GOLD, verts=10)
        for k in range(6): R.ball((x + math.cos(k) * 0.25, y + math.sin(k) * 0.25, 1.3 + k * 0.12), (0.4, 0.12, 0.08), 0x3fae6a if k % 2 else 0x5fc47a, seg=8, rings=5)
        R.cyl((x, y, 1.0), 0.05, 0.9, 0x8a5a3a, verts=6)
    for (x, y) in ((-4.8, -2.6), (4.8, -2.6), (-4.8, 5.0), (4.8, 5.0)):   # four columns with gold capitals
        R.cyl((x, y, 0.15), 0.5, 0.3, IVORY, verts=12); R.cyl((x, y, H / 2), 0.32, H - 0.6, IVORY, verts=12); R.cyl((x, y, H - 0.45), 0.5, 0.3, GOLD, verts=12)

    def plaque(key, loc, rz):   # a little board; the game writes the name on it
        e = R.marker('Label_' + san(key), loc, rz)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.012, 0)); o = bpy.context.object; o.scale = (0.5, 0.02, 0.26); o.data.materials.append(M(GOLD)); o.parent = e
    def exhibit(key, loc, rot=None, mat=None):
        e = bpy.data.objects.new('Ex_' + san(key), None); scene.collection.objects.link(e); e.parent = R.root; e.location = loc
        if mat is not None: e.matrix_basis = Matrix.Translation(loc) @ mat.to_4x4()
        elif rot: e.rotation_euler = rot
        return e
    def P(e, kind, loc, size, color, glow=None, rot=(0, 0, 0), **kw):   # a part of an exhibit, placed in the exhibit's own space
        if kind == 'box': bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size
        elif kind == 'ball': bpy.ops.mesh.primitive_uv_sphere_add(segments=kw.get('seg', 12), ring_count=kw.get('rings', 8), radius=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size
        else: bpy.ops.mesh.primitive_cone_add(vertices=kw.get('verts', 10), radius1=size[0], radius2=size[1], depth=size[2], location=loc, rotation=rot); o = bpy.context.object
        o.data.materials.append(M(color, glow)); [setattr(p, 'use_smooth', False) for p in o.data.polygons]; o.parent = e; return o

    # ---- the aquarium along the west wall ----
    ta, tb = -3.9, 5.5
    tl = tb - ta; tm = (ta + tb) / 2; tx = x0 + 0.85
    R.box((tx, tm, 0.35), (1.7, tl + 0.3, 0.7), NAVYM); R.box((tx + 0.86, tm, 0.72), (0.04, tl + 0.3, 0.06), GOLD)
    R.box((tx, tm, 3.25), (1.75, tl + 0.35, 0.3), NAVYM); R.box((tx + 0.88, tm, 3.12), (0.04, tl + 0.35, 0.06), GOLD)
    for y in (ta - 0.1, tb + 0.1): R.box((tx, y, 1.9), (1.7, 0.1, 2.4), NAVYM)
    R.box((tx, tm, 0.78), (1.6, tl, 0.16), 0xf2dcae)   # sand
    put_glass(R.box((tx - 0.02, tm, 1.95), (1.56, tl - 0.04, 2.2), 0x5fb4e0), WATER)
    put_glass(R.box((tx + 0.82, tm, 1.9), (0.03, tl, 2.4), 0xdff4ff), PANE)
    for k in range(16):   # weed, coral and stones
        y = ta + 0.3 + k * (tl - 0.6) / 15
        R.cyl((x0 + 0.25 + (k % 3) * 0.12, y, 1.3 + (k % 4) * 0.12), 0.08, 0.9 + (k % 4) * 0.25, 0x3fae6a if k % 2 else 0x2f8f5a, r2=0.01, verts=5)
        if k % 3 == 0: R.ball((x0 + 0.5, y + 0.2, 0.95), (0.22, 0.18, 0.14), 0x8a8f9a, seg=7, rings=5)
        if k % 4 == 1: R.cyl((x0 + 0.45, y - 0.15, 1.0), 0.04, 0.4, 0xff8fa8, verts=5, rot=(0.3, 0.2, 0))
    R.marker('Light_tank', (tx, tm - 2, 2.9)); R.marker('Light_tank2', (tx, tm + 2.5, 2.9))

    FISH = {   # body colour, belly, length
        'minnow': (0x9aa8a0, 0xe8eee8, 0.22), 'trout': (0x8a9a6a, 0xf0d8b8, 0.4), 'pike': (0x5f7a3a, 0xdde0b0, 0.6), 'salmon': (0xb8bcc8, 0xff9f8a, 0.5),
        'golden trout': (0xf2b632, 0xffe48a, 0.42), 'herring': (0x7fa3c4, 0xeef4ff, 0.3), 'mackerel': (0x2f7f9a, 0xe8f0f4, 0.36), 'flounder': (0xa8906a, 0xd8c8a8, 0.42)}
    order = ['minnow', 'trout', 'pike', 'salmon', 'golden trout', 'herring', 'mackerel', 'flounder', 'squid', 'lanternfish', 'moon ray', 'sea star', 'urchin', 'scallop', 'sea cucumber', 'pearl oyster']
    for i, key in enumerate(order):
        y = ta + 0.35 + i * (tl - 0.7) / 15
        plaque(key, (tx + 0.87, y, 0.38), math.pi / 2)
        sea = i >= 11
        e = exhibit(key, (x0 + 0.85, y, 0.92 if sea else 1.35 + (i % 3) * 0.62))
        if key in FISH:
            c, b, L = FISH[key]
            if key == 'flounder':
                P(e, 'ball', (0, 0, 0), (0.24, L / 2, 0.05), c); P(e, 'ball', (0.08, 0.1, 0.04), (0.03, 0.03, 0.03), 0x1a1a24); P(e, 'cone', (0, -L / 2 - 0.06, 0), (0.1, 0.01, 0.14), c, rot=(math.pi / 2, 0, 0), verts=4)
            else:
                P(e, 'ball', (0, 0, 0), (L * 0.22, L / 2, L * 0.25), c); P(e, 'ball', (0, 0.02, -L * 0.08), (L * 0.18, L * 0.4, L * 0.15), b)
                P(e, 'cone', (0, -L / 2 - L * 0.12, 0), (L * 0.22, 0.01, L * 0.3), c, rot=(-math.pi / 2, 0, 0), verts=4)
                P(e, 'cone', (0, 0, L * 0.25), (L * 0.12, 0.01, L * 0.18), c, verts=4)
                for s in (-1, 1): P(e, 'ball', (s * L * 0.18, L * 0.32, L * 0.06), (0.025, 0.025, 0.025), 0x1a1a24, seg=6, rings=4)
                if key == 'golden trout': P(e, 'ball', (0, 0, 0), (L * 0.23, L / 2 * 0.9, L * 0.1), 0xfff2b0, glow='glow_gold')
                if key == 'mackerel':
                    for k in range(4): P(e, 'box', (0, -L * 0.25 + k * L * 0.15, L * 0.18), (L * 0.2, 0.02, L * 0.12), 0x1f3a5a)
        elif key == 'squid':
            P(e, 'cone', (0, 0.12, 0), (0.1, 0.02, 0.3), 0xf2b0b8, rot=(-math.pi / 2, 0, 0), verts=8); P(e, 'ball', (0, -0.05, 0), (0.1, 0.1, 0.1), 0xf2b0b8)
            for k in range(6): a = k * math.pi / 3; P(e, 'cone', (math.cos(a) * 0.05, -0.2, math.sin(a) * 0.05), (0.02, 0.005, 0.25), 0xe89aa6, rot=(math.pi / 2, 0, 0), verts=4)
            for s in (-1, 1): P(e, 'ball', (s * 0.09, -0.04, 0.03), (0.03, 0.03, 0.03), 0x1a1a24, seg=6, rings=4)
        elif key == 'lanternfish':
            P(e, 'ball', (0, 0, 0), (0.08, 0.15, 0.09), 0x2b3047); P(e, 'cone', (0, -0.19, 0), (0.07, 0.01, 0.1), 0x2b3047, rot=(-math.pi / 2, 0, 0), verts=4)
            P(e, 'cone', (0, 0.15, 0.12), (0.01, 0.005, 0.18), 0x2b3047, rot=(0.8, 0, 0), verts=4); P(e, 'ball', (0, 0.23, 0.18), (0.035, 0.035, 0.035), 0xbfffe0, glow='glow_lure')
            for k in range(4): P(e, 'ball', (0.07, -0.08 + k * 0.05, -0.03), (0.012, 0.012, 0.012), 0x9fd8ff, glow='glow_lure', seg=5, rings=3)
        elif key == 'moon ray':
            P(e, 'cone', (0, 0, 0), (0.45, 0.0, 0.06), 0xdfe6f2, verts=4, rot=(0, 0, math.pi / 4)); P(e, 'cone', (0, -0.45, 0), (0.02, 0.005, 0.5), 0xbfc8d8, rot=(math.pi / 2, 0, 0), verts=4)
            P(e, 'cone', (0, 0, 0.02), (0.2, 0.0, 0.04), 0xfff8e0, verts=4, rot=(0, 0, math.pi / 4), glow='glow_moon')
        elif key == 'sea star':
            for k in range(5): a = k * 2 * math.pi / 5; P(e, 'cone', (math.cos(a) * 0.1, math.sin(a) * 0.1, 0), (0.06, 0.01, 0.22), 0xf2792e, rot=(0, math.pi / 2, a), verts=5)
            P(e, 'ball', (0, 0, 0), (0.08, 0.08, 0.04), 0xf2792e)
        elif key == 'urchin':
            P(e, 'ball', (0, 0, 0.06), (0.12, 0.12, 0.1), 0x5a3a7a)
            for k in range(14): a, b2 = k * 2.4, 0.3 + (k % 4) * 0.35; d = (math.cos(a) * math.sin(b2 * 2), math.sin(a) * math.sin(b2 * 2), math.cos(b2 * 2) * 0.8); P(e, 'cone', (d[0] * 0.16, d[1] * 0.16, 0.06 + d[2] * 0.14), (0.015, 0.0, 0.16), 0x3a2a5a, rot=(math.acos(max(-1, min(1, d[2]))), 0, math.atan2(d[1], d[0]) + math.pi / 2), verts=4)
        elif key == 'scallop':
            for k in range(7): a = -0.9 + k * 0.3; P(e, 'cone', (math.sin(a) * 0.08, math.cos(a) * 0.08, 0.04), (0.04, 0.01, 0.2), 0xffc6a0 if k % 2 else 0xffa88a, rot=(0, 0, -a), verts=4)
            P(e, 'box', (0, -0.05, 0.02), (0.1, 0.06, 0.04), 0xffa88a)
        elif key == 'sea cucumber':
            for k in range(5): P(e, 'ball', (0, -0.2 + k * 0.1, 0.05), (0.08, 0.08, 0.06), 0x8a4a3a if k % 2 else 0xa85a44, seg=8, rings=5)
        elif key == 'pearl oyster':
            P(e, 'ball', (0, 0, 0.03), (0.18, 0.15, 0.04), 0x8a8a9a); P(e, 'ball', (0, 0.06, 0.12), (0.18, 0.15, 0.04), 0x9a9aaa, rot=(0.6, 0, 0))
            P(e, 'ball', (0, 0, 0.08), (0.05, 0.05, 0.05), 0xfff6f0, glow='glow_pearl')

    # ---- glass cases of bugs on the east wall ----
    BUGS = ['ladybird', 'blue butterfly', 'cricket', 'stag beetle', 'firefly', 'snow moth', 'pond skater', 'emerald dragonfly', 'railroad worm', 'fire beetle', 'candle beetle', 'cucubano', 'glowing cockroach', 'soldier beetle']
    pin = Matrix(((0, 0, -1), (-1, 0, 0), (0, 1, 0)))   # bugs are made lying (back up, head +Y); this hangs them on the case's back board, back to you, head up
    for i, key in enumerate(BUGS):
        row, col = i // 7, i % 7
        y, z = -3.9 + col * 1.3, 1.45 + (1 - row) * 1.25
        R.box((x1 - 0.14, y, z), (0.26, 0.95, 0.95), 0x8a5a3a); R.box((x1 - 0.27, y, z), (0.02, 0.8, 0.8), 0xfff6e0)
        put_glass(R.box((x1 - 0.28, y, z), (0.02, 0.86, 0.86), 0xdff4ff), PANE)
        plaque(key, (x1 - 0.03, y, z - 0.62), -math.pi / 2)
        e = exhibit(key, (x1 - 0.29, y, z), mat=pin)
        def beetle(c, spots=None, glow_col=None, l=0.16, w=0.11, horns=False, stripe=None):
            P(e, 'ball', (0, 0, 0.02), (w, l, 0.05), c); P(e, 'ball', (0, l * 0.95, 0.02), (w * 0.55, w * 0.45, 0.04), 0x1a1a24)
            if stripe: P(e, 'box', (0, 0, 0.065), (0.012, l * 1.8, 0.01), stripe)
            for s in (-1, 1):
                for k in range(3): P(e, 'box', (s * (w + 0.04), -0.05 + k * 0.06, 0), (0.08, 0.012, 0.012), 0x1a1a24, rot=(0, 0, s * (0.3 - k * 0.3)))
                P(e, 'box', (s * 0.04, l * 1.25 + 0.04, 0.02), (0.01, 0.09, 0.01), 0x1a1a24, rot=(0, 0, s * 0.4))
                if horns: P(e, 'cone', (s * 0.04, l * 1.35, 0.02), (0.025, 0.005, 0.14), 0x4a2a1a, rot=(-math.pi / 2, 0, -s * 0.35), verts=4)
            for (sx, sy) in (spots or []): P(e, 'ball', (sx, sy, 0.06), (0.022, 0.022, 0.01), 0x1a1a24, seg=6, rings=4)
            if glow_col: P(e, 'ball', (0, -l * 0.6, 0.03), (w * 0.8, l * 0.4, 0.04), glow_col, glow='glow_bug_' + format(glow_col, '06x'))
        def winged(c, c2, l=0.12, span=0.3, body=0x2b3047, four=False):
            P(e, 'ball', (0, 0, 0.02), (0.025, l, 0.025), body)
            for s in (-1, 1):
                P(e, 'ball', (s * span * 0.5, 0.04, 0.0), (span * 0.45, 0.12 if not four else 0.04, 0.01), c, rot=(0, 0, s * 0.2))
                P(e, 'ball', (s * span * 0.4, -0.08 if not four else -0.03, 0.0), (span * (0.35 if not four else 0.42), 0.09 if not four else 0.035, 0.01), c2, rot=(0, 0, -s * 0.2))
                P(e, 'box', (s * 0.03, l + 0.05, 0.02), (0.008, 0.1, 0.008), body, rot=(0, 0, s * 0.4))
        if key == 'ladybird': beetle(0xe8302c, spots=[(0.04, 0.03), (-0.04, 0.03), (0.05, -0.06), (-0.05, -0.06), (0, -0.1)], l=0.12, w=0.1, stripe=0x1a1a24)
        elif key == 'blue butterfly': winged(0x4a8fe8, 0x7fb4ff, span=0.36)
        elif key == 'cricket':
            beetle(0x5a8a3a, l=0.2, w=0.07)
            for s in (-1, 1): P(e, 'box', (s * 0.08, -0.12, 0.04), (0.02, 0.22, 0.02), 0x4a7a2a, rot=(0, 0, s * 0.25))
        elif key == 'stag beetle': beetle(0x4a2a1a, l=0.18, w=0.11, horns=True)
        elif key == 'firefly': beetle(0x3a3a2a, l=0.13, w=0.07, glow_col=0xfff07a)
        elif key == 'snow moth': winged(0xf6f4ee, 0xe6e2da, span=0.32, body=0xd8d4ca)
        elif key == 'pond skater':
            P(e, 'ball', (0, 0, 0.02), (0.025, 0.14, 0.025), 0x3a3a46)
            for s in (-1, 1):
                for k, a in enumerate((0.6, 1.4, 2.4)): P(e, 'box', (s * math.sin(a) * 0.14, math.cos(a) * 0.14, 0), (0.008, 0.28, 0.008), 0x3a3a46, rot=(0, 0, -s * a))
        elif key == 'emerald dragonfly':
            P(e, 'box', (0, -0.12, 0.02), (0.03, 0.34, 0.03), 0x2fbf7a); P(e, 'ball', (0, 0.1, 0.02), (0.045, 0.06, 0.04), 0x2fbf7a)
            for s in (-1, 1): P(e, 'ball', (s * 0.03, 0.14, 0.04), (0.03, 0.03, 0.03), 0x1f6f4a, seg=6, rings=4)
            winged(0xdff8ff, 0xcfeff8, l=0.02, span=0.42, body=0x2fbf7a, four=True)
        elif key == 'railroad worm':
            for k in range(8): P(e, 'ball', (0, -0.21 + k * 0.06, 0.02), (0.04, 0.035, 0.035), 0x6a4a3a, seg=8, rings=5)
            for k in range(8):
                for s in (-1, 1): P(e, 'ball', (s * 0.035, -0.21 + k * 0.06, 0.04), (0.012, 0.012, 0.012), 0x9aff7a if k else 0xff5a3a, glow='glow_worm_' + ('g' if k else 'r'), seg=5, rings=3)
        elif key == 'fire beetle': beetle(0x5a3a2a, l=0.15, w=0.09, glow_col=0xff9a3a)
        elif key == 'candle beetle': beetle(0x2a2a2a, l=0.13, w=0.08, glow_col=0xfff2c0)
        elif key == 'cucubano':
            beetle(0x4a3a2a, l=0.15, w=0.08)
            for s in (-1, 1): P(e, 'ball', (s * 0.05, 0.12, 0.05), (0.022, 0.022, 0.02), 0x9aff7a, glow='glow_cucubano', seg=6, rings=4)
        elif key == 'glowing cockroach': beetle(0x6a4a2a, l=0.18, w=0.1, glow_col=0x9affd0)
        elif key == 'soldier beetle': beetle(0xf2792e, l=0.16, w=0.07, stripe=0x1a1a24)
    R.marker('Light_bugs', (x1 - 2.2, 0.0, 3.2))

    # ---- her paintings on the back wall, in gold frames over a pale backing (so an empty frame looks waiting) ----
    ART = ['Pond at Dusk', 'Fence, Forty Planks', 'Portrait of a Fish', 'The Long Night', 'Two Tents', 'Sea, Mostly']
    for i, key in enumerate(ART):
        x = -5.5 + i * 2.2; z = 2.7
        R.box((x, y1 - 0.04, z), (1.86, 0.06, 1.42), GOLD); R.box((x, y1 - 0.075, z), (1.62, 0.02, 1.18), 0xf6f0e2)
        R.box((x, y1 - 0.05, z + 0.86), (0.08, 0.04, 0.3), GOLD)   # a picture light
        R.box((x, y1 - 0.15, z + 0.98), (0.5, 0.16, 0.06), GOLD); R.box((x, y1 - 0.15, z + 0.94), (0.4, 0.1, 0.02), 0xfff3c4, glow='glow_lamp')
        plaque(key, (x, y1 - 0.03, z - 1.0), 0)
        e = exhibit(key, (x, y1 - 0.1, z))
        def flat(px, pz, w, h, c, layer=1, glow=None, rot=0): return P(e, 'box', (px, -0.004 * layer, pz), (w, 0.006, h), c, glow=glow, rot=(0, rot, 0))
        def disc(px, pz, r, c, layer=2, glow=None): return P(e, 'cone', (px, -0.004 * layer, pz), (r, r, 0.006), c, glow=glow, rot=(math.pi / 2, 0, 0), verts=16)
        CW, CH = 1.58, 1.14
        if key == 'Pond at Dusk':
            flat(0, 0.28, CW, 0.58, 0xf2a65a); flat(0, -0.05, CW, 0.2, 0xe88aa0, 2); disc(0.3, 0.12, 0.16, 0xffe48a, 3, glow='glow_sun')
            flat(0, -0.36, CW, 0.42, 0x3a8a5a, 2); P(e, 'ball', (0, -0.016, -0.32), (0.55, 0.004, 0.16), 0x2a3f7a)
            for k in range(7): flat(-0.7 + k * 0.08, -0.25, 0.012, 0.3 + (k % 3) * 0.08, 0x2a5a3a, 5)
        elif key == 'Fence, Forty Planks':
            flat(0, 0.15, CW, 0.84, 0x9fd8ff); flat(0, -0.42, CW, 0.3, 0x5fc47a, 2)
            for k in range(40): flat(-0.76 + k * 0.039, -0.2, 0.03, 0.5, 0xb07a50 if k % 2 else 0xc89a6a, 3)
            flat(0, -0.08, CW, 0.03, 0x8a5a3a, 4); flat(0, -0.32, CW, 0.03, 0x8a5a3a, 4)
        elif key == 'Portrait of a Fish':
            flat(0, 0, CW, CH, 0x2f5a4a); P(e, 'ball', (0, -0.012, 0), (0.42, 0.004, 0.24), 0xf2792e); P(e, 'cone', (-0.5, -0.012, 0), (0.18, 0.01, 0.006), 0xf2792e, rot=(math.pi / 2, 0, 0), verts=3)
            disc(0.22, 0.06, 0.05, 0xffffff, 4); disc(0.23, 0.06, 0.025, 0x1a1a24, 5); flat(0, -0.48, 0.5, 0.06, 0xd9b24a, 3)
        elif key == 'The Long Night':
            flat(0, 0, CW, CH, 0x1a2350); disc(0.45, 0.3, 0.16, 0xfff3c4, 3, glow='glow_moon'); disc(0.52, 0.34, 0.14, 0x1a2350, 4)
            import random as _r; rr = _r.Random(5)
            for k in range(40): flat(rr.uniform(-0.75, 0.75), rr.uniform(-0.5, 0.52), 0.018, 0.018, 0xfff6c0, 4, glow='glow_star')
        elif key == 'Two Tents':
            flat(0, 0.15, CW, 0.84, 0x6a4a9a); flat(0, -0.38, CW, 0.38, 0x3a6a4a, 2)
            for (px, c) in ((-0.35, 0xe8452c), (0.3, 0xf2c23a)): P(e, 'cone', (px, -0.012, -0.08), (0.28, 0.0, 0.006), c, rot=(math.pi / 2, 0, 0), verts=3)
            disc(-0.02, -0.4, 0.05, 0xffb03a, 4, glow='glow_fire')
        elif key == 'Sea, Mostly':
            flat(0, 0.5, CW, 0.14, 0xcfeeff); flat(0, -0.07, CW, 1.0, 0x2f6fb0, 2)
            for k in range(9): flat(-0.3 + (k % 3) * 0.25, 0.3 - k * 0.1, 0.4, 0.012, 0x7fb4e8, 3)
            flat(0.5, 0.42, 0.08, 0.04, 0xffffff, 4)
    R.marker('Light_art', (-2.75, y1 - 2.2, 4.0)); R.marker('Light_art2', (2.75, y1 - 2.2, 4.0))

    # ---- fossils on pedestals in the middle ----
    FOSSILS = ['ammonite', 'trilobite', 'fern imprint', 'old tooth', 'giant feather', 'tiny skull']
    for i, key in enumerate(FOSSILS):
        x, y = -3.0 + (i % 3) * 3.0, 0.3 + (i // 3) * 2.5
        R.box((x, y, 0.5), (0.9, 0.9, 1.0), NAVYM); R.box((x, y, 1.02), (1.0, 1.0, 0.06), GOLD); R.box((x, y, 0.04), (1.0, 1.0, 0.08), GOLD)
        plaque(key, (x, y - 0.465, 0.62), 0)
        e = exhibit(key, (x, y, 1.05))
        BONE, ROCK = 0xe8dcc0, 0xb8a888
        if key == 'ammonite':
            P(e, 'box', (0, 0, 0.04), (0.3, 0.2, 0.08), 0x8a5a3a)
            for k in range(14): a = k * 0.55; r = 0.04 + k * 0.012; P(e, 'ball', (math.cos(a) * r, 0, 0.32 + math.sin(a) * r), (0.03 + k * 0.006, 0.05, 0.03 + k * 0.006), 0xc9a878 if k % 2 else 0xb89868, seg=8, rings=5)
        elif key == 'trilobite':
            P(e, 'ball', (0, 0, 0.05), (0.16, 0.24, 0.05), ROCK); P(e, 'ball', (0, 0.18, 0.06), (0.15, 0.09, 0.05), 0xa89878)
            for k in range(7): P(e, 'box', (0, -0.15 + k * 0.045, 0.09), (0.3, 0.018, 0.02), 0x8a7a5a)
            P(e, 'box', (0, 0, 0.1), (0.05, 0.4, 0.03), 0x9a8a6a)
        elif key == 'fern imprint':
            P(e, 'box', (0, 0, 0.04), (0.3, 0.2, 0.08), 0x8a5a3a); s2 = P(e, 'box', (0, 0, 0.32), (0.5, 0.08, 0.5), ROCK, rot=(-0.15, 0, 0))
            for k in range(9): P(e, 'box', (0, -0.05, 0.15 + k * 0.04), (0.04 + (8 - k) * 0.035, 0.01, 0.012), 0x6a5a3a, rot=(-0.15, 0, 0))
            P(e, 'box', (0, -0.05, 0.32), (0.012, 0.01, 0.42), 0x6a5a3a, rot=(-0.15, 0, 0))
        elif key == 'old tooth':
            P(e, 'box', (0, 0, 0.04), (0.3, 0.2, 0.08), 0x8a5a3a); P(e, 'cone', (0, 0, 0.3), (0.09, 0.015, 0.42), 0xf6eed8, rot=(0.15, 0, 0), verts=8)
        elif key == 'giant feather':
            P(e, 'box', (0, 0, 0.04), (0.3, 0.2, 0.08), 0x8a5a3a); P(e, 'ball', (0, 0, 0.45), (0.14, 0.02, 0.4), 0xd8c8a0, rot=(0, 0.25, 0)); P(e, 'box', (0, -0.02, 0.4), (0.015, 0.02, 0.85), 0xa8986a, rot=(0, 0.25, 0))
        elif key == 'tiny skull':
            P(e, 'box', (0, 0, 0.04), (0.3, 0.2, 0.08), 0x8a5a3a); P(e, 'ball', (0, 0, 0.2), (0.1, 0.12, 0.09), BONE); P(e, 'cone', (0, 0.18, 0.18), (0.04, 0.005, 0.16), BONE, rot=(-math.pi / 2, 0, 0), verts=6)
            for s in (-1, 1): P(e, 'ball', (s * 0.065, 0.06, 0.22), (0.035, 0.035, 0.035), 0x3a3238, seg=6, rings=4)
    R.marker('Light_hall', (0, 1.5, 4.5)); R.marker('Light_door', (0, y0 + 2.5, 3.5))

    # join the hall's fixed parts by material, so the room draws in a few pieces rather than hundreds
    room = R.group('Room'); by_mat = {}
    for o in list(room.children):
        if o.type == 'MESH' and len(o.data.materials) == 1 and not o.data.materials[0].name.startswith('glass_'): by_mat.setdefault(o.data.materials[0].name, []).append(o)
    for mats, objs in by_mat.items():
        if len(objs) < 2: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    return R
