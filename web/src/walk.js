// Walking about her island yourself, at a penguin's eye height, with footsteps.
// Desktop: WASD or arrows to walk, Shift to hurry, click to look with the mouse (Esc lets go of the mouse; Esc again stops).
// Phone: a stick in the bottom-left corner to walk, drag anywhere else to look.
// You can't walk through walls, trees or Nena, up anything too steep, into the lagoon, or off the edge.
import * as THREE from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import { seeAll } from './batch.js';
import { buildRobot } from './nena.js';

const EYE = 1.9;           // eye to eye with her: her eyes are 1.9 m up when she's standing
const GRAVITY = 14, JUMP = 4.6, CLIMB = 1.7;
const WALK = 4.2, RUN = 7.5;   // metres a second, on foot
const ROLL = 8.5, ZOOM = 13;  // on your robot
const SEAT = 0.22;            // how much taller you are standing on it
const STRIDE = 0.62;       // a footstep every this many metres
const RADIUS = 0.4;       // how close you can get to things

export function createWalk({ camera, controls, scene, renderer, keys, town, sound, nena, onChange }) {
  let riding = false, robot = null, tilt = 0, ready = false, vy = 0, air = false, climbing = null, soft = [], softTick = 0, hint = '', near0 = 0.1, on = false, yaw = 0, pitch = 0, bob = 0, stepAt = 0, foot = 0, solid = [], lockLook = false;
  const pos = new THREE.Vector3(), ray = seeAll(new THREE.Raycaster()), DOWN = new THREE.Vector3(0, -1, 0), stick = { x: 0, y: 0, id: null, look: null };
  const canvas = renderer.domElement;

  // ---- what you can stand on and bump into: her island's solid things (not water, glass, glows or grass) ----
  let gathered = false, homeSolid = [];
  // the big merged pieces (the ground, rows of trees) have many thousands of triangles each. Testing them all, several times a
  // frame, used up the whole frame. Each gets an index of what is where, a few milliseconds' worth per frame until all are done.
  const queue = [], indexed = new WeakSet();
  function toIndex(list) { for (const o of list) { const g = o.geometry; if ((g.index || g.attributes.position).count < 600) continue; if (g.boundsTree) o.raycast = acceleratedRaycast; else queue.push(o); }
    queue.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count); }   // smallest last, so they pop first
  function indexSome(ms) { const t0 = performance.now(); while (queue.length && performance.now() - t0 < ms) { const o = queue.pop(), g = o.geometry;
    if (!indexed.has(g)) { indexed.add(g); try { g.boundsTree = new MeshBVH(g, { indirect: true }); } catch { continue; } }   // indirect: leaves the drawn shape alone
    if (g.boundsTree) o.raycast = acceleratedRaycast; } }
  ray.firstHitOnly = true;
  function gather() {
    if (gathered) return; gathered = true;   // the home island doesn't change, so this is done once
    solid = []; soft = []; homeSolid = solid; scene.updateMatrixWorld(true);
    const near = new THREE.Vector3();
    scene.traverse(o => {
      if ((o.isSprite || (o.isMesh && o.material?.transparent)) && !(nena.root && isInside(o, nena.root))) { soft.push(o); return; }   // see-through things: hidden when right in your face
      if (!o.isMesh || o.isInstancedMesh || !o.visible || o.material?.transparent || o.isSkinnedMesh) return;
      if (nena.root && isInside(o, nena.root)) return;
      for (let a = o; a; a = a.parent) if (a.userData.noWalk) return;   // things that move about (the balloon) aren't ground
      o.geometry.computeBoundingSphere?.(); const bs = o.geometry.boundingSphere; if (!bs) return;
      near.copy(bs.center).applyMatrix4(o.matrixWorld);
      if (near.length() < 140 && bs.radius * o.matrixWorld.getMaxScaleOnAxis() < 400) solid.push(o);
    });
    toIndex(solid);
  }
  const isInside = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
  // the ground under a point: the highest solid surface below about head height
  function ground(x, z, from) {
    ray.set(new THREE.Vector3(x, from + 1.6, z), DOWN); ray.far = 40;
    const h = ray.intersectObjects(solid, false)[0]; return h ? { y: h.point.y, hit: h } : null;
  }
  // anything in the way, at knee and chest height, in the direction you're going
  function blocked(from, dir, dist) {
    // steep stairs: the step after next is at knee height, which isn't a wall. If the ground really does climb in front of you, look from up there instead
    const near = ground(from.x + dir.x * 0.2, from.z + dir.z * 0.2, from.y), far = near && near.y - from.y > 0.08 ? ground(from.x + dir.x * (dist + RADIUS), from.z + dir.z * (dist + RADIUS), from.y) : null, rise = far && near.y - from.y < 0.45 && far.y >= near.y - 0.01 && far.y - from.y < 0.85 ? far.y - from.y : 0;
    for (const hgt of [0.45, 1.05]) {
      ray.set(new THREE.Vector3(from.x, from.y + rise + hgt, from.z), dir); ray.far = dist + RADIUS;
      if (ray.intersectObjects(solid, false).length) return true;
    }
    const n = nena.root.position; if (Math.hypot(from.x + dir.x * dist - n.x, from.z + dir.z * dist - n.z) < 0.7) return true;   // don't walk into Nena
    return false;
  }
  function surface(hit) {
    if ((town.town.userData.snowCover ?? 0) > 0.5 || /snow/i.test(hit?.object.material?.name || '')) return 'snow';
    const n = (hit?.object.material?.name || '') + ' ' + (hit?.object.name || '');
    if (/wood|plank|deck|bridge|board|pier|dock/i.test(n)) return 'wood';
    if (/path|stone|cobble|rock|pave|brick|step|stair|plaza|square|tile/i.test(n)) return 'stone';
    if (/sand|beach/i.test(n)) return 'sand';
    return 'grass';
  }

  function start() {
    if (on) return;
    on = true; ready = false; vy = 0; air = false; climbing = null;
    controls.enabled = false; document.body.classList.add('walking'); onChange?.(true); help(true); pad(true);
    setTimeout(begin, 0);   // the heavy look-around happens after the click has been answered, so the page stays snappy
  }
  function begin() {
    if (!on) return; gather(); ladders = town.town.userData.ladders?.() || [];
    // begin a few steps from her, facing her: in front of her if there's room, otherwise wherever there is
    const n = nena.root.position, h = nena.root.rotation.y; let x = n.x, z = n.z, g = null;
    for (const a of [0, 0.6, -0.6, 1.3, -1.3, Math.PI]) { const tx = n.x + Math.sin(h + a) * 3, tz = n.z + Math.cos(h + a) * 3, tg = ground(tx, tz, n.y + 2);
      if (tg && Math.abs(tg.y - n.y) < 0.6) { x = tx; z = tz; g = tg; break; } }
    pos.set(x, g ? g.y : n.y, z); yaw = Math.atan2(n.x - x, n.z - z); pitch = 0;
    near0 = camera.near; camera.near = 0.25; camera.updateProjectionMatrix();   // close up to things without seeing through them
    ready = true;
  }
  function stop() {
    if (!on) return; on = false; controls.enabled = true; if (ready) { camera.near = near0; camera.updateProjectionMatrix(); } ready = false;
    for (const o of soft) if (o.userData.walkHid) { o.visible = true; o.userData.walkHid = false; }
    if (robot) robot.visible = false; riding = false; sound.hum?.(0); document.body.classList.remove('walking');
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    // hand back to the orbit camera, looking where you were looking
    const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    controls.target.copy(pos).addScaledVector(f, 4).setY(pos.y + 1); camera.position.copy(pos).addScaledVector(f, -6).setY(pos.y + 4);
    controls.update(); help(false); pad(false); onChange?.(false);
  }

  // ---- looking about ----
  const look = (dx, dy, k = 0.0024) => { yaw -= dx * k; pitch = Math.max(-1.35, Math.min(1.35, pitch - dy * k)); };
  canvas.addEventListener('click', () => { if (on && matchMedia('(pointer: fine)').matches && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
  addEventListener('mousemove', e => { if (!on) return; if (document.pointerLockElement === canvas) look(e.movementX, e.movementY); else if (lockLook) look(e.movementX, e.movementY, 0.005); });
  canvas.addEventListener('mousedown', e => { if (on && document.pointerLockElement !== canvas) lockLook = true; });
  addEventListener('mouseup', () => { lockLook = false; });
  addEventListener('keydown', e => { if (!on) return;
    if (e.key === 'Escape' && document.pointerLockElement !== canvas) { e.stopPropagation(); stop(); }
    if (e.key === ' ' && !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement?.tagName)) { e.preventDefault(); jump(); }
    if (e.key.toLowerCase() === 'r' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) ride(); }, true);
  // your own robot, like hers (with a pink light so you can tell them apart): R or the Robot button to hop on or off
  function ride(on = !riding) { if (!ready || climbing) return; riding = on;
    if (!robot) { robot = buildRobot(0xff9ad5); robot.userData.noWalk = true; scene.add(robot); }
    robot.visible = riding; sound.pop?.(); if (!riding) sound.hum?.(0);
    const b = helpEl?.querySelector('.robot'); if (b) { b.setAttribute('aria-pressed', String(riding)); b.textContent = riding ? 'Hop off' : 'Robot'; } }
  function jump() { if (ready && !air && !climbing) { vy = JUMP; air = true; } }
  // phone: the left stick walks, a drag anywhere else looks
  canvas.addEventListener('touchstart', e => { if (!on) return; for (const t of e.changedTouches) if (stick.look == null && t.clientX > innerWidth * 0.35) stick.look = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: true });
  canvas.addEventListener('touchmove', e => { if (!on || !stick.look) return; for (const t of e.changedTouches) if (t.identifier === stick.look.id) { look(t.clientX - stick.look.x, t.clientY - stick.look.y, 0.006); stick.look.x = t.clientX; stick.look.y = t.clientY; } }, { passive: true });
  canvas.addEventListener('touchend', e => { for (const t of e.changedTouches) if (stick.look?.id === t.identifier) stick.look = null; });

  let padEl = null;
  function pad(show) {
    if (!show) { padEl?.remove(); padEl = null; stick.x = stick.y = 0; return; }
    if (!matchMedia('(pointer: coarse)').matches) return;
    padEl = document.createElement('div'); padEl.id = 'walkpad'; padEl.setAttribute('aria-hidden', 'true'); padEl.innerHTML = '<i></i>'; document.body.append(padEl);
    const knob = padEl.querySelector('i'), move = t => { const r = padEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
      let dx = (t.clientX - cx) / R, dy = (t.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
      stick.x = dx; stick.y = dy; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`; };
    padEl.addEventListener('touchstart', e => { e.preventDefault(); stick.id = e.changedTouches[0].identifier; move(e.changedTouches[0]); }, { passive: false });
    padEl.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === stick.id) move(t); }, { passive: false });
    padEl.addEventListener('touchend', () => { stick.x = stick.y = 0; stick.id = null; knob.style.transform = ''; });
  }
  let helpEl = null;
  function help(show) {
    if (!show) { helpEl?.remove(); helpEl = null; return; }
    helpEl = document.createElement('div'); helpEl.id = 'walkhelp';
    const touch = matchMedia('(pointer: coarse)').matches;
    helpEl.innerHTML = `<span>${touch ? 'Stick to walk · drag to look' : 'WASD to walk · Space to jump · Shift to hurry · R for your robot · click to look'}</span><b hidden></b>${touch ? '<button type="button" class="jump">Jump</button>' : ''}<button type="button" class="robot" aria-pressed="false">Robot</button><button type="button" class="stopw">Stop walking</button>`;
    helpEl.querySelector('.robot').onclick = () => ride();
    helpEl.querySelector('.stopw').onclick = stop; helpEl.querySelector('.jump')?.addEventListener('click', jump); hint = '';
    helpEl.querySelector('b').addEventListener('click', () => hintFn?.());
    document.body.append(helpEl);
  }

  // ---- each frame ----
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), mv = new THREE.Vector3(), dir = new THREE.Vector3();
  // a ladder you're touching: inside its box (grown a little), between its foot and its top
  let ladders = [];
  const onLadder = () => ladders.find(L => pos.x > L.box.min.x - 0.55 && pos.x < L.box.max.x + 0.55 && pos.z > L.box.min.z - 0.55 && pos.z < L.box.max.z + 0.55 && pos.y > L.box.min.y - 0.3 && pos.y < L.box.max.y - 0.15);
  function update(dt) {
    if (!on) return;
    if (!ready) { camera.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ'); return; }
    dt = Math.min(dt, 0.05); if (queue.length) indexSome(4);
    fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); right.set(-fwd.z, 0, fwd.x);
    mv.set(0, 0, 0);
    const ahead = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (stick.y || 0);
    if (ahead) mv.addScaledVector(fwd, ahead);
    if (keys.has('d')) mv.add(right); if (keys.has('a')) mv.sub(right);
    if (keys.has('arrowright')) yaw -= dt * 2; if (keys.has('arrowleft')) yaw += dt * 2;   // arrows turn, like walking about with a pad
    if (stick.x) mv.addScaledVector(right, stick.x);
    // ladders: walk into one to climb, back off to go down; at the top you step off onto whatever's there
    const L = riding ? null : onLadder();
    if (L && (ahead || climbing)) {
      climbing = L; air = false; vy = 0;
      pos.y += CLIMB * dt * Math.sign(ahead || 0);
      bob += Math.abs(ahead) * dt * 5; stepAt += Math.abs(ahead) * dt * CLIMB;
      if (stepAt >= 0.45) { stepAt = 0; foot ^= 1; sound.step?.('wood', foot, false); }
      if (pos.y >= L.box.max.y - 0.25) {   // the top: off onto the platform, past the ladder
        const c = L.box.getCenter(new THREE.Vector3()), out = new THREE.Vector3(c.x - L.foot.x, 0, c.z - L.foot.z).normalize();
        const tx = c.x + out.x * 0.9, tz = c.z + out.z * 0.9, g = ground(tx, tz, L.box.max.y + 0.5);
        if (g) { pos.set(tx, g.y, tz); climbing = null; }
      } else if (pos.y <= L.box.min.y + 0.02 && ahead < 0) { climbing = null; }
      else if (!ahead) { /* hold on */ }
      if (climbing) { place(true); return; }
    } else climbing = null;
    const moving = mv.lengthSq() > 0.01;
    if (moving) {
      const speed = (riding ? (keys.has('shift') ? ZOOM : ROLL) : (keys.has('shift') ? RUN : WALK)) * Math.min(1, mv.length()) * (air ? 0.85 : 1); mv.normalize();
      const dist = speed * dt; let moved = 0;
      // try straight on, then slide along whatever's in the way
      for (const d of [mv.clone(), new THREE.Vector3(mv.x, 0, 0), new THREE.Vector3(0, 0, mv.z)]) {
        if (d.lengthSq() < 1e-4) continue; dir.copy(d).normalize(); const step = dist * d.length();
        if (blocked(pos, dir, step)) continue;
        const nx = pos.x + dir.x * step, nz = pos.z + dir.z * step, g = ground(nx, nz, pos.y);
        if (!g || g.y - pos.y > (air ? 0.7 : Math.max(0.4, step * 1.1)) || (!air && pos.y - g.y > 1.4)) continue;   // a step up (or a slope no steeper than 45°), a drop, or off the edge
        const W = town.town.userData.lagoon; if (W && W.inLagoon(nx, nz) && g.y < W.surf + 0.05) continue;   // the lagoon
        pos.x = nx; pos.z = nz; if (!air) { if (g.y >= pos.y - 0.25) pos.y += (g.y - pos.y) * Math.min(1, dt * 16); else { air = true; vy = 0; } }
        moved = step; footHit = g.hit; break;
      }
      if (moved && !air && !riding) {
        bob += moved / STRIDE * Math.PI; stepAt += moved;
        if (stepAt >= STRIDE) { stepAt -= STRIDE; foot ^= 1; sound.step?.(surface(footHit), foot, keys.has('shift')); }
      }
    }
    // jumping and falling
    const g = ground(pos.x, pos.z, pos.y + (air ? 0.3 : 0.3));
    if (air) { vy -= GRAVITY * dt; pos.y += vy * dt;
      if (g && pos.y <= g.y && vy <= 0) { pos.y = g.y; air = false; vy = 0; sound.step?.(surface(g.hit), foot ^= 1, true); stepAt = 0; } }
    else if (g) { if (g.y < pos.y - 0.25) { air = true; vy = 0; } else pos.y += (g.y - pos.y) * Math.min(1, dt * 12); }
    place(moving && !air && !riding);
    if (riding) {   // the robot rolls along under you, leaning into the way you're going, brush spinning
      tilt += ((moving ? 0.12 : 0) - tilt) * Math.min(1, dt * 6);
      robot.position.set(pos.x, pos.y, pos.z); robot.rotation.set(tilt, yaw, 0, 'YXZ'); if (robot.userData.brush) robot.userData.brush.rotation.y += dt * (moving ? 16 : 4);
      sound.hum?.(1, moving ? (keys.has('shift') ? 2 : 1) : 0.2); }
    // see-through things right in front of your eyes (glows, smoke, labels) step aside
    if (++softTick % 6 === 0) for (const o of soft) { if (!o.parent) continue; o.getWorldPosition(v3); const close = v3.distanceTo(camera.position) < 1.8;
      if (close && o.visible) { o.visible = false; o.userData.walkHid = true; } else if (!close && o.userData.walkHid) { o.visible = true; o.userData.walkHid = false; } }
  }
  const v3 = new THREE.Vector3();
  function place(walking) {
    const b = Math.sin(bob) * (walking ? 0.035 : 0), sway = Math.cos(bob * 0.5) * (walking ? 0.012 : 0);
    camera.position.set(pos.x + right.x * sway, pos.y + EYE + (riding ? SEAT + Math.sin(bob * 3) * 0.004 : 0) + Math.abs(b), pos.z + right.z * sway);
    camera.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ');
  }
  // the hint line: what you can do right here (say hello to Nena, climb)
  let hintFn = null;
  function setHint(t, fn) { hintFn = fn; if (t === hint || !helpEl) return; hint = t; const h = helpEl.querySelector('b'); h.textContent = t; h.hidden = !t; }
  let footHit = null;
  // somewhere else to walk about (inside a building): its own things to stand on and bump into, and where to appear
  // useWorld(list, at, facing): list undefined keeps the walls you have
  function useWorld(list, at, facing) { if (!gathered) gather(); if (list !== undefined) { solid = list || homeSolid; if (list) toIndex(list); ladders = list ? [] : (town.town.userData.ladders?.() || []); } if (at) { pos.copy(at); yaw = facing ?? yaw; pitch = 0; vy = 0; air = false; climbing = null; } }
  return { start, stop, update, setHint, useWorld, get yaw() { return yaw; }, get on() { return on; }, get where() { return on && ready ? pos : null; }, face(x, z) { yaw = Math.atan2(x - pos.x, z - pos.z); pitch = 0; }, toggle() { on ? stop() : start(); } };
}
