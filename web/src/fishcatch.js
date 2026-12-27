// Fish catch: the rules, on their own so they can be tested without a screen. Fish fall, Nena runs underneath with a bucket.
// Forty seconds. A fish is one point, a golden one three, five in a row and everything counts double. A boot bonks her:
// two points gone and she sees stars for a moment. Sizes are in the little screen's own dots (72 by 48).
export const WIN = 25, STARS = [WIN, 50, 80], LONG = 40;
const W = 72, HALF = 8, RIM = 14, FLOOR = 34;   // HALF: half of Nena; RIM: how high the bucket's rim is

export function makeCatch(rnd = Math.random) {
  const s = { x: W / 2, dir: 0, score: 0, run: 0, bestRun: 0, left: LONG, ready: 1.8, stun: 0, over: false, things: [], pops: [], events: [], double: false };
  let next = 0.2, lastX = W / 2, lastBoot = 9;
  const speed = () => 22 + (1 - s.left / LONG) * 24;                 // dots a second, faster towards the end
  const gap = () => 0.95 - (1 - s.left / LONG) * 0.4;
  const inside = x => Math.max(HALF + 1, Math.min(W - HALF - 1, x));
  function drop() {
    const v = speed(), g = gap(), reach = Math.min(34, 52 * g), from = lastX;
    let to = inside(from + (rnd() * 2 - 1) * reach); if (Math.abs(to - from) < 11) to = inside(from + (from > W / 2 ? -14 : 14));
    s.things.push({ kind: rnd() < 0.09 ? 'gold' : 'fish', x: to, y: -6, v, turn: rnd() * 6 }); lastX = to; lastBoot++;
    // a boot now and then, never where she has to be for the fish either side of it
    if (s.left < LONG - 5 && lastBoot >= 2 && rnd() < 0.42) {
      const lo = Math.min(from, to) - 15, hi = Math.max(from, to) + 15, room = []; if (lo > 5) room.push([4, lo]); if (hi < W - 5) room.push([hi, W - 4]);
      if (room.length) { const [a, b] = room[Math.floor(rnd() * room.length)]; s.things.push({ kind: 'boot', x: a + rnd() * (b - a), y: -6 - v * g * 0.5, v, turn: 0 }); lastBoot = 0; }
    }
  }
  // aim: where the finger or pointer is (or null); dir: -1, 0 or 1 from the keys
  s.step = (dt, aim, dir) => {
    s.events.length = 0; if (s.over) return s;
    for (const p of s.pops) p.t += dt; s.pops = s.pops.filter(p => p.t < 0.8);
    s.stun = Math.max(0, s.stun - dt); const was = s.x, slow = s.stun ? 0.35 : 1;
    if (dir) s.x += dir * 68 * slow * dt; else if (aim != null) { const d = aim - s.x, m = 125 * slow * dt; s.x += Math.max(-m, Math.min(m, d)); }
    s.x = inside(s.x); s.dir = Math.abs(s.x - was) < 0.02 ? 0 : Math.sign(s.x - was);
    if (s.ready > 0) { const a = Math.ceil(s.ready / 0.6); s.ready -= dt; if (s.ready <= 0) s.events.push('go'); else if (Math.ceil(s.ready / 0.6) !== a) s.events.push('tick'); return s; }
    s.left -= dt; if ((next -= dt) <= 0 && s.left > 1.4) { drop(); next = gap(); }
    for (const f of s.things) {
      if (f.lost) { f.lost += dt; continue; }
      const y = f.y; f.y += f.v * dt; f.turn += dt * 5;
      if (y < RIM + 3 && f.y >= RIM - 1 && Math.abs(f.x - s.x) < (f.kind === 'boot' ? 6 : 8.5)) {   // kind to you both ways: a wide bucket for fish, a narrow head for boots
        f.gone = true;
        if (f.kind === 'boot') { s.score = Math.max(0, s.score - 2); s.run = 0; s.stun = 0.7; s.pops.push({ x: s.x, y: 8, t: 0, n: -2 }); s.events.push('boot'); }
        else { s.run++; s.bestRun = Math.max(s.bestRun, s.run); const n = (f.kind === 'gold' ? 3 : 1) * (s.run >= 5 ? 2 : 1); s.score += n; s.pops.push({ x: s.x, y: 8, t: 0, n }); s.events.push(f.kind === 'gold' ? 'gold' : s.run === 5 ? 'double' : 'fish'); }
      } else if (f.y >= FLOOR) { f.y = FLOOR; f.lost = 0.001; if (f.kind !== 'boot' && s.run) { if (s.run >= 5) s.events.push('miss'); s.run = 0; } }
    }
    s.things = s.things.filter(f => !f.gone && !(f.lost > 0.7)); s.double = s.run >= 5;
    if (s.left <= 0) { s.left = 0; s.over = true; s.events.push('end'); }
    return s;
  };
  s.stars = () => STARS.filter(n => s.score >= n).length;
  return s;
}
