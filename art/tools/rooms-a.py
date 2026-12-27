# Library, Studio, Shop, Clothes Shop: read in by make-rooms.py.

def library():
    R = Room('Library'); W, D, H = 12.0, 10.6, 7.4; G = 3.6   # G: how high the gallery is
    x0, x1, y0, y1 = shell(R, W, D, H, CREAM, SAGE, WHITE, SAGE, WHITE); planks(R, W, D, OAK, OAK_L, 22)
    for i in range(5): R.box((x0 + (i + 0.5) * W / 5, 0, H - 0.18), (0.22, D, 0.34), OAK_D)
    door(R, 0, y0, BISCUIT, WHITE, RASP, BUTTER)
    # shelves all round, on both floors
    for k in range(4): bookcase(R, 'N', y1, x0 + 1.5 + k * 3.0, 2.85, 0, 5); bookcase(R, 'N', y1, x0 + 1.5 + k * 3.0, 2.85, G, 5)
    for k in range(2): bookcase(R, 'W', x0, 0.2 + k * 2.9, 2.75, 0, 5); bookcase(R, 'W', x0, 0.2 + k * 2.9, 2.75, G, 5); bookcase(R, 'E', x1, 1.1 + k * 2.7, 2.5, G, 5)
    # the gallery: a walkway round three sides with a railing, and a stair up the east wall
    gw = 1.75
    R.box((0, y1 - gw / 2, G - 0.08), (W, gw, 0.16), OAK); R.box((x0 + gw / 2, (y1 - gw + -1.4) / 2, G - 0.08), (gw, y1 - gw + 1.4, 0.16), OAK); R.box((x1 - gw / 2, (y1 - gw - 0.2) / 2, G - 0.08), (gw, y1 - gw + 0.2, 0.16), OAK)
    def rail(xa, ya, xb, yb):
        L = math.hypot(xb - xa, yb - ya); a = math.atan2(yb - ya, xb - xa); n = max(2, round(L / 0.32))
        for i in range(n + 1): R.cyl((xa + (xb - xa) * i / n, ya + (yb - ya) * i / n, G + 0.45), 0.035, 0.9, WHITE, verts=6)
        R.box(((xa + xb) / 2, (ya + yb) / 2, G + 0.93), (L + 0.1, 0.12, 0.08), OAK_D, rot=(0, 0, a)); R.box(((xa + xb) / 2, (ya + yb) / 2, G - 0.1), (L + 0.1, 0.1, 0.26), SAGE, rot=(0, 0, a))
    rail(x0 + gw, y1 - gw, x1 - gw, y1 - gw); rail(x0 + gw, -1.4, x0 + gw, y1 - gw); rail(x0 + 0.05, -1.4, x0 + gw, -1.4); rail(x1 - gw, -0.2, x1 - gw, y1 - gw)
    n = 14
    for i in range(n):
        z = (i + 1) * G / (n + 0.0); y = -0.2 - (n - i - 0.5) * 0.33; R.box((x1 - 0.75, y, z - 0.06), (1.35, 0.36, 0.12), OAK); R.box((x1 - 0.75, y + 0.15, z - 0.17), (1.3, 0.04, 0.2), WHITE)
        if i % 2 == 0: R.cyl((x1 - 1.4, y, z + 0.42), 0.03, 0.85, WHITE, verts=6)
    R.box((x1 - 1.4, -0.2 - n * 0.33 / 2, G / 2 + 0.98), (0.1, math.hypot(n * 0.33, G), 0.08), OAK_D, rot=(math.atan2(G, n * 0.33), 0, 0))
    for (px, py) in ((x0 + gw, y1 - gw), (x1 - gw, y1 - gw), (x0 + gw, -1.4), (x1 - gw, 1.8), (0, y1 - gw)): R.cyl((px, py, G / 2 - 0.05), 0.1, G - 0.2, WHITE, verts=10); R.cyl((px, py, 0.08), 0.17, 0.16, SAGE, verts=10); R.cyl((px, py, G - 0.24), 0.17, 0.12, SAGE, verts=10)
    # a rolling ladder on the long shelves
    lx = -2.2
    for s in (-1, 1): R.box((lx + s * 0.27, y1 - 0.85, 1.55), (0.07, 0.09, 3.2), OAK_D, rot=(-0.19, 0, 0))
    for k in range(8): R.box((lx, y1 - 1.09 + k * 0.071, 0.35 + k * 0.37), (0.5, 0.06, 0.06), OAK)
    # the big reading table: open books, a green lamp each side, chairs
    tx, ty = -0.9, 0.7
    R.box((tx, ty, 0.82), (3.4, 1.5, 0.1), OAK_D); [R.box((tx + s * 1.5, ty + q * 0.58, 0.4), (0.14, 0.14, 0.78), OAK_D) for s in (-1, 1) for q in (-1, 1)]
    for s in (-1, 1): R.cyl((tx + s * 1.1, ty, 0.9), 0.14, 0.05, GOLD, verts=12); R.cyl((tx + s * 1.1, ty, 1.1), 0.025, 0.4, GOLD, verts=6); R.cyl((tx + s * 1.1, ty, 1.36), 0.24, 0.17, LEAF, r2=0.12, verts=12); R.ball((tx + s * 1.1, ty, 1.29), (0.09, 0.09, 0.07), 0xfff1cf, glow='glow_lamp')
    for (bx, by, r) in ((tx - 0.35, ty - 0.35, 0.1), (tx + 0.55, ty + 0.3, 3.3)):
        for s in (-1, 1): R.box((bx + math.cos(r) * s * 0.17, by + math.sin(r) * s * 0.17, 0.9), (0.33, 0.44, 0.035), WHITE, rot=(0, s * -0.12, r)); R.box((bx + math.cos(r) * s * 0.17, by + math.sin(r) * s * 0.17, 0.922), (0.24, 0.3, 0.004), LAV, rot=(0, s * -0.12, r))
    for k in range(5): R.box((tx - 1.45 + (k % 2) * 0.03, ty + 0.45, 0.9 + k * 0.065), (0.4, 0.3, 0.06), BOOKS[k * 2], rot=(0, 0, 0.2 * (k % 3)))
    for (sx, sy) in ((tx - 0.6, ty - 1.05), (tx + 0.6, ty - 1.05), (tx - 0.2, ty + 1.05)): stool(R, sx, sy, 0.5, BLUSH, OAK_D)
    # a globe as big as she is
    gx, gy = 2.9, 1.0; R.cyl((gx, gy, 0.12), 0.5, 0.24, OAK_D, verts=14); R.cyl((gx, gy, 0.4), 0.09, 0.5, GOLD, verts=8); R.torus((gx, gy, 1.3), 0.84, 0.05, GOLD, n=22, rot=(pi / 2, 0.4, 0.4))
    p = R.pivot('Spin_globe', (gx, gy, 1.3)); R.ball((0, 0, 0), (0.74, 0.74, 0.74), 0x7fb6d8, p, seg=18, rings=12)
    for (a, b, s) in ((0.2, 0.3, 0.42), (0.9, -0.3, 0.3), (2.2, 0.5, 0.36), (3.1, -0.1, 0.44), (4.3, 0.2, 0.34), (5.3, -0.6, 0.3), (5.2, 0.8, 0.28)):
        R.ball((math.cos(a) * math.cos(b) * 0.53, math.sin(a) * math.cos(b) * 0.53, math.sin(b) * 0.53), (s * 0.62, s * 0.62, s * 0.62), LEAF_L, p, seg=8, rings=6)
    # her reading corner by the window: an armchair, a lamp, a pile of books and a mug
    window(R, 'S', y0, -3.7, 2.2, 2.2, 2.2, WHITE, OAK, BLUSH); window(R, 'S', y0, 3.0, 2.2, 1.7, 2.2, WHITE, OAK, BLUSH); window(R, 'S', y0, -3.7, 5.6, 1.8, 1.3, WHITE, OAK); window(R, 'S', y0, 0, 5.4, 2.4, 1.7, WHITE, OAK); window(R, 'S', y0, 3.7, 5.6, 1.8, 1.3, WHITE, OAK)
    R.cyl((-3.8, -2.9, 0.015), 1.7, 0.03, SAGE, verts=24); R.cyl((-3.8, -2.9, 0.025), 1.3, 0.03, CREAM, verts=24)
    armchair(R, -4.3, -2.9, pi / 2, BUTTER, WHITE); R.cyl((-4.6, -1.6, 0.5), 0.03, 0.9, GOLD, verts=6); R.cyl((-4.6, -1.6, 1.0), 0.03, 1.4, GOLD, verts=6); R.cyl((-4.6, -1.6, 0.03), 0.24, 0.06, GOLD, verts=12); R.cyl((-4.6, -1.6, 1.85), 0.34, 0.36, RASP, r2=0.2, verts=12); R.ball((-4.6, -1.6, 1.68), (0.12,) * 3, 0xfff1cf, glow='glow_lamp')
    R.cyl((-3.0, -3.9, 0.3), 0.36, 0.6, OAK, verts=12); mug(R, -3.1, -3.95, 0.6, TEAL); [R.box((-2.85, -3.75, 0.63 + k * 0.055), (0.32, 0.24, 0.05), BOOKS[k * 3], rot=(0, 0, k * 0.3)) for k in range(3)]
    # pictures in the corner, and a sign asking for quiet
    for (u, z, w, h, c, f) in ((-2.35, 2.6, 1.0, 1.25, 0x8fc4dd, GOLD), (-3.7, 2.35, 1.2, 0.9, 0xf6d9a8, OAK_D), (-3.6, 3.35, 0.8, 0.65, 0xd3e8cf, RASP)):
        on(R, 'W', x0, u, z, w + 0.16, h + 0.16, 0.07, 0, f); on(R, 'W', x0, u, z, w, h, 0.02, 0.07, c); R.ball((x0 + 0.1, u, z - h * 0.12), (0.02, w * 0.17, h * 0.26), NAVY); R.ball((x0 + 0.115, u, z - h * 0.16), (0.02, w * 0.11, h * 0.18), WHITE); R.ball((x0 + 0.1, u + w * 0.3, z + h * 0.28), (0.02, 0.1, 0.1), BUTTER)
    # the owl's desk, with a stamp and a bell
    ox, oy = 3.0, -2.5; R.box((ox, oy, 0.5), (2.0, 0.75, 1.0), SAGE); R.box((ox, oy, 1.04), (2.2, 0.95, 0.09), OAK_D); [R.box((ox - 0.6 + k * 0.6, oy - 0.385, 0.5), (0.5, 0.03, 0.75), CREAM) for k in range(3)]
    R.cyl((ox + 0.75, oy - 0.15, 1.12), 0.11, 0.06, GOLD, verts=12); R.ball((ox + 0.75, oy - 0.15, 1.15), (0.08, 0.08, 0.07), GOLD); [R.box((ox - 0.7, oy, 1.12 + k * 0.07), (0.45, 0.33, 0.065), BOOKS[k * 2 + 1], rot=(0, 0, 0.15 * k)) for k in range(4)]; R.box((ox + 0.1, oy - 0.05, 1.095), (0.5, 0.36, 0.015), WHITE, rot=(0, 0, 0.1))
    R.marker('Keeper_owl', (ox, oy + 0.95, 0.35)); R.box((ox, oy + 0.95, 0.17), (0.8, 0.7, 0.34), OAK)
    plant(R, x0 + 0.7, y0 + 0.7, 1.4); plant(R, x1 - 0.6, 0.3, 1.1, LAV); plant(R, x0 + 0.5, -1.0, 0.8, RASP, G)
    armchair(R, 4.7, 4.0 - 0.7, -pi / 2, LAV, WHITE)
    for (lx, ly) in ((-1, -1.6), (1.6, -1.6), (-1.0, 2.0)): pendant(R, lx, ly, 4.9, H, SAGE, 0.45)
    R.marker('Light_a', (-1.0, -0.6, 4.0)); R.marker('Light_b', (3.2, -1.2, 3.0)); R.marker('Light_c', (-3.9, -2.6, 2.4)); R.marker('Light_d', (-0.9, 2.2, 2.6))
    R.marker('Nena_read', (-4.24, -2.9, 0.55), pi / 2); return R

def studio():
    R = Room('Studio'); W, D, H = 10.6, 9.4, 5.4
    x0, x1, y0, y1 = shell(R, W, D, H, WHITE, SAGE, BISCUIT, BISCUIT, WHITE); planks(R, W, D, OAK_L, 0xd6a57c, 18)
    PAINT = [0xe8452c, 0xf2792e, 0xffd93b, 0x5fc47a, 0x2fc6b3, 0x4f8fd8, 0x6a2fc4, 0xff7fa3]
    for k in range(34):   # years of drips
        x, y = random.uniform(-4.6, 4.6), random.uniform(-3.2, 4.2); c = PAINT[k % 8]; R.cyl((x, y, 0.004 + k * 0.0004), random.uniform(0.06, 0.3), 0.012, c, verts=9); R.cyl((x + random.uniform(-0.4, 0.4), y + random.uniform(-0.4, 0.4), 0.006), 0.05, 0.012, c, verts=7)
    door(R, -2.2, y0, SAGE, WHITE, LAV, BUTTER); window(R, 'S', y0, 2.2, 2.1, 3.0, 1.9, SAGE, BISCUIT)
    # a roof light over the easel, and a tall north window: painters want sky
    R.box((0.4, 0.6, H - 0.02), (4.4, 3.2, 0.06), SAGE); R.box((0.4, 0.6, H - 0.06), (4.1, 2.9, 0.04), SKY, glow=PANE); [R.box((0.4 - 2.05 + k * 1.366, 0.6, H - 0.09), (0.08, 2.9, 0.08), SAGE) for k in range(4)]; R.box((0.4, 0.6, H - 0.09), (4.1, 0.08, 0.08), SAGE)
    window(R, 'N', y1, 2.6, 2.7, 3.4, 2.9, SAGE, BISCUIT)
    # her drawings, framed: the game hangs the real ones here
    n = 0
    for row in range(2):
        for k in range(4):
            y = 3.35 - k * 1.95; z = 1.95 + row * 1.35; on(R, 'W', x0, y, z, 1.5, 1.06, 0.06, 0, [CHOC, GOLD, RASP, TEAL][(k + row) % 4]); on(R, 'W', x0, y, z, 1.34, 0.9, 0.02, 0.06, WHITE); R.marker(f'Panel_pic{n}', (x0 + 0.09, y, z), pi / 2); n += 1
    # the big easel in the middle, with what she drew last, and her stool
    ex, ey = 0.5, 1.2; a = 0.0
    for s in (-1, 1): R.box((ex + s * 0.62, ey + 0.08, 1.35), (0.09, 0.09, 2.75), OAK_D, rot=(-0.1, s * -0.12, 0))
    R.box((ex, ey + 0.55, 1.2), (0.08, 0.08, 2.6), OAK_D, rot=(0.28, 0, 0)); R.box((ex, ey - 0.06, 1.12), (1.9, 0.24, 0.08), OAK); R.box((ex, ey + 0.1, 1.78), (1.95, 0.07, 1.33), CHOC, rot=(-0.1, 0, 0)); R.box((ex, ey + 0.06, 1.78), (1.82, 0.04, 1.2), WHITE, rot=(-0.1, 0, 0))
    m = R.marker('Panel_easel', (ex, ey + 0.03, 1.78)); m.rotation_euler = (-0.1, 0, 0)
    stool(R, ex + 0.15, ey - 1.45, 0.5, BUTTER); R.cyl((ex + 1.35, ey - 0.9, 0.42), 0.3, 0.84, OAK, verts=12)
    R.cyl((ex + 1.35, ey - 0.9, 0.86), 0.36, 0.03, BISCUIT, verts=14); [R.cyl((ex + 1.35 + math.cos(k * 0.8) * 0.24, ey - 0.9 + math.sin(k * 0.8) * 0.24, 0.885), 0.06, 0.03, PAINT[k], verts=8) for k in range(7)]
    # a wall of paint, in order, floor to shoulder
    for r in range(4):
        z = 0.75 + r * 0.72; on(R, 'N', y1, -2.4, z, 4.6, 0.07, 0.44, 0, BISCUIT)
        for k in range(12):
            x = -4.5 + k * 0.38; c = PAINT[(k * 8 // 12 + (r > 1)) % 8]; R.cyl((x, y1 - 0.23, z + 0.2), 0.14, 0.32, STEEL if (k + r) % 5 else CREAM, verts=10); R.cyl((x, y1 - 0.23, z + 0.365), 0.125, 0.02, c, verts=10); R.box((x, y1 - 0.375, z + 0.19), (0.17, 0.02, 0.16), c)
    # the long table: jars of brushes, pencils, a sheet half drawn, a sewing of scraps
    tx, ty = 4.35, -0.4; R.box((tx, ty, 0.85), (1.3, 4.4, 0.1), OAK); [R.box((tx + s * 0.5, ty + q * 2.0, 0.42), (0.12, 0.12, 0.84), OAK_D) for s in (-1, 1) for q in (-1, 1)]; R.box((tx, ty, 0.25), (1.1, 4.0, 0.06), OAK_D)
    for j, y in enumerate((-2.1, -1.6, 1.2)):
        R.cyl((tx + 0.2, y, 1.03), 0.13, 0.26, [LAV, SKY, BLUSH][j], verts=10)
        for k in range(6): aa = k * 1.05; R.cyl((tx + 0.2 + math.cos(aa) * 0.08, y + math.sin(aa) * 0.08, 1.28), 0.016, 0.42, OAK_L, verts=5, rot=(math.sin(aa) * -0.2, math.cos(aa) * 0.2, 0)); R.ball((tx + 0.2 + math.cos(aa) * 0.13, y + math.sin(aa) * 0.13, 1.5), (0.03, 0.03, 0.06), PAINT[(k + j) % 8], seg=6, rings=4)
    R.box((tx - 0.1, -0.6, 0.91), (0.85, 1.1, 0.01), WHITE, rot=(0, 0, 0.08)); R.torus((tx - 0.1, -0.5, 0.92), 0.2, 0.02, NAVY, n=14); R.box((tx - 0.15, -0.95, 0.92), (0.5, 0.03, 0.012), TEAL); [R.cyl((tx - 0.3 + k * 0.12, 0.15, 0.92), 0.02, 0.3, PAINT[k * 2], verts=6, rot=(pi / 2, 0, k * 0.4)) for k in range(4)]
    for k in range(5): R.cyl((tx + 0.1 + (k % 3) * 0.16 - 0.15, 1.2 + (k // 3) * 0.16 + 0.35, 0.55), 0.07, 0.62, [CREAM, BLUSH, SKY, BUTTER, SAGE][k], verts=10)
    # a clay Nena on a turntable, still being made
    cx, cy = -2.4, 2.4; R.cyl((cx, cy, 0.45), 0.4, 0.9, OAK_D, verts=12); p = R.pivot('Spin_clay', (cx, cy, 0.93)); R.cyl((0, 0, 0), 0.46, 0.06, STEEL, p, verts=16); penguin(R, 0, 0, 0.03, 0.9, 0xc98a64, 0xd59a75, 0xb9784f, p)
    R.ball((cx + 0.62, cy - 0.4, 0.14), (0.2, 0.2, 0.15), 0xc98a64); R.cyl((cx - 0.8, cy - 0.3, 0.2), 0.24, 0.4, STEEL, verts=12, r2=0.28); R.ball((cx - 0.8, cy - 0.3, 0.4), (0.24, 0.24, 0.1), 0xc98a64)
    # the island's flag on its stand (she designs it), and paintings drying on a line
    fx, fy = 3.0, 3.6; R.cyl((fx - 1.05, fy, 0.06), 0.34, 0.12, OAK_D, verts=12); R.cyl((fx - 1.05, fy, 1.4), 0.045, 2.7, OAK, verts=8); R.ball((fx - 1.05, fy, 2.8), (0.09,) * 3, GOLD); R.box((fx - 0.2, fy, 2.68), (1.75, 0.05, 0.05), OAK); R.box((fx - 0.2, fy + 0.02, 2.08), (1.66, 0.03, 1.12), WHITE); R.marker('Panel_flag', (fx - 0.2, fy - 0.01, 2.08))
    R.cyl((-1.0, -1.9, 3.75), 0.012, 8.0, CHOC, verts=4, rot=(0, pi / 2, 0))
    for k in range(9): x = -4.6 + k * 0.85; R.box((x, -1.9, 3.38), (0.5, 0.015, 0.66), [CREAM, SKY, BLUSH, BUTTER][k % 4], rot=(0.06 * (k % 3 - 1), 0, 0.03)); R.ball((x, -1.915, 3.4), (0.13, 0.012, 0.13), PAINT[(k * 3) % 8]); R.box((x, -1.9, 3.74), (0.05, 0.05, 0.12), OAK)
    # a sagging sofa under the window for looking at it all from
    R.box((2.4, y0 + 0.95, 0.32), (2.6, 0.95, 0.4), LAV); R.box((2.4, y0 + 0.5, 0.72), (2.6, 0.24, 0.6), LAV); [R.box((2.4 + s * 1.3, y0 + 0.9, 0.5), (0.24, 1.0, 0.62), LAV_D) for s in (-1, 1)]; [R.box((1.85 + k * 0.55, y0 + 0.78, 0.7), (0.42, 0.16, 0.42), [BUTTER, RASP, TEAL][k], rot=(-0.3, 0.2 * (k - 1), 0)) for k in range(3)]
    plant(R, -4.7, y0 + 0.6, 1.3, LAV); plant(R, 4.7, y1 - 0.7, 1.5, BUTTER)
    for x in (-2.8, 3.2): pendant(R, x, -0.6, 3.9, H, SAGE)
    R.marker('Light_a', (0.4, 0.2, 3.6)); R.marker('Light_b', (-3.4, 0.4, 3.0)); R.marker('Light_c', (3.4, -2.0, 2.9)); R.marker('Light_d', (-0.4, 3.0, 2.8))
    R.marker('Nena_easel', (ex + 0.15, ey - 1.45, 0.56), pi); R.marker('Nena_flag', (fx - 0.2, fy - 1.3, 0), pi); return R

def shop():
    R = Room('Shop'); W, D, H = 11.0, 8.8, 4.8
    x0, x1, y0, y1 = shell(R, W, D, H, 0xf6ecd0, SAGE, WHITE, SAGE, WHITE); planks(R, W, D, OAK, OAK_L, 16)
    for i in range(6): R.box((x0 + (i + 0.5) * W / 6, 0, H - 0.14), (0.2, D, 0.26), OAK_D)
    door(R, 0, y0, SAGE, WHITE, RASP, SAGE)
    for s in (-1, 1):
        window(R, 'S', y0, s * 3.1, 2.0, 2.6, 1.6, WHITE, BISCUIT)
        for k in range(5): R.cyl((s * 3.1 - 1.0 + k * 0.5, y0 + 0.2, 1.34), 0.13, 0.3, [RASP, BUTTER, LAV, TEAL, TERRA][k], verts=10); R.cyl((s * 3.1 - 1.0 + k * 0.5, y0 + 0.2, 1.52), 0.1, 0.07, WHITE, verts=10)
        for k in range(8): R.cyl((s * 3.1 - 1.4 + k * 0.4, y0 + 0.12, 3.02), 0.2, 0.08, SAGE if k % 2 else WHITE, verts=12, rot=(pi / 2, 0, 0))
    # the counter, with the till, the scales and a jar of sweets; a raccoon minds it
    cy = 1.7; R.box((-0.4, cy, 0.52), (4.6, 0.95, 1.04), SAGE); R.box((-0.4, cy, 1.08), (4.85, 1.15, 0.09), OAK_D); [R.box((-2.35 + k * 0.78, cy - 0.49, 0.52), (0.64, 0.03, 0.8), WHITE) for k in range(6)]; [R.box((-2.35 + k * 0.78, cy - 0.51, 0.52), (0.46, 0.02, 0.6), 0xe4d9c0) for k in range(6)]
    R.box((1.1, cy + 0.05, 1.3), (0.62, 0.55, 0.36), RASP); R.box((1.1, cy + 0.17, 1.56), (0.52, 0.26, 0.24), WHITE); [R.box((0.93 + k % 3 * 0.17, cy - 0.235, 1.23 + k // 3 * 0.12), (0.1, 0.04, 0.08), BUTTER) for k in range(6)]
    sx = -1.7; R.box((sx, cy, 1.18), (0.5, 0.3, 0.1), GOLD); R.cyl((sx, cy, 1.45), 0.03, 0.5, GOLD, verts=6); R.box((sx, cy, 1.68), (0.95, 0.04, 0.04), GOLD, rot=(0, 0.1, 0))
    for s in (-1, 1): R.cyl((sx + s * 0.45, cy, 1.5 - s * 0.05), 0.2, 0.05, GOLD, r2=0.22, verts=14); [R.cyl((sx + s * 0.45, cy + q * 0.1, 1.6 - s * 0.05), 0.008, 0.2, GOLD, verts=4) for q in (-1, 1)]
    R.ball((sx - 0.45, cy, 1.64), (0.13, 0.13, 0.11), WHITE); R.cyl((-0.5, cy, 1.3), 0.17, 0.36, 0xdfeef5, verts=12); [R.ball((-0.5 + math.cos(k * 2.4) * 0.09, cy + math.sin(k * 2.4) * 0.09, 1.2 + k * 0.022), (0.055,) * 3, SCARVES[k % 7], seg=6, rings=4) for k in range(12)]; R.cyl((-0.5, cy, 1.51), 0.14, 0.07, RASP, verts=12)
    R.marker('Keeper_raccoon', (0.25, cy + 1.05, 0.62)); R.box((0.25, cy + 1.05, 0.31), (1.0, 0.8, 0.62), OAK)
    # shelves behind, full of everything
    for r in range(4):
        z = 0.55 + r * 0.95; on(R, 'N', y1, -0.4, z, 7.2, 0.08, 0.5, 0, OAK)
        for k in range(12):
            x = -3.7 + k * 0.6; t = (k * 5 + r * 3) % 7; c = [RASP, BUTTER, LAV, TEAL, TERRA, BLUSH, NAVY][(k + r * 2) % 7]; y = y1 - 0.27
            if t == 0: R.box((x, y, z + 0.24), (0.42, 0.34, 0.4), c); R.box((x, y - 0.175, z + 0.24), (0.06, 0.02, 0.4), WHITE); R.box((x, y - 0.175, z + 0.24), (0.42, 0.02, 0.06), WHITE)     # a present
            elif t == 1: R.cyl((x, y, z + 0.2), 0.18, 0.32, c, verts=10); R.cyl((x, y, z + 0.39), 0.15, 0.06, WHITE, verts=10)
            elif t == 2: R.ball((x, y, z + 0.2), (0.17, 0.17, 0.18), c, seg=9, rings=6); R.cyl((x, y, z + 0.42), 0.05, 0.16, c, verts=8)                       # a vase
            elif t == 3: [R.box((x, y, z + 0.09 + q * 0.1), (0.4, 0.3, 0.09), [WHITE, c][q % 2]) for q in range(4)]                                    # folded blankets
            elif t == 4: R.cyl((x, y, z + 0.08), 0.12, 0.08, GOLD, verts=8); R.cyl((x, y, z + 0.25), 0.11, 0.26, 0xfff1cf, glow='glow_lamp', verts=8); R.cyl((x, y, z + 0.43), 0.14, 0.1, GOLD, r2=0.03, verts=8)   # a lantern
            elif t == 5: R.torus((x, y, z + 0.09), 0.13, 0.08, BISCUIT, n=10); R.torus((x, y, z + 0.17), 0.13, 0.08, OAK_L, n=10)                                # rope
            else: plant(R, x, y, 0.5, c, z + 0.04)
    # crates of fruit and veg down the west side: turnips have the front row
    for r in range(2):
        for k in range(3):
            x, y, z = x0 + 0.65 + r * 0.95, -2.3 + k * 1.3, 0.35 + (1 - r) * 0.42; R.box((x, y, z / 2), (0.9, 1.15, z), OAK_D); R.box((x, y, z + 0.05), (0.92, 1.18, 0.1), OAK)
            for (dx, dy, wx, wy) in ((0, 0.56, 0.92, 0.06), (0, -0.56, 0.92, 0.06), (0.44, 0, 0.06, 1.18), (-0.44, 0, 0.06, 1.18)): R.box((x + dx, y + dy, z + 0.16), (wx, wy, 0.26), OAK_L)
            what = (k + r * 3)
            for q in range(16):
                px, py, pz = x - 0.28 + (q % 4) * 0.19, y - 0.38 + (q // 4) * 0.25, z + 0.24 + (q * 7 % 3) * 0.035
                if what in (3, 4): R.ball((px, py, pz), (0.1, 0.1, 0.09), WHITE, seg=8, rings=5); R.ball((px, py, pz + 0.045), (0.085, 0.085, 0.06), BLUSH, seg=8, rings=5); R.cyl((px, py, pz + 0.16), 0.035, 0.14, LEAF, verts=5, r2=0.01)   # turnips
                else: R.ball((px, py, pz), (0.095,) * 3, [0xe8452c, 0xf2a65a, 0x8f63b8, 0, 0, 0xffd36e][what], seg=8, rings=5)
    # over the crates: a map of the island, and a string of tags with what things cost
    on(R, 'W', x0, 1.6, 2.6, 2.3, 1.6, 0.06, 0, OAK_D); on(R, 'W', x0, 1.6, 2.6, 2.1, 1.4, 0.02, 0.06, 0x8fc4dd); R.ball((x0 + 0.08, 1.6, 2.6), (0.02, 0.78, 0.52), LEAF_L, seg=14, rings=8); R.ball((x0 + 0.095, 1.7, 2.5), (0.02, 0.24, 0.15), 0x7fb6d8)
    for (u, z, c) in ((1.1, 2.75, RASP), (2.1, 2.8, LAV), (1.4, 2.95, BUTTER), (2.0, 2.4, TERRA), (1.2, 2.35, NAVY)): R.box((x0 + 0.11, u, z), (0.03, 0.12, 0.12), c); R.box((x0 + 0.11, u, z + 0.08), (0.03, 0.08, 0.05), WHITE)
    R.cyl((x0 + 0.1, -1.6, 2.7), 0.012, 3.0, CHOC, verts=4, rot=(pi / 2, 0, 0)); [R.box((x0 + 0.12, -2.95 + k * 0.45, 2.48), (0.025, 0.3, 0.36), [WHITE, BUTTER, BLUSH, SAGE][k % 4], rot=(0.08 * (k % 3 - 1), 0, 0)) for k in range(7)]; [R.ball((x0 + 0.14, -2.95 + k * 0.45, 2.46), (0.02, 0.085, 0.085), [0xe8452c, 0xf2a65a, 0x8f63b8, WHITE, 0xffd36e, LEAF, TERRA][k]) for k in range(7)]
    # barrels, sacks, a rack of tools and rods, seed packets
    for (x, y, c) in ((4.75, -3.3, OAK), (4.75, -2.4, OAK_L)): R.cyl((x, y, 0.45), 0.36, 0.9, c, verts=12); [R.cyl((x, y, z), 0.38, 0.06, STEEL, verts=12) for z in (0.2, 0.7)]
    for k in range(5): R.cyl((4.75 + math.cos(k * 1.3) * 0.16, -3.3 + math.sin(k * 1.3) * 0.16, 1.4), 0.02, 1.7, [BISCUIT, CHOC][k % 2], verts=5, rot=(math.sin(k * 1.3) * -0.14, math.cos(k * 1.3) * 0.14, 0))
    for k in range(3): R.ball((4.75 + math.cos(k * 2.1) * 0.13, -2.4 + math.sin(k * 2.1) * 0.13, 0.96), (0.17,) * 3, [TEAL, RASP, BUTTER][k])
    [R.ball((3.6 + k * 0.55, -0.9 + (k % 2) * 0.2, 0.32), (0.32, 0.28, 0.38), 0xd9c6a0, seg=9, rings=7) for k in range(2)]; [R.cyl((3.6 + k * 0.55, -0.9 + (k % 2) * 0.2, 0.72), 0.1, 0.12, 0xd9c6a0, verts=8, r2=0.14) for k in range(2)]
    # the workbench, for making things: vice, hammer, plans, a birdbox half built, tools on a board
    bx, by = x1 - 0.75, 1.9; R.box((bx, by, 0.9), (1.2, 3.2, 0.14), OAK_D); [R.box((bx + s * 0.45, by + q * 1.4, 0.42), (0.16, 0.16, 0.84), OAK_D) for s in (-1, 1) for q in (-1, 1)]; R.box((bx, by, 0.28), (1.0, 2.8, 0.07), OAK)
    on(R, 'E', x1, by, 2.25, 3.0, 1.6, 0.06, 0, SAGE_D)
    for k in range(6):
        y = by - 1.2 + k * 0.48; R.cyl((x1 - 0.11, y, 2.2), 0.035, 0.7, OAK_L, verts=6); R.box((x1 - 0.12, y, 2.6), (0.08, [0.3, 0.12, 0.22, 0.3, 0.1, 0.2][k], [0.14, 0.3, 0.1, 0.1, 0.36, 0.2][k]), STEEL)
    R.box((bx - 0.1, by - 1.1, 1.08), (0.4, 0.24, 0.22), STEEL); R.box((bx - 0.38, by - 1.1, 1.12), (0.1, 0.24, 0.26), STEEL); R.box((bx - 0.1, by - 0.2, 0.98), (0.7, 0.9, 0.012), 0x8fb4d8, rot=(0, 0, 0.1)); R.box((bx - 0.1, by - 0.2, 0.99), (0.4, 0.04, 0.01), WHITE); R.box((bx - 0.1, by - 0.35, 0.99), (0.04, 0.35, 0.01), WHITE)
    R.box((bx, by + 0.9, 1.22), (0.42, 0.42, 0.5), OAK_L); R.box((bx - 0.12, by + 0.9, 1.55), (0.42, 0.52, 0.05), RASP, rot=(0, 0.6, 0)); R.cyl((bx - 0.215, by + 0.9, 1.28), 0.08, 0.02, CHOC, verts=10, rot=(0, pi / 2, 0))
    # the chalkboard: what the shop pays double for today
    R.box((3.2, 3.35, 1.5), (1.9, 0.1, 1.5), OAK_D, rot=(-0.08, 0, -0.35)); m = R.marker('Panel_board', (3.2 - 0.03, 3.35 - 0.07, 1.5)); m.rotation_euler = (-0.08, 0, -0.35); [R.box((3.2 + s * 0.75, 3.45 - s * 0.27, 0.45), (0.09, 0.09, 0.95), OAK_D) for s in (-1, 1)]
    # a table of today's things in the middle
    R.cyl((-1.7, -1.4, 0.4), 0.12, 0.8, OAK_D, verts=8); R.cyl((-1.7, -1.4, 0.84), 0.85, 0.08, OAK, verts=18); R.cyl((-1.7, -1.4, 0.89), 0.6, 0.02, BLUSH, verts=18)
    penguin(R, -1.7, -1.35, 0.9, 0.42, NAVY, WHITE, 0xffa62b); [R.ball((-1.7 + math.cos(a) * 0.5, -1.4 + math.sin(a) * 0.5, 0.97), (0.11, 0.11, 0.09), [0xffd6e0, 0xbfe6ff, 0xfff3c4, 0xffb3a7, 0xd6f5d0][k], seg=8, rings=5) for k, a in enumerate((0.3, 1.4, 2.7, 3.9, 5.2))]
    for x in (-3, 0.2, 3.2): pendant(R, x, -0.6, 3.5, H, RASP)
    R.marker('Light_a', (-2.4, -0.5, 3.0)); R.marker('Light_b', (1.8, -0.8, 3.0)); R.marker('Light_c', (0, 2.9, 2.8)); R.marker('Light_d', (4.0, 1.9, 2.7))
    R.marker('Nena_till', (0.5, cy - 1.15, 0), pi); R.marker('Nena_bench', (bx - 1.2, by, 0), pi / 2); return R

def tailor():
    R = Room('Tailor'); W, D, H = 10.4, 8.8, 4.8
    x0, x1, y0, y1 = shell(R, W, D, H, 0xf1dbe2, LAV, WHITE, LAV, WHITE)
    for i in range(13):
        for j in range(11): R.box((x0 + (i + 0.5) * W / 13, y0 + (j + 0.5) * D / 11, -0.05), (W / 13, D / 11, 0.1), WHITE if (i + j) % 2 else 0xd9d2ee)
    door(R, 0, y0, LAV_D, WHITE, BUTTER, LAV); [window(R, 'S', y0, s * 3.0, 2.0, 2.4, 1.7, WHITE, BISCUIT, SAGE) for s in (-1, 1)]
    def hat(x, y, z, k, part='Room'):
        k %= 7
        if k == 0: R.cyl((x, y, z), 0.32, 0.04, BUTTER, part, verts=14); R.cyl((x, y, z + 0.11), 0.18, 0.2, BUTTER, part, r2=0.15, verts=12); R.cyl((x, y, z + 0.05), 0.19, 0.06, RASP, part, verts=12)       # sun hat
        elif k == 1: R.ball((x, y, z + 0.06), (0.2, 0.2, 0.2), RASP, part); R.cyl((x, y, z + 0.0), 0.215, 0.1, WHITE, part, verts=12); R.ball((x, y, z + 0.28), (0.075,) * 3, WHITE, part)                                # pom-pom
        elif k == 2: R.ball((x + 0.03, y, z + 0.05), (0.27, 0.24, 0.1), 0x3a4a8a, part); R.cyl((x + 0.05, y, z + 0.16), 0.018, 0.07, 0x3a4a8a, part, verts=5)                                                   # beret
        elif k == 3: R.cyl((x, y, z + 0.16), 0.19, 0.36, TEAL, part, r2=0.01, verts=12); R.ball((x, y, z + 0.35), (0.055,) * 3, BUTTER, part); R.cyl((x, y, z + 0.02), 0.2, 0.04, WHITE, part, verts=12)                 # party hat
        elif k == 4: R.cyl((x, y, z + 0.08), 0.27, 0.12, TERRA, part, r2=0.19, verts=12); R.cyl((x, y, z + 0.18), 0.19, 0.12, TERRA, part, r2=0.17, verts=12)                                               # bucket hat
        elif k == 5: [R.ball((x + math.cos(a) * 0.19, y + math.sin(a) * 0.19, z + 0.04), (0.07, 0.07, 0.06), [BLUSH, BUTTER, WHITE][q % 3], part, seg=7, rings=5) for q, a in enumerate([i * 0.785 for i in range(8)])]   # flower crown
        else: R.cyl((x, y, z), 0.27, 0.04, INK, part, verts=14); R.cyl((x, y, z + 0.17), 0.17, 0.32, INK, part, verts=12); R.cyl((x, y, z + 0.06), 0.175, 0.07, RASP, part, verts=12)                                      # top hat
    # the wall of hats
    for r in range(3):
        z = 1.55 + r * 0.92; on(R, 'N', y1, -1.6, z, 6.2, 0.07, 0.5, 0, WHITE)
        for k in range(9): x = -4.4 + k * 0.7; R.cyl((x, y1 - 0.27, z + 0.13), 0.05, 0.2, OAK_L, verts=8); hat(x, y1 - 0.27, z + 0.25, k * 3 + r * 2)
    on(R, 'N', y1, -1.6, 0.62, 6.2, 1.1, 0.55, 0, LAV_D); [on(R, 'N', y1, -4.3 + k * 0.9, 0.62, 0.8, 0.9, 0.03, 0.55, WHITE) for k in range(7)]; [R.ball((-4.3 + k * 0.9, y1 - 0.61, 0.8), (0.04,) * 3, GOLD) for k in range(7)]
    # rails of scarves in every colour she owns or wants
    for (rx, ry, L, vert) in ((x0 + 0.65, -0.9, 3.2, True), (-2.0, 0.55, 2.6, False)):
        a = pi / 2 if vert else 0
        for s in (-1, 1): px, py = (rx, ry + s * L / 2) if vert else (rx + s * L / 2, ry); R.cyl((px, py, 0.85), 0.04, 1.7, GOLD, verts=8); R.cyl((px, py, 0.04), 0.24, 0.08, GOLD, verts=12)
        R.cyl((rx, ry, 1.7), 0.035, L, GOLD, verts=8, rot=(pi / 2, 0, 0) if vert else (0, pi / 2, 0)); n = int(L / 0.24)
        for k in range(n):
            u = -L / 2 + 0.2 + k * (L - 0.4) / (n - 1); c = SCARVES[k % 7]; px, py = (rx, ry + u) if vert else (rx + u, ry); sz = (0.32, 0.07, 1.0) if vert else (0.07, 0.32, 1.0)
            R.box((px, py, 1.22), sz, c); R.box((px, py, 0.86), (sz[0] + 0.01, sz[1] + 0.01, 0.07), WHITE if k % 7 != 5 else RASP); R.box((px, py, 0.76), (sz[0] + 0.01, sz[1] + 0.01, 0.05), WHITE if k % 7 != 5 else RASP)
    # penguin mannequins, dressed
    for i, (mx, my, c, h) in enumerate(((-3.7, -3.1, SCARVES[3], 0), (3.9, -3.1, SCARVES[1], 6), (1.5, 3.4, SCARVES[0], 2))):
        R.cyl((mx, my, 0.05), 0.34, 0.1, OAK_D, verts=12); R.cyl((mx, my, 0.3), 0.04, 0.5, OAK_D, verts=6); R.ball((mx, my, 0.98), (0.4, 0.36, 0.55), 0xeadcc4); R.ball((mx, my, 1.62), (0.3, 0.29, 0.3), 0xeadcc4); R.torus((mx, my, 1.38), 0.27, 0.14, c, n=14); R.box((mx + 0.16, my - 0.33, 1.1), (0.16, 0.08, 0.5), c); hat(mx, my, 1.86, h)
    # a round platform with three tall mirrors to turn about in front of
    px, py = 3.1, 1.3; R.cyl((px, py, 0.07), 1.25, 0.14, RASP, verts=24); R.cyl((px, py, 0.15), 1.12, 0.03, BLUSH, verts=24)
    for (a, w) in ((0.0, 1.25), (0.75, 1.05), (-0.75, 1.05)):
        mx, my = px + math.sin(a) * 1.7, py + math.cos(a) * 1.7; R.box((mx, my, 1.45), (w + 0.18, 0.1, 2.75), GOLD, rot=(0, 0, -a)); R.box((mx - math.sin(a) * 0.06, my - math.cos(a) * 0.06, 1.45), (w, 0.02, 2.55), 0xdcecf6, rot=(0, 0, -a))
        for k in (-0.16, 0.12): R.box((mx - math.sin(a) * 0.075 + math.cos(a) * k, my - math.cos(a) * 0.075 - math.sin(a) * k, 1.55), (0.07 if k > 0 else 0.16, 0.012, 2.0), WHITE, rot=(0, 0.28, -a))
    # the changing room: a striped curtain on a ring
    qx, qy = 4.25, -1.0; R.torus((qx, qy, 2.7), 0.85, 0.05, GOLD, n=20); [R.cyl((qx + math.cos(a) * 0.85, qy + math.sin(a) * 0.85, 1.4), 0.15, 2.5, LAV if k % 2 else WHITE, verts=7) for k, a in enumerate([i * pi / 9 for i in range(18)]) if k not in (8, 9, 10)]
    stool(R, qx + 0.2, qy, 0.5, RASP)
    # the hare's sewing table: a machine, reels of thread, a scarf half made; bolts of cloth behind
    tx, ty = x0 + 1.0, 2.6; R.box((tx, ty, 0.8), (1.2, 2.2, 0.09), OAK); [R.box((tx + s * 0.48, ty + q * 0.98, 0.4), (0.1, 0.1, 0.8), OAK_D) for s in (-1, 1) for q in (-1, 1)]
    R.box((tx, ty + 0.3, 0.9), (0.34, 0.8, 0.1), INK); R.box((tx, ty + 0.62, 1.15), (0.24, 0.18, 0.5), INK); R.box((tx, ty + 0.3, 1.38), (0.22, 0.8, 0.18), INK); R.box((tx, ty - 0.02, 1.2), (0.14, 0.14, 0.3), INK); R.cyl((tx, ty - 0.02, 1.0), 0.015, 0.2, STEEL, verts=5); R.cyl((tx, ty + 0.78, 1.3), 0.17, 0.06, GOLD, verts=12, rot=(pi / 2, 0, 0)); R.box((tx, ty - 0.35, 0.96), (0.28, 0.9, 0.03), TEAL); R.box((tx, ty - 0.75, 0.72), (0.28, 0.06, 0.45), TEAL)
    for k in range(6): R.cyl((tx - 0.4, ty - 0.75 + k * 0.16, 0.93), 0.05, 0.16, SCARVES[k], verts=8)
    R.marker('Keeper_hare', (tx + 1.25, ty + 0.35, 0), -pi / 2 + 0.5)
    for r in range(3):
        on(R, 'E', x1, 3.0, 0.5 + r * 0.8, 2.4, 0.07, 0.6, 0, WHITE)
        for k in range(6): R.cyl((x1 - 0.32, 2.0 + k * 0.4, 0.71 + r * 0.8), 0.17, 0.56, [BLUSH, SAGE, BUTTER, LAV, SKY, TERRA, RASP, TEAL][(k + r * 3) % 8], verts=12, rot=(0, pi / 2, 0)); R.cyl((x1 - 0.32, 2.0 + k * 0.4, 0.71 + r * 0.8), 0.05, 0.6, OAK_L, verts=8, rot=(0, pi / 2, 0))
    # paper patterns pinned up over the rail, and the tape measure
    for k in range(3):
        y = -2.1 + k * 1.2; on(R, 'W', x0, y, 2.75, 0.85, 1.1, 0.02, 0, [CREAM, 0xe3efe9, 0xf6e6c4][k]); [on(R, 'W', x0, y + s * 0.37, 3.24, 0.06, 0.06, 0.03, 0.02, RASP) for s in (-1, 1)]
        if k == 0: R.ball((x0 + 0.03, y, 2.7), (0.02, 0.24, 0.34), NAVY); R.ball((x0 + 0.045, y, 2.64), (0.02, 0.16, 0.24), WHITE); on(R, 'W', x0, y, 2.86, 0.42, 0.09, 0.03, 0.03, TEAL)
        elif k == 1: on(R, 'W', x0, y - 0.1, 2.75, 0.16, 0.8, 0.03, 0.02, RASP); on(R, 'W', x0, y + 0.14, 2.88, 0.16, 0.5, 0.03, 0.02, RASP); [on(R, 'W', x0, y - 0.1, 2.5 + q * 0.12, 0.16, 0.04, 0.03, 0.025, WHITE) for q in range(3)]
        else: R.ball((x0 + 0.03, y, 2.72), (0.02, 0.26, 0.16), BUTTER); on(R, 'W', x0, y, 2.64, 0.72, 0.06, 0.03, 0.02, BISCUIT); on(R, 'W', x0, y, 2.71, 0.5, 0.07, 0.04, 0.02, RASP)
    on(R, 'W', x0, 2.6, 3.0, 1.9, 0.12, 0.04, 0, BUTTER); [on(R, 'W', x0, 1.75 + q * 0.19, 3.0 - 0.02, 0.015, 0.08, 0.02, 0.04, NAVY) for q in range(10)]
    # a velvet seat for waiting friends, and a chandelier of buttons
    R.cyl((-0.1, -1.6, 0.25), 0.85, 0.42, LAV_D, verts=20); R.cyl((-0.1, -1.6, 0.48), 0.9, 0.1, LAV, verts=20); R.cyl((-0.1, -1.6, 0.8), 0.24, 0.6, LAV_D, verts=14, r2=0.17); R.ball((-0.1, -1.6, 1.14), (0.13,) * 3, GOLD)
    R.cyl((0, 0.2, H - 0.6), 0.025, 1.2, GOLD, verts=6); R.torus((0, 0.2, H - 1.2), 0.75, 0.07, GOLD, n=20)
    for k in range(8): a = k * pi / 4; R.cyl((math.cos(a) * 0.75, 0.2 + math.sin(a) * 0.75, H - 1.08), 0.05, 0.16, WHITE, verts=8); R.ball((math.cos(a) * 0.75, 0.2 + math.sin(a) * 0.75, H - 0.94), (0.06, 0.06, 0.1), 0xfff1cf, glow='glow_lamp', seg=7, rings=5); R.cyl((math.cos(a) * 0.75, 0.2 + math.sin(a) * 0.75, H - 1.42), 0.09, 0.03, SCARVES[k % 7], verts=10, rot=(pi / 2, 0, a))
    [plant(R, s * (W / 2 - 0.5), y0 + 0.5, 1.1, SAGE) for s in (-1, 1)]
    R.marker('Light_a', (0, 0.2, 3.0)); R.marker('Light_b', (3.1, 0.6, 3.0)); R.marker('Light_c', (-3.2, 2.4, 3.0)); R.marker('Light_d', (0, -2.8, 2.9))
    R.marker('Nena_mirror', (px, py, 0.16), pi); R.marker('Nena_hats', (-1.6, y1 - 1.5, 0), pi); return R
