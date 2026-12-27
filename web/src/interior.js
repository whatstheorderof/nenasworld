// Going inside: while you're walking about (walk.js), stand at a building's front door and press E (or tap) to go in.
// The rooms are modelled in art/interiors.blend (art/tools/make-interiors.py), loaded the first time you go in, and
// set far away from the island so nothing outside shows. Walk back to the door (or press E there) to go out again.
import * as THREE from 'three';
import { loadModel } from './models.js';
import { softLight } from './lights.js';
import { drawFilm, FILMS, FILM_SIZE } from './films.js';
import { drawPicture } from './art.js';
import { FLAGS, SKY, SKY_RARE } from '../../shared/data.js';
import { friendModel, whenFriends, moveParts } from './dynamic.js';

const AWAY = new THREE.Vector3(3000, 0, 3000);   // where the rooms are, well past everything else
const ROOMS = { home: { model: 'Interior_Home', name: "Nena's house" }, museum: { model: 'Interior_Museum', name: 'the museum' },
  cookie: { model: 'Interior_Cookie', name: 'the Cookie Shop' }, cinema: { model: 'Interior_Cinema', name: 'the cinema', dim: 0.3, fill: 0.12 },
  // these come one file each (art/tools/make-rooms.py)
  library: { file: 'room-library', model: 'Interior_Library', name: 'the Library' }, studio: { file: 'room-studio', model: 'Interior_Studio', name: 'the Studio' }, shop: { file: 'room-shop', model: 'Interior_Shop', name: 'the Shop' },
  tailor: { file: 'room-tailor', model: 'Interior_Tailor', name: 'the Clothes Shop' }, igloo: { file: 'room-igloo', model: 'Interior_Igloo', name: 'the igloo', bounce: 0xa9cdf2 },
  observatory: { file: 'room-observatory', model: 'Interior_Observatory', name: 'the Observatory', dim: 0.6, fill: 0.22 }, lighthouse: { file: 'room-lighthouse', model: 'Interior_Lighthouse', name: 'the Lighthouse' } };   // dim: how much of the daylight gets in

export function createInteriors({ scene, walk, town, sound, lights, collection = () => null, species = {}, watching = () => null, life = () => null }) {
  const showing = () => { const w = watching(); return FILMS.includes(w) ? w : FILMS[Math.floor(Date.now() / 44000) % FILMS.length]; };   // the film she's watching, or whatever is on
  let inside = null, fade = null, busy = false;
  const rooms = {};
  const files = {}, load = file => files[file] ||= new Promise((ok, no) => loadModel(file, ok, undefined, e => { delete files[file]; no(e); }));   // (a failed download can be tried again at the door)

  function room(key, gltf) {
    if (rooms[key]) return rooms[key];
    const src = gltf.scene.getObjectByName(ROOMS[key].model); if (!src) return null;
    const g = src.clone(true); g.position.copy(AWAY); g.visible = false; scene.add(g);
    const mats = new Map();
    g.traverse(o => { if (!o.isMesh) return; const m = o.material, glow = /^glow_/.test(m.name), glass = /^glass_/.test(m.name), k = m.name + m.color.getHex();
      o.material = mats.get(k) || mats.set(k, /beam/.test(m.name) ? new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }) : glow ? new THREE.MeshBasicMaterial({ color: m.color.clone().multiplyScalar(1.15) })
        : glass ? new THREE.MeshLambertMaterial({ color: m.color, transparent: true, opacity: /water/.test(m.name) ? 0.28 : 0.1, depthWrite: false, side: THREE.DoubleSide })   // tank water and glass you see through
        : new THREE.MeshLambertMaterial({ color: m.color, flatShading: true })).get(k);
      if (glass) o.renderOrder = 2; });
    const marks = [], windows = [...mats].filter(([k]) => k.startsWith('glow_window')).map(([, m]) => ({ m, day: m.color.clone() }));
    const pane = windows[0]?.day; for (const [k, m] of mats) if (k.startsWith('glow_star') && pane) windows.push({ m, day: pane.clone(), night: m.color.clone() });   // stars you can only see through the window after dark
    // warm lamps at its light markers, and a soft fill so it's cosy at any hour
    g.traverse(o => { if (/^Light_/.test(o.name)) { marks.push(o); } });
    for (const o of marks) o.add(softLight(0xffd8a0, 2.2, 8, 1.8));
    g.updateMatrixWorld(true);
    const solid = []; g.traverse(o => { if (o.isMesh && !/beam/.test(o.name)) solid.push(o); });   // (you can walk through a beam of light)
    const find = re => { let f = null; g.traverse(o => { if (!f && re.test(o.name)) f = o; }); return f; };
    // the cinema's screen plays a film; the Cookie Shop has a baker
    let film = null, baker = null; const scr = find(/^Screen/), bk = find(/^Baker|^Keeper_/), kind = /^Keeper_([a-z]+)/.exec(bk?.name || '')?.[1] || 'badger', tall = { badger: 1.3, owl: 1.35, raccoon: 1.4, hare: 1.75, walrus: 1.75 }[kind] || 1.4;
    if (scr) { const c = document.createElement('canvas'); [c.width, c.height] = FILM_SIZE; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })), b = new THREE.Box3().setFromObject(scr); b.getCenter(p.position).sub(g.position); p.position.z += 0.04; g.add(p); scr.visible = false; film = { g: c.getContext('2d'), tex, at: 0, next: 0 }; }
    if (bk) whenFriends(() => { const m = friendModel(kind); if (!m) return; const white = new THREE.MeshLambertMaterial({ color: 0xfffaf0, flatShading: true }), head = m.userData.parts.head || m, box = new THREE.Box3().setFromObject(m), hat = new THREE.Group();
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 6), white), band = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.2, 10), white); top.scale.y = 0.75; top.position.y = 0.24; band.position.y = 0.08; hat.add(top, band);
      const hb = new THREE.Box3().setFromObject(head === m ? m : head); hat.position.set((hb.min.x + hb.max.x) / 2, hb.max.y - 0.1, (hb.min.z + hb.max.z) / 2); if (kind === 'badger') { m.add(hat); m.position.y = 0.5; } m.scale.setScalar(tall / Math.max(0.6, box.max.y - box.min.y)); bk.add(m); baker = rooms[key] ? (rooms[key].baker = m) : m; });
    const exhibits = {}, labels = {}; g.traverse(o => { if (/^Ex_/.test(o.name)) exhibits[o.name.slice(3)] = o; if (/^Label_/.test(o.name)) labels[o.name.slice(6)] = o; });
    for (const o of Object.values(exhibits)) o.userData.base = o.position.clone();
    const panels = {}, spins = []; g.traverse(o => { if (/^Panel_/.test(o.name)) panels[o.name.slice(6)] = o; if (/^Spin_/.test(o.name)) spins.push({ o, from: o.rotation.y, speed: SPIN[o.name.slice(5)] ?? 0.2 }); });
    return rooms[key] = { g, solid, windows, film, panels, spins, baker, exhibits, labels, spawn: find(/^Spawn/), exit: find(/^ExitDoor/), l2: find(/^IntL2$/), l3: find(/^IntL3$/), l2wall: find(/^IntL2Wall/) };
  }

  function veil(on) {   // a quick fade to black and back, so the switch doesn't jolt
    if (!fade) { fade = document.createElement('div'); fade.id = 'doorfade'; document.body.append(fade); }
    fade.classList.toggle('on', on); return new Promise(r => setTimeout(r, on ? 260 : 0));
  }

  async function enter(key) {
    if (busy || inside) return; busy = true;
    const go = veil(true); let gltf; try { gltf = await load(ROOMS[key].file || 'interiors'); } catch (e) { console.warn('[interiors]', e); busy = false; veil(false); return; } await go;
    const R = room(key, gltf); if (!R) { busy = false; veil(false); return; }
    // her side room and upstairs are only there once she's built them
    const D = town.town.userData.doors[key], [e2, e3] = D.extras || [];
    if (R.l2) R.l2.visible = !!e2?.visible; if (R.l2wall) R.l2wall.visible = !e2?.visible; if (R.l3) R.l3.visible = !!e3?.visible;
    if (key === 'museum') fillMuseum(R); fillPanels(R);
    R.g.visible = true; R.g.updateMatrixWorld(true); if (lights) lights.fill.intensity = ROOMS[key].fill ?? 0.35;
    const solid = R.solid.filter(o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; });
    const at = R.spawn.getWorldPosition(new THREE.Vector3());
    walk.useWorld(solid, at, Math.PI + (key === 'cookie' ? 0.32 : 0));   // facing into the room (and in the shop, towards the baker)
    inside = { key, R }; sound.pop?.(); busy = false; veil(false);
  }
  async function leave(instant = false) {
    if (!inside || busy) return; busy = true;
    if (!instant) await veil(true);
    const D = town.town.userData.doors[inside.key]; D.group.updateMatrixWorld(true);
    const out = D.group.localToWorld(D.out.clone()), door = D.group.localToWorld(D.at.clone());
    inside.R.g.visible = false; inside = null; if (lights) lights.fill.intensity = 0;
    if (walk.on) walk.useWorld(null, out, Math.atan2(out.x - door.x, out.z - door.z));   // back on the doorstep, facing out
    sound.pop?.(); busy = false; if (!instant) veil(false);
  }

  // the museum shows what she has given: each exhibit appears once she has donated it, and every spot has a plaque
  const san = k => k.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  function plaqueTex(title, sub, has) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 120; const x = c.getContext('2d');
    x.fillStyle = has ? '#fbf6ea' : '#e9e4da'; x.fillRect(6, 6, 244, 108);
    x.textAlign = 'center'; x.fillStyle = has ? '#2c3157' : '#8a8576';
    let size = 34; x.font = `800 ${size}px Nunito, system-ui, sans-serif`; while (x.measureText(title).width > 230 && size > 16) x.font = `800 ${--size}px Nunito, system-ui, sans-serif`;
    x.fillText(title, 128, 58); x.font = '600 20px Nunito, system-ui, sans-serif'; x.fillStyle = has ? '#8a6a2a' : '#9a9586'; x.fillText(sub, 128, 92);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const CAT_WORD = { fish: 'Fish', bug: 'Bug', sea: 'Sea creature', fossil: 'Fossil', art: 'Painting' };
  function fillMuseum(R) {
    const got = collection() || {}, have = new Set(Object.values(got).flat());
    for (const [key, sp] of Object.entries(species)) {
      const id = san(key), has = have.has(key), ex = R.exhibits[id], lab = R.labels[id];
      if (ex) ex.visible = has;
      if (!lab) continue;
      let plate = lab.userData.plate;
      if (!plate) { plate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.216), new THREE.MeshBasicMaterial()); plate.position.z = 0.006; lab.add(plate); lab.userData.plate = plate; }
      const word = has ? `${key[0].toUpperCase()}${key.slice(1)}` : '?', sub = has ? `${CAT_WORD[sp.cat] || ''}${sp.rare ? ' · rare' : ''}` : 'Not found yet';
      if (plate.userData.k !== word + sub) { plate.material.map?.dispose(); plate.material.map = plaqueTex(word, sub, has); plate.material.needsUpdate = true; plate.userData.k = word + sub; }
    }
  }
  // the pictures, boards and charts that show what's really going on in her life
  const SPIN = { globe: 0.15, clay: 0.3, orrery0: 0.7, orrery1: 0.45, orrery2: 0.3, orrery3: 0.18, lens: 0.45 };
  function panel(o, w, h, px, paint) {   // a canvas on one of the room's marked places
    let p = o.userData.panel;
    if (!p) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.z = 0.012; o.add(m); p = o.userData.panel = { c, tex }; }
    const x = p.c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; paint(p.c, x, p.c.width, p.c.height); p.tex.needsUpdate = true;
  }
  const FONT = (n, b = 800) => `${b} ${n}px Nunito, system-ui, sans-serif`;
  function words(x, text, cx, y, size, max, b) { do x.font = FONT(size, b); while (x.measureText(text).width > max && --size > 9); x.fillText(text, cx, y); }
  function fillPanels(R) {
    const L = life() || {}, P = R.panels, drawn = [...(L.drawings || [])].reverse(), easel = town.town.userData.easel;
    if (P.easel) panel(P.easel, 1.74, 1.16, 480, (c, x, w, h) => { if (drawn[0]) drawPicture(c, drawn[0].title, drawn[0].seed); else if (easel) x.drawImage(easel.canvas, 0, 0, w, h); });
    for (let i = 0; i < 8; i++) if (P[`pic${i}`]) panel(P[`pic${i}`], 1.29, 0.86, 300, (c, x, w, h) => { const d = drawn[i + 1]; if (d) return drawPicture(c, d.title, d.seed);
      x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, w, h); x.setLineDash([9, 8]); x.lineWidth = 3; x.strokeStyle = '#cfc7b6'; x.strokeRect(22, 22, w - 44, h - 44); x.setLineDash([]); x.textAlign = 'center'; x.fillStyle = '#8a8576'; words(x, 'For the next one', w / 2, h / 2 + 7, 22, w - 80, 700); });
    if (P.flag) panel(P.flag, 1.62, 1.08, 300, (c, x, w, h) => { x.fillStyle = `#${(FLAGS[L.flag] ?? FLAGS[0]).toString(16).padStart(6, '0')}`; x.fillRect(0, 0, w, h); x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.36, 0, 7); x.fill();
      const e = (cx, cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(w / 2 + cx, h / 2 + cy, rx, ry, 0, 0, 7); x.fill(); }; e(0, 4, 34, 46, '#2c3157'); e(0, 16, 24, 32, '#fffaf0'); e(-11, -14, 10, 12, '#fffaf0'); e(11, -14, 10, 12, '#fffaf0'); e(-10, -15, 4, 5, '#2c3157'); e(10, -15, 4, 5, '#2c3157'); e(0, -3, 7, 4, '#ffa62b'); });
    if (P.board) panel(P.board, 1.7, 1.3, 400, (c, x, w, h) => { x.fillStyle = '#33403c'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; const hot = L.hot || 'shell';
      x.fillStyle = '#d9e4dc'; words(x, 'Today we pay double for', w / 2, 62, 27, w - 50, 700); x.fillStyle = '#ffe48a'; words(x, hot[0].toUpperCase() + hot.slice(1), w / 2, 130, 58, w - 60); x.strokeStyle = '#8fa39a'; x.lineWidth = 3; x.beginPath(); x.moveTo(50, 164); x.lineTo(w - 50, 164); x.stroke();
      x.fillStyle = '#d9e4dc'; words(x, 'Turnips', w / 2, 208, 27, w - 50, 700); x.fillStyle = '#ffb8c8'; words(x, L.turnipPrice ? `${L.turnipPrice} coins each` : 'Ask inside', w / 2, 264, 42, w - 60); });
    if (P.chart) panel(P.chart, 2.7, 1.9, 720, (c, x, w, h) => {   // every shape she has named, joined up; the rest are only dots so far
      const known = new Set(L.sky || []); x.fillStyle = '#1b2148'; x.fillRect(0, 0, w, h); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      x.fillStyle = '#8f9ad8'; for (let i = 0; i < 150; i++) { x.globalAlpha = 0.25 + rnd() * 0.5; x.fillRect(rnd() * w, rnd() * h, 2, 2); } x.globalAlpha = 1; x.textAlign = 'center';
      x.fillStyle = '#ffe48a'; words(x, "Nena's sky", w / 2, 40, 30, 300);
      SKY.forEach((name, i) => { const cx = w * (0.11 + (i % 5) * 0.195), cy = h * (0.27 + Math.floor(i / 5) * 0.37), has = known.has(name), pts = Array.from({ length: 5 + (i % 3) }, (_, k, n = 5 + (i % 3)) => [cx + Math.cos(k / n * 6.28 + i) * (24 + rnd() * 26), cy + Math.sin(k / n * 6.28 + i) * (18 + rnd() * 22)]);
        if (has) { x.strokeStyle = '#d9b24a'; x.lineWidth = 2; x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(...p) : x.moveTo(...p))); if (i % 2) x.closePath(); x.stroke(); }
        for (const p of pts) { x.fillStyle = has ? '#fff3c4' : '#7380c0'; x.beginPath(); x.arc(...p, has ? 5 : 2.5, 0, 7); x.fill(); }
        x.fillStyle = has ? '#fffaf0' : '#8f9ad8'; words(x, has ? name[0].toUpperCase() + name.slice(1) : '?', cx, cy + 72, 17, w * 0.185, 700); });
      const rare = SKY_RARE.filter(n => known.has(n)).map(n => n.replace(/^an? /, '')); x.fillStyle = '#cfe6ff'; words(x, rare.length ? `Also seen: ${rare.join(', ')}` : `${known.size} found so far`, w / 2, h - 22, 19, w - 60, 700); });
  }
  function swim(R, t) {   // her fish swim up and down their stretch of the tank, turning at each end
    let i = 0;
    for (const [id, o] of Object.entries(R.exhibits)) {
      const key = id.replace(/_/g, ' '), sp = species[key] || Object.entries(species).find(([k]) => san(k) === id)?.[1];
      if (!o.visible || sp?.cat !== 'fish') { i++; continue; }
      const ph = t * 0.45 + i * 1.7, b = o.userData.base;
      o.position.set(b.x + Math.sin(ph * 0.7) * 0.15, b.y + Math.sin(ph * 1.3) * 0.08, b.z + Math.sin(ph) * 0.42);
      const want = Math.cos(ph) > 0 ? Math.PI : 0; o.rotation.y += (want - o.rotation.y) * 0.08; i++;
    }
  }
  let clock = 0;

  // each frame: offer the door when you're at one, and take you out when you walk back to it
  const NIGHT_PANE = new THREE.Color(0x1f2a55);
  function update(dt = 0.016, night = 0) {
    if (inside) for (const w of inside.R.windows) w.m.color.lerpColors(w.day, w.night || NIGHT_PANE, night);   // the sky outside, through the window
    clock += dt; if (inside?.key === 'museum') swim(inside.R, clock);
    if (inside) for (const s of inside.R.spins) s.o.rotation.y = s.from + clock * s.speed;
    if (inside?.R.baker) moveParts(inside.R.baker, clock, 'idle');
    if (inside?.R.film) { const f = inside.R.film; f.at += dt; if (f.at >= f.next) { f.next = f.at + 1 / 14; const a = showing(); drawFilm(f.g, f.at, a); f.tex.needsUpdate = true; } }
    if (!walk.on) { if (inside) leave(true); return null; }
    const me = walk.where; if (!me) return null;
    if (inside) {
      const e = inside.R.exit.getWorldPosition(new THREE.Vector3());
      if (Math.hypot(me.x - e.x, me.z - e.z) < 0.55) leave();
      return { text: 'Press E to go outside', go: () => leave(), near: Math.hypot(me.x - e.x, me.z - e.z) < 1.6 };
    }
    for (const [key, D] of Object.entries(town.town.userData.doors || {})) {
      if (!ROOMS[key]) continue;
      const p = D.group.localToWorld(D.out.clone().lerp(D.at, 0.4));
      if (Math.hypot(me.x - p.x, me.z - p.z) < 1.5) return { text: `Press E to go into ${ROOMS[key].name}`, go: () => enter(key), near: true };
    }
    return null;
  }
  // where she is when she's at home and you're in there too: what she's doing decides the spot and her pose
  const SPOTS = { sleep: ['bed', 'bed'], rest: ['chair', 'sit'], write_letter: ['desk', 'sit'], save_up: ['desk', 'sit'], compose_tune: ['desk', 'sit'], cook: ['kitchen', 'stand'],
    play_record: ['chair', 'sit'], watch_rain: ['window', 'stand'], watch_storm: ['window', 'stand'], change_outfit: ['window', 'stand'], furnish_home: ['window', 'stand'], pay_home: ['window', 'stand'] };
  const OWN = { library: { read: ['read', 'read'] }, studio: { draw: ['easel', 'flap'], design_flag: ['flag', 'flap'] }, igloo: { igloo_soup: ['fire', 'sit'] },
    shop: { sell: ['till', 'stand'], buy: ['till', 'stand'], buy_turnips: ['till', 'stand'], sell_turnips: ['till', 'stand'], craft: ['bench', 'flap'] }, tailor: { buy_clothes: ['hats', 'stand'], try_on: ['mirror', 'flap'] },
    observatory: { observe: ['scope', 'lookup'], tour_observatory: ['chart', 'stand'] }, lighthouse: { gaze_far: ['gaze', 'stand'], watch_beam: ['beam', 'sit'] } };
  function spot(action) {
    if (!inside) return null;
    if (inside.key === 'museum') {   // looking at the fossils, back to the door
      const p = inside.R.g.localToWorld(new THREE.Vector3(1.4, 0, 1.6)); return { pos: p, heading: Math.PI + 0.35, anim: 'stand' }; }
    const own = OWN[inside.key]; if (own && !own[action]) return null;   // some things she does outside the door
    const [where, anim] = own ? own[action] : inside.key === 'cinema' ? ['seat', 'sit'] : inside.key === 'cookie' ? { buy_cookie: ['counter', 'stand'], bake_cookies: ['oven', 'flap'] }[action] || ['table', 'sit'] : SPOTS[action] || ['chair', 'sit'];
    const m = inside.R.g.getObjectByName('Nena_' + where) || inside.R.g.getObjectByName('Nena_chair'); if (!m) return null;
    const q = m.getWorldQuaternion(new THREE.Quaternion()), f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    return { pos: m.getWorldPosition(new THREE.Vector3()), heading: Math.atan2(f.x, f.z), anim };
  }
  return { update, enter, leave, spot, get bounce() { return ROOMS[inside?.key]?.bounce ?? 0xcbbca6; },   // light coming back up off a wooden floor, not off the grass
    get inside() { return inside?.key || null; }, get dim() { return inside ? ROOMS[inside.key].dim ?? 1 : 1; } };
}
