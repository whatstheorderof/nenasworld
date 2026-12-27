// Drawing the scenery in a few big pieces instead of thousands of small ones.
// The island is made of thousands of separate things (planks, petals, window boxes), and telling the graphics chip about
// each one, every frame, was most of the work. Here everything that stands still is copied into a few large meshes, one for
// each kind of surface in each part of the map, with its colour stored in its corners.
//   - the originals stay in the scene, on a layer the camera doesn't draw (SOURCE), so all the game's own code, walking into
//     things and tapping on them, works as before
//   - they are watched: if one hides, changes colour or is put somewhere else, its part of the big mesh is changed to match.
//     One that keeps moving is taken out and drawn by itself again
// So nothing else needs to know about this. Something that must never be combined can say so: userData.noBatch.
import * as THREE from 'three';

export const SOURCE = 1;
export const seeAll = ray => { ray.layers.enable(SOURCE); return ray; };   // for finding things in the scene: the originals count too
const CELL = 72, MAX_VERTS = 9000, MAX_BATCH = 60000, LOOK = 1 / 6;   // LOOK: how much of the scenery is checked each frame
const V = new THREE.Vector3(), N3 = new THREE.Matrix3(), WHITE = new THREE.Color(1, 1, 1);

export function createBatcher(scene, { skip = () => false } = {}) {
  const items = [], batches = [], known = new WeakSet(), tries = new WeakMap(), frames = new Map(), queue = []; let cursor = 0, settle = 0, started = false, again = 0, lastNow = 0, slowest = 0;

  // ---- what can be combined ----
  // the kinds of surface that look the same apart from their colour. A material with a shader of its own only counts if it says its shader is a shared one.
  const kind = m => {
    if (!(m.isMeshLambertMaterial || m.isMeshBasicMaterial) || m.transparent || m.map || m.alphaTest || m.vertexColors || m.wireframe || !m.visible || m.opacity < 1 || m.envMap || m.alphaMap || m.lightMap || m.aoMap) return null;
    const own = m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile; if (own && m.customProgramCacheKey() !== 'snowy') return null;
    return `${m.type}|${m.flatShading}|${m.side}|${m.fog}|${m.toneMapped}|${m.depthWrite}|${m.depthTest}|${m.polygonOffset}|${own}|${m.blending}`;
  };
  const glow = m => (m.emissive ? m.emissive.r * m.emissiveIntensity + m.emissive.g * m.emissiveIntensity * 7 + m.emissive.b * m.emissiveIntensity * 31 : 0);
  const shown = o => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene) return true; } return false; };   // (and still in the scene)
  function fits(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || Array.isArray(o.material) || o.children.some(c => c.isMesh && c.renderOrder) || o.renderOrder || !o.frustumCulled || o.layers.mask !== 1) return false;
    const g = o.geometry, p = g.attributes.position; if (!p || g.morphAttributes.position || p.count > MAX_VERTS || !g.attributes.normal || g.drawRange.start || g.drawRange.count !== Infinity) return false;
    if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || !kind(o.material)) return false;
    for (let q = o; q; q = q.parent) if (q.userData.noBatch || skip(q)) return false;
    return true;
  }

  // ---- finding it: everything is watched for a couple of seconds first, so what's already moving is left alone ----
  function gather() {
    if (queue.length || building.length) return;   // still busy with the last lot
    // clear away what's been taken out since last time
    for (let i = batches.length - 1; i >= 0; i--) { const B = batches[i]; if (B.items.every(it => it.out)) { B.mesh.removeFromParent(); B.g.dispose(); B.mat.dispose(); batches.splice(i, 1); } }
    for (let i = items.length - 1; i >= 0; i--) if (items[i].out) { frames.delete(items[i].o); items.splice(i, 1); }
    scene.updateMatrixWorld(true);
    scene.traverse(o => { if (known.has(o) || !fits(o)) return; known.add(o); queue.push({ o, locals: chain(o).map(p => [p, p.matrix.clone()]) }); });
    settle = 2.2;
  }
  // the things it hangs from, itself first. If one of those moves (an island bobbing on the sea), it can still be combined with whatever moves along with it
  const chain = o => { const l = []; for (let p = o; p && p !== scene; p = p.parent) l.push(p); return l; };
  const same = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-4) return false; return true; };
  function build() {
    const groups = new Map();
    for (const q of queue.splice(0)) { const { o } = q, frame = q.mover || scene; if (frame === o || !fits(o)) continue;
      frames.set(o, frame); const m = o.material, e = o.matrixWorld.elements, key = `${frame.uuid}|${kind(m)}|${glowGroup(m)}|${frame === scene ? `${Math.floor(e[12] / CELL)},${Math.floor(e[14] / CELL)}` : ''}|${Math.abs(o.matrixWorld.determinant()) < 1e-9 ? 'flat' : ''}`;
      if (key.endsWith('flat')) continue;
      (groups.get(key) || groups.set(key, []).get(key)).push(o); }
    const jobs = []; for (const list of groups.values()) { let part = [], n = 0; const flush = () => { if (part.length > 1) jobs.push(part); part = []; n = 0; };
      for (const o of list) { const c = o.geometry.attributes.position.count; if (n + c > MAX_BATCH) flush(); part.push(o); n += c; } flush(); }
    building = jobs;
  }
  let building = []; const REL = new THREE.Matrix4(), inverse = new Map();
  const back = f => inverse.get(f) || inverse.set(f, new THREE.Matrix4().copy(f.matrixWorld).invert()).get(f);
  const where = (o, f) => (f === scene ? o.matrixWorld : REL.multiplyMatrices(back(f), o.matrixWorld));   // where it is, seen from what it moves with
  // lights that come on at dusk have to go on glowing together: one group for each separate glowing material that changes, one for all the rest
  const glowGroup = m => (m.emissive && (m.emissiveIntensity !== 1 || m.emissive.getHex()) ? m.uuid : '-');

  function make(list) {
    let nv = 0, ni = 0; for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(nv * 3), 3), nor = new THREE.BufferAttribute(new Int8Array(nv * 4), 4, true), col = new THREE.BufferAttribute(new Uint16Array(nv * 4), 4, true), idx = new THREE.BufferAttribute(new Uint32Array(ni), 1);
    g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('color', col); g.setIndex(idx);
    const from = list[0].material, mat = from.clone(); mat.color.copy(WHITE); mat.vertexColors = true; mat.name = `batch_${from.name}`; mat.onBeforeCompile = from.onBeforeCompile; mat.customProgramCacheKey = from.customProgramCacheKey;
    const mesh = new THREE.Mesh(g, mat); mesh.matrixAutoUpdate = false; mesh.raycast = () => {}; mesh.userData.noWalk = mesh.userData.noBatch = true; mesh.name = 'batch';
    const frame = frames.get(list[0]), B = { mesh, mat, from, frame, glows: glowGroup(from) !== '-', items: [], g, pos, nor, col, idx }; let v = 0, i = 0;
    for (const o of list) { const src = o.geometry, n = src.attributes.position.count, ic = src.index ? src.index.count : n;
      const it = { o, B, v, n, i, ic, geo: src, mat: o.material, m: new THREE.Matrix4(), c: new THREE.Color(-1, 0, 0), vis: null, moves: 0, movedAt: 0, out: false }; place(it); paint(it); show(it, shown(o)); v += n; i += ic; B.items.push(it); items.push(it); o.layers.set(SOURCE); if (!o.children.length) rest(o); }
    fitBounds(B); if (frame !== scene) mesh.layers.set(0); frame.add(mesh); batches.push(B);
  }
  // a changed stretch is sent to the graphics chip by itself, not the whole piece
  const touch = (attr, start, count, fresh) => { if (!fresh) attr.addUpdateRange(start, count); attr.needsUpdate = true; };
  function place(it) {
    const { B, o, v, n } = it, p = o.geometry.attributes.position, q = o.geometry.attributes.normal, P = B.pos.array, Q = B.nor.array, M = it.m.copy(where(o, B.frame)); N3.getNormalMatrix(M);
    for (let k = 0; k < n; k++) { V.fromBufferAttribute(p, k).applyMatrix4(M); const a = (v + k) * 3; P[a] = V.x; P[a + 1] = V.y; P[a + 2] = V.z;
      V.fromBufferAttribute(q, k).applyMatrix3(N3).normalize(); const b = (v + k) * 4; Q[b] = V.x * 127; Q[b + 1] = V.y * 127; Q[b + 2] = V.z * 127; }
    touch(B.pos, v * 3, n * 3, it.vis === null); touch(B.nor, v * 4, n * 4, it.vis === null);
  }
  function paint(it) {
    const { B, v, n } = it, c = it.c.copy(it.mat.color), C = B.col.array, r = Math.min(65535, c.r * 65535), g = Math.min(65535, c.g * 65535), b = Math.min(65535, c.b * 65535);
    for (let k = v * 4, e = (v + n) * 4; k < e; k += 4) { C[k] = r; C[k + 1] = g; C[k + 2] = b; C[k + 3] = 65535; }
    touch(B.col, v * 4, n * 4, it.vis === null);
  }
  function show(it, vis) {   // hidden: all its triangles are folded onto one corner
    const { B, i, ic, v } = it, I = B.idx.array, src = it.geo.index, flip = it.m.determinant() < 0, fresh = it.vis === null;   // (mirrored things need their triangles turned round)
    if (!vis) I.fill(v, i, i + ic); else for (let k = 0; k < ic; k++) { const j = flip ? k - (k % 3) + [0, 2, 1][k % 3] : k; I[i + k] = v + (src ? src.getX(j) : j); }
    it.vis = vis; touch(B.idx, i, ic, fresh);
  }
  function fitBounds(B) { const box = new THREE.Box3().setFromBufferAttribute(B.pos); B.g.boundingBox = box; B.g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); }
  // working out where thousands of still things are, every frame, is a good part of the work too: theirs is only done when they're checked
  const rest = o => { o.updateMatrixWorld = () => {}; }, wake = o => { if (Object.hasOwn(o, 'updateMatrixWorld')) delete o.updateMatrixWorld; };
  function release(it) { if (it.out) return; it.out = true; if (it.vis) show(it, false); it.o.layers.set(0); wake(it.o); it.o.updateMatrixWorld(true);
    const n = (tries.get(it.o) || 0) + 1; tries.set(it.o, n); if (n < 4) known.delete(it.o); }   // (a goat that was asleep and got up: next time round it can be combined with the rest of the goat)   // drawn by itself from now on

  function check(it, now) {
    if (it.out) return; const o = it.o, m = o.material;
    if (Object.hasOwn(o, 'updateMatrixWorld')) { if (o.matrixAutoUpdate) o.updateMatrix(); if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); }
    if (o.geometry !== it.geo || (m !== it.mat && (kind(m) !== kind(it.B.from) || it.B.glows))) return release(it);
    it.mat = m;
    const vis = shown(o); if (vis !== it.vis) show(it, vis);
    if (!vis) return;
    if (!it.B.glows && glow(m) > 0.02) return release(it);
    if (m.transparent || m.opacity < 1) return release(it);
    const c = m.color; if (Math.abs(c.r - it.c.r) + Math.abs(c.g - it.c.g) + Math.abs(c.b - it.c.b) > 0.003) paint(it);
    if (!same(where(o, it.B.frame).elements, it.m.elements)) { it.moves = now - it.movedAt < 4 ? it.moves + 1 : 1; it.movedAt = now; if (it.moves > 2) return release(it); place(it); fitBounds(it.B); }
  }

  const api = {
    batches, items,
    stats: () => ({ slowest: Math.round(slowest), batches: batches.length, combined: items.filter(i => !i.out).length, released: items.filter(i => i.out).length }),
    more() { started = true; gather(); again = lastNow + 7; },   // more scenery has arrived: look again
    // each frame, just before drawing (after everything has been moved into place)
    update(dt, now) {
      if (started && now > again) { again = now + 25; gather(); }   // animals and visitors come and go
      inverse.clear(); lastNow = now;
      if (queue.length) { for (const q of queue) { const end = q.at ?? q.locals.length; for (let k = 0; k < end; k++) if (!same(q.locals[k][0].matrix.elements, q.locals[k][1].elements)) { q.at = k; q.mover = q.locals[k][0]; break; } } if ((settle -= Math.min(dt, 0.1)) <= 0) build(); }
      if (building.length) { const t0 = performance.now(); while (building.length && performance.now() - t0 < 5) { const a = performance.now(); make(building.shift()); slowest = Math.max(slowest, performance.now() - a); } }   // a little each frame, so nothing stutters
      if (items.length) { const n = Math.ceil(items.length * LOOK); for (let k = 0; k < n; k++) { cursor = (cursor + 1) % items.length; check(items[cursor], now); } }
      for (const B of batches) { const f = B.from, m = B.mat; if (B.glows) { m.emissive.copy(f.emissive); m.emissiveIntensity = f.emissiveIntensity; } }
    },
  };
  return api;
}
