# Igloo, Observatory, Lighthouse: the round ones, read in by make-rooms.py.

def round_door(R, r, leaf, trim, mat1, mat2): door(R, 0, -r - 0.02, leaf, trim, mat1, mat2)

def igloo():
    R = Room('Igloo'); r = 5.4; ICE = [0xcfe9fb, 0xb5dcf5, 0xdff2fd, 0xa3cff0]
    R.ball((0, 0, 0), (r + 0.35, r + 0.35, r * 0.92 + 0.35), 0x7fb3dc, seg=28, rings=16, inside=True)   # behind the blocks, so no gaps show
    R.cyl((0, 0, -0.06), r + 0.3, 0.12, 0xf2f8fc, verts=32); R.cyl((0, 0, 0.005), 3.5, 0.02, 0xdcebf6, verts=28)
    rows = 8
    for j in range(rows):   # rings of ice blocks, each leaning in over the last
        e0 = j * (pi / 2) / rows; e = e0 + pi / 4 / rows; n = max(5, round(22 * math.cos(e))); hh = r * 0.97 * (pi / 2) / rows
        for i in range(n):
            a = 2 * pi * (i + 0.5 * (j % 2)) / n
            if j < 4 and abs(math.atan2(math.sin(a + pi / 2), math.cos(a + pi / 2))) < (0.2 if j < 3 else 0.1): continue   # the way out
            g = 0.012; R.block(a - pi / n + g, a + pi / n - g, e0 + g * 0.8, e0 + pi / 2 / rows - g * 0.8, r - 0.2 + random.uniform(-0.05, 0.05), r + 0.3, 0.92, random.choice(ICE))
    # the tunnel out: arches of ice, and a hide curtain with the light behind it
    for k in range(3):
        y = -r + 0.15 - k * 0.42
        for i in range(9): a = pi * i / 8; R.box((math.cos(a) * 1.12, y, 1.05 + math.sin(a) * 1.55), (0.42, 0.4, 0.66), ICE[(i + k) % 4], rot=(0, -a, 0))
        for s in (-1, 1): R.box((s * 1.12, y, 0.5), (0.42, 0.4, 1.1), ICE[(k + s) % 4])
    R.box((0, -r - 1.0, 1.2), (2.2, 0.08, 2.6), SKY, glow=PANE); [R.box((-0.8 + k * 0.32, -r - 0.9, 1.3), (0.28, 0.06, 2.5), [TERRA, BUTTER][k % 2]) for k in range(6)]
    R.marker('ExitDoor', (0, -r - 0.35, 0)); R.marker('Spawn', (0, -r + 1.1, 0))
    # the fire in the middle, on stones, with fish soup in the pot
    for k in range(10): a = k * pi / 5; R.ball((math.cos(a) * 0.72, math.sin(a) * 0.72, 0.13), (0.23, 0.2, 0.17), [0x9aa3b5, 0x7f8aa0][k % 2], seg=7, rings=5)
    for k in range(4): R.cyl((0, 0, 0.16), 0.08, 1.1, OAK_D, verts=6, rot=(pi / 2, 0, k * pi / 4))
    for k in range(6): a = k * 1.05; R.cyl((math.cos(a) * 0.2 * (k > 0), math.sin(a) * 0.2 * (k > 0), 0.46), 0.15, 0.62 if k else 0.85, 0xff8a1f if k % 2 else 0xffd36e, glow='glow_fire', r2=0.01, verts=6)
    for k in range(3): a = k * 2.094 + 0.5; R.cyl((math.cos(a) * 0.5, math.sin(a) * 0.5, 1.15), 0.035, 2.4, OAK_D, verts=6, rot=(-math.sin(a) * -0.42, -math.cos(a) * 0.42, 0))
    R.cyl((0, 0, 1.75), 0.012, 0.8, INK, verts=4); R.ball((0, 0, 1.2), (0.42, 0.42, 0.32), INK, seg=12); R.cyl((0, 0, 1.4), 0.38, 0.05, INK, verts=14); R.cyl((0, 0, 1.43), 0.33, 0.02, 0xf2c27a, verts=14); [R.ball((math.cos(k * 2.1) * 0.17, math.sin(k * 2.1) * 0.17, 1.45), (0.09, 0.045, 0.03), [TERRA, 0x9fb7c4, LEAF_L][k]) for k in range(3)]
    # ice benches with furs and cushions round the back
    for i in range(8):
        a = 0.12 + i * (pi - 0.24) / 7; R.box(at(3.95, a, 0.24), (0.95, 1.55, 0.48), ICE[i % 4], rot=(0, 0, a)); R.box(at(3.95, a, 0.51), (0.86, 1.35, 0.09), [0xe9ddc8, 0xcdb394][i % 2], rot=(0, 0, a)); R.box(at(4.3, a, 0.78), (0.2, 0.55, 0.46), [RASP, TEAL, BUTTER, LAV][i % 4], rot=(0, 0.25, a))
    # a hole to fish through, with a stool, a rod and what's been caught
    hx, hy = -3.3, -1.7; [R.box((hx + math.cos(k * pi / 5) * 0.72, hy + math.sin(k * pi / 5) * 0.72, 0.14), (0.26, 0.46, 0.3), ICE[k % 4], rot=(0, 0, k * pi / 5)) for k in range(10)]; R.cyl((hx, hy, 0.03), 0.66, 0.03, 0x2f6f9a, verts=18); R.cyl((hx, hy, 0.05), 0.5, 0.02, 0x4f97c4, verts=18); R.ball((hx + 0.15, hy, 0.09), (0.08, 0.08, 0.08), 0xe8452c)
    R.cyl((hx + 0.55, hy + 0.55, 0.75), 0.02, 1.6, BISCUIT, verts=5, rot=(0.5, -0.45, 0)); stool(R, hx + 1.15, hy + 0.85, 0.42, 0xcdb394); R.cyl((hx + 1.2, hy - 0.4, 0.2), 0.22, 0.4, STEEL, verts=12, r2=0.26); [R.ball((hx + 1.2 + (k - 1) * 0.09, hy - 0.4, 0.46), (0.05, 0.07, 0.17), [0x7fb6d8, 0xf2a65a, 0x9fb7c4][k], rot=(0.2 * (k - 1), 0, 0)) for k in range(3)]
    # ice carvings on blocks: a penguin, a leaping fish, a star
    CLEAR = 0xb9e4fb
    for (a, k) in ((-0.42, 0), (-0.02, 1), (pi + 0.02, 2)):
        x, y, _ = at(4.0, a, 0); R.box((x, y, 0.35), (0.8, 0.8, 0.7), ICE[1], rot=(0, 0, a))
        if k == 0: penguin(R, x, y, 0.7, 0.95, CLEAR, 0xe4f6ff, 0x93cdf0, rz=face(a))
        elif k == 1: R.ball((x, y, 1.35), (0.2, 0.36, 0.55), CLEAR, rot=(0.4, 0, 0)); R.box((x, y + 0.3, 0.86), (0.1, 0.5, 0.3), 0x93cdf0, rot=(0.7, 0, 0)); R.box((x, y - 0.18, 1.55), (0.06, 0.4, 0.28), 0x93cdf0, rot=(-0.4, 0, 0))
        else: [R.box((x, y, 1.35), (0.16, 0.34, 1.1), CLEAR, rot=(q * pi / 3, 0, 0)) for q in range(3)]
    # lanterns in niches, a ring of bunting, sledge, snow globe
    for i in range(7):
        a = 0.3 + i * (pi - 0.6) / 6; x, y, z = at(4.82, a, 1.75); R.box((x, y, z - 0.22), (0.5, 0.5, 0.09), ICE[3], rot=(0, 0, a)); R.cyl((x, y, z), 0.12, 0.3, 0xffd9a0, glow='glow_lamp', verts=8); R.cyl((x, y, z + 0.2), 0.16, 0.12, INK, verts=8, r2=0.03); R.cyl((x, y, z - 0.16), 0.14, 0.04, INK, verts=8)
    for i in range(34): a = 2 * pi * i / 34; dip = 0.14 * math.cos(i * pi / 3.4 * 2); R.cyl(at(3.72, a, 3.62 + dip), 0.16, 0.05, SCARVES[i % 7], verts=3, rot=(pi / 2, pi / 6 + pi, a - pi / 2))
    R.torus((0, 0, 3.72), 3.75, 0.025, WHITE, n=34)
    sx, sy = 3.0, -2.5; p = R.pivot('Sledge', (sx, sy, 0), 0.6); [R.box((s * 0.32, 0, 0.08), (0.07, 1.6, 0.08), RASP, p) for s in (-1, 1)]; [R.cyl((s * 0.32, -0.88, 0.2), 0.035, 0.36, RASP, p, verts=6, rot=(0.6, 0, 0)) for s in (-1, 1)]; [R.box((0, -0.55 + k * 0.28, 0.27), (0.84, 0.22, 0.05), OAK, p) for k in range(5)]; [R.box((s * 0.32, q * 0.45, 0.18), (0.06, 0.06, 0.16), OAK_D, p) for s in (-1, 1) for q in (-1, 1)]; R.box((0, 0.2, 0.42), (0.5, 0.5, 0.26), TEAL, p); R.box((0, 0.2, 0.42), (0.52, 0.09, 0.28), BUTTER, p)
    R.marker('Keeper_walrus', at(2.35, 2.3, 0), face(2.3)); R.marker('Nena_fire', at(3.65, 1.3, 0.55), face(1.3)); R.marker('Nena_snow', (1.5, -2.2, 0), 0.4)
    R.marker('Light_fire', (0, 0, 1.0)); R.marker('Light_a', (-2.6, 1.6, 2.6)); R.marker('Light_b', (2.6, 1.6, 2.6)); R.marker('Light_c', (0, -3.0, 2.6)); return R

def observatory():
    R = Room('Observatory'); r, H = 6.4, 4.4; DEEP, PLUM = 0x3a3f73, 0x5b4f94
    for i in range(16):   # a floor of slices, with a gold compass star let into it
        R.sector(0, r + 0.2, i * pi / 8, (i + 1) * pi / 8, -0.1, 0, 0xc3bde4 if i % 2 else 0xb0a8d8)
    R.torus((0, 0, 0.0), 4.7, 0.03, GOLD, n=40)
    ringwall(R, r, 0, H, 0x8f86c4, 20); ringwall(R, r - 0.04, 0, 1.1, DEEP, 20, 0.1); ringwall(R, r - 0.08, 1.08, 1.16, GOLD, 20, 0.12); ringwall(R, r - 0.16, H - 0.25, H + 0.05, CREAM, 20, 0.3); ringwall(R, r - 0.2, H - 0.33, H - 0.27, GOLD, 20, 0.3)
    round_door(R, r, NAVY, GOLD, NAVY, GOLD)
    # the dome, painted as night, with the shutter open at the back and real sky through it
    dome = r + 0.1
    R.ball((0, 0, H), (dome, dome, dome), 0x2c3164, seg=32, rings=20, inside=True, half=True)
    P = lambda a, e, k=1.0: (math.cos(e) * math.cos(a) * dome * k, math.cos(e) * math.sin(a) * dome * k, H + math.sin(e) * dome * k)
    for k in range(9):   # the opening
        e = 0.28 + k * 0.14; x = P(pi / 2, e, 0.972); R.box(x, (1.75, 0.06, dome * 0.145), SKY, glow=PANE, rot=(e, 0, 0))
        for s in (-1, 1): R.box((s * 0.95, x[1] * 0.985, H + (x[2] - H) * 0.985), (0.16, 0.24, dome * 0.15), GOLD, rot=(e, 0, 0))
        for q in range(3): sx = random.uniform(-0.7, 0.7); y = P(pi / 2, e + random.uniform(-0.05, 0.05), 0.962); R.ball((sx, y[1], y[2]), (0.035,) * 3, 0xfff6d8, glow='glow_star', seg=5, rings=4)
    e = 0.2; x = P(pi / 2, e, 0.965); R.box(x, (2.05, 0.24, 0.16), GOLD, rot=(e, 0, 0)); x = P(pi / 2, 1.48, 0.965); R.box(x, (2.05, 0.24, 0.16), GOLD, rot=(1.48, 0, 0))
    for k in range(12): a = k * pi / 6 + pi / 12; [R.box(P(a, 0.09 + q * 0.17, 0.99), (0.1, 0.12, dome * 0.175), 0x454b8a, rot=(0.09 + q * 0.17, 0, a - pi / 2)) for q in range(7)]   # ribs
    stars = []
    for k in range(120):
        a, e = random.uniform(0, 2 * pi), math.asin(random.uniform(0.06, 0.98))
        if abs(math.cos(a) * math.cos(e)) * dome < 1.3 and math.sin(a) > 0: continue
        s = random.choice([0.03, 0.04, 0.05, 0.075]); R.ball(P(a, e, 0.968), (s,) * 3, [0xfff6d8, 0xcfe6ff, 0xffe0b0][k % 3], glow='glow_paint', seg=5, rings=4)
    # constellations joined in gold: a penguin, a fish, a dipper
    def figure(a0, e0, pts, links, s=0.085):
        Q = [Vector(P(a0 - px * s / math.cos(e0), e0 + py * s, 0.962)) for px, py in pts]
        for q in Q: R.ball(q, (0.09,) * 3, 0xffe9a0, glow='glow_paint', seg=6, rings=4)
        for i, j in links: d = Q[j] - Q[i]; R.cyl((Q[i] + Q[j]) / 2, 0.014, d.length, GOLD, verts=4, rot=d.to_track_quat('Z', 'Y').to_euler())
    figure(0.55, 0.55, [(0, 4), (1.2, 3), (0.7, 2), (1.6, 0), (0.8, -2), (-0.8, -2), (-1.6, 0), (-0.7, 2), (-1.2, 3)], [(i, (i + 1) % 9) for i in range(9)])
    figure(2.6, 0.5, [(-3, 1.4), (-3, -1.4), (-1.4, 0), (0.6, 1.5), (2.8, 0), (0.6, -1.5)], [(0, 2), (1, 2), (2, 3), (3, 4), (4, 5), (5, 2), (0, 1)])
    figure(4.1, 0.75, [(-3, 1), (-1.7, 1.4), (-0.5, 0.8), (0.6, 0.4), (0.8, -1.2), (2.8, -1.1), (2.9, 0.7)], [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 3)])
    # the telescope, on a stepped platform, looking out through the opening
    for k in range(3): R.cyl((0, 1.4, 0.13 + k * 0.26), 2.75 - k * 0.42, 0.26, [DEEP, PLUM, LAV][k], verts=28)
    z = 0.78; R.cyl((0, 1.9, z + 0.5), 0.5, 1.0, NAVY, verts=14, r2=0.36); R.cyl((0, 1.9, z + 1.06), 0.62, 0.14, GOLD, verts=16)
    for s in (-1, 1): R.box((s * 0.56, 1.9, z + 1.7), (0.14, 0.5, 1.4), NAVY); R.cyl((s * 0.66, 1.9, z + 2.1), 0.2, 0.1, GOLD, verts=12, rot=(0, pi / 2, 0))
    tilt = 0.72; d = Vector((0, math.cos(tilt), math.sin(tilt))); c = Vector((0, 1.9, z + 2.1)); q = (pi / 2 - tilt, 0, 0); tube = lambda t, rr, h, col, r2=None: R.cyl(c + d * t, rr, h, col, verts=18, rot=(-(pi / 2 - tilt), 0, 0), r2=r2)
    tube(0.55, 0.42, 3.0, CREAM); tube(2.15, 0.5, 0.35, NAVY); tube(1.2, 0.45, 0.1, GOLD); tube(-0.3, 0.45, 0.1, GOLD); tube(-1.1, 0.3, 0.4, NAVY); tube(-1.5, 0.17, 0.5, GOLD); tube(-1.8, 0.21, 0.12, INK); tube(2.34, 0.42, 0.03, 0x9cd8ff)
    R.cyl(c + d * 0.3 + Vector((0.42, 0, 0.36)), 0.09, 1.3, GOLD, verts=10, rot=(-(pi / 2 - tilt), 0, 0)); R.torus(c + Vector((0.85, 0, 0)), 0.36, 0.05, GOLD, n=16, rot=(0, pi / 2, 0)); [R.box(c + Vector((0.85, 0, 0)), (0.04, 0.7, 0.04), GOLD, rot=(k * pi / 3, 0, 0)) for k in range(3)]
    # the orrery: the sun and her planets, going round
    ox, oy = -3.9, -1.2; R.cyl((ox, oy, 0.45), 0.28, 0.9, NAVY, verts=12, r2=0.18); R.cyl((ox, oy, 0.06), 0.55, 0.12, NAVY, verts=16); R.cyl((ox, oy, 0.92), 0.6, 0.06, GOLD, verts=20); R.cyl((ox, oy, 1.2), 0.04, 0.6, GOLD, verts=8); R.ball((ox, oy, 1.6), (0.24,) * 3, 0xffc94a, glow='glow_lamp', seg=12, rings=9)
    for k, (L, s, col, zz) in enumerate(((0.45, 0.07, TERRA, 1.36), (0.7, 0.1, 0x7fb6d8, 1.26), (1.0, 0.12, RASP, 1.16), (1.32, 0.18, BUTTER, 1.06))):
        p = R.pivot(f'Spin_orrery{k}', (ox, oy, zz), k * 1.9); R.box((L / 2, 0, 0), (L, 0.03, 0.03), GOLD, p); R.cyl((L, 0, (1.6 - zz) / 2), 0.015, 1.6 - zz, GOLD, p, verts=5); R.ball((L, 0, 1.6 - zz), (s,) * 3, col, p)
        if k == 3: R.torus((L, 0, 1.6 - zz), 0.27, 0.035, LAV, p, n=16, rot=(0.4, 0, 0))
        if k == 1: R.ball((L + 0.17, 0, 1.63 - zz), (0.035,) * 3, WHITE, p, seg=6, rings=4)
    # her star chart on the wall, a desk of maps, shelves, a moon lamp
    a = -0.28; x, y, zz = at(r - 0.12, a, 2.45); R.box((x, y, zz), (2.9, 0.1, 2.1), GOLD, rot=(0, 0, face(a))); R.marker('Panel_chart', at(r - 0.19, a, 2.45), face(a))
    p = R.pivot('Desk', at(4.6, 0.42, 0), face(0.42)); R.box((0, 0, 0.82), (2.4, 1.0, 0.09), OAK_D, p); [R.box((s * 1.05, q * 0.4, 0.4), (0.1, 0.1, 0.8), OAK_D, p) for s in (-1, 1) for q in (-1, 1)]
    R.box((-0.35, 0, 0.875), (1.3, 0.8, 0.012), NAVY, p, rot=(0, 0, 0.08)); [R.ball((-0.8 + k * 0.17, -0.25 + (k * 5 % 4) * 0.16, 0.885), (0.022, 0.022, 0.01), 0xffe9a0, p, glow='glow_paint', seg=5, rings=3) for k in range(7)]; [R.cyl((0.75, -0.2 + k * 0.17, 0.92), 0.05, 0.6, CREAM, p, verts=8, rot=(0, pi / 2, 0.1 * k)) for k in range(3)]
    R.cyl((0.95, 0.3, 0.95), 0.12, 0.16, INK, p, verts=10); R.ball((0.95, 0.3, 1.22), (0.21,) * 3, 0xfff1cf, p, glow='glow_lamp', seg=12, rings=9); [R.ball((0.95 + dx, 0.3 - 0.18, 1.22 + dz), (0.045, 0.03, 0.045), 0xe6d6a8, p) for dx, dz in ((-0.06, 0.06), (0.07, -0.02), (-0.01, -0.09))]
    for k in range(5):
        a = 2.72 + k * 0.29; p = R.pivot(f'Case{k}', at(r - 0.05, a, 0), face(a)); R.box((0, -0.05, 1.45), (1.7, 0.06, 2.9), DEEP, p)
        for q in range(5):
            zz = 0.06 + q * 0.62; R.box((0, -0.23, zz), (1.7, 0.4, 0.07), PLUM, p); t = -0.76
            while t < 0.72:
                w = random.uniform(0.06, 0.12); h = random.uniform(0.3, 0.46)
                if random.random() < 0.12: R.ball((t + 0.12, -0.24, zz + 0.16), (0.12,) * 3, random.choice([GOLD, LAV, 0x7fb6d8]), p, seg=8, rings=6); t += 0.28; continue
                R.box((t + w / 2, -0.24, zz + 0.04 + h / 2), (w - 0.008, 0.26, h), random.choice(BOOKS), p); t += w
        for s in (-1, 1): R.box((s * 0.84, -0.23, 1.45), (0.08, 0.42, 2.9), GOLD, p)
        R.box((0, -0.23, 2.94), (1.8, 0.48, 0.1), GOLD, p)
    armchair(R, 3.4, -3.1, -0.75 + pi, LAV, CREAM); plant(R, 2.2, -5.0, 1.2, GOLD); plant(R, -2.2, -5.0, 1.2, GOLD)
    for k in range(4): a = 0.95 + k * 0.42; x = at(r - 0.12, a if k < 2 else a + 0.35, 2.9); R.cyl((x[0], x[1], 2.9), 0.1, 0.3, 0xffe3b0, glow='glow_lamp', verts=10, r2=0.17); R.cyl((x[0], x[1], 2.7), 0.12, 0.08, GOLD, verts=10)
    R.marker('Nena_scope', (0, 0.28, 0.78), pi); R.marker('Nena_chart', at(4.3, -0.28, 0), face(-0.28) + pi)
    R.marker('Light_a', (0, -2.4, 3.4)); R.marker('Light_b', (3.9, 1.0, 2.6)); R.marker('Light_c', (-3.9, -0.6, 2.6)); R.marker('Light_d', (0, 3.0, 4.4)); return R

def lighthouse():
    R = Room('Lighthouse'); r = 5.2; N, RISE = 20, 0.265; steps = 40; top = steps * RISE   # two turns of the stair, 10.6 m up to the lamp
    BRICK, PALE = 0xd98a94, 0xf4eee2
    R.cyl((0, 0, -0.06), r + 0.2, 0.12, 0xb9b3a6, verts=32)
    for j in range(4):
        n = [6, 12, 18, 26][j]; [R.sector(0.06 + j * 1.32, 1.34 + j * 1.32, (i + 0.03) * 2 * pi / n, (i + 0.97) * 2 * pi / n, 0, 0.02, [0xcfc8ba, 0xc2bbab, 0xd8d1c4][(i * 7 + j) % 3], n=2) for i in range(n)]   # flagstones
    for k in range(6): ringwall(R, r, k * top / 6, (k + 1) * top / 6, PALE if k % 2 else BRICK, N); ringwall(R, r - 0.05, k * top / 6 - 0.05, k * top / 6 + 0.07, WHITE, N, 0.08)
    round_door(R, r, SAGE, WHITE, NAVY, BUTTER)
    # the stair, winding up the wall
    a0 = -0.95; da = 2 * pi / N; r0 = 3.05
    for i in range(steps):
        a = a0 + i * da; z = (i + 1) * RISE; R.sector(r0, r + 0.05, a, a + da + 0.03, z - 0.12, z, OAK if i % 2 else OAK_L, n=1); R.sector(r0 - 0.02, r0 + 0.07, a, a + da, z - 0.24, z + 0.01, OAK_D, n=1)
        R.cyl(at(r0 + 0.08, a + da / 2, z + 0.44), 0.03, 0.9, WHITE, verts=6); b = a + da / 2; p0, p1 = Vector(at(r0 + 0.08, b, z + 0.92)), Vector(at(r0 + 0.08, b + da, z + 0.92 + RISE)); d = p1 - p0
        if i < steps - 1: R.cyl((p0 + p1) / 2, 0.045, d.length + 0.03, OAK_D, verts=6, rot=d.to_track_quat('Z', 'Y').to_euler())
    for k, (i, u) in enumerate(((8, 0), (16, 0), (25, 0), (33, 0))):   # little windows on the way up, each with a different view
        a = a0 + (i + 0.5) * da; z = (i + 1) * RISE + 1.95; p = R.pivot(f'Pane{k}', at(r, a, z), face(a)); R.box((0, -0.03, 0), (1.0, 0.08, 1.3), WHITE, p); R.box((0, -0.08, 0.2), (0.8, 0.03, 0.72), SKY, p, glow=PANE); R.box((0, -0.08, -0.38), (0.8, 0.03, 0.44), 0x4f97c4, p, glow='glow_window_sea'); R.box((0, -0.11, 0), (0.05, 0.03, 1.1), WHITE, p)
        if k % 2: R.box((0.15, -0.1, -0.13), (0.24, 0.02, 0.09), RASP, p); R.box((0.15, -0.1, 0.0), (0.02, 0.02, 0.2), OAK_D, p); R.box((0.08, -0.1, 0.02), (0.14, 0.015, 0.14), WHITE, p)
        else: R.ball((-0.2, -0.1, -0.12), (0.16, 0.02, 0.09), LEAF_L, p)
    for k, i in enumerate((4, 13, 21, 29, 37)): a = a0 + i * da; z = i * RISE + 2.5; p = R.pivot(f'Lamp{k}', at(r, a, z), face(a)); R.box((0, -0.06, 0), (0.14, 0.12, 0.4), NAVY, p); R.cyl((0, -0.22, 0.12), 0.09, 0.26, 0xffe3b0, p, glow='glow_lamp', verts=8, r2=0.15)
    # the keeper's room at the bottom: a bunk in the wall, a stove, a desk with the log and a radio, everything ship-shape
    p = R.pivot('Bunk', at(4.05, 2.55, 0), face(2.55)); R.box((0, 0.1, 0.35), (2.5, 1.1, 0.5), NAVY, p); R.box((0, 0.1, 0.66), (2.4, 1.0, 0.16), WHITE, p); R.box((0.35, 0.1, 0.76), (1.75, 1.04, 0.1), RASP, p); [R.box((-0.25 + k * 0.4, 0.1, 0.815), (0.12, 1.05, 0.015), WHITE, p) for k in range(4)]; R.ball((-0.9, 0.1, 0.82), (0.26, 0.4, 0.12), WHITE, p); [R.box((-0.8 + k * 0.8, -0.47, 0.33), (0.7, 0.03, 0.32), 0x3f4678, p) for k in range(3)]
    p = R.pivot('LogDesk', at(4.1, 3.45, 0), face(3.45)); R.box((0, 0, 0.82), (1.9, 0.9, 0.09), OAK, p); [R.box((s * 0.82, q * 0.36, 0.4), (0.1, 0.1, 0.8), OAK_D, p) for s in (-1, 1) for q in (-1, 1)]
    R.box((-0.5, 0.15, 1.05), (0.7, 0.36, 0.36), OAK_D, p); R.cyl((-0.64, -0.04, 1.06), 0.12, 0.02, BUTTER, p, verts=12, rot=(pi / 2, 0, 0)); [R.cyl((-0.36 + k * 0.14, -0.04, 1.0), 0.035, 0.04, GOLD, p, verts=8, rot=(pi / 2, 0, 0)) for k in range(2)]; R.cyl((-0.25, 0.25, 1.5), 0.01, 0.6, STEEL, p, verts=4, rot=(0, 0.3, 0)); R.box((0.35, -0.08, 0.88), (0.6, 0.42, 0.03), WHITE, p, rot=(0, 0, 0.1)); [R.box((0.35, -0.2 + k * 0.07, 0.897), (0.45, 0.012, 0.004), NAVY, p, rot=(0, 0, 0.1)) for k in range(5)]; R.cyl((0.8, 0.2, 0.95), 0.085, 0.16, TEAL, p, verts=10)
    x, y, _ = at(3.1, 3.45, 0); stool(R, x, y, 0.5, NAVY)
    p = R.pivot('Stove', at(4.0, 4.1, 0), face(4.1)); R.cyl((0, 0, 0.55), 0.42, 0.8, INK, p, verts=12); R.cyl((0, 0, 0.98), 0.5, 0.08, INK, p, verts=12); [R.cyl((math.cos(k * 1.57 + 0.8) * 0.3, math.sin(k * 1.57 + 0.8) * 0.3, 0.08), 0.05, 0.16, INK, p, verts=6) for k in range(4)]; R.box((0, -0.41, 0.55), (0.4, 0.06, 0.34), 0xff8a3a, p, glow='glow_fire'); R.cyl((0, 0.18, 1.75), 0.1, 1.5, INK, p, verts=10); R.cyl((0, 0.55, 2.45), 0.1, 0.85, INK, p, verts=10, rot=(pi / 2, 0, 0)); R.ball((0.02, -0.08, 1.14), (0.2, 0.2, 0.16), RASP, p); R.cyl((0.24, -0.08, 1.18), 0.03, 0.2, RASP, p, verts=6, rot=(0, 1.1, 0))
    # nets, a life ring, oars, oil cans, a ship in a bottle, a rope hanging down the middle with the bell on it
    a = 3.0; p = R.pivot('Ring', at(r - 0.12, a, 2.0), face(a)); R.torus((0, 0, 0), 0.46, 0.2, WHITE, p, n=16, rot=(pi / 2, 0, 0)); [R.box((math.cos(q) * 0.46, 0, math.sin(q) * 0.46), (0.24, 0.23, 0.24), 0xe8452c, p, rot=(0, -q, 0)) for q in (0.78, 2.36, 3.93, 5.5)]
    p = R.pivot('Oars', at(r - 0.15, 4.42, 0), face(4.42)); [(R.cyl((s * 0.2, -0.05, 1.3), 0.035, 2.5, OAK_L, p, verts=6, rot=(0, s * 0.12, 0)), R.box((s * 0.35, -0.05, 0.35), (0.22, 0.05, 0.7), TEAL, p, rot=(0, s * 0.12, 0))) for s in (-1, 1)]
    for k, (a, rr) in enumerate(((1.75, 2.2), (2.0, 2.45), (1.85, 1.85))): x, y, _ = at(rr, a, 0); R.cyl((x, y, 0.22), 0.17, 0.44, [RASP, TEAL, BUTTER][k], verts=10); R.cyl((x, y, 0.5), 0.05, 0.14, STEEL, verts=6)
    R.cyl((1.55, 0.4, 0.5), 0.55, 1.0, OAK, verts=14); [R.cyl((1.55, 0.4, z), 0.57, 0.07, STEEL, verts=14) for z in (0.22, 0.78)]; R.cyl((1.55, 0.4, 1.18), 0.15, 0.55, 0xd5eef0, verts=10, rot=(0, pi / 2, 0.5)); R.box((1.55, 0.4, 1.14), (0.2, 0.06, 0.05), OAK_D, rot=(0, 0, 0.5)); R.box((1.55, 0.4, 1.24), (0.02, 0.02, 0.16), OAK_D); R.box((1.55, 0.38, 1.25), (0.13, 0.01, 0.1), WHITE, rot=(0, 0, 0.5))
    [R.torus((-0.9, 1.9, 0.08 + k * 0.11), 0.42 - k * 0.03, 0.12, 0xcdb394 if k % 2 else OAK_L, n=14) for k in range(4)]
    R.cyl((0, 0, (top + 2.2) / 2 - 0.05), 0.03, top - 2.4, 0xcdb394, verts=6); R.cyl((0, 0, 2.05), 0.3, 0.42, GOLD, verts=12, r2=0.14); R.ball((0, 0, 1.83), (0.08,) * 3, INK); plant(R, -1.5, -4.0, 1.0, NAVY)
    # the lamp room floor, open where the stair comes up
    gap = 9; R.cyl((0, 0, top - 0.09), r0 + 0.02, 0.18, OAK_L, verts=N * 2)
    for i in range(N - gap): a = a0 + i * da; R.sector(r0 - 0.05, r + 0.05, a, a + da + 0.01, top - 0.18, top, OAK if i % 2 else OAK_L, n=1)
    for i in range(gap + 1):
        a = a0 - i * da; 
        if i: R.cyl(at(r0 - 0.08, a, top + 0.45), 0.03, 0.9, NAVY, verts=6)
        if i > 0 and i < gap + 1: R.box(at(r0 - 0.08, a + da / 2, top + 0.92), (0.09, 2 * r0 * math.tan(da / 2), 0.07), OAK_D, rot=(0, 0, a + da / 2)) if i > 1 else None
    a = a0 - gap * da; [R.cyl(at(r0 + q * 0.42, a, top + 0.45), 0.03, 0.9, NAVY, verts=6) for q in range(1, 5)]; R.box(at((r0 + r) / 2, a, top + 0.92), (r - r0, 0.09, 0.07), OAK_D, rot=(0, 0, a))
    # glass all round, with the sea far below and the other islands out there
    G0, G1 = top + 0.85, top + 3.7; ringwall(R, r, top - 0.2, G0, NAVY, N); ringwall(R, r - 0.12, G0 - 0.06, G0 + 0.06, GOLD, N, 0.3); ringwall(R, r + 0.02, G0, G0 + 0.95, 0x4f97c4, N, 0.1); 
    b = R.bms.pop(('Room', 0x4f97c4, None)); R.bms[('Room', 0x4f97c4, 'glow_window_sea')] = b
    for i in range(N): a = i * da; R.box(at(r + 0.07, a, (G0 + 0.95 + G1) / 2), (0.1, 2 * r * math.tan(pi / N) + 0.05, G1 - G0 - 0.95), SKY, glow=PANE, rot=(0, 0, a)); R.box(at(r - 0.02, a + da / 2, (G0 + G1) / 2), (0.14, 0.12, G1 - G0), NAVY, rot=(0, 0, a + da / 2))
    for (a, w, h, c) in ((0.3, 0.9, 0.3, 0x6fae8c), (0.62, 0.35, 0.16, 0x8fc4a4), (1.7, 1.2, 0.4, 0xc99ac0), (2.75, 0.7, 0.5, 0x7a9fb8), (3.9, 1.0, 0.26, 0x6fae8c), (5.4, 0.6, 0.36, 0xd9b48a)): x = at(r - 0.02, a, G0 + 0.95); R.ball(x, (0.03, w, h), c, glow='glow_window_isle', rot=(0, 0, a), seg=10, rings=6)
    for k in range(9): x = at(r - 0.02, 0.4 + k * 0.7, G0 + 1.7 + (k * 5 % 4) * 0.3); R.ball(x, (0.03, 0.5 + 0.15 * (k % 3), 0.13), WHITE, glow='glow_window_cloud', rot=(0, 0, 0.4 + k * 0.7), seg=9, rings=5)
    R.cyl((0, 0, G1 + 0.85), r + 0.3, 1.7, BRICK, r2=0.4, verts=N); ringwall(R, r - 0.1, G1 - 0.12, G1 + 0.14, GOLD, N, 0.3); [R.box(at(r / 2, i * pi / 5, G1 + 0.05), (r, 0.12, 0.16), NAVY, rot=(0, 0, i * pi / 5)) for i in range(10)]
    # the great lamp, turning
    R.cyl((0, 0, top + 0.3), 1.0, 0.6, NAVY, verts=20); R.cyl((0, 0, top + 0.64), 1.12, 0.1, GOLD, verts=20)
    p = R.pivot('Spin_lens', (0, 0, top + 1.85)); R.ball((0, 0, 0), (0.34, 0.34, 0.5), 0xfff6cf, p, glow='glow_lamp', seg=12, rings=8)
    for s in (-1, 1):
        for k in range(5): R.torus((s * (0.72 + 0.03 * (4 - k)), 0, 0), 0.16 + k * 0.17, 0.085, [0xffe9a6, 0xcdeffa][k % 2], p, n=18, rot=(0, pi / 2, 0), glow='glow_lens')
        R.cyl((s * 3.0, 0, 0), 0.55, 4.0, 0xffe9a0, p, glow='glass_beam', verts=16, rot=(0, s * pi / 2, 0), r2=1.15)
    [R.box((0, s * 0.72, 0), (0.12, 0.08, 1.9), GOLD, p) for s in (-1, 1)]; [R.cyl((0, 0, q), 0.92, 0.08, GOLD, p, verts=20) for q in (-0.98, 0.98)]
    # a spyglass on a stand by the glass, and a stool for long watches
    a = 0.75; p = R.pivot('Spyglass', at(4.3, a, top), face(a)); [R.cyl((math.cos(k * 2.09) * 0.2, math.sin(k * 2.09) * 0.2, 0.62), 0.025, 1.3, OAK_D, p, verts=6, rot=(math.sin(k * 2.09) * 0.3, -math.cos(k * 2.09) * 0.3, 0)) for k in range(3)]; R.cyl((0, 0.1, 1.4), 0.1, 0.8, GOLD, p, verts=12, rot=(-pi / 2 - 0.1, 0, 0), r2=0.13); R.cyl((0, -0.4, 1.35), 0.07, 0.3, INK, p, verts=10, rot=(-pi / 2 - 0.1, 0, 0))
    x, y, _ = at(4.0, 1.75, 0); R.cyl((x, y, top + 0.25), 0.3, 0.5, NAVY, verts=12); R.cyl((x, y, top + 0.53), 0.34, 0.09, RASP, verts=12)
    R.marker('Nena_gaze', at(3.7, 0.75, top), face(0.75) + pi); R.marker('Nena_beam', (x, y, top + 0.55), face(1.75))
    R.marker('Light_a', (-1.6, -0.6, 2.8)); R.marker('Light_b', (1.8, 1.4, 5.8)); R.marker('Light_c', (-1.8, -1.0, 8.8)); R.marker('Light_top', (0, 0, top + 3.1)); return R
