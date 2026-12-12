# Nena's friends (her neighbours and the travellers at the campsite), built from primitives in Blender (bpy).
#   python make-friends.py <out.blend> <out.glb> [<preview-dir>]
# Each animal is an empty named Friend_<Kind> holding named parts, so the game can move them:
#   Body, Head, Leg_FL / Leg_FR / Leg_BL / Leg_BR (pivot at the hip), Tail (pivot at the base), Wing_L / Wing_R (birds)
# Animals face -Y (which is +Z in the game), stand on z = 0, and are about 1.2 to 2 m tall to sit beside Nena.
import bpy, math, sys, os
from mathutils import Vector, Euler

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[-3:]
OUT_BLEND, OUT_GLB = args[0], args[1]
PREVIEW = args[2] if len(args) > 2 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
MATS = {}
def M(h):
    if h in MATS: return MATS[h]
    m = bpy.data.materials.new(f'fr_{h:06x}'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*srgb(h), 1); b.inputs['Roughness'].default_value = 0.7
    m.diffuse_color = (*srgb(h), 1); MATS[h] = m; return m

EYE, SHINE, BLUSH = 0x161a33, 0xffffff, 0xff9fb3

class Animal:
    def __init__(self, kind):
        self.root = bpy.data.objects.new(f'Friend_{kind}', None); scene.collection.objects.link(self.root)
        self.groups = {}
    def group(self, name, pivot=(0, 0, 0)):
        if name not in self.groups:
            e = bpy.data.objects.new(name, None); scene.collection.objects.link(e); e.parent = self.root; e.location = pivot; self.groups[name] = e
        return self.groups[name]
    def _put(self, o, part, color):
        o.data.materials.append(M(color))
        for p in o.data.polygons: p.use_smooth = False
        g = self.group(part); o.parent = g; o.location = o.location - g.location   # positions are given in animal space
        o.name = f'{part}_{len(g.children)}'
        return o
    def blob(self, part, loc, size, color, seg=12, rings=8, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=loc, rotation=rot)
        o = bpy.context.object; o.scale = size; return self._put(o, part, color)
    def rod(self, part, a, b, r, color, r2=None, verts=7):
        a, b = Vector(a), Vector(b); d = b - a
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b) / 2)
        o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return self._put(o, part, color)
    def cone(self, part, a, b, r, color, verts=6):
        return self.rod(part, a, b, r, color, 0.004, verts)
    def eyes(self, part, x, y, z, r=0.07, shine=True):
        for s in (-1, 1):
            self.blob(part, (s * x, y, z), (r, r * 0.7, r * 1.1), EYE, 8, 6)
            if shine: self.blob(part, (s * x + r * 0.3, y - r * 0.55, z + r * 0.4), (r * 0.32,) * 3, SHINE, 6, 4)
    def cheeks(self, part, x, y, z, r=0.06):
        for s in (-1, 1): self.blob(part, (s * x, y, z), (r, r * 0.5, r * 0.7), BLUSH, 8, 5)
    def scarf(self, z, r, color, y=0.0, tail=True):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.06, major_segments=14, minor_segments=5, location=(0, y, z))
        self._put(bpy.context.object, 'Body', color)
        if tail: self.rod('Body', (r * 0.5, y - r * 0.8, z), (r * 0.7, y - r * 0.9, z - 0.3), 0.06, color, 0.05, 5)

def quad(kind, *, body, bodyc, belly=None, head, headc=None, snout=None, nose=0x2a2230, ears='point', earc=None, inner=0xf3c4c8,
         legs=(0.35, 0.08), legc=None, paw=None, tail='bushy', tailc=None, tip=None, scarf=None, extras=None, eyes=True):
    """A four-legged friend. body=(length, width, height, hip height); head=(radius, forward, up)."""
    A = Animal(kind); L, Wd, H, hip = body; headc = headc or bodyc; legc = legc or bodyc; tailc = tailc or bodyc; earc = earc or headc
    # body: a soft barrel, belly underneath
    A.blob('Body', (0, 0, hip + H * 0.5), (Wd, L / 2, H / 2), bodyc, 14, 9)
    if belly: A.blob('Body', (0, -L * 0.08, hip + H * 0.36), (Wd * 0.78, L * 0.38, H * 0.36), belly, 12, 8)
    # legs, pivoting at the hip, with paws
    ll, lr = legs
    for name, sx, sy in (('Leg_FL', -1, -1), ('Leg_FR', 1, -1), ('Leg_BL', -1, 1), ('Leg_BR', 1, 1)):
        x, y = sx * Wd * 0.55, sy * L * 0.3; top = hip + H * 0.35
        A.group(name, (x, y, top))
        A.rod(name, (x, y, top), (x, y, 0.06), lr, legc, lr * 0.85)
        A.blob(name, (x, y - 0.03, 0.05), (lr * 1.25, lr * 1.6, lr * 0.8), paw or legc, 8, 5)
    # head
    hr, hf, hu = head; hy = -L / 2 - hf; hz = hip + H + hu
    A.group('Head', (0, hy + hr * 0.5, hz - hr * 0.6))
    A.blob('Head', (0, hy, hz), (hr, hr * 0.95, hr * 0.92), headc, 14, 10)
    if snout:
        sl, sr, sc = snout
        A.blob('Head', (0, hy - hr * 0.75, hz - hr * 0.25), (sr, sl, sr * 0.8), sc or headc, 10, 7)
        A.blob('Head', (0, hy - hr * 0.75 - sl * 0.9, hz - hr * 0.18), (sr * 0.42, sr * 0.3, sr * 0.32), nose, 8, 5)
    if eyes: A.eyes('Head', hr * 0.42, hy - hr * 0.78, hz + hr * 0.18, hr * 0.17)
    A.cheeks('Head', hr * 0.62, hy - hr * 0.62, hz - hr * 0.22, hr * 0.15)
    # ears
    for s in (-1, 1):
        ex, ez = s * hr * 0.55, hz + hr * 0.7
        if ears == 'point':
            A.cone('Head', (ex, hy + 0.02, ez - 0.05), (ex * 1.25, hy + 0.06, ez + hr * 0.75), hr * 0.32, earc, 4)
            A.cone('Head', (ex, hy - 0.02, ez - 0.02), (ex * 1.2, hy + 0.02, ez + hr * 0.6), hr * 0.18, inner, 4)
        elif ears == 'long':
            A.blob('Head', (ex * 0.8, hy + 0.05, ez + hr * 0.9), (hr * 0.2, hr * 0.12, hr * 0.85), earc, 8, 6, rot=(0.15, s * 0.12, 0))
            A.blob('Head', (ex * 0.8, hy + 0.0, ez + hr * 0.9), (hr * 0.11, hr * 0.06, hr * 0.62), inner, 8, 5, rot=(0.15, s * 0.12, 0))
        elif ears == 'round':
            A.blob('Head', (ex, hy + 0.03, ez), (hr * 0.3, hr * 0.14, hr * 0.3), earc, 10, 6)
            A.blob('Head', (ex, hy - 0.01, ez), (hr * 0.17, hr * 0.06, hr * 0.17), inner, 8, 5)
        elif ears == 'small':
            A.blob('Head', (ex, hy + 0.04, ez - hr * 0.1), (hr * 0.2, hr * 0.1, hr * 0.17), earc, 8, 5)
    # tail, pivoting at its base
    by, bz = L / 2, hip + H * 0.6
    A.group('Tail', (0, by * 0.92, bz))
    if tail == 'bushy':
        A.blob('Tail', (0, by + 0.24, bz + 0.12), (0.17, 0.4, 0.17), tailc, 10, 7, rot=(0.5, 0, 0))   # sweeping up and back from the rump
        if tip: A.blob('Tail', (0, by + 0.56, bz + 0.3), (0.13, 0.17, 0.13), tip, 8, 6, rot=(0.5, 0, 0))
    elif tail == 'short':
        A.blob('Tail', (0, by + 0.05, bz + 0.05), (0.1, 0.1, 0.1), tailc, 8, 6)
    elif tail == 'ringed':
        for i in range(6):
            A.blob('Tail', (0, by - 0.04 + i * 0.1, bz + 0.03 + i * 0.06), (0.13 - i * 0.008, 0.075, 0.13 - i * 0.008), tailc if i % 2 == 0 else tip, 10, 6)
    elif tail == 'flat':
        A.blob('Tail', (0, by + 0.35, bz - 0.15), (0.12, 0.42, 0.07), tailc, 10, 6, rot=(0.3, 0, 0))
    if extras: extras(A, hy, hz, hr, L, Wd, H, hip)
    if scarf: A.scarf(hz - hr * 0.75, hr * 0.62, scarf, hy + hr * 0.25)
    return A

def bird(kind, *, bodyc, belly, headc=None, beak, beakc, feetc=0xff8a1f, h=1.3, extras=None, scarf=None, wingc=None):
    A = Animal(kind); headc = headc or bodyc; wingc = wingc or bodyc
    A.blob('Body', (0, 0, h * 0.42), (0.38, 0.36, h * 0.38), bodyc, 14, 10)
    A.blob('Body', (0, -0.12, h * 0.38), (0.3, 0.26, h * 0.32), belly, 12, 9)
    A.group('Head', (0, -0.02, h * 0.72))
    A.blob('Head', (0, -0.04, h * 0.86), (0.28, 0.27, 0.26), headc, 14, 10)
    bl, bw, bz = beak; A.blob('Head', (0, -0.3 - bl * 0.5, h * 0.84 + bz), (bw, bl, bw * 0.7), beakc, 8, 6)
    A.eyes('Head', 0.12, -0.24, h * 0.9, 0.05); A.cheeks('Head', 0.18, -0.22, h * 0.8, 0.045)
    for name, s in (('Wing_L', -1), ('Wing_R', 1)):
        A.group(name, (s * 0.34, 0, h * 0.62))
        A.blob(name, (s * 0.38, 0.04, h * 0.42), (0.07, 0.24, h * 0.26), wingc, 8, 6, rot=(0.15, s * 0.12, 0))
    for name, s in (('Leg_FL', -1), ('Leg_FR', 1)):
        A.group(name, (s * 0.14, -0.02, h * 0.1))
        A.rod(name, (s * 0.14, -0.02, h * 0.1), (s * 0.14, -0.02, 0.04), 0.035, feetc)
        A.blob(name, (s * 0.14, -0.1, 0.03), (0.09, 0.13, 0.03), feetc, 8, 4)
    A.group('Tail', (0, 0.32, h * 0.3)); A.cone('Tail', (0, 0.3, h * 0.28), (0, 0.48, h * 0.2), 0.12, wingc, 4)
    if extras: extras(A, h)
    if scarf: A.scarf(h * 0.66, 0.29, scarf, -0.02)
    return A

animals = []
# ---- the four-legged friends ----
animals.append(quad('Fox', body=(0.85, 0.24, 0.42, 0.32), bodyc=0xf4f1ea, belly=0xffffff, head=(0.3, 0.05, 0.02), snout=(0.2, 0.12, 0xffffff), ears='point', inner=0xd9c3c8,
                    legs=(0.32, 0.065), legc=0xdcd6c8, tail='bushy', tailc=0xf4f1ea, tip=0xffffff, scarf=0x6a2fc4))
animals.append(quad('Hare', body=(0.62, 0.24, 0.45, 0.24), bodyc=0xc9b79a, belly=0xf3ead9, head=(0.27, 0.02, 0.06), snout=(0.1, 0.1, 0xf3ead9), nose=0xe58a9c, ears='long', inner=0xf2c1c7,
                    legs=(0.22, 0.07), legc=0xc9b79a, paw=0xf3ead9, tail='short', tailc=0xffffff, scarf=0x2fa39a))
animals.append(quad('Badger', body=(0.8, 0.32, 0.4, 0.16), bodyc=0x8d8f96, belly=0x3a3a40, head=(0.27, 0.02, -0.06), headc=0xf4f2ee, snout=(0.18, 0.12, 0xf4f2ee), ears='small', earc=0x3a3a40, inner=0xf4f2ee,
                    legs=(0.2, 0.08), legc=0x2f3036, tail='short', tailc=0x8d8f96, scarf=0xe8452c,
                    extras=lambda A, hy, hz, hr, L, W, H, hip: [A.blob('Head', (s * hr * 0.4, hy - hr * 0.25, hz + hr * 0.3), (hr * 0.13, hr * 1.05, hr * 0.2), 0x2a2b31, 8, 6, rot=(0.35, 0, s * 0.12)) for s in (-1, 1)]))
animals.append(quad('Raccoon', body=(0.7, 0.28, 0.42, 0.22), bodyc=0x8f8a86, belly=0xcfc8c0, head=(0.28, 0.02, 0.0), snout=(0.13, 0.1, 0xefe9e2), ears='point', earc=0x6f6a66, inner=0xefe9e2,
                    legs=(0.24, 0.07), legc=0x3a3638, tail='ringed', tailc=0x8f8a86, tip=0x2e2a2c, scarf=0xffd93b,
                    extras=lambda A, hy, hz, hr, L, W, H, hip: A.blob('Head', (0, hy - hr * 0.62, hz + hr * 0.16), (hr * 0.82, hr * 0.32, hr * 0.26), 0x2e2a2c, 10, 6)))
def deer_bits(A, hy, hz, hr, L, W, H, hip):
    for s in (-1, 1):   # little antlers
        base = Vector((s * hr * 0.35, hy + 0.04, hz + hr * 0.8)); top = base + Vector((s * 0.12, 0.05, 0.38))
        A.rod('Head', base, top, 0.035, 0x8a6a4a, 0.025); A.rod('Head', base + (top - base) * 0.55, base + (top - base) * 0.55 + Vector((s * 0.12, -0.08, 0.12)), 0.025, 0x8a6a4a, 0.018)
    for i in range(6):  # spots
        A.blob('Body', ((i % 2 - 0.5) * 0.22, -0.25 + i * 0.12, hip + H * 0.97), (0.045, 0.045, 0.02), 0xfff3dc, 6, 4)
animals.append(quad('Deer', body=(0.9, 0.28, 0.48, 0.66), bodyc=0xc98a4f, belly=0xf3dfc0, head=(0.27, 0.1, 0.3), snout=(0.16, 0.11, 0xf3dfc0), ears='round', earc=0xc98a4f, inner=0xf3dfc0,
                    legs=(0.6, 0.055), legc=0xb97a42, paw=0x3a2a22, tail='short', tailc=0xffffff, scarf=0x9a3d6a, extras=deer_bits))
animals.append(quad('Bear', body=(1.0, 0.45, 0.7, 0.3), bodyc=0x8a5a3a, belly=0xc89c72, head=(0.4, 0.04, 0.05), snout=(0.17, 0.16, 0xd8b48c), ears='round', earc=0x8a5a3a, inner=0xc89c72,
                    legs=(0.3, 0.13), legc=0x7a4f33, paw=0x5e3c27, tail='short', tailc=0x8a5a3a, scarf=0x2f7f9a))
def quills(A, hy, hz, hr, L, W, H, hip):
    for i in range(26):
        a = (i % 6) / 5 * math.pi * 0.9 + 0.15; row = i // 6
        p = Vector((math.cos(a) * W * 0.9, -L * 0.25 + row * L * 0.16, hip + H * 0.5 + math.sin(a) * H * 0.5))
        A.cone('Body', p, p + Vector((math.cos(a) * 0.08, 0.16, math.sin(a) * 0.12)), 0.05, 0x5b4636, 4)
animals.append(quad('Hedgehog', body=(0.62, 0.32, 0.42, 0.1), bodyc=0x7a5f4a, belly=0xe6d3b8, head=(0.2, -0.04, -0.14), headc=0xe6d3b8, snout=(0.16, 0.09, 0xe6d3b8), ears='small', earc=0xd4bfa2, inner=0xd4bfa2,
                    legs=(0.1, 0.05), legc=0x6a5442, tail='none', scarf=0xff7fa3, extras=quills))
def frog_bits(A, hy, hz, hr, L, W, H, hip):
    for s in (-1, 1):   # big eyes on top, and a smile
        A.blob('Head', (s * hr * 0.5, hy - hr * 0.1, hz + hr * 1.0), (hr * 0.32,) * 3, 0x7cc46a, 10, 7)
        A.blob('Head', (s * hr * 0.5, hy - hr * 0.36, hz + hr * 1.08), (hr * 0.17, hr * 0.1, hr * 0.19), EYE, 8, 5)
        A.blob('Head', (s * hr * 0.5 + 0.02, hy - hr * 0.44, hz + hr * 1.16), (hr * 0.06,) * 3, SHINE, 6, 4)
        A.blob('Body', (s * W * 0.95, L * 0.25, hip + 0.06), (0.1, 0.22, 0.08), 0x6db35c, 8, 5)   # folded back legs
animals.append(quad('Frog', body=(0.6, 0.38, 0.34, 0.06), bodyc=0x6db35c, belly=0xe9f2b8, head=(0.25, -0.2, -0.2), ears='none', snout=None, eyes=False,
                    legs=(0.08, 0.06), legc=0x6db35c, paw=0x5fa04f, tail='none', extras=frog_bits))

# ---- the sea folk ----
def seal_like(kind, c, belly, tusks=False, upright=False, scarf=None):
    A = Animal(kind)
    if upright:   # an otter, sitting up a little
        A.blob('Body', (0, 0.05, 0.55), (0.3, 0.3, 0.5), c, 14, 10); A.blob('Body', (0, -0.08, 0.5), (0.22, 0.2, 0.38), belly, 12, 8)
        A.group('Head', (0, -0.05, 1.0)); A.blob('Head', (0, -0.05, 1.15), (0.27, 0.25, 0.24), c, 14, 10)
        A.blob('Head', (0, -0.27, 1.08), (0.15, 0.1, 0.1), belly, 10, 7); A.blob('Head', (0, -0.36, 1.12), (0.06, 0.04, 0.04), 0x2a2230, 8, 5)
        A.eyes('Head', 0.11, -0.26, 1.2, 0.045); A.cheeks('Head', 0.17, -0.24, 1.08, 0.04)
        for s in (-1, 1): A.blob('Head', (s * 0.2, -0.02, 1.32), (0.06, 0.04, 0.06), c, 8, 5)
        for name, s, y in (('Leg_FL', -1, -0.2), ('Leg_FR', 1, -0.2)): A.group(name, (s * 0.18, y, 0.75)); A.rod(name, (s * 0.18, y, 0.75), (s * 0.12, y - 0.12, 0.55), 0.06, c, 0.05)
        for name, s in (('Leg_BL', -1), ('Leg_BR', 1)): A.group(name, (s * 0.18, 0.0, 0.2)); A.blob(name, (s * 0.2, -0.12, 0.05), (0.09, 0.16, 0.05), c, 8, 5)
        A.group('Tail', (0, 0.3, 0.2)); A.blob('Tail', (0, 0.6, 0.08), (0.1, 0.38, 0.07), c, 10, 6, rot=(0.1, 0, 0))
        if scarf: A.scarf(0.98, 0.22, scarf, -0.04)
        return A
    k = 1.3 if tusks else 1.0
    A.blob('Body', (0, 0.15, 0.42 * k), (0.48 * k, 0.85 * k, 0.4 * k), c, 16, 10)
    A.blob('Body', (0, -0.05, 0.3 * k), (0.38 * k, 0.6 * k, 0.28 * k), belly, 12, 8)
    A.group('Head', (0, -0.6 * k, 0.75 * k)); A.blob('Head', (0, -0.72 * k, 0.88 * k), (0.34 * k, 0.32 * k, 0.32 * k), c, 14, 10)
    A.blob('Head', (0, -0.98 * k, 0.8 * k), (0.2 * k, 0.12 * k, 0.13 * k), belly if not tusks else 0xc79a74, 10, 7)
    A.blob('Head', (0, -1.08 * k, 0.86 * k), (0.06 * k, 0.04 * k, 0.04 * k), 0x2a2230, 8, 5)
    A.eyes('Head', 0.15 * k, -0.98 * k, 0.98 * k, 0.06 * k); A.cheeks('Head', 0.23 * k, -0.95 * k, 0.82 * k, 0.05 * k)
    for s in (-1, 1):
        for i in range(3): A.blob('Head', (s * 0.12 * k, -1.06 * k, (0.84 - i * 0.04) * k), (0.012, 0.012, 0.012), 0x3a3a40, 4, 3)
    if tusks:
        for s in (-1, 1): A.cone('Head', (s * 0.08 * k, -1.04 * k, 0.72 * k), (s * 0.1 * k, -1.08 * k, 0.35 * k), 0.045 * k, 0xfffaf0, 6)
    for name, s in (('Leg_FL', -1), ('Leg_FR', 1)):
        A.group(name, (s * 0.38 * k, -0.35 * k, 0.32 * k)); A.blob(name, (s * 0.55 * k, -0.42 * k, 0.12 * k), (0.25 * k, 0.12 * k, 0.05 * k), c, 8, 5, rot=(0, s * 0.4, s * 0.5))
    A.group('Tail', (0, 0.95 * k, 0.2 * k))
    for s in (-1, 1): A.blob('Tail', (s * 0.15 * k, 1.12 * k, 0.08 * k), (0.12 * k, 0.24 * k, 0.04 * k), c, 8, 5, rot=(0, 0, s * 0.5))
    if scarf: A.scarf(0.66 * k, 0.3 * k, scarf, -0.62 * k)
    return A
animals.append(seal_like('Seal', 0x9aa7b8, 0xdfe6ee, scarf=0xffd93b))
animals.append(seal_like('Walrus', 0xa67c5b, 0xc79a74, tusks=True, scarf=0x2f7f9a))
animals.append(seal_like('Otter', 0x8a5a3a, 0xd8b48c, upright=True, scarf=0xe8452c))

# ---- the birds ----
def puffin_bits(A, h):
    A.blob('Head', (0, -0.06, h * 0.86), (0.27, 0.24, 0.2), 0xfdfaf2, 12, 8)          # pale face
    A.blob('Head', (0, -0.02, h * 1.03), (0.27, 0.26, 0.1), 0x1d2233, 12, 8)          # dark cap
    A.blob('Head', (0, -0.44, h * 0.84), (0.05, 0.05, 0.1), 0xffd93b, 6, 4)           # beak stripe
animals.append(bird('Puffin', bodyc=0x1d2233, belly=0xfdfaf2, beak=(0.13, 0.1, 0), beakc=0xff5a2a, h=1.35, extras=puffin_bits, scarf=0x2fa39a))
def owl_bits(A, h):
    for s in (-1, 1):
        A.blob('Head', (s * 0.12, -0.22, h * 0.88), (0.1, 0.04, 0.1), 0xf3e2c4, 10, 6)   # face discs
        A.cone('Head', (s * 0.17, -0.02, h * 1.0), (s * 0.24, 0.0, h * 1.16), 0.07, 0x8a6a4a, 4)   # ear tufts
    for i in range(8): A.blob('Body', (((i % 3) - 1) * 0.12, -0.36, h * (0.2 + (i // 3) * 0.12)), (0.04, 0.02, 0.025), 0xb08a64, 6, 3)   # chest speckles
animals.append(bird('Owl', bodyc=0x8a6a4a, belly=0xe6d0ac, beak=(0.06, 0.05, -0.04), beakc=0xe0a33a, feetc=0xd9a43a, h=1.3, extras=owl_bits, scarf=0x6a2fc4))
def duck_bits(A, h):
    A.blob('Head', (0, -0.05, h * 0.9), (0.285, 0.275, 0.2), 0x2f8a5c, 12, 8)          # green head
    bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.025, major_segments=14, minor_segments=4, location=(0, -0.02, h * 0.72)); A._put(bpy.context.object, 'Body', 0xffffff)
animals.append(bird('Duck', bodyc=0x9a8b7a, belly=0xc9b8a0, beak=(0.16, 0.12, -0.03), beakc=0xf2b83a, feetc=0xff9a3a, h=1.15, extras=duck_bits))

# ---- save, export, and (optionally) a preview sheet ----
for i, a in enumerate(animals): a.root.location = ((i % 7) * 2.6, (i // 7) * 3.2, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT_BLEND))
for a in animals: a.root.location = (0, 0, 0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT_GLB), use_selection=True, export_format='GLB', export_yup=True, export_apply=False)
if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 24; scene.render.film_transparent = False
    scene.render.resolution_x = 1600; scene.render.resolution_y = 760; scene.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.86, 0.95, 1)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = Euler((0.7, 0.2, 0.5)); scene.collection.objects.link(sun)
    for i, a in enumerate(animals): a.root.location = ((i % 7) * 2.6, (i // 7) * 3.4, 0); a.root.rotation_euler = (0, 0, -0.5)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 19; scene.collection.objects.link(cam); scene.camera = cam
    c = Vector((7.8, 1.7, 0.8)); d = Vector((0.2, -1, 0.45)).normalized() * 30; cam.location = c + d; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(PREVIEW, 'friends.png'); bpy.ops.render.render(write_still=True)
print('made', [a.root.name for a in animals])
