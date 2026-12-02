// Walking about her island yourself, at a penguin's eye height, with footsteps.
// Desktop: WASD or arrows to walk, Shift to hurry, click to look with the mouse (Esc lets go of the mouse; Esc again stops).
// Phone: a stick in the bottom-left corner to walk, drag anywhere else to look.
// You can't walk through walls, trees or Nena, up anything too steep, into the lagoon, or off the edge.
import * as THREE from 'three';

const EYE = 1.3;           // her eyes are a little below the top of her head
const WALK = 2.6, RUN = 5.2;   // metres a second
const STRIDE = 0.62;       // a footstep every this many metres
const RADIUS = 0.4;       // how close you can get to things

export function createWalk({ camera, controls, scene, renderer, keys, town, sound, nena, onChange }) {
  let near0 = 0.1, on = false, yaw = 0, pitch = 0, bob = 0, stepAt = 0, foot = 0, solid = [], lockLook = false;
  const pos = new THREE.Vector3(), ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), stick = { x: 0, y: 0, id: null, look: null };
  const canvas = renderer.domElement;

  // ---- what you can stand on and bump into: her island's solid things (not water, glass, glows or grass) ----
  function gather() {
    solid = []; scene.updateMatrixWorld(true);
    const near = new THREE.Vector3();
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.visible || o.material?.transparent || o.isSkinnedMesh) return;
      if (nena.root && isInside(o, nena.root)) return;
      o.geometry.computeBoundingSphere?.(); const bs = o.geometry.boundingSphere; if (!bs) return;
      near.copy(bs.center).applyMatrix4(o.matrixWorld);
      if (near.length() < 140 && bs.radius * o.matrixWorld.getMaxScaleOnAxis() < 400) solid.push(o);
    });
  }
  const isInside = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
  // the ground under a point: the highest solid surface below about head height
  function ground(x, z, from) {
    ray.set(new THREE.Vector3(x, from + 1.6, z), DOWN); ray.far = 40;
    const h = ray.intersectObjects(solid, false)[0]; return h ? { y: h.point.y, hit: h } : null;
  }
  // anything in the way, at knee and chest height, in the direction you're going
  function blocked(from, dir, dist) {
    for (const hgt of [0.45, 1.05]) {
      ray.set(new THREE.Vector3(from.x, from.y + hgt, from.z), dir); ray.far = dist + RADIUS;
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
    if (on) return; gather();
    // begin a few steps behind her, looking the way she's looking
    const n = nena.root.position, h = nena.root.rotation.y;
    let x = n.x - Math.sin(h) * 2.4, z = n.z - Math.cos(h) * 2.4, g = ground(x, z, n.y + 2);
    if (!g) { x = n.x + 1.2; z = n.z; g = ground(x, z, n.y + 2); }
    pos.set(x, g ? g.y : n.y, z); yaw = h; pitch = -0.05;
    near0 = camera.near; camera.near = 0.25; camera.updateProjectionMatrix();   // close up to things without seeing through them
    on = true; controls.enabled = false; document.body.classList.add('walking'); onChange?.(true);
    help(true); pad(true);
  }
  function stop() {
    if (!on) return; on = false; controls.enabled = true; camera.near = near0; camera.updateProjectionMatrix(); document.body.classList.remove('walking');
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
  addEventListener('keydown', e => { if (on && e.key === 'Escape' && document.pointerLockElement !== canvas) { e.stopPropagation(); stop(); } }, true);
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
    helpEl.innerHTML = `<span>${touch ? 'Stick to walk · drag to look' : 'WASD to walk (arrows turn) · Shift to hurry · click, then move the mouse to look'}</span><button type="button">Stop walking</button>`;
    helpEl.querySelector('button').onclick = stop; document.body.append(helpEl);
  }

  // ---- each frame ----
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), mv = new THREE.Vector3(), dir = new THREE.Vector3();
  function update(dt) {
    if (!on) return;
    fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); right.set(-fwd.z, 0, fwd.x);
    mv.set(0, 0, 0);
    if (keys.has('w') || keys.has('arrowup')) mv.add(fwd); if (keys.has('s') || keys.has('arrowdown')) mv.sub(fwd);
    if (keys.has('d')) mv.add(right); if (keys.has('a')) mv.sub(right);
    if (keys.has('arrowright')) yaw -= dt * 2; if (keys.has('arrowleft')) yaw += dt * 2;   // arrows turn, like walking about with a pad
    if (stick.x || stick.y) mv.addScaledVector(right, stick.x).addScaledVector(fwd, -stick.y);
    const moving = mv.lengthSq() > 0.01;
    if (moving) {
      const speed = (keys.has('shift') ? RUN : WALK) * Math.min(1, mv.length()); mv.normalize();
      const dist = speed * dt; let moved = 0;
      // try straight on, then slide along whatever's in the way
      for (const d of [mv.clone(), new THREE.Vector3(mv.x, 0, 0), new THREE.Vector3(0, 0, mv.z)]) {
        if (d.lengthSq() < 1e-4) continue; dir.copy(d).normalize(); const step = dist * d.length();
        if (blocked(pos, dir, step)) continue;
        const nx = pos.x + dir.x * step, nz = pos.z + dir.z * step, g = ground(nx, nz, pos.y);
        if (!g || g.y - pos.y > 0.55 || pos.y - g.y > 1.4) continue;   // too steep, a drop, or off the edge
        const L = town.town.userData.lagoon; if (L && L.inLagoon(nx, nz) && g.y < L.surf + 0.05) continue;   // the lagoon
        pos.set(nx, pos.y + (g.y - pos.y) * Math.min(1, dt * 14), nz); moved = step; footHit = g.hit; break;
      }
      if (moved) {
        bob += moved / STRIDE * Math.PI; stepAt += moved;
        if (stepAt >= STRIDE) { stepAt -= STRIDE; foot ^= 1; sound.step?.(surface(footHit), foot, keys.has('shift')); }
      }
    } else { const g = ground(pos.x, pos.z, pos.y); if (g) pos.y += (g.y - pos.y) * Math.min(1, dt * 10); }
    const b = Math.sin(bob) * (moving ? 0.035 : 0), sway = Math.cos(bob * 0.5) * (moving ? 0.012 : 0);
    camera.position.set(pos.x + right.x * sway, pos.y + EYE + Math.abs(b), pos.z + right.z * sway);
    camera.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ');
  }
  let footHit = null;
  return { start, stop, update, get on() { return on; }, toggle() { on ? stop() : start(); } };
}
