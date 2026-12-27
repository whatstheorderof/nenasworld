# The insides of the other seven buildings, built in Blender (bpy): Library, Studio, Shop, Clothes Shop, Igloo, Observatory, Lighthouse.
#   python make-rooms.py -- <out.blend> <out-dir> [<preview-dir>]
# Each room is written to its own room-<name>.glb, so a visitor only downloads the ones they walk into.
# Same rules as make-interiors.py: rooms face -Y for the front door (= +Z in the game). Markers the game reads:
#   Spawn, ExitDoor, Light_*, Nena_<spot>, Keeper_<animal> (who runs the place), Panel_<what> (the game draws on these)
#   parts named Spin_* turn slowly. Materials: glow_window* follow the sky outside, glow_star* come out at night, glass_* are see-through.
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, Euler, Matrix
args = sys.argv[sys.argv.index('--') + 1:]
OUT_BLEND, OUT_DIR, PREVIEW = args[0], args[1], args[2] if len(args) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; pi = math.pi

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
MATS = {}
def M(h, glow=None):
    if (h, glow) in MATS: return MATS[(h, glow)]
    m = bpy.data.materials.new(glow or f'int_{h:06x}'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(h), 1); b.inputs['Roughness'].default_value = 0.8; m.diffuse_color = (*srgb(h), 1)
    if glow and glow.startswith('glow'): b.inputs['Emission Color'].default_value = (*srgb(h), 1); b.inputs['Emission Strength'].default_value = 1.2
    MATS[(h, glow)] = m; return m

class Room:   # everything of one colour in one part becomes a single mesh, so a whole room draws in a few dozen pieces
    def __init__(self, name): self.name = name; self.root = self._empty(f'Interior_{name}'); self.groups = {}; self.bms = {}
    def _empty(self, name, parent=None, loc=(0, 0, 0), rz=0):
        e = bpy.data.objects.new(name, None); scene.collection.objects.link(e); e.parent = parent; e.location = loc; e.rotation_euler = (0, 0, rz); return e
    def pivot(self, name, loc, rz=0): self.groups[name] = self._empty(name, self.root, loc, rz); return name   # what's built on it is measured from here
    def marker(self, name, loc, rz=0): return self._empty(name, self.root, loc, rz)
    def bm(self, part, color, glow):
        if part not in self.groups: self.pivot(part, (0, 0, 0))
        return self.bms.setdefault((part, color, glow), bmesh.new())
    @staticmethod
    def mat(loc, rot, size=(1, 1, 1)): return Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))
    def box(self, loc, size, color, part='Room', glow=None, rot=(0, 0, 0)): bmesh.ops.create_cube(self.bm(part, color, glow), size=1, matrix=self.mat(loc, rot, size))
    def cyl(self, loc, r, h, color, part='Room', glow=None, verts=12, rot=(0, 0, 0), r2=None):
        bmesh.ops.create_cone(self.bm(part, color, glow), cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=self.mat(loc, rot))
    def ball(self, loc, size, color, part='Room', glow=None, seg=10, rings=7, rot=(0, 0, 0), inside=False, half=False):
        b = self.bm(part, color, glow); v = bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=rings, radius=1, matrix=self.mat(loc, rot, size))['verts']
        if half: bmesh.ops.delete(b, geom=[x for x in v if x.co.z < loc[2] - 1e-3], context='VERTS'); v = [x for x in v if x.is_valid]
        if inside: bmesh.ops.reverse_faces(b, faces=list({f for x in v for f in x.link_faces}))
        return v
    def prism(self, pts, z0, z1, color, part='Room', glow=None):   # a flat outline (anticlockwise) given thickness
        b = self.bm(part, color, glow); lo = [b.verts.new((x, y, z0)) for x, y in pts]; hi = [b.verts.new((x, y, z1)) for x, y in pts]; n = len(pts)
        b.faces.new(hi); b.faces.new(lo[::-1]); [b.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i])) for i in range(n)]
    def sector(self, r0, r1, a0, a1, z0, z1, color, part='Room', glow=None, n=3):   # a slice of a ring
        A = [a0 + (a1 - a0) * i / n for i in range(n + 1)]; self.prism([(math.cos(a) * r1, math.sin(a) * r1) for a in A] + [(math.cos(a) * r0, math.sin(a) * r0) for a in A[::-1]], z0, z1, color, part, glow)
    def block(self, a0, a1, e0, e1, r0, r1, squash, color, part='Room', glow=None):   # a block cut to fit a dome: a slice of it between two angles round, two angles up and two distances out
        b = self.bm(part, color, glow); q = [b.verts.new((math.cos(e) * math.cos(a) * r, math.cos(e) * math.sin(a) * r, math.sin(e) * r * squash)) for r in (r0, r1) for e in (e0, e1) for a in (a0, a1)]
        for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)): b.faces.new([q[i] for i in f])
    def torus(self, loc, r, t, color, part='Room', glow=None, n=16, rot=(0, 0, 0)):
        m = self.mat(loc, rot)
        for i in range(n):
            a = 2 * pi * i / n; self.box(m @ Vector((math.cos(a) * r, math.sin(a) * r, 0)), (t, 2 * (r + t / 2) * math.tan(pi / n) + 0.004, t), color, part, glow, (m.to_3x3() @ Euler((0, 0, a)).to_matrix()).to_euler())
    def finish(self):
        for (part, color, glow), b in self.bms.items():
            me = bpy.data.meshes.new(f'{self.name}_{part}'); b.to_mesh(me); b.free(); me.materials.append(M(color, glow))
            o = bpy.data.objects.new(f'{self.name}_{part}_{glow or format(color, "06x")}', me); scene.collection.objects.link(o); o.parent = self.groups[part]
        return self

# ---- palette (the same soft colours as the outsides) ----
CREAM, SAGE, SAGE_D, BISCUIT, CHOC, BLUSH, LAV, LAV_D, BUTTER, RASP, NAVY, SKY, TEAL = 0xf4eee2, 0x9cc9b8, 0x6f9f8c, 0xa8794a, 0x4a2f28, 0xd9a3b4, 0xb7aede, 0x8478b8, 0xf3dc9b, 0xc45a7a, 0x2c3157, 0xcfeeff, 0x2fc6b3
OAK, OAK_D, OAK_L, GOLD, WHITE, LEAF, LEAF_L, TERRA, STEEL, INK = 0xb07a50, 0x7a4f33, 0xc8956a, 0xd9b24a, 0xfffaf0, 0x3fae6a, 0x6fc47e, 0xe8a07a, 0x9fb1c4, 0x2b3047
BOOKS = [0xc45a5a, 0x4f8a9a, 0xe6c25a, 0x7a63b8, 0x5aa877, 0xd98aa4, 0x3a4470, 0xd98a4a, 0xe9e0cc, 0x8fb4d8]
SCARVES = [0x2fc6b3, 0xe8452c, 0xffd93b, 0x6a2fc4, 0xff7fa3, 0xfffaf0, 0x2f7f9a]
PANE = 'glow_window'

# ---- things most rooms need ----
def on(R, wall, b, u, z, w, h, d, out, color, glow=None, part='Room'):   # something flat on a wall: b is where the wall's face is, u along it, out how far off it
    s = -1 if wall in 'NE' else 1
    if wall in 'NS': R.box((u, b + s * (out + d / 2), z), (w, d, h), color, part, glow)
    else: R.box((b + s * (out + d / 2), u, z), (d, w, h), color, part, glow)
def shell(R, W, D, H, wall, dado, rail, cornice, ceil):
    x0, x1, y0, y1 = -W / 2, W / 2, -D / 2, D / 2
    R.box((0, y1 + 0.1, H / 2), (W + 0.4, 0.2, H), wall); R.box((0, y0 - 0.1, H / 2), (W + 0.4, 0.2, H), wall); R.box((x0 - 0.1, 0, H / 2), (0.2, D, H), wall); R.box((x1 + 0.1, 0, H / 2), (0.2, D, H), wall)
    for w, b, L in (('N', y1, W), ('S', y0, W), ('E', x1, D), ('W', x0, D)):
        on(R, w, b, 0, 0.55, L, 1.1, 0.04, 0, dado); on(R, w, b, 0, 1.13, L, 0.07, 0.08, 0, rail); on(R, w, b, 0, H - 0.15, L, 0.3, 0.14, 0, cornice); on(R, w, b, 0, 0.08, L, 0.16, 0.07, 0, cornice)
    R.box((0, 0, H + 0.1), (W + 0.4, D + 0.4, 0.2), ceil); return x0, x1, y0, y1
def planks(R, W, D, a, b, n=20):
    for i in range(n): R.box((-W / 2 + (i + 0.5) * W / n, 0, -0.05), (W / n - 0.012, D, 0.1), a if i % 2 else b)
    R.box((0, 0, -0.08), (W, D, 0.08), OAK_D)
def door(R, x, y0, leaf, trim, mat1, mat2):
    on(R, 'S', y0, x, 1.25, 1.4, 2.5, 0.1, 0, leaf); R.cyl((x, y0 + 0.11, 1.75), 0.33, 0.05, trim, verts=16, rot=(pi / 2, 0, 0)); R.cyl((x, y0 + 0.13, 1.75), 0.26, 0.05, SKY, glow=PANE, verts=16, rot=(pi / 2, 0, 0))
    for s in (-1, 1): on(R, 'S', y0, x + s * 0.79, 1.3, 0.17, 2.7, 0.14, 0, trim)
    on(R, 'S', y0, x, 2.7, 1.75, 0.18, 0.16, 0, trim); R.ball((x + 0.5, y0 + 0.17, 1.15), (0.06, 0.06, 0.06), GOLD)
    R.box((x, y0 + 0.85, 0.015), (1.6, 0.95, 0.03), mat1); R.box((x, y0 + 0.85, 0.025), (1.3, 0.68, 0.03), mat2)
    R.marker('ExitDoor', (x, y0 + 0.3, 0)); R.marker('Spawn', (x, y0 + 1.5, 0))
def window(R, wall, b, u, z, w, h, trim, sill=BISCUIT, curtain=None):
    on(R, wall, b, u, z, w + 0.24, h + 0.24, 0.06, 0, trim); on(R, wall, b, u, z, w, h, 0.03, 0.05, SKY, PANE)
    on(R, wall, b, u, z, 0.07, h, 0.04, 0.07, trim); on(R, wall, b, u, z, w, 0.07, 0.04, 0.07, trim); on(R, wall, b, u, z - h / 2 - 0.12, w + 0.5, 0.08, 0.32, 0, sill)
    if curtain:
        for s in (-1, 1):
            for k in range(3): on(R, wall, b, u + s * (w / 2 + 0.05 + k * 0.13), z, 0.12, h + 0.35, 0.07 + 0.04 * (k % 2), 0.1, curtain)
        on(R, wall, b, u, z + h / 2 + 0.22, w + 0.95, 0.07, 0.07, 0.14, GOLD)
def pendant(R, x, y, z, top, shade, r=0.34):
    R.cyl((x, y, (z + top) / 2), 0.02, top - z, CHOC, verts=5); R.cyl((x, y, z), r, r * 0.8, shade, r2=r * 0.3, verts=12); R.ball((x, y, z - r * 0.42), (r * 0.36,) * 3, 0xfff1cf, glow='glow_lamp', seg=8, rings=6)
def plant(R, x, y, s=1, pot=TERRA, z=0):
    R.cyl((x, y, z + 0.2 * s), 0.17 * s, 0.4 * s, pot, r2=0.23 * s, verts=10)
    for k in range(7): a = k * 2.4; R.ball((x + math.cos(a) * 0.17 * s, y + math.sin(a) * 0.17 * s, z + (0.5 + k * 0.08) * s), (0.17 * s, 0.17 * s, 0.24 * s), LEAF if k % 2 else LEAF_L, seg=7, rings=5)
def books(R, x, y, z, w, wall='N', h=0.42, d=0.24):   # a run of books, their spines facing the room; x,y is the left end at the back
    t = 0
    while t < w - 0.06:
        bw = random.uniform(0.055, 0.12); bh = h * random.uniform(0.68, 1); c = random.choice(BOOKS)
        if random.random() < 0.07: t += random.uniform(0.1, 0.22); continue
        if t + bw > w: break
        lean = random.uniform(-0.1, 0.1) if random.random() < 0.15 else 0; u = t + bw / 2
        if wall in 'NS': s = -1 if wall == 'N' else 1; R.box((x + u, y + s * d / 2, z + bh / 2), (bw - 0.008, d, bh), c, rot=(0, lean, 0)); R.box((x + u, y + s * (d + 0.003), z + bh * 0.75), (bw - 0.02, 0.006, 0.025), CREAM, rot=(0, lean, 0))
        else: s = -1 if wall == 'E' else 1; R.box((x + s * d / 2, y + u, z + bh / 2), (d, bw - 0.008, bh), c, rot=(lean, 0, 0)); R.box((x + s * (d + 0.003), y + u, z + bh * 0.75), (0.006, bw - 0.02, 0.025), CREAM, rot=(lean, 0, 0))
        t += bw
def bookcase(R, wall, b, u, w, z0, rows, frame=SAGE, back=SAGE_D, step=0.56):
    H = rows * step + 0.16; on(R, wall, b, u, z0 + H / 2, w, H, 0.05, 0, back)
    for s in (-1, 1): on(R, wall, b, u + s * (w / 2 - 0.05), z0 + H / 2, 0.1, H, 0.42, 0, frame)
    on(R, wall, b, u, z0 + H + 0.04, w + 0.12, 0.1, 0.5, 0, CREAM)
    for k in range(rows):
        z = z0 + 0.08 + k * step; on(R, wall, b, u, z, w - 0.1, 0.06, 0.4, 0, frame)
        if wall in 'NS': books(R, u - w / 2 + 0.12, b + (-0.08 if wall == 'N' else 0.08), z + 0.03, w - 0.24, wall)
        else: books(R, b + (-0.08 if wall == 'E' else 0.08), u - w / 2 + 0.12, z + 0.03, w - 0.24, wall)
def armchair(R, x, y, rz, c, cushion):
    p = R.pivot(f'Chair_{x:.0f}_{y:.0f}'.replace('-', 'm'), (x, y, 0), rz)   # faces its own -Y
    R.box((0, 0, 0.3), (1.05, 0.95, 0.36), c, p); R.box((0, 0.42, 0.8), (1.05, 0.24, 0.95), c, p); R.cyl((0, 0.42, 1.27), 0.52, 0.24, c, p, verts=14, rot=(pi / 2, 0, 0))
    for s in (-1, 1): R.box((s * 0.5, -0.02, 0.6), (0.2, 0.95, 0.34), c, p); R.cyl((s * 0.5, -0.02, 0.78), 0.12, 0.96, c, p, verts=10, rot=(pi / 2, 0, 0))
    R.box((0, -0.06, 0.52), (0.8, 0.8, 0.12), cushion, p); R.box((0.12, 0.2, 0.78), (0.4, 0.14, 0.4), RASP, p, rot=(-0.25, 0.3, 0))
def stool(R, x, y, h, top, leg=CHOC):
    R.cyl((x, y, h), 0.28, 0.09, top, verts=12); [R.cyl((x + math.cos(a) * 0.17, y + math.sin(a) * 0.17, h / 2), 0.03, h, leg, verts=6) for a in (0.5, 2.6, 4.7)]
def ringwall(R, r, z0, z1, color, n=16, t=0.2, skip=()):
    for i in range(n):
        if i in skip: continue
        a = 2 * pi * i / n; R.box((math.cos(a) * (r + t / 2), math.sin(a) * (r + t / 2), (z0 + z1) / 2), (t, 2 * (r + t) * math.tan(pi / n) + 0.01, z1 - z0), color, rot=(0, 0, a))
def at(r, a, z): return (math.cos(a) * r, math.sin(a) * r, z)
def face(a): return a - pi / 2   # turned to look at the middle of a round room
def mug(R, x, y, z, c): R.cyl((x, y, z + 0.08), 0.085, 0.16, c, verts=10); R.cyl((x, y, z + 0.162), 0.07, 0.01, 0x6b3a24, verts=10)
def penguin(R, x, y, z, s, body, belly, beak, part='Room', rz=0):   # a small penguin figure facing -Y
    f = lambda dx, dy: (x + (dx * math.cos(rz) - dy * math.sin(rz)) * s, y + (dx * math.sin(rz) + dy * math.cos(rz)) * s)
    R.ball((*f(0, 0), z + 0.5 * s), (0.36 * s, 0.33 * s, 0.5 * s), body, part); R.ball((*f(0, -0.09), z + 0.43 * s), (0.27 * s, 0.27 * s, 0.38 * s), belly, part); R.ball((*f(0, 0), z + 1.02 * s), (0.29 * s, 0.28 * s, 0.29 * s), body, part)
    R.cyl((*f(0, -0.32), z + 0.98 * s), 0.07 * s, 0.16 * s, beak, part, verts=6, r2=0.005, rot=(pi / 2, 0, rz))
    for q in (-1, 1): R.ball((*f(q * 0.38, 0), z + 0.55 * s), (0.08 * s, 0.14 * s, 0.32 * s), body, part, rot=(0, -q * 0.35, rz)); R.ball((*f(q * 0.14, -0.14), z + 0.04 * s), (0.12 * s, 0.17 * s, 0.05 * s), beak, part, rot=(0, 0, rz))

here = os.path.dirname(os.path.abspath(__file__))
for f in ('rooms-a.py', 'rooms-b.py'): exec(open(os.path.join(here, f)).read())
ROOMS = [library, studio, shop, tailor, igloo, observatory, lighthouse]; ONLY = os.environ.get('ROOMS', '').split(',') if os.environ.get('ROOMS') else None
os.makedirs(OUT_DIR, exist_ok=True); made = []
for fn in ROOMS:
    if ONLY and fn.__name__ not in ONLY: continue
    random.seed(fn.__name__); R = fn().finish(); made.append(R); bpy.ops.object.select_all(action='DESELECT')
    kids = [R.root, *R.root.children_recursive]; [o.select_set(True) for o in kids]
    names = {}                                      # rooms share marker names, which Blender would number: give each its own name back for the file
    for o in kids:
        n = o.name.split('.')[0]
        if o.name != n:
            other = bpy.data.objects.get(n)
            if other: other.name = n + '~'; names[other] = n
            o.name = n
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(OUT_DIR), f'room-{fn.__name__}.glb'), use_selection=True, export_format='GLB', export_yup=True, export_apply=True)
    R.root.location.x = 40 * len(made)              # side by side in the .blend
    print(fn.__name__, 'parts', sum(o.type == 'MESH' for o in kids), 'triangles', sum(len(o.data.loop_triangles) or sum(len(p.vertices) - 2 for p in o.data.polygons) for o in kids if o.type == 'MESH'))
if OUT_BLEND != '-': bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT_BLEND))
