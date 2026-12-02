# Glowing bugs for Nena's world, built from primitives in Blender (run with Blender's Python: bpy).
#   python make-bugs.py <out.blend> <out.glb> <sticker-dir>
# Each bug is one object named Bug_<Name>, about 1 unit long, facing +Y, standing on z = 0.
# Glowing parts use materials named glow_<colour> so the game can make them shine at night.
# Also renders a sticker picture of each one for her bug book.
import bpy, bmesh, math, sys, os
from mathutils import Vector, Euler

OUT_BLEND, OUT_GLB, STICKERS = sys.argv[-3:]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def mat(name, rgb, emit=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = 0.55
    if emit:
        b.inputs['Emission Color'].default_value = (*rgb, 1)
        b.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = (*rgb, 1)
    return m

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

M = {k: mat(k, srgb(v)) for k, v in {
    'bug_dark': 0x2a1d17, 'bug_brown': 0x5b3a26, 'bug_tan': 0xa8794c, 'bug_amber': 0xc58a3a, 'bug_black': 0x15151c,
    'bug_orange': 0xe0782a, 'bug_cream': 0xe9d6ad, 'bug_eye': 0x0d0d12, 'bug_leg': 0x3a281e, 'bug_shine': 0xf4efe6}.items()}
G = {k: mat(k, srgb(v), 6.0) for k, v in {
    'glow_green': 0x9dff4f, 'glow_lime': 0xc8ff3c, 'glow_yellow': 0xffe14a, 'glow_red': 0xff3b2b, 'glow_amber': 0xffb23a}.items()}

parts = []
def add(obj, m):
    obj.data.materials.append(m)
    for p in obj.data.polygons: p.use_smooth = False
    parts.append(obj)
    return obj

def blob(loc, size, m, seg=10, rings=7, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size; return add(o, m)

def rod(a, b, r, m, verts=5):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return add(o, m)

def cone(a, b, r, m, verts=5):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=0.004, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return add(o, m)

def legs(ys, half_w, z, spread, m, r=0.018, knee=0.09):
    # three pairs of bent legs: out from the body, a knee, and down to the ground
    for i, y in enumerate(ys):
        for sx in (-1, 1):
            hip = (sx * half_w, y, z); kn = (sx * (half_w + spread), y + (i - 1) * 0.05, z + knee); ft = (sx * (half_w + spread * 1.7), y + (i - 1) * 0.12, 0.01)
            rod(hip, kn, r, m); rod(kn, ft, r * 0.8, m)

def antennae(base_y, base_z, length, m, seg=4, splay=0.35, droop=0.15):
    for sx in (-1, 1):
        prev = Vector((sx * 0.05, base_y, base_z))
        for k in range(1, seg + 1):
            f = k / seg; nxt = Vector((sx * (0.05 + splay * length * f), base_y + length * f, base_z + length * 0.35 * math.sin(f * 2.2) - droop * f * f))
            rod(prev, nxt, 0.012 * (1.2 - f * 0.5), m, 4); prev = nxt

def finish(name):
    global parts
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    parts = []
    return o

bugs = []

# 1. Railroad worm: a segmented larva with a row of yellow-green lights down each side like lit train windows, and a red light on its head
for i in range(11):
    y = 0.42 - i * 0.085; w = 0.085 - abs(i - 3) * 0.003
    blob((0, y, 0.07), (w, 0.05, 0.062), M['bug_tan'] if i % 2 else M['bug_brown'], 8, 6)
    for sx in (-1, 1): blob((sx * w * 0.92, y, 0.075), (0.017, 0.022, 0.017), G['glow_lime'], 6, 4)
blob((0, 0.52, 0.065), (0.075, 0.06, 0.055), M['bug_dark'], 8, 6)
for sx in (-1, 1): blob((sx * 0.035, 0.565, 0.085), (0.02, 0.018, 0.018), G['glow_red'], 6, 4)
for sx in (-1, 1): cone((sx * 0.03, 0.57, 0.05), (sx * 0.01, 0.62, 0.04), 0.012, M['bug_dark'], 4)
for i in range(3):
    for sx in (-1, 1): rod((sx * 0.06, 0.45 - i * 0.07, 0.04), (sx * 0.1, 0.46 - i * 0.07, 0.005), 0.011, M['bug_leg'], 4)
bugs.append(finish('Bug_RailroadWorm'))

# 2. Fire beetle (a Pyrophorus click beetle): long and dark, two green lamps at the back corners of its shield,
#    and an orange lamp under the front of its belly that only shows in flight
blob((0, -0.12, 0.13), (0.15, 0.36, 0.095), M['bug_brown'], 12, 8)            # wing cases
rod((0, 0.2, 0.17), (0, -0.46, 0.17), 0.006, M['bug_dark'], 4)                 # the seam down the back
blob((0, 0.29, 0.13), (0.14, 0.13, 0.085), M['bug_dark'], 12, 8)              # pronotum (shield)
for sx in (-1, 1): blob((sx * 0.1, 0.2, 0.165), (0.045, 0.05, 0.035), G['glow_green'], 8, 6)
blob((0, 0.12, 0.05), (0.09, 0.06, 0.03), G['glow_amber'], 8, 5)
blob((0, 0.42, 0.11), (0.075, 0.06, 0.06), M['bug_dark'], 10, 6)
for sx in (-1, 1): blob((sx * 0.06, 0.45, 0.13), (0.022, 0.022, 0.022), M['bug_eye'], 6, 4)
antennae(0.46, 0.13, 0.22, M['bug_leg'])
legs([0.28, 0.1, -0.08], 0.1, 0.07, 0.1, M['bug_leg'])
bugs.append(finish('Bug_FireBeetle'))

# 3. Candle beetle (Pyrearinus candelarius): dark brown, big eyes, a yellowish-brown shield with two green lights,
#    a black middle, and a yellow glow across the first belly segment
blob((0, -0.1, 0.12), (0.14, 0.32, 0.09), M['bug_brown'], 12, 8)
blob((0, 0.07, 0.15), (0.13, 0.06, 0.06), M['bug_black'], 10, 6)             # the black middle
blob((0, 0.25, 0.13), (0.13, 0.12, 0.08), M['bug_amber'], 12, 8)
for sx in (-1, 1):
    blob((sx * 0.07, 0.25, 0.185), (0.035, 0.04, 0.025), G['glow_green'], 8, 5)
    cone((sx * 0.11, 0.15, 0.12), (sx * 0.15, 0.1, 0.12), 0.018, M['bug_amber'], 4)   # small backward teeth
blob((0, 0.01, 0.06), (0.12, 0.05, 0.04), G['glow_yellow'], 10, 5)
blob((0, 0.38, 0.11), (0.07, 0.055, 0.055), M['bug_dark'], 10, 6)
for sx in (-1, 1): blob((sx * 0.065, 0.41, 0.13), (0.035, 0.035, 0.035), M['bug_eye'], 8, 5)
antennae(0.42, 0.13, 0.2, M['bug_leg'])
legs([0.24, 0.06, -0.1], 0.1, 0.07, 0.09, M['bug_leg'])
bugs.append(finish('Bug_CandleBeetle'))

# 4. Cucubano (Ignelater luminosus): an inch-long click beetle with two green "headlights" on its shield
#    and an amber "backlight" behind them, each switched on by itself
blob((0, -0.1, 0.12), (0.14, 0.33, 0.085), M['bug_tan'], 12, 8)
blob((0, 0.26, 0.12), (0.13, 0.12, 0.08), M['bug_brown'], 12, 8)
for sx in (-1, 1): blob((sx * 0.085, 0.3, 0.16), (0.04, 0.045, 0.03), G['glow_green'], 8, 5)
blob((0, 0.13, 0.17), (0.035, 0.03, 0.022), G['glow_amber'], 8, 5)
blob((0, 0.4, 0.11), (0.07, 0.055, 0.055), M['bug_dark'], 10, 6)
for sx in (-1, 1): blob((sx * 0.055, 0.43, 0.13), (0.025, 0.025, 0.025), M['bug_eye'], 6, 4)
for sx in (-1, 1): blob((sx * 0.065, -0.1, 0.15), (0.06, 0.25, 0.04), M['bug_amber'], 8, 5)   # a golden sheen on the wing cases
antennae(0.44, 0.12, 0.24, M['bug_leg'])
legs([0.26, 0.08, -0.1], 0.1, 0.07, 0.1, M['bug_leg'])
bugs.append(finish('Bug_Cucubano'))

# 5. Glowing cockroach (Lucihormetica luckae): a big, broad roach whose shield carries two large lights and a small one
blob((0, -0.12, 0.1), (0.24, 0.36, 0.08), M['bug_dark'], 14, 8)
for sx in (-1, 1): blob((sx * 0.12, -0.16, 0.13), (0.1, 0.28, 0.04), M['bug_brown'], 10, 5)
blob((0, 0.27, 0.11), (0.25, 0.17, 0.07), M['bug_black'], 14, 8)
for sx in (-1, 1): blob((sx * 0.1, 0.28, 0.165), (0.065, 0.07, 0.03), G['glow_lime'], 10, 6)
blob((0, 0.37, 0.155), (0.03, 0.025, 0.02), G['glow_lime'], 8, 5)
blob((0, 0.43, 0.06), (0.07, 0.05, 0.04), M['bug_dark'], 8, 5)
antennae(0.46, 0.07, 0.5, M['bug_leg'], 6, 0.45, 0.05)
for sx in (-1, 1): cone((sx * 0.06, -0.47, 0.08), (sx * 0.1, -0.56, 0.06), 0.018, M['bug_dark'], 4)
legs([0.22, 0.02, -0.18], 0.17, 0.06, 0.14, M['bug_leg'], 0.022, 0.1)
bugs.append(finish('Bug_GlowRoach'))

# 6. Soldier beetle: soft orange body with leathery, dark-tipped wings, looking a lot like a firefly but never glowing
blob((0, -0.1, 0.11), (0.12, 0.33, 0.07), M['bug_orange'], 12, 8)
for sx in (-1, 1): blob((sx * 0.055, -0.33, 0.125), (0.06, 0.11, 0.04), M['bug_black'], 8, 5)
blob((0, 0.24, 0.11), (0.1, 0.09, 0.06), M['bug_orange'], 10, 6)
blob((0, 0.24, 0.15), (0.035, 0.05, 0.02), M['bug_black'], 8, 5)
blob((0, 0.36, 0.1), (0.06, 0.05, 0.05), M['bug_black'], 10, 6)
for sx in (-1, 1): blob((sx * 0.05, 0.39, 0.12), (0.02, 0.02, 0.02), M['bug_eye'], 6, 4)
antennae(0.4, 0.11, 0.3, M['bug_black'], 5, 0.4)
legs([0.22, 0.06, -0.1], 0.08, 0.06, 0.08, M['bug_black'])
bugs.append(finish('Bug_SoldierBeetle'))

# lay them out in a row, in their own collection, and save
col = bpy.data.collections.new('Bugs'); scene.collection.children.link(col)
for i, o in enumerate(bugs):
    for c in o.users_collection: c.objects.unlink(o)
    col.objects.link(o); o.location = (i * 1.6, 0, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT_BLEND))

# export: each bug at the origin
for o in bugs: o.location = (0, 0, 0)
for o in bugs: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT_GLB), use_selection=True, export_format='GLB', export_apply=True, export_yup=True)

# stickers: each bug alone, from above and a little in front, on a clear background
os.makedirs(STICKERS, exist_ok=True)
scene.render.engine = 'CYCLES'; scene.cycles.samples = 48; scene.cycles.device = 'CPU'
scene.render.film_transparent = True; scene.render.resolution_x = scene.render.resolution_y = 384
scene.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.78, 0.9, 1); world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.rotation_euler = Euler((math.radians(35), math.radians(15), math.radians(30))); scene.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; scene.collection.objects.link(cam); scene.camera = cam
for o in bugs: o.hide_render = True
for o in bugs:
    o.hide_render = False
    xs = [v.co for v in o.data.vertices]; mn = Vector((min(v.x for v in xs), min(v.y for v in xs), min(v.z for v in xs))); mx = Vector((max(v.x for v in xs), max(v.y for v in xs), max(v.z for v in xs)))
    c = (mn + mx) / 2; size = max(mx.x - mn.x, mx.y - mn.y) * 1.12
    cam.data.ortho_scale = size; d = Vector((0.55, -1.0, 1.6)).normalized() * 6
    cam.location = c + d; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    o.rotation_euler = (0, 0, math.radians(-25)); bpy.context.view_layer.update()
    scene.render.filepath = os.path.join(os.path.abspath(STICKERS), o.name[4:].lower() + '.png')
    bpy.ops.render.render(write_still=True)
    o.rotation_euler = (0, 0, 0); o.hide_render = True
print('made', [o.name for o in bugs])
