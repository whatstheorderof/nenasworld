// Going inside: while you're walking about (walk.js), stand at a building's front door and press E (or tap) to go in.
// The rooms are modelled in art/interiors.blend (art/tools/make-interiors.py), loaded the first time you go in, and
// set far away from the island so nothing outside shows. Walk back to the door (or press E there) to go out again.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const AWAY = new THREE.Vector3(3000, 0, 3000);   // where the rooms are, well past everything else
const ROOMS = { home: { model: 'Interior_Home', name: "Nena's house" } };

export function createInteriors({ scene, walk, town, sound }) {
  let gltf = null, loading = null, inside = null, fade = null, busy = false;
  const rooms = {};
  const load = () => loading ||= new Promise((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .load(`${import.meta.env.BASE_URL}models/interiors.glb`, g => { gltf = g; ok(g); }, undefined, no));

  function room(key) {
    if (rooms[key]) return rooms[key];
    const src = gltf.scene.getObjectByName(ROOMS[key].model); if (!src) return null;
    const g = src.clone(true); g.position.copy(AWAY); g.visible = false; scene.add(g);
    const mats = new Map();
    g.traverse(o => { if (!o.isMesh) return; const m = o.material, glow = /^glow_/.test(m.name), k = m.name + m.color.getHex();
      o.material = mats.get(k) || mats.set(k, glow ? new THREE.MeshBasicMaterial({ color: m.color.clone().multiplyScalar(1.15) }) : new THREE.MeshLambertMaterial({ color: m.color, flatShading: true })).get(k); });
    // warm lamps at its light markers, and a soft fill so it's cosy at any hour
    g.traverse(o => { if (/^Light_/.test(o.name)) { const l = new THREE.PointLight(0xffd8a0, 2.2, 8, 1.8); o.add(l); } });
    const fill = new THREE.HemisphereLight(0xfff4e0, 0x8a6a4a, 0.35); g.add(fill);
    g.updateMatrixWorld(true);
    const solid = []; g.traverse(o => { if (o.isMesh) solid.push(o); });
    const find = re => { let f = null; g.traverse(o => { if (!f && re.test(o.name)) f = o; }); return f; };
    return rooms[key] = { g, solid, spawn: find(/^Spawn/), exit: find(/^ExitDoor/), l2: find(/^IntL2$/), l3: find(/^IntL3$/), l2wall: find(/^IntL2Wall/) };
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
    R.g.visible = true; R.g.updateMatrixWorld(true);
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
    inside.R.g.visible = false; inside = null;
    if (walk.on) walk.useWorld(null, out, Math.atan2(out.x - door.x, out.z - door.z));   // back on the doorstep, facing out
    sound.pop?.(); busy = false; if (!instant) veil(false);
  }

  // each frame: offer the door when you're at one, and take you out when you walk back to it
  function update() {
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
  return { update, enter, leave, get inside() { return inside?.key || null; } };
}
