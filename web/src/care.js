// The care screen: a little handheld with Nena on it in pixels. Feed her, play, cuddle, wash, tuck her in, give her
// medicine. What happens is decided in shared/care.js (on her mind server, or in the stand-in in this browser).
import { FOODS, WANTS, faveOn } from '../../shared/care.js';
import { makeCatch, WIN, LONG } from './fishcatch.js';

const PAL = { '#': '#232a4d', o: '#fdfaf2', y: '#ffa62b', s: '#2fc6b3', b: '#ffb3c4', w: '#ffffff', p: '#ff7fa3', k: '#8a5a3a', g: '#9fd27a' };
const BODY = ['.....######.....', '....########....', '...##########...', '...#oo####oo#...', '..##oooooooo##..', '..##oooyyooo##..', '..#boooyyooob#..', '..ssssssssssss..', '.##ssssssssss##.', '###oooooooossss#', '##.oooooooo.ss##', '#..oooooooo.ss.#', '...oooooooo.....', '...#oooooo#.....', '....######......', '...yyy..yyy.....'];
const EYES = { open: [[5, 4], [10, 4]], up: [[5, 3], [10, 3]] };
const DO = [['feed', 'Feed', '🐟'], ['play', 'Play', '🎲'], ['pet', 'Cuddle', '💛'], ['wash', 'Wash', '🫧'], ['tuck', 'Tuck in', '🌙'], ['medicine', 'Medicine', '🥄']];
const FOOD_ICON = { fish: '🐟', cookie: '🍪', berries: '🫐', soup: '🍲', sprout: '🥬' };
const LW = 72, LH = 48, STEER = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1, A: -1, D: 1 };

export function initCare(api) {
  const btn = document.createElement('button'), pop = document.createElement('div');
  btn.id = 'care-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Look after Nena'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false'); btn.hidden = true;
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20C5.5 15.6 3.2 12.2 3.2 8.9A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.8 2.3c0 3.3-2.3 6.7-8.8 11.1z" fill="#ff9ab4" stroke="#1d2545" stroke-width="2" stroke-linejoin="round"/></svg><i class="ph-dot" hidden></i>';
  pop.id = 'carepop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Look after Nena'); pop.hidden = true;
  document.body.append(btn, pop);
  let care = null, needs = null, day = 1, night = false, tray = '', anim = null, line = '', timer = null, t = 0, game = null, cv = null, g = null, sending = false;

  // ---- the handheld's little screen ----
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function penguin(x, y, o = {}) {
    penguinAt(Math.round(x), Math.round(y), o);
  }
  function penguinAt(x, y, o = {}) {
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    BODY.forEach((row, r) => { for (let c = 0; c < 16; c++) { const k = row[c]; if (k !== '.') px(x + c, y + r, 1, 1, o.pale && k === 'o' ? '#e6f2dc' : PAL[k]); } });
    if (o.eyes === 'shut') { px(x + 4, y + 4, 2, 1, PAL['#']); px(x + 10, y + 4, 2, 1, PAL['#']); } else if (o.eyes === 'happy') for (const e of [4, 10]) { px(x + e, y + 4, 1, 1, PAL['#']); px(x + e + 1, y + 3, 1, 1, PAL['#']); px(x + e + 2, y + 4, 1, 1, PAL['#']); }
    else for (const [ex, ey] of EYES.open) px(x + ex + (o.look || 0), y + ey, 1, 2, PAL['#']);
    for (let i = 0; i < (o.mud || 0); i++) px(x + [4, 9, 6, 11, 3, 8][i], y + [10, 12, 13, 9, 3, 2][i], i % 2 ? 1 : 2, 1, PAL.k);
    if (o.left) px(x - 2, y + 7, 3, 2, PAL['#']); if (o.right) px(x + 15, y + 7, 3, 2, PAL['#']);
  }
  const heart = (x, y) => { px(x, y, 2, 1, PAL.p); px(x + 3, y, 2, 1, PAL.p); px(x, y + 1, 5, 1, PAL.p); px(x + 1, y + 2, 3, 1, PAL.p); px(x + 2, y + 3, 1, 1, PAL.p); };
  const fish = (x, y, c = '#4fa3e0') => { px(x + 1, y, 4, 3, c); px(x, y + 1, 6, 1, c); px(x - 1, y, 1, 1, c); px(x - 1, y + 2, 1, 1, c); px(x + 4, y + 1, 1, 1, PAL['#']); };
  function scene() {
    px(0, 0, LW, LH, night ? '#26306a' : '#cfeeff'); if (night) for (let i = 0; i < 12; i++) px((i * 23) % LW, (i * 11) % 24, 1, 1, (t + i) % 9 ? '#fff6c0' : '#8a93c8'); else { px(56, 4, 7, 7, '#ffe48a'); px(((t * 0.2) % 90) - 14, 8, 12, 3, '#ffffff'); }
    px(0, 36, LW, 12, night ? '#3f6a5a' : '#9fd27a'); for (let i = 0; i < 9; i++) px(i * 8 + 3, 35, 1, 1, night ? '#3f6a5a' : '#9fd27a');
  }
  function draw(dt = 0) {
    if (!cv || !care) return; if (game?.fast) { t += dt * 9; game.draw(dt); return; } t++; scene();
    if (game) { game.draw(); return; }
    const st = care.status, mud = care.tidy < 0.18 ? 6 : care.tidy < 0.42 ? 3 : 0;
    if (st === 'away') { const y = 10 + Math.round(Math.sin(t * 0.2) * 2); for (let i = 0; i < 12; i++) px(30 - Math.min(i, 4), y + i, 12 + Math.min(i, 4) * 2 - Math.max(0, i - 7) * 2, 1, i % 4 < 2 ? '#ff9fb8' : '#fdfaf2'); px(33, y + 16, 6, 4, '#a8794a'); px(32, y + 12, 1, 4, PAL['#']); px(39, y + 12, 1, 4, PAL['#']); return; }
    if (st === 'asleep') { px(16, 30, 40, 9, '#8a5a3a'); px(16, 24, 4, 14, '#8a5a3a'); px(20, 27, 9, 5, '#fdfaf2'); const y = 19 + (t % 16 < 8 ? 0 : 1); BODY.slice(0, 7).forEach((row, r) => { for (let c = 0; c < 16; c++) if (row[c] !== '.') px(22 + c, y + r + 1, 1, 1, PAL[row[c]]); }); px(26, y + 5, 2, 1, PAL['#']); px(32, y + 5, 2, 1, PAL['#']);
      px(care.tucked ? 20 : 38, 28, care.tucked ? 35 : 17, 8, '#9cc9b8'); px(care.tucked ? 20 : 38, 28, care.tucked ? 35 : 17, 2, '#fdfaf2'); const z = t % 24; px(42 + (z >> 2), 18 - (z >> 1), 3, 1, '#fff'); px(43 + (z >> 2), 19 - (z >> 1), 1, 1, '#fff'); px(42 + (z >> 2), 20 - (z >> 1), 3, 1, '#fff'); if (anim) { anim.n--; if (anim.kind === 'heart') heart(48, 10); if (anim.n <= 0) anim = null; } return; }
    const a = anim?.kind, k = anim ? anim.n-- : 0; if (anim && anim.n <= 0) anim = null;
    const hop = a === 'star' || a === 'heart' ? Math.abs(Math.sin(t * 0.8)) * 5 : (t % 14 < 7 ? 0 : 1), x = 28 + (a || care.ill ? 0 : Math.round(Math.sin(t * 0.06) * 14));
    penguin(x, 21 - hop, { eyes: care.ill ? 'shut' : a ? 'happy' : t % 30 < 2 ? 'shut' : 'open', mud, pale: care.ill, left: a === 'star', right: a === 'star' });
    if (a === 'food') { const n = Math.ceil(k / 7); for (let i = 0; i < n; i++) fish(48 + i * 0, 24 - i, '#4fa3e0'); if (k % 6 < 3) px(45, 30, 1, 1, PAL.y); }
    if (a === 'heart') { heart(20, 12 + (k % 8)); heart(48, 8 + ((k + 4) % 8)); }
    if (a === 'star') for (let i = 0; i < 6; i++) px(14 + i * 9, 6 + ((k * 2 + i * 5) % 14), 2, 2, '#ffd93b');
    if (a === 'bubble') for (let i = 0; i < 12; i++) { const bx = 24 + (i * 7) % 24, by = 38 - ((t * 1.5 + i * 6) % 30); px(bx, by, 3, 3, '#ffffff'); px(bx + 1, by + 1, 1, 1, '#9fd8ff'); }
    if (care.ill) { px(x + 14, 18, 2, 5, '#ffffff'); px(x + 14, 21, 2, 2, '#e8452c'); if (t % 20 < 10) px(x + 3, 17, 1, 2, '#7fd3f0'); }
    if (mud > 3 && !a) for (let i = 0; i < 2; i++) px(x + 8 + Math.sin(t * 0.7 + i * 3) * 11, 17 + Math.cos(t * 0.9 + i * 2) * 4, 1, 1, PAL['#']);
    if (care.want && !a && t % 12 < 9) { px(x + 14, 6, 13, 11, '#fffaf0'); px(x + 13, 15, 2, 3, '#fffaf0'); const w = care.want.kind, bx = x + 18, by = 9; if (w === 'snack') fish(bx, by + 1); else if (w === 'cuddle') heart(bx, by); else if (w === 'play') { px(bx, by, 5, 5, '#e8452c'); px(bx + 1, by + 1, 1, 1, '#fff'); px(bx + 3, by + 3, 1, 1, '#fff'); } else if (w === 'wash') { px(bx, by, 3, 3, '#9fd8ff'); px(bx + 3, by + 3, 2, 2, '#9fd8ff'); } else { px(bx + 1, by, 3, 5, '#e8452c'); px(bx, by + 1, 5, 3, '#e8452c'); } }
  }

  // ---- games ----
  function gameButtons(l, r) { const box = pop.querySelector('.cg'); box.innerHTML = `<button type="button" data-g="-1">${l}</button><button type="button" data-g="1">${r}</button>`; return [...box.children]; }
  function finish(won, text) { const wait = game; wait.over = true; say(text); setTimeout(() => { if (game !== wait) return; game = null; render(); act('play', won ? 'won' : 'lost'); }, 1500); }
  function flippers() {   // which flipper is the pearl in? best of three
    let hid = Math.random() < 0.5 ? -1 : 1, show = 0, wins = 0, round = 1;
    game = { draw() { if (show && !--show && !game.over) hid = Math.random() < 0.5 ? -1 : 1; penguin(28, 20, { eyes: show ? 'happy' : 'open', left: true, right: true, look: show ? 0 : Math.floor(t / 7) % 4 === 0 ? -hid : Math.floor(t / 7) % 4 === 2 ? 0 : hid }); if (show) { px(hid < 0 ? 23 : 46, 26, 3, 3, '#fff6f0'); px(hid < 0 ? 24 : 47, 26, 1, 1, '#ff9ab4'); } for (let i = 0; i < 3; i++) px(4 + i * 5, 4, 3, 3, i < wins ? '#ffd93b' : i < round - 1 ? '#8a93a6' : '#ffffff'); } };
    render(); say('Which flipper is the pearl in? Watch her eyes.');
    for (const b of gameButtons('◀ This one', 'This one ▶')) b.onclick = () => { if (show || game?.over) return; const ok = +b.dataset.g === hid; if (ok) wins++; show = 14; api.sound?.(ok ? 'blip' : 'pop'); round++;
      const done = wins >= 2 || round - 1 - wins >= 2; if (done) finish(wins >= 2, wins >= 2 ? 'You found it! You win.' : 'She got you. She wins!');
      else say(ok ? 'Yes! Where is it now?' : 'Not that one! Where is it now?'); };
    pop.querySelector('.cg button').focus();
  }
  // ---- fish catch: rules in fishcatch.js, this is how it looks and how you steer ----
  const GLYPH = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', '+': '000010111010000', '-': '000000111000000', x: '000101010101000' };
  const digits = (text, x, y, c, k = 1) => { for (const ch of String(text)) { const G = GLYPH[ch]; for (let i = 0; i < 15; i++) if (G[i] === '1') dot(x + (i % 3) * k, y + Math.floor(i / 3) * k, k, k, c); x += 4 * k; } };
  const wide = (text, k = 1) => String(text).length * 4 * k - k;
  const dot = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };   // like px, but it can sit between the dots, so things move smoothly
  const star = (x, y, c) => { dot(x + 3, y, 1, 2, c); dot(x, y + 2, 7, 1, c); dot(x + 1, y + 3, 5, 1, c); dot(x + 2, y + 4, 3, 1, c); dot(x + 1, y + 5, 2, 1, c); dot(x + 4, y + 5, 2, 1, c); };
  const best = () => { try { return Math.max(0, Math.min(999, Number(localStorage.getItem('nena-fishcatch')) || 0)); } catch { return 0; } };
  function catcher() {
    const old = best(), held = new Set(); let s = makeCatch(), aim = null, at = 0, shake = 0, ended = 0, record = false;
    const SAY = { boot: 'Bonk! A boot.', double: 'Five in a row. Double points!', miss: 'It got away!', gold: 'A golden one!' };
    const things = f => {
      const x = f.x, y = f.y;
      if (f.kind === 'boot') { dot(x - 2, y - 3, 3, 4, PAL.k); dot(x - 2, y + 1, 5, 2, PAL.k); dot(x - 2, y + 3, 5, 1, PAL['#']); return; }
      const c = f.kind === 'gold' ? '#ffc62b' : '#f2792e', flop = f.lost ? -Math.abs(Math.sin(f.lost * 14)) * 4 : 0, flip = Math.sin(f.turn) > 0 ? 1 : -1, Y = y - 1 + flop;
      dot(x - 2, Y, 4, 3, c); dot(x - 3, Y + 1, 6, 1, c); dot(x + (flip > 0 ? -4 : 3), Y, 1, 3, c); dot(x + (flip > 0 ? 1 : -2), Y + 1, 1, 1, PAL['#']);
      if (f.kind === 'gold' && Math.sin(f.turn * 3) > 0) { dot(x - 4, Y - 2, 1, 1, '#fff'); dot(x + 3, Y + 3, 1, 1, '#fff'); }
    };
    const paint = () => {
      const jolt = shake > 0 && !api.calm?.() ? Math.sin(shake * 60) * 1.2 : 0; g.setTransform(3, 0, 0, 3, jolt * 3, 0); scene();
      const x = s.x - 8, bob = s.dir ? Math.abs(Math.sin(at * 16)) * 1.2 : 0, y = 21 - bob;
      for (const f of s.things) if (f.lost) things(f);
      penguinAt(x, y, { eyes: s.stun ? 'shut' : s.double ? 'happy' : 'open', look: s.dir });
      // the bucket, held up over her head, fuller as she goes
      dot(s.x - 8, 17 - bob, 2, 7, PAL['#']); dot(s.x + 6, 17 - bob, 2, 7, PAL['#']); dot(s.x - 7, 14 - bob, 14, 1, '#dfe7f5'); dot(s.x - 6, 15 - bob, 12, 5, s.double ? '#ffc62b' : '#8fb4d8'); dot(s.x - 6, 17 - bob, 12, 1, s.double ? '#fff0b8' : '#dfe7f5');
      for (let i = 0; i < Math.min(4, Math.ceil(s.score / 8)); i++) dot(s.x - 5 + i * 3, 13 - bob, 2, 1, '#f2792e');
      for (const f of s.things) if (!f.lost) things(f);
      if (s.stun) for (let i = 0; i < 3; i++) { const a = at * 7 + i * 2.1; dot(s.x + Math.cos(a) * 9, 11 + Math.sin(a) * 2, 2, 2, '#ffd93b'); }
      for (const p of s.pops) { const t = (p.n > 0 ? '+' : '') + p.n; digits(t, Math.max(1, Math.min(LW - wide(t) - 1, p.x - wide(t) / 2)), p.y - p.t * 7, p.n < 0 ? '#d0392b' : p.n > 1 ? '#c26a00' : '#1d2545'); }
      dot(0, 44, LW, 4, '#1d2545'); dot(1, 45, 70 * Math.min(1, s.left / LONG), 2, s.left < 8 ? '#ff7a5c' : '#2fc6b3');
      if (!s.over) digits(s.score, 3, 3, night ? '#ffffff' : '#1d2545'); if (s.double && !s.over) digits('x2', 61, 3, night ? '#ffd93b' : '#c26a00');
      if (s.ready > 0) { const n = String(Math.ceil(s.ready / 0.6)); dot(27, 1, 18, 11, '#fffaf0'); digits(n, 34.5 - wide(n) / 2 + 0.5, 4, '#1d2545'); }
      if (s.over) { dot(8, 5, 56, 34, '#1d2545'); dot(9, 6, 54, 32, '#fffaf0'); const n = s.stars(); for (let i = 0; i < 3; i++) star(20 + i * 12, 10, i < n && ended > 0.25 + i * 0.3 ? '#ffb400' : '#d8d3c6'); digits(s.score, 36 - wide(s.score, 3) / 2, 20, '#1d2545', 3); }
      g.setTransform(3, 0, 0, 3, 0, 0);
    };
    const finale = () => {
      const n = s.stars(), won = n > 0; record = s.score > old && s.score > 0; if (record) try { localStorage.setItem('nena-fishcatch', s.score); } catch { /* private window */ }
      api.sound?.(won ? 'stamp' : 'pop'); act('play', won ? 'won' : 'lost');
      const box = pop.querySelector('.cg'); box.className = 'cg done'; box.innerHTML = `<p>${s.score} points. ${record ? (old ? `New best! It was ${old}.` : 'Your first score!') : `Your best is ${Math.max(old, best())}.`}${won ? '' : ` ${WIN} wins a star.`}</p><button type="button" data-again>Play again</button><button type="button" data-done>Done</button>`;
      const quit = pop.querySelector('.care-quit'); if (quit) quit.hidden = true;
      box.querySelector('[data-again]').onclick = () => { line = ''; catcher(); }; box.querySelector('[data-done]').onclick = quitGame; setTimeout(() => { if (game === me) box.querySelector('[data-again]')?.focus(); }, 500);   // (a moment's grace, so a last press doesn't start a new game)
    };
    const me = game = { fast: true, key(d, on) { held[on ? 'add' : 'delete'](d); if (on) aim = null; }, letGo() { held.clear(); aim = null; },
      get state() { return s; },
      draw(dt = 0) { at += dt; shake = Math.max(0, shake - dt); if (s.over) { ended += dt; paint(); return; }
        s.step(dt, aim, held.has(1) - held.has(-1));
        for (const e of s.events) { if (e === 'boot') shake = 0.3; api.sound?.(e === 'tick' || e === 'go' ? 'blip' : e === 'boot' || e === 'miss' ? 'pop' : e === 'end' ? '' : 'blip'); if (SAY[e]) say(SAY[e]); else if (e === 'go') say('Catch them in the bucket!'); }
        const pad = pop.querySelector('.cg-pad'); if (pad) { pad.style.setProperty('--at', `${(s.x / LW) * 100}%`); }
        paint(); if (s.over) finale(); } };
    render(); say('Slide to move. Mind the boots!');
    const box = pop.querySelector('.cg'); box.classList.add('slide'); box.innerHTML = '<div class="cg-pad" tabindex="0" role="slider" aria-label="Move Nena left and right" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><span aria-hidden="true"><b>◀ Slide</b><b>here ▶</b></span><i aria-hidden="true"></i></div>';
    const pad = box.firstChild, lcd = pop.querySelector('.care-lcd');
    const follow = (el, e, inset) => { const r = el.getBoundingClientRect(); aim = ((e.clientX - r.left - inset) / (r.width - inset * 2)) * LW; held.clear(); };
    for (const [el, inset] of [[pad, 0], [lcd, 9]]) {   // a finger on the pad or on the picture; a mouse only has to be over them
      el.addEventListener('pointerdown', e => { if (s.over) return; e.preventDefault(); el.setPointerCapture?.(e.pointerId); follow(el, e, inset); pad.focus({ preventScroll: true }); });
      el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || el.hasPointerCapture?.(e.pointerId)) follow(el, e, inset); });
    }
    pad.focus({ preventScroll: true });
  }

  // ---- the panel ----
  const say = text => { line = text; const l = pop.querySelector('.care-line'); if (l) l.textContent = text; };
  const pips = (label, v) => { const n = Math.max(0, Math.min(4, Math.ceil(v * 4 - 0.15))); return `<div role="img" aria-label="${label}: ${n} of 4"><span>${label}</span><b>${[0, 1, 2, 3].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</b></div>`; };
  const statusLine = () => !care ? '' : care.status === 'away' ? 'She is off on a trip.' : care.status === 'asleep' ? (care.tucked ? 'Fast asleep, all tucked in.' : 'Fast asleep. Her blanket has slipped off.') : care.ill ? 'She has the sniffles. She needs medicine.' : care.want ? `She would like ${WANTS[care.want.kind].label}.` : care.tidy < 0.42 ? 'She is getting grubby.' : 'She is doing fine.';
  const mets = () => `${pips('Tummy', needs.fullness)}${pips('Fun', needs.joy)}${pips('Energy', needs.energy)}${pips('Clean', care.tidy)}`;
  const bond = () => { const f = care.next == null ? 1 : (care.bond - care.from) / (care.next - care.from); return `<span>${care.name}${care.streak > 1 ? ` · ${care.streak} days in a row` : ''}</span><div class="care-bond" role="img" aria-label="Bond: ${care.name}${care.next != null ? `, ${Math.round(f * 100)}% of the way to the next` : ''}"><i style="width:${Math.round(f * 100)}%"></i></div>`; };
  const quitGame = () => { game = null; line = ''; tray = 'play'; render(); loop(); pop.querySelector('[data-game]')?.focus(); };
  function render() {
    if (!care) return;
    pop.innerHTML = `<div class="care-top"><h2>Look after Nena</h2><button type="button" class="care-x" aria-label="Close">✕</button></div><div class="care-who">${bond()}</div>
      <div class="care-lcd"><canvas width="${LW * (game?.fast ? 3 : 1)}" height="${LH * (game?.fast ? 3 : 1)}" role="img" aria-label="Nena on a little screen"></canvas></div><p class="care-line" role="status">${line || statusLine()}</p>
      ${game ? '<div class="cg"></div><button type="button" class="care-quit">Stop playing</button>' : `<div class="care-mets">${mets()}</div>
      ${tray === 'feed' ? `<div class="care-tray" role="group" aria-label="What to give her">${Object.entries(FOODS).map(([k, f]) => `<button type="button" data-food="${k}"><span aria-hidden="true">${FOOD_ICON[k]}</span>${f.name}</button>`).join('')}<button type="button" data-back><span aria-hidden="true">↩</span>Back</button></div>`
        : tray === 'play' ? `<div class="care-tray two" role="group" aria-label="What to play"><button type="button" data-game="flippers"><span aria-hidden="true">🦪</span>Which flipper?</button><button type="button" data-game="catcher"${care.level < 1 ? ' disabled' : ''}><span aria-hidden="true">🎣</span>${care.level < 1 ? 'Fish catch (when you are friends)' : `Fish catch${best() ? `<small>Best ${best()}</small>` : ''}`}</button><button type="button" data-back><span aria-hidden="true">↩</span>Back</button></div>`
        : `<div class="care-do">${DO.map(([k, l, ic]) => `<button type="button" data-do="${k}" class="${care.want && WANTS[care.want.kind].do === k ? 'wanted' : ''}"><span aria-hidden="true">${ic}</span>${l}</button>`).join('')}</div>`}`}`;
    cv = pop.querySelector('canvas'); g = cv.getContext('2d'); draw();
    pop.querySelector('.care-x').onclick = () => close(true); const q = pop.querySelector('.care-quit'); if (q) q.onclick = quitGame;
    const back = pop.querySelector('[data-back]'); if (back) back.onclick = () => { tray = ''; render(); pop.querySelector('[data-do]').focus(); };
    for (const b of pop.querySelectorAll('[data-do]')) b.onclick = () => { const k = b.dataset.do; line = ''; if ((k === 'feed' || k === 'play') && care.status === 'here' && !(k === 'play' && care.ill)) { tray = k; if (k === 'feed') line = care.want?.kind === 'snack' ? 'What will you give her?' : 'She fancies something different every day.'; render(); pop.querySelector('.care-tray button').focus(); } else act(k); };
    for (const b of pop.querySelectorAll('[data-food]')) b.onclick = () => act('feed', b.dataset.food);
    for (const b of pop.querySelectorAll('[data-game]')) b.onclick = () => { tray = ''; line = ''; (b.dataset.game === 'catcher' ? catcher : flippers)(); loop(); };
  }
  function refresh() {   // new numbers, without rebuilding the buttons under someone's finger
    if (pop.hidden || game || !care) return; const m = pop.querySelector('.care-mets'); if (m) { const h = mets(); if (m.dataset.h !== h) { m.innerHTML = h; m.dataset.h = h; } } const w = pop.querySelector('.care-who'), b = bond(); if (w && w.dataset.h !== b) { w.innerHTML = b; w.dataset.h = b; }
    if (!line) { const l = pop.querySelector('.care-line'), s = statusLine(); if (l && l.textContent !== s) l.textContent = s; }
    for (const x of pop.querySelectorAll('[data-do]')) x.classList.toggle('wanted', !!care.want && WANTS[care.want.kind].do === x.dataset.do);
  }
  let clearLine = 0;
  function act(what, arg) { if (sending) return; sending = true; setTimeout(() => { sending = false; }, 450); api.send(what, arg); }
  function result(r) {   // what came of it (called by the page once the answer is in)
    if (!r) return; if (r.ok && r.fx) anim = { kind: r.fx, n: 22 };
    say(r.up ? `${r.say} You are now: ${r.up.name}! She has written you a letter.` : r.wanted && r.feel !== 'cross' ? `${r.say} That is just what she wanted.` : r.say); clearTimeout(clearLine); clearLine = setTimeout(() => { line = ''; refresh(); }, 5000);
    if (r.up && !pop.hidden && !game) render();
  }
  // a game runs with the screen (and the island behind slows down for it: see `playing`); otherwise nine pictures a second is plenty
  let last = 0, ticket = 0;
  const loop = () => { clearTimeout(timer); cancelAnimationFrame(ticket); if (pop.hidden) return;
    if (game?.fast) { const n = performance.now(); draw(last ? Math.min(0.05, (n - last) / 1000) : 0); last = n; ticket = requestAnimationFrame(loop); } else { last = 0; draw(); timer = setTimeout(loop, 110); } };
  const open = kind => { if (!care) return; tray = ''; line = ''; game = null; pop.hidden = false; render(); btn.setAttribute('aria-expanded', 'true'); btn.classList.add('on'); api.onOpen?.(); loop(); (pop.querySelector('.wanted') || pop.querySelector('[data-do]'))?.focus();
    if (WANTS[kind]) pop.querySelector(`[data-do="${WANTS[kind].do}"]`)?.click(); };   // straight to what she asked for
  const close = (refocus = false) => { if (pop.hidden) return; game = null; pop.hidden = true; cv = null; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('on'); if (refocus) btn.focus(); };
  btn.onclick = () => (pop.hidden ? open() : close());
  addEventListener('keydown', e => { if (pop.hidden) return; if (e.key === 'Escape') { e.stopPropagation(); if (game) quitGame(); else close(true); return; } const d = STEER[e.key]; if (d && game?.key) { e.preventDefault(); e.stopPropagation(); game.key(d, true); } }, true);
  addEventListener('blur', () => game?.letGo?.());
  addEventListener('keyup', e => { const d = STEER[e.key]; if (d && game?.key) game.key(d, false); }, true);
  addEventListener('pointerdown', e => { if (!pop.hidden && !game && !pop.contains(e.target) && !btn.contains(e.target)) close(); });
  return { open, close, result, get isOpen() { return !pop.hidden; }, get playing() { return !!game?.fast && !game.state.over; }, get game() { return game; }, get fave() { return faveOn(day); },
    update(c, n, d, isNight) { if (c?.want && !WANTS[c.want.kind]) c = { ...c, want: null }; const was = care; care = c; needs = n; day = d; night = isNight; btn.hidden = !c; if (!c) { close(); return; }
      btn.querySelector('.ph-dot').hidden = !c.want && !c.ill; btn.setAttribute('aria-label', c.want ? `Look after Nena: she would like ${WANTS[c.want.kind].label}` : 'Look after Nena');
      if (!pop.hidden && was && was.status !== c.status && !game) { tray = ''; line = ''; render(); } else refresh(); } };
}
