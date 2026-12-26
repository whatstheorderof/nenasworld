# What Nena saves up for: her sailing boat and the cabin on Blossom Islet. Loaded only once she owns one.
#   python make-extras.py -- <out.blend> <out.glb>
import bpy, math, sys, os
args = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]; return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
MATS = {}
def M(h, glow=None):
    if (h, glow) not in MATS:
        m = bpy.data.materials.new(glow or f'ex_{h:06x}'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*srgb(h), 1); MATS[(h, glow)] = m
    return MATS[(h, glow)]
def root(n): e = bpy.data.objects.new(n, None); scene.collection.objects.link(e); return e
def done(o, r, c, glow=None):
    o.data.materials.append(M(c, glow)); o.parent = r
    for p in o.data.polygons: p.use_smooth = False
    return o
def box(r, loc, size, c, rot=(0, 0, 0), glow=None): bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; return done(o, r, c, glow)
def cyl(r, loc, a, h, c, b=None, rot=(0, 0, 0), v=10, glow=None): bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=a, radius2=a if b is None else b, depth=h, location=loc, rotation=rot); return done(bpy.context.object, r, c, glow)
def mesh(r, verts, faces, c): m = bpy.data.meshes.new('m'); m.from_pydata(verts, [], faces); m.update(); o = bpy.data.objects.new('m', m); scene.collection.objects.link(o); return done(o, r, c)
CREAM, CHOC, BISC, SAGE, BLUSH, RASP, LAV, BUTTER = 0xf4eee2, 0x4a2f28, 0xa8794a, 0x9cc9b8, 0xd9a3b4, 0xc45a7a, 0xb7aede, 0xf3dc9b

b = root('SailBoat')   # bow towards -Y
ring = lambda z, w, l, back: [(-w * 0.75, back, z), (-w, 0.2, z), (-w * 0.72, -l * 0.55, z), (0, -l, z), (w * 0.72, -l * 0.55, z), (w, 0.2, z), (w * 0.75, back, z)]
lo, hi = ring(-0.25, 0.5, 1.6, 1.3), ring(0.55, 0.95, 2.2, 1.55); n = 7
mesh(b, lo + hi, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n))[::-1]], CREAM)
hi2, hi3 = ring(0.55, 1.02, 2.3, 1.62), ring(0.7, 1.02, 2.3, 1.62); inn = ring(0.7, 0.8, 1.95, 1.4); deck = ring(0.3, 0.78, 1.9, 1.38)
mesh(b, hi2 + hi3, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], RASP); mesh(b, hi3 + inn, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], RASP)
mesh(b, inn + deck, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], BISC); mesh(b, deck, [tuple(range(n))], BISC)
box(b, (0, 0.75, 0.52), (1.5, 0.4, 0.1), CHOC); cyl(b, (0, -0.45, 2.2), 0.07, 3.9, CHOC, b=0.05, v=8); cyl(b, (0, 0.45, 1.0), 0.05, 1.9, CHOC, rot=(math.pi / 2, 0, 0), v=6)
def sail(pts, c, t=0.05): k = len(pts); mesh(b, [(-t, y, z) for y, z in pts] + [(t, y, z) for y, z in pts], [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)], c)
sail([(-0.35, 1.12), (1.35, 1.12), (0.95, 2.0), (-0.35, 2.0)], 0xe9b8c4); sail([(-0.35, 2.0), (0.95, 2.0), (0.42, 3.0), (-0.35, 3.0)], CREAM); sail([(-0.35, 3.0), (0.42, 3.0), (-0.35, 4.0)], 0xe9b8c4); sail([(-0.6, 3.6), (-0.6, 1.05), (-1.95, 0.95)], CREAM)
mesh(b, [(0, -0.45, 4.35), (0, -0.45, 4.05), (0, 0.15, 4.2)], [(0, 1, 2), (2, 1, 0)], 0xffd93b)
for s in (-1, 1): cyl(b, (s * 1.0, 0.5, 0.45), 0.2, 0.1, 0xffffff, rot=(0, math.pi / 2, 0), v=12); cyl(b, (s * 1.03, 0.5, 0.45), 0.1, 0.1, RASP, rot=(0, math.pi / 2, 0), v=10)

c = root('Cabin')   # front faces -Y
box(c, (0, 0, 0.12), (3.3, 2.9, 0.24), LAV)
for i in range(7): box(c, (0, 0, 0.36 + i * 0.27), (2.9 - (i % 2) * 0.03, 2.4 - (i % 2) * 0.03, 0.27), BISC if i % 2 else 0xb98a5a)
for sx in (-1, 1):
    for sy in (-1, 1): box(c, (sx * 1.42, sy * 1.17, 1.18), (0.2, 0.2, 1.95), CREAM)
mesh(c, [(-1.45, -1.2, 2.1), (1.45, -1.2, 2.1), (0, -1.2, 3.35), (-1.45, 1.2, 2.1), (1.45, 1.2, 2.1), (0, 1.2, 3.35)], [(0, 1, 2), (5, 4, 3)], 0xb98a5a)
ang = math.atan2(1.25, 1.45)
for s in (-1, 1):
    box(c, (s * 0.85, 0, 2.76), (2.25, 3.0, 0.14), RASP, rot=(0, s * ang, 0))
    for k in range(5): cyl(c, (s * (0.25 + k * 0.36), -1.52, 3.16 - k * 0.31), 0.17, 0.08, CREAM, rot=(math.pi / 2, 0, 0), v=10)
box(c, (0, 0, 3.47), (0.24, 3.1, 0.16), CREAM); box(c, (0.9, 0.6, 3.2), (0.4, 0.4, 1.1), 0xc9665a); box(c, (0.9, 0.6, 3.78), (0.5, 0.5, 0.12), CREAM)
box(c, (0, -1.22, 1.0), (0.85, 0.1, 1.55), SAGE); cyl(c, (0, -1.29, 1.35), 0.2, 0.06, CREAM, rot=(math.pi / 2, 0, 0), v=12); cyl(c, (0, -1.32, 1.35), 0.14, 0.06, 0xfff1cf, rot=(math.pi / 2, 0, 0), v=12, glow='glow_window')
for s in (-1, 1): box(c, (s * 0.95, -1.22, 1.3), (0.62, 0.08, 0.62), CREAM); box(c, (s * 0.95, -1.27, 1.3), (0.5, 0.05, 0.5), 0xfff1cf, glow='glow_window'); box(c, (s * 0.95, -1.35, 0.9), (0.7, 0.22, 0.16), SAGE); [cyl(c, (s * 0.95 - 0.2 + k * 0.2, -1.37, 1.03), 0.08, 0.12, [RASP, BUTTER, BLUSH][k], v=6) for k in range(3)]
cyl(c, (0, -1.24, 2.7), 0.24, 0.08, CREAM, rot=(math.pi / 2, 0, 0), v=12); cyl(c, (0, -1.28, 2.7), 0.17, 0.08, 0xfff1cf, rot=(math.pi / 2, 0, 0), v=12, glow='glow_window')
box(c, (0, -1.6, 0.1), (1.1, 0.5, 0.2), CREAM)
for r in (b, c):   # one piece per colour
    by = {}
    for o in list(r.children): by.setdefault(o.data.materials[0].name, []).append(o)
    for objs in by.values():
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args[0])); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(args[1]), use_selection=True, export_format='GLB', export_yup=True, export_apply=True); print('made extras')
