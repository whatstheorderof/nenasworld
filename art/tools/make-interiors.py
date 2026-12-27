# Insides of the buildings on Nena's island, built from primitives in Blender (bpy). This first one is her house.
#   python make-interiors.py -- <out.blend> <out.glb> [<preview-dir>]
# Each interior is an empty named Interior_<Name> holding its parts, with marker empties the game reads:
#   Spawn (where you appear, facing in), ExitDoor (walk into it to go back out), Light_* (warm lamps)
# Parts named IntL2 / IntL3 only show once Nena has built that extension (her side room, her upstairs).
# Materials named glow_* shine; the game lights the room itself. Rooms face -Y for the front door (= +Z in the game).
import bpy, math, sys, os, random
from mathutils import Vector, Euler

args = sys.argv[sys.argv.index('--') + 1:]
OUT_BLEND, OUT_GLB = args[0], args[1]
PREVIEW = args[2] if len(args) > 2 else None
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
MATS = {}
def M(h, glow=None):
    key = (h, glow)
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(glow or f'int_{h:06x}'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*srgb(h), 1); b.inputs['Roughness'].default_value = 0.8
    if glow: b.inputs['Emission Color'].default_value = (*srgb(h), 1); b.inputs['Emission Strength'].default_value = 2.5
    m.diffuse_color = (*srgb(h), 1); MATS[key] = m; return m

class Room:
    def __init__(self, name):
        self.root = bpy.data.objects.new(f'Interior_{name}', None); scene.collection.objects.link(self.root); self.groups = {}
    def group(self, name):
        if name not in self.groups:
            e = bpy.data.objects.new(name, None); scene.collection.objects.link(e); e.parent = self.root; self.groups[name] = e
        return self.groups[name]
    def marker(self, name, loc, rot_z=0):
        e = bpy.data.objects.new(name, None); scene.collection.objects.link(e); e.parent = self.root; e.location = loc; e.rotation_euler = (0, 0, rot_z); return e
    def _put(self, o, color, part, glow):
        o.data.materials.append(M(color, glow))
        for p in o.data.polygons: p.use_smooth = False
        o.parent = self.group(part); return o
    def box(self, loc, size, color, part='Room', glow=None, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; return self._put(o, color, part, glow)
    def cyl(self, loc, r, h, color, part='Room', glow=None, verts=12, rot=(0, 0, 0), r2=None):
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot); return self._put(bpy.context.object, color, part, glow)
    def ball(self, loc, size, color, part='Room', glow=None, seg=12, rings=8):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=loc); o = bpy.context.object; o.scale = size; return self._put(o, color, part, glow)

# ---- palette ----
WALL, WAINSCOT, TRIM, FLOOR, FLOOR2, BEAM = 0xf6ead2, 0x9fd3c0, 0xfffaf0, 0xc8956a, 0xb9855c, 0x8a5a3a
WOOD, WOOD_D, PINK, PINK_L, NAVY, MINT, YELLOW, SKY = 0xb07a50, 0x7a4f33, 0xff9fb8, 0xffd6e0, 0x26306a, 0x8fd0c0, 0xffd36e, 0xcfeeff
BOOKS = [0xe8452c, 0x2f7f9a, 0xffd93b, 0x6a2fc4, 0x3fae6a, 0xff7fa3, 0x26306a, 0xf2792e]

def nena_house():
    R = Room('Home')
    W, D, H = 9.0, 7.0, 6.6            # a tall room with beams; with her upstairs, a loft over the back half
    x0, x1, y0, y1 = -W / 2, W / 2, -D / 2, D / 2
    # floor of planks, walls with a painted wainscot, a skirting board, the ceiling and its beams
    for i in range(18):
        R.box((x0 + (i + 0.5) * W / 18, 0, -0.05), (W / 18 - 0.02, D, 0.1), FLOOR if i % 2 else FLOOR2)
    for (cx, cy, sx, sy) in ((0, y1 + 0.1, W + 0.4, 0.2), (0, y0 - 0.1, W + 0.4, 0.2), (x0 - 0.1, 0, 0.2, D), (x1 + 0.1, 0, 0.2, D)):
        R.box((cx, cy, H / 2), (sx, sy, H), WALL)
        inx = -0.11 if cx > 0 and sx < 1 else 0.11 if cx < 0 and sx < 1 else 0; iny = -0.11 if cy > 0 and sy < 1 else 0.11 if cy < 0 and sy < 1 else 0
        R.box((cx + inx * 0.9, cy + iny * 0.9, 0.6), (sx if sx > 1 else 0.04, sy if sy > 1 else 0.04, 1.2), WAINSCOT)
        R.box((cx + inx * 1.0, cy + iny * 1.0, 1.22), (sx if sx > 1 else 0.08, sy if sy > 1 else 0.08, 0.06), TRIM)
        R.box((cx + inx * 1.0, cy + iny * 1.0, 0.07), (sx if sx > 1 else 0.07, sy if sy > 1 else 0.07, 0.14), WOOD_D)
    R.box((0, 0, H + 0.1), (W + 0.4, D + 0.4, 0.2), WALL)
    for i in range(5): R.box((x0 + (i + 0.5) * W / 5, 0, H - 0.15), (0.24, D, 0.3), BEAM)
    R.box((0, y0 + 0.4, H - 0.4), (W, 0.24, 0.3), BEAM); R.box((0, y1 - 0.4, H - 0.4), (W, 0.24, 0.3), BEAM)

    # the front door (where you leave), with a round window, a doormat and her coat hooks
    dx = -1.3
    R.box((dx, y0 + 0.02, 1.25), (1.3, 0.12, 2.5), 0x8fc7b0); R.box((dx, y0 + 0.1, 2.55), (1.5, 0.12, 0.14), TRIM)
    for s in (-1, 1): R.box((dx + s * 0.72, y0 + 0.1, 1.25), (0.14, 0.12, 2.6), TRIM)
    R.cyl((dx, y0 + 0.1, 1.85), 0.26, 0.06, SKY, glow='glow_window', rot=(math.pi / 2, 0, 0), verts=14); R.cyl((dx + 0.45, y0 + 0.12, 1.15), 0.06, 0.1, YELLOW, rot=(math.pi / 2, 0, 0), verts=8)
    R.box((dx, y0 + 0.75, 0.02), (1.5, 0.9, 0.04), 0xe8452c); R.box((dx, y0 + 0.75, 0.03), (1.3, 0.7, 0.04), 0xffb3a7)
    R.box((dx - 1.4, y0 + 0.08, 1.9), (0.9, 0.08, 0.1), WOOD)
    for i, c in enumerate((0x2fa39a, 0xff7fa3, 0xffd93b)):   # her scarves on their hooks
        R.cyl((dx - 1.7 + i * 0.3, y0 + 0.16, 1.85), 0.03, 0.12, WOOD_D, rot=(math.pi / 2, 0, 0), verts=6)
        R.box((dx - 1.7 + i * 0.3, y0 + 0.2, 1.45), (0.16, 0.05, 0.75), c)
    R.marker('ExitDoor', (dx, y0 + 0.3, 0)); R.marker('Spawn', (dx, y0 + 1.3, 0), 0)

    # windows with a bit of sky, white frames and pink curtains
    def window(x, y, z, facing):   # facing: 'S','N','E','W' wall
        horiz = facing in 'SN'; sgn = {'S': 1, 'N': -1, 'E': -1, 'W': 1}[facing]
        off = lambda d: (x, y + sgn * d, z) if horiz else (x + sgn * d, y, z)
        sz = lambda a, b, c: (a, b, c) if horiz else (b, a, c)
        R.box(off(0.02), sz(1.4, 0.04, 1.3), SKY, glow='glow_window'); R.box(off(0.06), sz(1.6, 0.08, 0.12), TRIM)
        for d in (-0.71, 0.71):
            p = list(off(0.06));
            if horiz: p[0] += d
            else: p[1] += d
            R.box(tuple(p), sz(0.12, 0.08, 1.5), TRIM)
        p = list(off(0.06)); p[2] -= 0.7; R.box(tuple(p), sz(1.8, 0.26, 0.08), TRIM)   # sill
        for d in (-0.95, 0.95):
            p = list(off(0.12))
            if horiz: p[0] += d
            else: p[1] += d
            R.box(tuple(p), sz(0.42, 0.06, 1.6), PINK)
        p = list(off(0.12)); p[2] += 0.85; R.box(tuple(p), sz(2.4, 0.06, 0.18), PINK_L)
    window(1.6, y0, 1.9, 'S'); window(x1, 1.7, 1.9, 'E'); window(-0.4, y1, 2.0, 'N')

    # her bed by the east wall: a wooden frame, a pink quilt with patches, a big pillow, a little penguin plush
    bx, by = 3.0, 2.0
    R.box((bx, by, 0.3), (1.6, 2.5, 0.35), WOOD); R.box((bx, by + 1.25, 0.75), (1.7, 0.14, 1.3), WOOD_D); R.box((bx, by - 1.25, 0.55), (1.7, 0.14, 0.75), WOOD_D)
    R.box((bx, by, 0.55), (1.5, 2.4, 0.25), 0xfffaf0); R.box((bx, by - 0.25, 0.7), (1.56, 1.85, 0.12), PINK)
    for i in range(6): R.box((bx - 0.45 + (i % 3) * 0.45, by - 0.85 + (i // 3) * 0.6, 0.77), (0.34, 0.4, 0.02), [PINK_L, YELLOW, MINT][i % 3])
    R.ball((bx, by + 0.85, 0.8), (0.6, 0.28, 0.14), 0xffffff)
    R.ball((bx + 0.45, by + 0.6, 0.95), (0.16, 0.14, 0.2), NAVY); R.ball((bx + 0.45, by + 0.53, 0.93), (0.11, 0.08, 0.14), 0xffffff)
    R.box((bx - 1.25, by + 0.9, 0.35), (0.6, 0.6, 0.7), WOOD_D)   # bedside table, with a lamp
    R.cyl((bx - 1.25, by + 0.9, 0.85), 0.07, 0.3, WOOD, verts=8); R.cyl((bx - 1.25, by + 0.9, 1.1), 0.25, 0.28, YELLOW, glow='glow_lamp', r2=0.14, verts=10)
    R.marker('Light_bed', (bx - 1.25, by + 0.9, 1.4))

    # a round rug in the middle, and her armchair by the fire with a mug of cocoa
    R.cyl((0, 0.2, 0.02), 1.7, 0.03, PINK, verts=24); R.cyl((0, 0.2, 0.035), 1.25, 0.03, PINK_L, verts=24); R.cyl((0, 0.2, 0.05), 0.7, 0.03, 0xfff3c4, verts=20)
    ax, ay = -2.6, 1.0
    R.box((ax, ay, 0.35), (1.1, 1.0, 0.4), YELLOW); R.box((ax - 0.05, ay + 0.45, 0.95), (1.1, 0.25, 0.9), YELLOW)
    for s in (-1, 1): R.box((ax + s * 0.5, ay, 0.68), (0.2, 1.0, 0.36), 0xf2c25a)
    R.box((ax, ay - 0.05, 0.6), (0.85, 0.8, 0.12), 0xfff1c9)
    R.cyl((ax + 1.0, ay - 0.3, 0.3), 0.3, 0.6, WOOD, verts=10); R.cyl((ax + 1.0, ay - 0.3, 0.68), 0.09, 0.16, 0xe8452c, verts=10); R.cyl((ax + 1.0, ay - 0.3, 0.77), 0.075, 0.02, 0x6b3a24, verts=10)

    # the fireplace on the west wall: a stone surround, a mantel with her shells, and a fire
    fx = x0 + 0.35
    for (y, z, sy, sz) in ((0.9, 0.9, 0.5, 1.8), (-0.3, 0.9, 0.5, 1.8), (0.3, 1.9, 1.9, 0.4)):
        R.box((fx, y + 0.0, z), (0.6, sy, sz), 0xb8b0a8)
    R.box((fx, 0.3, 0.75), (0.4, 0.8, 1.3), 0x3a3238); R.box((fx + 0.05, 0.3, 2.15), (0.8, 2.2, 0.12), WOOD_D)
    for i, c in enumerate((0xffd6e0, 0xfff3c4, 0xbfe6ff, 0xffb3a7)): R.ball((fx + 0.1, -0.5 + i * 0.35, 2.28), (0.09, 0.09, 0.07), c)
    for i in range(3): R.cyl((fx + 0.1, 0.1 + i * 0.18, 0.18), 0.06, 0.5, WOOD_D, rot=(0, math.pi / 2, 0.3 * i), verts=6)
    for i, (y, h) in enumerate(((0.15, 0.5), (0.32, 0.65), (0.48, 0.45))): R.cyl((fx + 0.1, y, 0.3 + h / 2), 0.12, h, 0xff8a1f if i != 1 else 0xffd36e, glow='glow_fire', r2=0.01, verts=6)
    R.cyl((x0 + 0.5, 0.3, 3.6), 0.35, 3.0, 0xb8b0a8, verts=8)   # chimney breast up to the roof
    R.marker('Light_fire', (fx + 0.6, 0.3, 0.8))

    # her drawing desk under the north window: paper, a pot of pencils, a stool, drawings pinned on the wall
    dx2, dy2 = -0.4, y1 - 0.6
    R.box((dx2, dy2, 0.8), (2.0, 0.9, 0.08), WOOD)
    for s in (-1, 1):
        for t in (-1, 1): R.box((dx2 + s * 0.9, dy2 + t * 0.35, 0.4), (0.08, 0.08, 0.8), WOOD_D)
    R.box((dx2 - 0.2, dy2 - 0.05, 0.85), (0.7, 0.5, 0.01), 0xffffff, rot=(0, 0, 0.15)); R.box((dx2 + 0.3, dy2 + 0.05, 0.851), (0.5, 0.4, 0.01), 0xfff3c4, rot=(0, 0, -0.2))
    R.cyl((dx2 + 0.75, dy2 + 0.2, 0.93), 0.08, 0.18, NAVY, verts=8)
    for i, c in enumerate((0xe8452c, 0xffd93b, 0x2f7f9a, 0x3fae6a)): R.cyl((dx2 + 0.72 + (i % 2) * 0.05, dy2 + 0.18 + (i // 2) * 0.05, 1.08), 0.012, 0.3, c, verts=5, rot=(0.12 * (i - 1.5), 0.1, 0))
    R.cyl((dx2, dy2 - 0.8, 0.3), 0.25, 0.6, MINT, verts=10)
    for i, c in enumerate((0x9fd8ff, 0xffb8cf, 0xffe48a, 0xa8e6a0)):   # her drawings pinned up: a penguin, the sea, the sun, a tree
        x = dx2 - 2.2 + i * 0.6 if i < 2 else dx2 + 1.6 + (i - 2) * 0.6; z = 2.1 + (i % 2) * 0.3
        R.box((x, y1 - 0.025, z), (0.5, 0.02, 0.6), 0xffffff); R.box((x, y1 - 0.04, z), (0.42, 0.02, 0.5), c)
        R.ball((x, y1 - 0.055, z - 0.04), (0.1, 0.01, 0.13), [NAVY, 0x2f7f9a, 0xf2792e, 0x3fae6a][i]); R.ball((x, y1 - 0.06, z + 0.27), (0.03, 0.02, 0.03), 0xe8452c)

    # bookshelf in the north-west corner, books of every colour
    sx, sy = x0 + 1.0, y1 - 0.3
    R.box((sx, sy, 1.3), (1.6, 0.4, 2.6), WOOD_D)
    for k in range(4):
        z = 0.25 + k * 0.62; R.box((sx, sy - 0.05, z), (1.45, 0.35, 0.05), WOOD)
        x = sx - 0.65
        while x < sx + 0.6:
            w = random.uniform(0.07, 0.13); h = random.uniform(0.32, 0.48)
            R.box((x + w / 2, sy - 0.08, z + 0.03 + h / 2), (w - 0.01, 0.26, h), random.choice(BOOKS), rot=(0, random.uniform(-0.08, 0.08), 0)); x += w
    R.ball((sx + 0.4, sy - 0.1, 2.85), (0.18, 0.18, 0.18), 0x3fae6a); R.cyl((sx + 0.4, sy - 0.1, 2.7), 0.13, 0.2, 0xe8a07a, verts=8)

    # a little kitchen along the south wall: cupboards, a sink, a stove with the kettle on, and fish on a plate
    kx, ky = 3.0, y0 + 0.45
    R.box((kx, ky, 0.45), (2.6, 0.8, 0.9), MINT); R.box((kx, ky, 0.93), (2.7, 0.9, 0.08), 0xf2efe6)
    for i in range(3): R.box((kx - 0.85 + i * 0.85, ky + 0.41, 0.45), (0.75, 0.02, 0.75), 0x7fc4b2); R.ball((kx - 0.85 + i * 0.85 + 0.25, ky + 0.43, 0.65), (0.03, 0.02, 0.03), YELLOW)
    R.box((kx - 0.8, ky, 0.92), (0.7, 0.55, 0.06), 0x9fb7c4); R.cyl((kx - 0.8, ky - 0.3, 1.15), 0.025, 0.4, 0xc9d3da, verts=6)
    R.box((kx + 0.75, ky, 0.99), (0.8, 0.6, 0.06), 0x2b3047)
    R.ball((kx + 0.65, ky, 1.15), (0.18, 0.18, 0.15), 0xe8452c); R.cyl((kx + 0.85, ky, 1.18), 0.03, 0.2, 0xe8452c, rot=(0, 1.2, 0), verts=6)
    R.cyl((kx, ky + 0.05, 1.0), 0.22, 0.03, 0xffffff, verts=14); R.ball((kx, ky + 0.05, 1.05), (0.16, 0.06, 0.05), 0x9fb7c4)
    R.box((kx, ky + 0.02, 2.1), (2.2, 0.25, 0.06), WOOD)   # a shelf of jars above
    for i, c in enumerate((0xffd36e, 0xff9fb8, 0x8fd0c0, 0xffffff, 0xe8452c)): R.cyl((kx - 0.8 + i * 0.4, ky + 0.02, 2.28), 0.1, 0.28, c, verts=8)

    # a hanging lamp from the middle beam, a clock, plants, and pictures on the walls
    R.cyl((0, 0.2, H - 1.0), 0.015, 1.4, NAVY, verts=5); R.cyl((0, 0.2, H - 1.85), 0.45, 0.35, YELLOW, r2=0.12, verts=12); R.ball((0, 0.2, H - 2.0), (0.16, 0.16, 0.16), 0xfff3c4, glow='glow_lamp')
    R.marker('Light_lamp', (0, 0.2, H - 2.3))
    R.cyl((x1 - 0.02, 1.0, 3.0), 0.35, 0.05, TRIM, rot=(0, math.pi / 2, 0), verts=16); R.cyl((x1 - 0.05, 1.0, 3.0), 0.29, 0.03, 0xfffaf0, rot=(0, math.pi / 2, 0), verts=16)
    R.box((x1 - 0.08, 1.0, 3.08), (0.02, 0.03, 0.2), NAVY); R.box((x1 - 0.08, 1.06, 3.0), (0.02, 0.14, 0.03), NAVY)
    for (x, y) in ((x0 + 0.4, -2.6), (0.6, y0 + 0.4), (1.0, y1 - 0.4)):   # (nothing at the foot of the stairs)
        R.cyl((x, y, 0.25), 0.25, 0.5, 0xe8a07a, r2=0.2, verts=10)
        for k in range(5): R.ball((x + math.cos(k * 1.3) * 0.15, y + math.sin(k * 1.3) * 0.15, 0.7 + k * 0.08), (0.18, 0.18, 0.26), 0x3fae6a if k % 2 else 0x5fc47a, seg=8, rings=6)
    for (x, y, c, face) in ((x0 + 0.02, -1.8, 0xbfe6ff, 'W'), (x0 + 0.02, 2.1, 0xffd6e0, 'W'), (x1 - 0.02, -2.2, 0xfff3c4, 'E')):
        R.box((x, y, 2.6), (0.06, 1.0, 0.8), WOOD_D); R.box((x + (0.04 if face == 'W' else -0.04), y, 2.6), (0.02, 0.8, 0.6), c)
        R.ball((x + (0.05 if face == 'W' else -0.05), y, 2.55), (0.01, 0.2, 0.2), NAVY)   # a penguin in every picture

    # her side room (once she has built it): an opening in the west wall to a snug with a window seat and her collection
    side = 'IntL2'
    for (cx, cy, sx, sy) in ((x0 - 1.75, -3.6, 3.5, 0.2), (x0 - 1.75, -0.8, 3.5, 0.2), (x0 - 3.6, -2.2, 0.2, 3.0)):
        R.box((cx, cy, 1.6), (sx, sy, 3.2), WALL, part=side)
    for i in range(7): R.box((x0 - 3.5 + i * 0.5 + 0.25, -2.2, -0.05), (0.48, 2.8, 0.1), FLOOR if i % 2 else FLOOR2, part=side)
    R.box((x0 - 1.75, -2.2, 3.3), (3.7, 3.0, 0.2), WALL, part=side)
    R.box((x0 - 3.3, -2.2, 0.35), (0.5, 2.0, 0.7), WOOD, part=side); R.box((x0 - 3.3, -2.2, 0.75), (0.55, 2.0, 0.12), PINK, part=side)
    R.box((x0 - 3.48, -2.2, 1.7), (0.04, 1.3, 1.0), SKY, part=side, glow='glow_window')
    for k in range(3):
        R.box((x0 - 1.8, -3.45, 0.7 + k * 0.7), (2.4, 0.3, 0.05), WOOD, part=side)
        for j in range(5): R.ball((x0 - 2.8 + j * 0.5, -3.45, 0.82 + k * 0.7), (0.1, 0.1, 0.1), random.choice([0xffd6e0, 0xfff3c4, 0xbfe6ff, 0xffb3a7, 0xd6f5d0]), part=side, seg=8, rings=5)
    # the doorway in the west wall becomes a real opening only when the room exists: the game hides this panel then
    R.box((x0 - 0.1, -2.2, 1.3), (0.26, 1.6, 2.6), WALL, part='IntL2Wall')

    # her loft (once she has her upstairs): a platform over the back of the room, stairs up the east wall, a reading nook
    up = 'IntL3'; lz = 3.4
    R.box((0, 2.0, lz - 0.1), (W, 3.0, 0.2), WOOD, part=up)
    for i in range(9): R.box((x0 + 0.2 + i * 0.85, 0.5, lz + 0.45), (0.06, 0.06, 0.9), WOOD_D, part=up)   # a railing, open where the stairs arrive
    R.box((-0.75, 0.5, lz + 0.9), (W - 1.5, 0.08, 0.08), WOOD_D, part=up)
    for i in range(9): R.box((x1 - 0.5, -1.98 + i * 0.29, 0.28 + i * 0.34), (0.9, 0.3, 0.12), WOOD, part=up)   # stairs
    R.box((-1.5, 2.4, lz + 0.3), (2.2, 1.4, 0.45), MINT, part=up); [R.ball((-2.2 + k * 0.7, 2.6, lz + 0.65), (0.3, 0.15, 0.25), [PINK, YELLOW, PINK_L][k], part=up) for k in range(3)]
    R.cyl((1.6, 2.5, lz + 0.8), 0.1, 1.6, NAVY, part=up, verts=8, rot=(0.5, 0, 0.3)); R.cyl((1.6, 2.75, lz + 1.5), 0.16, 0.5, NAVY, part=up, verts=10, rot=(0.5, 0, 0.3))   # her telescope
    R.marker('Light_loft', (0, 2.0, lz + 1.6))
    # where Nena is when she's at home: the game puts her at one of these (facing the marker's -Y, which is the game's +Z)
    R.marker('Nena_bed', (bx, by - 0.75, 0.95), 0); R.marker('Nena_chair', (ax, ay - 0.05, 0.5), 0)
    R.marker('Nena_desk', (dx2, dy2 - 0.8, 0.62), math.pi); R.marker('Nena_kitchen', (kx, ky + 0.85, 0), 0); R.marker('Nena_window', (1.6, y0 + 0.9, 0), 0)
    return R

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'interior-museum.py')).read())
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'interior-shops.py')).read())
rooms = [nena_house(), museum(), cookie_shop(), cinema()]
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT_BLEND))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT_GLB), use_selection=True, export_format='GLB', export_yup=True, export_apply=True)

if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    sc = scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.render.resolution_x = 1200; sc.render.resolution_y = 750; sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.9, 0.9, 0.95, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    for o in [o for o in bpy.data.objects if o.name.startswith('Light_')]:
        l = bpy.data.objects.new(o.name + '_pt', bpy.data.lights.new(o.name, 'POINT')); l.data.energy = 140; l.data.color = (1, 0.85, 0.65); l.location = o.matrix_world.translation; sc.collection.objects.link(l)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 1.5; sun.rotation_euler = Euler((0.7, 0.2, 0.5)); sc.collection.objects.link(sun)
    for o in bpy.data.objects:   # take the ceiling and the near wall away, like a dolls' house
        if o.type == 'MESH' and (o.matrix_world.translation.z > 6.4 or (o.matrix_world.translation.y < -3.55 and o.parent and o.parent.name == 'Room')): o.hide_render = True
        if o.parent and o.parent.name == 'IntL2Wall': o.hide_render = True
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = 22; sc.collection.objects.link(cam); sc.camera = cam
    for name, pos, look in (('house_a', (0, -9.5, 7.5), (0, 0.3, 1.2)), ('house_b', (-2.5, -1.8, 1.9), (2.5, 2.0, 1.0))):
        cam.location = pos; d = Vector(look) - Vector(pos); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(PREVIEW, name + '.png'); bpy.ops.render.render(write_still=True)
print('made', [r.root.name for r in rooms])
