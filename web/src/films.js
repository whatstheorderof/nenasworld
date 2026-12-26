// What's showing at the cinema: five short silent films, drawn live. Each one opens on its title.
const W = 320, H = 180, TAU = Math.PI * 2;
export const FILMS = ['The Long Slide', 'A Fish Called Sunday', 'Night Train to the Ice', 'Two Lamps', 'The Lighthouse Keeper Sleeps'];
const sky = (g, a, b) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, W, H); };
const dot = (g, x, y, r, c, ry = r, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0, r), Math.max(0, ry), rot, 0, TAU); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath(); g.fill(); };
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const stars = (g, t, n = 40) => { for (let i = 0; i < n; i++) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); rect(g, '#fff6c0', (i * 73) % W, (i * 41) % 100, 2, 2); } g.globalAlpha = 1; };
const seal = (g, x, y, r, k) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); dot(g, 0, 0, 18, '#8a93a6', 9); poly(g, '#7a8398', -16, 0, -28, -8, -26, 6); dot(g, 14, -6, 8, '#8a93a6'); dot(g, 17, -8, 1.6, '#1d2545'); dot(g, 22, -5, 2, '#1d2545'); g.restore(); };

const PLAY = [
  (g, t) => {   // a seal finds the longest slide in the world
    sky(g, '#9fd8ff', '#f4fbff'); const u = (t % 9) / 9, x = 20 + u * 290; dot(g, 260, 34, 14, '#fff3c4');
    for (let i = 0; i < 4; i++) dot(g, ((i * 97 - t * 30) % 420 + 420) % 420 - 40, 30 + i * 14, 24, '#ffffff', 8);
    const f = q => 60 + q * 0.32 + Math.sin(q * 0.045 + t * 0.6) * 9; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, H); for (let q = 0; q <= W; q += 8) g.lineTo(q, f(q)); g.lineTo(W, H); g.fill();
    g.strokeStyle = '#bfe3f7'; g.lineWidth = 5; g.beginPath(); for (let q = 0; q <= W; q += 8) g[q ? 'lineTo' : 'moveTo'](q, f(q) + 6); g.stroke();
    seal(g, x, f(x) - 8, Math.atan2(f(x + 6) - f(x - 6), 12), 1); for (let i = 1; i < 6; i++) dot(g, x - 16 - i * 7, f(x - i * 7) - 3 - (i % 3) * 3, 3 - i * 0.4, '#dff3ff'); },
  (g, t) => {   // a small orange fish with a very large hat
    sky(g, '#2f7f9a', '#12304a'); for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? '#3f9a6a' : '#2f7a5a'; g.lineWidth = 6; g.beginPath(); g.moveTo(i * 40, H); g.quadraticCurveTo(i * 40 + Math.sin(t + i) * 14, 140, i * 40 + Math.sin(t * 1.2 + i) * 20, 110 + (i % 3) * 14); g.stroke(); }
    const x = 160 + Math.sin(t * 0.5) * 100, y = 88 + Math.sin(t * 1.3) * 12, d = Math.cos(t * 0.5) > 0 ? 1 : -1; g.save(); g.translate(x, y); g.scale(d, 1);
    poly(g, '#e8652c', -20, 0, -36, -12 + Math.sin(t * 9) * 4, -36, 12 + Math.sin(t * 9) * 4); dot(g, 0, 0, 24, '#f2792e', 15); dot(g, 4, 5, 16, '#ffb86a', 8); dot(g, 13, -4, 4, '#fff'); dot(g, 14, -4, 2, '#1d2545'); rect(g, '#2c3157', -10, -19, 26, 4); rect(g, '#2c3157', -4, -36, 14, 18); rect(g, '#c45a7a', -4, -24, 14, 4); g.restore();
    for (let i = 0; i < 10; i++) dot(g, x + d * 26 + Math.sin(t * 2 + i) * 6, y - ((t * 24 + i * 19) % 110), 2 + i % 3, 'rgba(255,255,255,.5)'); },
  (g, t) => {   // a train crosses the frozen sea with every window lit
    sky(g, '#141b3f', '#3a4a8a'); stars(g, t); dot(g, 256, 38, 16, '#fff3c4'); dot(g, 264, 34, 14, '#1f2a58');
    for (let i = 0; i < 7; i++) { const x = ((i * 70 - t * 14) % 490 + 490) % 490 - 80; poly(g, '#2a3670', x, 130, x + 40, 74 + (i % 3) * 12, x + 80, 130); poly(g, '#dff3ff', x + 28, 91 + (i % 3) * 8, x + 40, 74 + (i % 3) * 12, x + 52, 91 + (i % 3) * 8); }
    rect(g, '#cfe6f7', 0, 130, W, 50); rect(g, '#8fb4d8', 0, 138, W, 3); const sh = Math.sin(t * 14) * 0.7;
    for (let c = 0; c < 4; c++) { const x = 24 + c * 58; rect(g, c === 3 ? '#c45a7a' : '#4a3a78', x, 104 + sh, 54, 28); for (let w = 0; w < 3; w++) rect(g, '#ffe48a', x + 7 + w * 15, 110 + sh, 10, 9); for (const w of [12, 42]) { dot(g, x + w, 134, 6, '#1d2545'); g.strokeStyle = '#cfd2d6'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + w, 134); g.lineTo(x + w + Math.cos(t * 8) * 5, 134 + Math.sin(t * 8) * 5); g.stroke(); } }
    rect(g, '#2c3157', 234, 88 + sh, 9, 18); poly(g, 'rgba(255,240,180,.35)', 252, 112, 320, 92, 320, 140, 252, 122); for (let i = 0; i < 8; i++) { const k = (t * 0.6 + i / 8) % 1; dot(g, 236 - k * 150, 82 - k * 34, 5 + k * 14, `rgba(230,236,250,${0.6 * (1 - k)})`); }
    for (let i = 0; i < 40; i++) rect(g, '#fff', ((i * 61 - t * 60) % W + W) % W, (i * 37 + t * 22) % H, 2, 2); },
  (g, t) => {   // two street lamps fall in love across a road
    sky(g, '#3a2f6a', '#c47a9a'); stars(g, t, 24); rect(g, '#2a2548', 0, 146, W, 34); for (let i = 0; i < 9; i++) rect(g, '#f3dc9b', ((i * 44 - 10) % W), 162, 20, 3);
    const u = Math.min(1, Math.max(0, (t % 20 - 3) / 9)), lean = u * 0.34, on = 0.7 + 0.3 * Math.sin(t * 3);
    for (const s of [-1, 1]) { g.save(); g.translate(160 + s * 74, 148); g.rotate(-s * lean); rect(g, '#1d2545', -3, -84, 6, 84); rect(g, '#1d2545', -9, -4, 18, 6); dot(g, 0, -92, 34, `rgba(255,220,140,${0.18 * on})`); dot(g, 0, -92, 12, '#ffe9b0'); dot(g, -4, -94, 1.6, '#1d2545'); dot(g, 4, -94, 1.6, '#1d2545'); g.strokeStyle = '#1d2545'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -91, 4, 0.3, 2.8); g.stroke(); poly(g, '#1d2545', -12, -102, 12, -102, 0, -112); g.restore(); }
    if (u > 0.9) for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1, x = 160 + Math.sin(k * 7 + i) * 12, y = 66 - k * 56; g.globalAlpha = 1 - k; dot(g, x - 3, y, 4, '#ff7fa3'); dot(g, x + 3, y, 4, '#ff7fa3'); poly(g, '#ff7fa3', x - 7, y + 1.5, x + 7, y + 1.5, x, y + 9); g.globalAlpha = 1; } },
  (g, t) => {   // the keeper nods off, so the moon does his job
    sky(g, '#10183a', '#2c4a7a'); stars(g, t); const work = (Math.sin(t * 0.35) + 1) / 2, my = 50 - work * 14; dot(g, 236, my, 20, '#fff3c4'); dot(g, 230, my - 2, 2, '#1d2545'); dot(g, 242, my - 2, 2, '#1d2545'); g.strokeStyle = '#1d2545'; g.lineWidth = 2; g.beginPath(); g.arc(236, my + 3, 5, 0.2, 2.9); g.stroke();
    const a = Math.PI * 0.75 + Math.sin(t * 0.7) * 0.5; poly(g, 'rgba(255,243,196,.22)', 236, my, 236 + Math.cos(a - 0.12) * 330, my + Math.sin(a - 0.12) * 330, 236 + Math.cos(a + 0.12) * 330, my + Math.sin(a + 0.12) * 330);
    for (let r = 0; r < 4; r++) { g.fillStyle = ['#2f6fb0', '#2a62a0', '#245590', '#1e4880'][r]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, 134 + r * 11 + Math.sin(x * 0.05 + t * (1 + r * 0.3) + r) * 4); g.lineTo(W, H); g.fill(); }
    poly(g, '#8a8f9a', 30, 150, 50, 128, 104, 128, 124, 150); poly(g, '#f4eee2', 62, 130, 68, 58, 86, 58, 92, 130); poly(g, '#d9a3b4', 65, 96, 67, 76, 87, 76, 89, 96); rect(g, '#2c3157', 64, 44, 26, 14); poly(g, '#c45a7a', 60, 44, 94, 44, 77, 28); rect(g, '#5a6a9a', 68, 47, 18, 9);
    g.fillStyle = '#fffaf0'; g.font = '800 12px Nunito, sans-serif'; for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; g.globalAlpha = 1 - k; g.fillText('z', 92 + k * 26, 44 - k * 26); } g.globalAlpha = 1; },
];
export function drawFilm(g, t, title) {
  const i = Math.max(0, FILMS.indexOf(title)), c = t % 44; g.save(); g.clearRect(0, 0, W, H);
  if (c < 4.5) {
    rect(g, '#1d2140', 0, 0, W, H); g.strokeStyle = '#d9b24a'; g.lineWidth = 3; g.strokeRect(14, 14, W - 28, H - 28); g.lineWidth = 1; g.strokeRect(20, 20, W - 40, H - 40);
    g.globalAlpha = Math.min(1, c, 4.5 - c) || 0; g.fillStyle = '#f4eee2'; g.textAlign = 'center'; const words = FILMS[i].split(' '), lines = FILMS[i].length > 20 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [FILMS[i]];
    g.font = '900 24px Nunito, sans-serif'; lines.forEach((l, k) => g.fillText(l, W / 2, H / 2 + 6 + (k - (lines.length - 1) / 2) * 30)); g.globalAlpha = 1;
  } else { PLAY[i](g, c - 4.5); const f = Math.min(1, (c - 4.5) * 1.2, (44 - c) * 1.2); if (f < 1) rect(g, `rgba(10,12,30,${1 - f})`, 0, 0, W, H); }
  if (Math.random() < 0.15) rect(g, 'rgba(255,255,255,.12)', Math.random() * W, 0, 1, H);   // an old print
  g.restore();
}
export const FILM_SIZE = [W, H];
