// Going inside: while you're walking about (walk.js), stand at a building's front door and press E (or tap) to go in.
// The rooms are modelled in art/interiors.blend (art/tools/make-interiors.py), loaded the first time you go in, and
// set far away from the island so nothing outside shows. Walk back to the door (or press E there) to go out again.
import * as THREE from 'three';
import { loadModel } from './models.js';
import { softLight } from './lights.js';

const AWAY = new THREE.Vector3(3000, 0, 3000);   // where the rooms are, well past everything else
const ROOMS = { home: { model: 'Interior_Home', name: "Nena's house" }, museum: { model: 'Interior_Museum', name: 'the museum' } };

export function createInteriors({ scene, walk, town, sound, lights, collection = () => null, species = {} }) {
  let gltf = null, loading = null, inside = null, fade = null, busy = false;
  const rooms = {};
  const load = () => loading ||= new Promise((ok, no) => loadModel('interiors', g => { gltf = g; ok(g); }, undefined, e => { loading = null; no(e); }));   // (a failed download can be tried again at the door)

  function room(key) {
    if (rooms[key]) return rooms[key];
    const src = gltf.scene.getObjectByName(ROOMS[key].model); if (!src) return null;
    const g = src.clone(true); g.position.copy(AWAY); g.visible = false; scene.add(g);
    const mats = new Map();
    g.traverse(o => { if (!o.isMesh) return; const m = o.material, glow = /^glow_/.test(m.name), glass = /^glass_/.test(m.name), k = m.name + m.color.getHex();
      o.material = mats.get(k) || mats.set(k, glow ? new THREE.MeshBasicMaterial({ color: m.color.clone().multiplyScalar(1.15) })
        : glass ? new THREE.MeshLambertMaterial({ color: m.color, transparent: true, opacity: /water/.test(m.name) ? 0.28 : 0.1, depthWrite: false, side: THREE.DoubleSide })   // tank water and glass you see through
        : new THREE.MeshLambertMaterial({ color: m.color, flatShading: true })).get(k);
      if (glass) o.renderOrder = 2; });
    const marks = [], windows = [...mats].filter(([k]) => k.startsWith('glow_window')).map(([, m]) => ({ m, day: m.color.clone() }));
    // warm lamps at its light markers, and a soft fill so it's cosy at any hour
    g.traverse(o => { if (/^Light_/.test(o.name)) { marks.push(o); } });
    for (const o of marks) o.add(softLight(0xffd8a0, 2.2, 8, 1.8));
    g.updateMatrixWorld(true);
    const solid = []; g.traverse(o => { if (o.isMesh) solid.push(o); });
    const find = re => { let f = null; g.traverse(o => { if (!f && re.test(o.name)) f = o; }); return f; };
    const exhibits = {}, labels = {}; g.traverse(o => { if (/^Ex_/.test(o.name)) exhibits[o.name.slice(3)] = o; if (/^Label_/.test(o.name)) labels[o.name.slice(6)] = o; });
    for (const o of Object.values(exhibits)) o.userData.base = o.position.clone();
    return rooms[key] = { g, solid, windows, exhibits, labels, spawn: find(/^Spawn/), exit: find(/^ExitDoor/), l2: find(/^IntL2$/), l3: find(/^IntL3$/), l2wall: find(/^IntL2Wall/) };
  }

  function veil(on) {   // a quick fade to black and back, so the switch doesn't jolt
    if (!fade) { fade = document.createElement('div'); fade.id = 'doorfade'; document.body.append(fade); }
    fade.classList.toggle('on', on); return new Promise(r => setTimeout(r, on ? 260 : 0));
  }

  async function enter(key) {
    if (busy || inside) return; busy = true;
    const go = veil(true); try { await load(); } catch (e) { console.warn('[interiors]', e); busy = false; veil(false); return; } await go;
    const R = room(key); if (!R) { busy = false; veil(false); return; }
    // her side room and upstairs are only there once she's built them
    const D = town.town.userData.doors[key], [e2, e3] = D.extras || [];
    if (R.l2) R.l2.visible = !!e2?.visible; if (R.l2wall) R.l2wall.visible = !e2?.visible; if (R.l3) R.l3.visible = !!e3?.visible;
    if (key === 'museum') fillMuseum(R);
    R.g.visible = true; R.g.updateMatrixWorld(true); if (lights) lights.fill.intensity = 0.35;
    const solid = R.solid.filter(o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; });
    const at = R.spawn.getWorldPosition(new THREE.Vector3());
    walk.useWorld(solid, at, Math.PI);   // facing into the room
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
    if (inside) for (const w of inside.R.windows) w.m.color.lerpColors(w.day, NIGHT_PANE, night);   // the sky outside, through the window
    clock += dt; if (inside?.key === 'museum') swim(inside.R, clock);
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
  const SPOTS = { sleep: ['bed', 'bed'], rest: ['chair', 'sit'], write_letter: ['desk', 'sit'], compose_tune: ['desk', 'sit'], cook: ['kitchen', 'stand'],
    play_record: ['chair', 'sit'], watch_rain: ['window', 'stand'], watch_storm: ['window', 'stand'], change_outfit: ['window', 'stand'], furnish_home: ['window', 'stand'], pay_home: ['window', 'stand'] };
  function spot(action) {
    if (!inside) return null;
    if (inside.key === 'museum') {   // looking at the fossils, back to the door
      const p = inside.R.g.localToWorld(new THREE.Vector3(1.4, 0, 1.6)); return { pos: p, heading: Math.PI + 0.35, anim: 'stand' }; }
    if (inside.key !== 'home') return null;
    const [where, anim] = SPOTS[action] || ['chair', 'sit'];
    const m = inside.R.g.getObjectByName('Nena_' + where) || inside.R.g.getObjectByName('Nena_chair'); if (!m) return null;
    const q = m.getWorldQuaternion(new THREE.Quaternion()), f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    return { pos: m.getWorldPosition(new THREE.Vector3()), heading: Math.atan2(f.x, f.z), anim };
  }
  return { update, enter, leave, spot, get inside() { return inside?.key || null; } };
}
