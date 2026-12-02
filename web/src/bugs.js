// The glowing bugs out on the far islands (and the fire beetles in her garden on summer nights).
// Models come from art/bugs.blend (models/bugs.glb). By day they rest on the ground; at night the
// flyers loop about and every light shines, with a soft glow you can see from across the sky.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { SPECIES } from '../../shared/data.js';
import { TRIP_ISLES, PLACES, islePos } from '../../shared/world.js';
import { whenFar } from './kit.js';

// model, how many, how they move, where their lights sit on the body (model units: x across, y up, z back)
const KINDS = {
  'railroad worm': { model: 'Bug_RailroadWorm', n: 9, move: 'crawl', lights: [[0, 0.08, 0, 0, 1], [0, 0.08, -0.52, 1, 0.7]] },
  'fire beetle': { model: 'Bug_FireBeetle', n: 8, move: 'fly', lights: [[0, 0.16, -0.2, 0, 1], [0, 0.05, -0.12, 1, 0.8]] },
  'candle beetle': { model: 'Bug_CandleBeetle', n: 8, move: 'fly', lights: [[0, 0.18, -0.25, 0, 1], [0, 0.06, -0.01, 1, 0.8]] },
  'cucubano': { model: 'Bug_Cucubano', n: 10, move: 'fly', blink: 1, lights: [[0, 0.16, -0.3, 0, 1], [0, 0.17, -0.13, 1, 0.6]] },
  'glowing cockroach': { model: 'Bug_GlowRoach', n: 5, move: 'crawl', lights: [[0, 0.17, -0.3, 0, 1.2]] },
  'soldier beetle': { model: 'Bug_SoldierBeetle', n: 10, move: 'day', lights: [] },
};

const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

export function buildBugs(scene) {
  const root = new THREE.Group(); root.name = 'bugs'; scene.add(root);
  let swarms = [], points = null, glowMats = [];
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  // the ground under a spot: look down from above, ignoring anything see-through (water, glows, clouds)
  let solid = [];
  const ground = (x, z, near) => { ray.set(new THREE.Vector3(x, near + 40, z), down); ray.far = 70;
    const hit = ray.intersectObjects(solid, false).find(h => Math.abs(h.point.y - near) < 30);
    return hit ? hit.point.y : null; };

  function place(gltf) {
    scene.updateMatrixWorld(true);
    scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible && !o.material?.transparent && !(o.geometry?.parameters?.radius > 500)) solid.push(o); });
    const pos = [], col = [], size = [];
    for (const [name, K] of Object.entries(KINDS)) {
      const sp = SPECIES[name], src = gltf.scene.getObjectByName(K.model); if (!src || !sp) continue;
      const parts = []; src.traverse(o => { if (o.isMesh) parts.push(o); });
      // where they live: around a few of the island's spots (or her garden, for the fire beetles at home)
      const homes = [];
      const isl = TRIP_ISLES.find(i => i.id === sp.isle);
      if (isl) { const c = islePos(isl), keys = Object.keys(isl.spots).filter(k => k !== 'pad'), th = Math.atan2(-Math.cos(isl.a), -Math.sin(isl.a));
        for (const k of keys) { const [bx, by] = isl.spots[k], lx = bx * isl.scale, lz = -by * isl.scale; homes.push({ x: c.x + lx * Math.cos(th) + lz * Math.sin(th), y: c.y, z: c.z - lx * Math.sin(th) + lz * Math.cos(th), r: 2.5 * isl.scale, s: Math.min(1.6, 0.55 * isl.scale) }); } }
      if (sp.home) homes.push({ x: PLACES.garden.x, y: 0, z: PLACES.garden.z, r: 7, s: 0.45, home: true });
      const list = [];
      for (let i = 0; i < K.n * homes.length && list.length < K.n * (isl ? 1 : 0) + (sp.home ? 6 : 0); i++) {
        const h = homes[i % homes.length]; if (h.home && list.filter(b => b.home).length >= 6) continue; if (!h.home && list.filter(b => !b.home).length >= K.n) continue;
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * h.r, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r, y = ground(x, z, h.y);
        if (y == null) continue;
        list.push({ x, y, z, s: h.s * (0.85 + Math.random() * 0.3), home: !!h.home, ph: Math.random() * 100, turn: Math.random() * 6.28, rad: (0.6 + Math.random() * 1.4) * h.s * 3, hi: (0.8 + Math.random() * 1.6) * h.s * 2, sp: 0.4 + Math.random() * 0.5, lights: K.lights.map(() => pos.length) });
        for (const L of K.lights) { pos.push(0, 0, 0); const c = new THREE.Color(sp.glow[L[3]] || sp.glow[0]); col.push(c.r, c.g, c.b); size.push(L[4]); }
      }
      if (!list.length) continue;
      const meshes = parts.map(p => { const m = p.material, glow = /^glow_/.test(m.name);
        const mat = glow ? new THREE.MeshBasicMaterial({ color: m.color.clone() }) : new THREE.MeshLambertMaterial({ color: m.color, flatShading: true });
        if (glow) glowMats.push({ mat, base: m.color.clone() });
        const im = new THREE.InstancedMesh(p.geometry, mat, list.length); im.frustumCulled = false; root.add(im); return im; });
      swarms.push({ name, K, list, meshes });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { map: { value: glowTex }, uNight: { value: 0 }, uPr: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: `attribute float aSize; uniform float uNight, uPr; varying vec3 vC; varying float vA;
        void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          float d = -mv.z; gl_PointSize = clamp(aSize * uPr * (700.0 / d + 3.0), 0.0, 90.0) * step(0.001, aSize); vA = uNight * min(1.0, 0.45 + 40.0 / d); }`,
      fragmentShader: `uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * 2.2, a); }` });
    points = new THREE.Points(g, mat); points.frustumCulled = false; root.add(points);
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function update(t, night) {
    if (!points) return;
    const out = night > 0.45, P = points.geometry.attributes.position, S = points.geometry.attributes.aSize;
    points.material.uniforms.uNight.value = night;
    for (const g of glowMats) g.mat.color.copy(g.base).multiplyScalar(0.55 + night * 0.9);
    for (const sw of swarms) {
      const fly = sw.K.move === 'fly' && out, crawl = sw.K.move === 'crawl', dayBug = sw.K.move === 'day';
      sw.list.forEach((b, i) => {
        let x = b.x, y = b.y, z = b.z, yaw = b.turn, pitch = 0;
        const hide = (dayBug && night > 0.6) || (b.home && !out);   // soldier beetles tuck away at night; her garden's fire beetles only come out after dark
        if (fly) { const a = t * b.sp * 0.6 + b.ph; x += Math.cos(a) * b.rad; z += Math.sin(a * 1.3) * b.rad * 0.7; y += b.hi + Math.sin(a * 2.1) * b.hi * 0.25;
          const dx = -Math.sin(a) * b.rad, dz = Math.cos(a * 1.3) * 1.3 * b.rad * 0.7; yaw = Math.atan2(dx, dz); pitch = -0.25; }
        else if (crawl) { const a = t * b.sp * 0.08 + b.ph; x += Math.cos(a) * b.rad * 0.25; z += Math.sin(a) * b.rad * 0.25; yaw = Math.atan2(-Math.sin(a), Math.cos(a)); }
        else if (dayBug) { y += Math.max(0, Math.sin(t * 1.7 + b.ph)) * 0.05 * b.s; yaw = b.turn + Math.sin(t * 0.3 + b.ph) * 0.6; }
        e.set(pitch, yaw + Math.PI, 0, 'YXZ'); q.setFromEuler(e); sc.setScalar(hide ? 0 : b.s);
        m4.compose(v.set(x, y, z), q, sc); for (const m of sw.meshes) m.setMatrixAt(i, m4);
        sw.K.lights.forEach((L, k) => { const id = b.lights[k]; v.set(L[0], L[1], L[2]).multiplyScalar(b.s).applyQuaternion(q); P.setXYZ(id, x + v.x, y + v.y, z + v.z);
          let on = hide ? 0 : L[4] * b.s * (1.7 - 0.25 * Math.sin(t * 3 + b.ph));
          if (sw.K.blink && Math.sin(t * (0.7 + k * 0.31) + b.ph * (k + 1)) < -0.55) on = 0;   // a cucubano switches each light on and off by itself
          if (L[3] === 1 && sw.K.move === 'fly' && !fly) on = 0;   // the lamp underneath only shows in flight
          S.setX(id, on); });
      });
      for (const m of sw.meshes) m.instanceMatrix.needsUpdate = true;
    }
    P.needsUpdate = true; S.needsUpdate = true;
  }

  // load after the far islands are in, so there's ground to put them on
  whenFar(() => setTimeout(() => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(`${import.meta.env.BASE_URL}models/bugs.glb`, place, undefined, err => console.warn('[bugs]', err)), 1200));
  return { update, get ready() { return !!points; }, swarms: () => swarms };
}
