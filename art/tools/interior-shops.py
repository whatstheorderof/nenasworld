# The Cookie Shop and the Cinema, read in by make-interiors.py (it shares Room, M, glass-less palette and helpers).
# Markers the game reads: Spawn, ExitDoor, Light_*, Nena_<spot>, and in the cinema Screen (the film is drawn on it).

def shell(R, W, D, H, wall, dado, rail, cornice, ceil):
    x0, x1, y0, y1 = -W / 2, W / 2, -D / 2, D / 2
    for (cx, cy, sx, sy) in ((0, y1 + 0.1, W + 0.4, 0.2), (0, y0 - 0.1, W + 0.4, 0.2), (x0 - 0.1, 0, 0.2, D), (x1 + 0.1, 0, 0.2, D)):
        side = sx < 1; ix = (-0.11 if cx > 0 else 0.11) if side else 0; iy = 0 if side else (-0.11 if cy > 0 else 0.11)
        R.box((cx, cy, H / 2), (sx, sy, H), wall)
        R.box((cx + ix * 0.9, cy + iy * 0.9, 0.55), (0.04 if side else sx, sy if side else 0.04, 1.1), dado)
        R.box((cx + ix, cy + iy, 1.12), (0.08 if side else sx, sy if side else 0.08, 0.07), rail)
        R.box((cx + ix, cy + iy, H - 0.15), (0.26 if side else sx, sy if side else 0.26, 0.3), cornice)
    R.box((0, 0, H + 0.1), (W + 0.4, D + 0.4, 0.2), ceil)
    return x0, x1, y0, y1

def tidy_up(R):   # join fixed parts by material, so a room draws in a few pieces rather than hundreds
    by = {}
    for o in list(R.group('Room').children):
        if o.type == 'MESH' and o.name != 'Screen': by.setdefault(o.data.materials[0].name, []).append(o)
    for objs in by.values():
        if len(objs) < 2: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()

BISCUIT, CHOC, BLUSH, SAGE, LAV, CREAM_, BUTTER, RASP = 0xa8794a, 0x4a2f28, 0xd9a3b4, 0x9cc9b8, 0xb7aede, 0xf4eee2, 0xf3dc9b, 0xc45a7a

def cookie(R, x, y, z, r=0.13, c=0xc08a52, chips=CHOC, rot=(0, 0, 0)):
    R.cyl((x, y, z), r, 0.045, c, verts=10, rot=rot)
    for k in range(4):
        a = k * 1.7 + x * 9; q = Euler(rot).to_matrix() @ Vector((math.cos(a) * r * 0.5, math.sin(a) * r * 0.5, 0.03)); R.box((x + q.x, y + q.y, z + q.z), (0.035, 0.035, 0.03), chips, rot=rot)

def cookie_shop():
    R = Room('Cookie'); W, D, H = 9.0, 7.6, 4.6
    x0, x1, y0, y1 = shell(R, W, D, H, 0xf3cdd6, SAGE, CREAM_, CREAM_, 0xfff6ea)
    for i in range(9):
        for j in range(8): R.box((x0 + i + 0.5, y0 + (j + 0.5) * D / 8, -0.05), (1, D / 8, 0.1), CREAM_ if (i + j) % 2 else 0xe9b8c4)
    for i in range(18):   # a scalloped trim under the cornice
        R.cyl((x0 + 0.25 + i * 0.5, y1 - 0.06, H - 0.36), 0.25, 0.06, SAGE if i % 2 else CREAM_, verts=12, rot=(math.pi / 2, 0, 0))
    # the way out: a mint door with a round window, a bell over it, big windows either side
    R.box((0, y0 + 0.03, 1.25), (1.4, 0.12, 2.5), SAGE); R.cyl((0, y0 + 0.1, 1.75), 0.33, 0.06, CREAM_, verts=16, rot=(math.pi / 2, 0, 0)); R.cyl((0, y0 + 0.12, 1.75), 0.26, 0.06, 0xcfeeff, glow='glow_window', verts=16, rot=(math.pi / 2, 0, 0))
    for s in (-1, 1):
        R.box((s * 0.78, y0 + 0.08, 1.3), (0.16, 0.14, 2.7), CREAM_)
        R.box((s * 2.7, y0 + 0.03, 1.95), (2.3, 0.08, 1.7), CREAM_); R.box((s * 2.7, y0 + 0.07, 1.95), (2.1, 0.06, 1.5), 0xcfeeff, glow='glow_window')
        R.box((s * 2.7, y0 + 0.11, 1.95), (0.07, 0.05, 1.5), CREAM_); R.box((s * 2.7, y0 + 0.11, 1.95), (2.1, 0.05, 0.07), CREAM_); R.box((s * 2.7, y0 + 0.25, 1.05), (2.5, 0.45, 0.08), BISCUIT)
        for k in range(5): cookie(R, s * 2.7 - 0.8 + k * 0.4, y0 + 0.28, 1.12, 0.14, [0xc08a52, 0xe6c07a, 0x8a5a3a][k % 3], [CHOC, RASP, CREAM_][k % 3])
    R.box((0, y0 + 0.08, 2.68), (1.75, 0.14, 0.16), CREAM_); R.cyl((0.45, y0 + 0.3, 2.62), 0.11, 0.16, 0xd9b24a, r2=0.04, verts=10)
    R.box((0, y0 + 0.8, 0.02), (1.5, 0.8, 0.04), RASP); R.box((0, y0 + 0.8, 0.03), (1.25, 0.55, 0.04), BUTTER)
    # the counter: a long glass-fronted case, trays of cookies, a till, a cake stand
    cy = 0.9
    R.box((-0.6, cy, 0.5), (5.6, 0.9, 1.0), LAV); R.box((-0.6, cy, 1.03), (5.8, 1.05, 0.08), CREAM_)
    for i in range(14): R.box((-3.2 + i * 0.4, cy - 0.46, 0.5), (0.06, 0.03, 0.9), CREAM_)
    for t in range(4):
        tx = -2.8 + t * 1.05; R.box((tx, cy, 1.1), (0.92, 0.7, 0.05), 0xcfd2d6)
        for a in range(3):
            for b in range(2): cookie(R, tx - 0.28 + a * 0.28, cy - 0.16 + b * 0.32, 1.15, 0.12, [0xc08a52, 0xe9b8c4, 0x7a4f33, 0xe6c07a][t], [CHOC, CREAM_, CREAM_, RASP][t])
    R.box((1.55, cy, 1.25), (0.6, 0.5, 0.36), RASP); R.box((1.55, cy + 0.1, 1.5), (0.5, 0.25, 0.22), CREAM_); [R.box((1.4 + k % 3 * 0.15, cy - 0.27, 1.2 + k // 3 * 0.12), (0.09, 0.05, 0.07), BUTTER) for k in range(6)]
    R.cyl((0.95 - 0.1, cy + 0.05, 1.2), 0.06, 0.26, CREAM_, verts=8); R.cyl((0.85, cy + 0.05, 1.35), 0.3, 0.04, CREAM_, verts=14)
    for k in range(7): a = k * 0.9; R.ball((0.85 + math.cos(a) * 0.16 * (k < 6), cy + 0.05 + math.sin(a) * 0.16 * (k < 6), 1.44 + (k == 6) * 0.12), (0.09, 0.09, 0.08), [0xe9b8c4, BUTTER, SAGE][k % 3], seg=8, rings=5)
    # behind it: the big oven, shelves of jars, a flour sack, a mixing bench
    ox = 2.9; oy = y1 - 0.75
    R.box((ox, oy, 1.1), (2.0, 1.3, 2.2), 0xc9665a); R.box((ox, oy, 2.28), (2.2, 1.5, 0.16), CREAM_); R.box((ox, oy + 0.2, 3.5), (0.8, 0.8, 2.3), 0xb95a50)
    for r in range(4):
        for c in range(5): R.box((ox - 0.8 + c * 0.4 + (r % 2) * 0.1, oy - 0.655, 0.25 + r * 0.55), (0.34, 0.02, 0.18), 0xd9786a)
    R.cyl((ox, oy - 0.67, 1.15), 0.62, 0.08, CHOC, verts=16, rot=(math.pi / 2, 0, 0)); R.cyl((ox, oy - 0.71, 1.15), 0.5, 0.08, 0xff8a3a, glow='glow_oven', verts=16, rot=(math.pi / 2, 0, 0))
    for k in range(3): cookie(R, ox - 0.25 + k * 0.25, oy - 0.78, 1.0, 0.11, 0xc08a52)
    for row in range(3):
        z = 1.35 + row * 0.85; R.box((-1.7, y1 - 0.25, z), (4.8, 0.45, 0.07), BISCUIT)
        for k in range(8):
            x = -3.75 + k * 0.58; c = [RASP, BUTTER, SAGE, 0x7a4f33, 0xf2a65a, LAV, 0xc08a52, 0xe9b8c4][(k + row * 3) % 8]
            if (k + row) % 4 == 3: [cookie(R, x, y1 - 0.25, z + 0.07 + q * 0.05, 0.15, 0xc08a52 if q % 2 else 0xb07a45) for q in range(4)]
            else: R.cyl((x, y1 - 0.25, z + 0.24), 0.17, 0.38, c, verts=10); R.cyl((x, y1 - 0.25, z + 0.46), 0.14, 0.08, CREAM_, verts=10)
    R.ball((1.35, y1 - 0.6, 0.35), (0.35, 0.3, 0.42), CREAM_); R.box((1.35, y1 - 0.9, 0.4), (0.3, 0.02, 0.2), RASP)
    # a menu board of what's baked today, a giant cookie on the wall
    R.box((x1 - 0.08, 1.0, 2.5), (0.1, 2.4, 1.6), CHOC); R.box((x1 - 0.14, 1.0, 2.5), (0.04, 2.2, 1.4), 0x33403c)
    for r in range(3):
        cookie(R, x1 - 0.18, 1.75, 2.95 - r * 0.45, 0.14, [0xc08a52, 0xe9b8c4, 0xe6c07a][r], rot=(0, -math.pi / 2, 0)); R.box((x1 - 0.17, 0.95, 2.95 - r * 0.45), (0.02, 1.0 - r * 0.12, 0.06), CREAM_); R.box((x1 - 0.17, 0.12, 2.95 - r * 0.45), (0.02, 0.2, 0.06), BUTTER)
    R.cyl((x0 + 0.12, 0.6, 2.7), 0.95, 0.16, 0xc08a52, verts=16, rot=(0, math.pi / 2, 0))
    for k in range(9): a = k * 2.4; r = 0.2 + (k % 4) * 0.19; R.box((x0 + 0.22, 0.6 + math.cos(a) * r, 2.7 + math.sin(a) * r), (0.1, 0.16, 0.14), CHOC)
    # little tables, stools, a cocoa each
    for (tx, ty) in ((-3.0, -1.6), (3.0, -1.6)):
        R.cyl((tx, ty, 0.4), 0.07, 0.8, CREAM_, verts=8); R.cyl((tx, ty, 0.04), 0.35, 0.06, CREAM_, verts=12); R.cyl((tx, ty, 0.83), 0.6, 0.07, BLUSH, verts=16)
        R.cyl((tx + 0.2, ty + 0.15, 0.95), 0.1, 0.17, SAGE, verts=10); R.cyl((tx + 0.2, ty + 0.15, 1.035), 0.08, 0.02, 0x7a4f33, verts=10); cookie(R, tx - 0.18, ty - 0.1, 0.9, 0.13)
        for s in (-1, 1): R.cyl((tx + s * 0.95, ty, 0.25), 0.06, 0.5, CHOC, verts=8); R.cyl((tx + s * 0.95, ty, 0.52), 0.27, 0.1, LAV, verts=12)
    for (lx, ly) in ((-2.4, 0.4), (0.2, 0.4), (2.6, -1.4), (-2.6, -1.8)):   # hanging lamps
        R.cyl((lx, ly, H - 0.5), 0.02, 1.0, CHOC, verts=5); R.cyl((lx, ly, H - 1.05), 0.32, 0.26, RASP, r2=0.1, verts=12); R.ball((lx, ly, H - 1.2), (0.12, 0.12, 0.12), 0xfff1cf, glow='glow_lamp', seg=8, rings=6)
    R.marker('Light_a', (-2.2, 0.0, 3.0)); R.marker('Light_b', (1.2, 0.2, 3.0)); R.marker('Light_c', (0, -2.4, 2.8)); R.marker('Light_oven', (ox, oy - 1.3, 1.3))
    R.marker('ExitDoor', (0, y0 + 0.3, 0)); R.marker('Spawn', (0, y0 + 1.5, 0), 0)
    R.marker('Nena_counter', (0.3, cy - 1.05, 0), 0); R.marker('Nena_oven', (ox - 0.1, oy - 1.55, 0), 0); R.marker('Nena_table', (-3.0 + 0.95, -1.6, 0.52), -math.pi / 2); R.marker('Baker', (-1.6, cy + 1.05, 0), 0)
    tidy_up(R); return R

def cinema():
    R = Room('Cinema'); W, D, H = 12.0, 14.0, 6.4; NAVY_, PLUM, RED, GOLD = 0x2c3157, 0x4a3a78, 0xb8344a, 0xd9b24a
    x0, x1, y0, y1 = shell(R, W, D, H, PLUM, NAVY_, GOLD, NAVY_, 0x232a4d)
    R.box((0, 0, -0.05), (W, D, 0.1), 0x3a2f5a); R.box((0, -0.6, 0.005), (1.5, D - 1.2, 0.03), RED); [R.box((s * 0.78, -0.6, 0.01), (0.07, D - 1.2, 0.03), GOLD) for s in (-1, 1)]
    # the screen on a low stage, with curtains gathered at each side and a scalloped pelmet
    R.box((0, y1 - 0.75, 0.3), (W - 0.6, 1.5, 0.6), 0x6b4429); R.box((0, y1 - 1.52, 0.6), (W - 0.6, 0.06, 0.08), GOLD)
    R.box((0, y1 - 0.12, 3.25), (7.5, 0.1, 4.35), 0x15182c)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y1 - 0.2, 3.25), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (7.1, 4.0, 1); R._put(o, 0xf4eee2, 'Room', 'glow_screen'); o.name = 'Screen'
    for s in (-1, 1):
        for k in range(6): R.cyl((s * (3.95 + k * 0.33), y1 - 0.42 - (k % 2) * 0.08, 3.1), 0.2, 5.0, RED if k % 2 else 0x9a2a3e, verts=8)
        R.box((s * 4.75, y1 - 0.7, 2.2), (1.9, 0.1, 0.16), GOLD)
    for k in range(15): R.cyl((-5.6 + k * 0.8, y1 - 0.75, 5.55), 0.42, 0.1, RED if k % 2 else 0x9a2a3e, verts=12, rot=(math.pi / 2, 0, 0))
    R.box((0, y1 - 0.75, 5.8), (W, 0.2, 0.5), RED); R.box((0, y1 - 0.87, 5.58), (W, 0.04, 0.07), GOLD)
    # four rows of plump red seats either side of the aisle
    for r in range(4):
        y = 2.4 - r * 1.65
        for s in (-1, 1):
            for k in range(3):
                x = s * (1.6 + k * 1.15)
                R.box((x, y, 0.3), (0.86, 0.75, 0.34), RED); R.box((x, y - 0.4, 0.78), (0.86, 0.2, 0.95), RED); R.cyl((x, y - 0.4, 1.25), 0.43, 0.2, RED, verts=14, rot=(math.pi / 2, 0, 0))
            for k in range(4): R.box((s * (1.03 + k * 1.15), y - 0.02, 0.4), (0.13, 0.8, 0.62), CHOC); R.box((s * (1.03 + k * 1.15), y, 0.73), (0.17, 0.75, 0.06), BISCUIT)
    # the back of the room: doors, a popcorn cart, the projector window, posters, wall lamps
    for s in (-1, 1): R.box((s * 0.48, y0 + 0.03, 1.3), (0.92, 0.12, 2.6), SAGE); R.cyl((s * 0.48, y0 + 0.1, 1.8), 0.24, 0.06, 0xcfeeff, glow='glow_window', verts=14, rot=(math.pi / 2, 0, 0)); R.box((s * 1.05, y0 + 0.08, 1.35), (0.18, 0.14, 2.8), GOLD); R.box((s * 0.1, y0 + 0.14, 1.2), (0.06, 0.08, 0.4), GOLD)
    R.box((0, y0 + 0.08, 2.75), (2.3, 0.14, 0.18), GOLD)
    R.box((0, y0 + 0.05, 4.4), (1.1, 0.1, 0.7), CHOC); R.box((0, y0 + 0.11, 4.4), (0.7, 0.05, 0.4), 0xfff6da, glow='glow_projector')
    px, py = -4.4, y0 + 1.2
    R.box((px, py, 0.75), (1.3, 0.9, 0.75), RED); [R.box((px - 0.55 + k * 0.22, py - 0.46, 0.75), (0.1, 0.02, 0.74), CREAM_) for k in range(6)]; [R.box((px - 0.55 + k * 0.22, py + 0.46, 0.75), (0.1, 0.02, 0.74), CREAM_) for k in range(6)]
    for s in (-1, 1): R.cyl((px + s * 0.68, py, 0.32), 0.32, 0.08, GOLD, verts=14, rot=(0, math.pi / 2, 0)); [R.box((px + s * 0.6, py + q * 0.4, 1.6), (0.06, 0.06, 1.0), GOLD) for q in (-1, 1)]
    R.box((px, py, 2.15), (1.45, 1.05, 0.12), RED); R.cyl((px, py, 2.32), 0.55, 0.25, CREAM_, r2=0.2, verts=10)
    for k in range(34): a = k * 2.4; r = 0.08 + (k % 6) * 0.085; R.ball((px + math.cos(a) * r, py + math.sin(a) * r * 0.7, 1.2 + (0.5 - r) * 0.5 + (k % 3) * 0.04), (0.08, 0.08, 0.07), 0xfff6da if k % 3 else BUTTER, seg=6, rings=4)
    for k in range(3): R.cyl((px + 1.15, py - 0.3 + k * 0.3, 0.98), 0.1, 0.24, [RED, CREAM_, RED][k], r2=0.13, verts=8)
    R.box((px + 1.15, py, 0.42), (0.5, 1.1, 0.84), BISCUIT)
    for (wx, s) in ((x0, 1), (x1, -1)):
        for k in range(3):
            y = -3.4 + k * 2.6; X = wx + s * 0.13
            R.box((X, y, 2.6), (0.08, 1.2, 1.7), GOLD); c = [[0x3a4a8a, 0x6a4a9a, 0x2f6fb0], [0x2f5a4a, 0xf2a65a, 0x1a2350]][s > 0][k]; R.box((X + s * 0.05, y, 2.6), (0.04, 1.02, 1.5), c)
            q = X + s * 0.08
            if k == 0: R.cyl((q, y, 2.85), 0.28, 0.03, 0xfff3c4, verts=14, rot=(0, math.pi / 2, 0)); R.box((q, y, 2.15), (0.03, 0.9, 0.12), 0xffffff)
            elif k == 1: R.cyl((q, y, 2.5), 0.4, 0.03, [0xf2792e, 0xe9b8c4][s > 0], verts=4, rot=(0, math.pi / 2, 0)); R.box((q, y, 3.12), (0.03, 0.8, 0.1), CREAM_)
            else: R.box((q, y, 2.45), (0.03, 0.18, 0.9), CREAM_); R.box((q, y, 2.95), (0.03, 0.3, 0.16), BUTTER)
            yl = y + 1.3; R.box((X, yl, 2.3), (0.08, 0.14, 0.4), GOLD); R.cyl((X + s * 0.16, yl, 2.55), 0.1, 0.26, 0xffd9a0, glow='glow_lamp', r2=0.18, verts=10)
    R.marker('Light_screen', (0, y1 - 3.0, 3.0)); R.marker('Light_back', (-2.6, y0 + 1.8, 2.8)); R.marker('Light_wall', (3.8, 0.4, 2.7)); R.marker('Light_wall2', (-3.8, 0.4, 2.7))
    R.marker('ExitDoor', (0, y0 + 0.3, 0)); R.marker('Spawn', (0, y0 + 1.7, 0), 0); R.marker('Nena_seat', (1.6, 0.75 + 0.05, 0.47), math.pi)
    tidy_up(R); return R
