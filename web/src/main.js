import * as THREE from 'three';
import { createBatcher, seeAll } from './batch.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { crtPass, pixelPass, animePass } from './looks.js';
import { initPhone, initCamera } from './phone.js';
import { initCare } from './care.js';
import { createLights } from './lights.js';
import { createWalk } from './walk.js';
import { createInteriors } from './interior.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { WANTS } from '../../shared/care.js';
import { PLACES, NEEDS, ISLETS, WORLD, CABIN_FACE, SKY_ISLANDS, TRIP_ISLES, LONE_ISLES, BALLOON, FORAGE, CAMPERS, TOWN_ISLANDS, NEIGHBOURS, isletPos, isleSpot, islePos, townPos, site, RIVER, RUIN_ISLE, BLOOM_ISLE } from '../../shared/world.js';
import { kitModel as kitM, whenKit as whenK, whenFar, flutter, snowCover } from './kit.js';
import { showGuide, guideSeen } from './guide.js';
import { report, setGpu } from './report.js';
import { inject } from '@vercel/analytics';
inject();   // Vercel Web Analytics: page views and visitors, no cookies

import { buildWildlife } from './wildlife.js';
import { icon } from './icons.js';
import { WEATHER_WORDS, FLAGS, SCARVES, HATS, GLASSES, SKY as SKY_LIST, SKY_RARE, CATS, SPECIES, STAMPS, BLOOMS, ACTIONS, todaysEvent } from '../../shared/data.js';
import { buildNena, buildRobot } from './nena.js';
import { buildTown } from './town.js';
import { buildDynamic, display } from './dynamic.js';
import { sound } from './sound.js';
import { startLocalMind } from './localmind.js';
import { drawPicture, playTune } from './art.js';
import { drawStamp } from './stamps.js';
import { buildFarIslands } from './far.js';
import { buildBugs } from './bugs.js';
import { makeFeelings } from './feelings.js';
import { waterMaterial, tickWater } from './water.js';
import { buildSky, HORIZON } from './sky.js';
import { openChart, updateChart, closeChart, chartOpen } from './chart.js';
const feelings = makeFeelings();

const MIND = (import.meta.env.VITE_MIND_URL || 'http://localhost:8787').replace(/\/$/, '');
const qs = new URLSearchParams(location.search);   // ?hour=23&weather=aurora&season=winter&show=fireworks to preview a look
const $ = id => document.getElementById(id);

// ---- settings (kept in this browser) -----------------------------------------------------
const DEFAULTS = { sound: true, volume: 0.6, dots: localStorage.getItem('nena-dots') !== 'off', quality: matchMedia('(max-width: 700px)').matches ? 'low' : 'high', labels: true, bubbles: true, flashes: true, clock24: true, follow: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, res: 'auto', draw: 1 };
const LOOKS = [['none', 'Clear'], ['anime', 'Anime'], ['dots', 'Printed dots'], ['crt', 'Old TV'], ['pixel', 'Pixels']];
const settings = (() => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('nena-settings') || '{}') }; } catch { return { ...DEFAULTS }; } })();
settings.look ??= settings.dots ? 'dots' : 'none';   // the old dots on/off switch became a choice of looks
const saveSettings = () => { try { localStorage.setItem('nena-settings', JSON.stringify(settings)); } catch {} };

// ---- scene ---------------------------------------------------------------
const canvas = $('scene');
// Ten soft lamps are worked out for every pixel, lit or not. Off, or too far away to reach: skip the sums.
{ const C = THREE.ShaderChunk, was = C.lights_fragment_begin, i = was.indexOf('pointLight = pointLights[ i ];'), j = was.indexOf('RE_Direct( directLight', i), e = was.indexOf(';', j) + 1;
  if (i > 0 && j > i) C.lights_fragment_begin = `${was.slice(0, j)}if ( directLight.visible ) { ${was.slice(j, e)} }${was.slice(e)}`; }
// (no smoothing on the canvas itself: it only ever receives the finished picture)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
// Render resolution: a fixed share of the screen's pixels, or Auto, which lowers it when frames run slow
// (long frames make taps and clicks feel laggy) and raises it again when there's room.
const res = { auto: 1, acc: 0, n: 0, good: 0 };
const pixelRatio = () => (settings.quality === 'low' ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 2)) * (settings.res === 'auto' ? res.auto : Number(settings.res) || 1);
renderer.setPixelRatio(pixelRatio());
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x7fe9ff, 150, 470);
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1400);
camera.position.set(PLACES.home.x + 10, 9, PLACES.home.z + 15);
const controls = new OrbitControls(camera, canvas);
controls.target.set(PLACES.home.x, 1, PLACES.home.z);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 8; controls.maxDistance = 165; controls.maxPolarAngle = 1.45;

const hemi = new THREE.HemisphereLight(0xffffff, 0x9fd27a, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 2.0); sun.position.set(20, 30, 12); scene.add(sun);

const town = buildTown(); scene.add(town.town);
const dyn = buildDynamic(scene);
const far = buildFarIslands(scene);
const bugs = buildBugs(scene);
const nena = buildNena(); nena.root.scale.setScalar(1.45 * (Number(qs.get('size')) || 1)); scene.add(nena.root);   // ?size= is for posing her in preview images
nena.root.position.set(PLACES.home.x, 0, PLACES.home.z);
const parked = buildRobot(); parked.scale.setScalar(1.45); parked.position.set(PLACES.home.x + 3.2, 0, PLACES.home.z - 1.2); parked.rotation.y = 0.6; scene.add(parked);   // her robot waits by the house

// stars
const starGeo = new THREE.BufferGeometry();
{ const v = []; for (let i = 0; i < 700; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.3 + 0.08, r = 260; v.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); scene.add(stars);

// aurora: a few soft green ribbons
const aurora = new THREE.Group(); scene.add(aurora);
{ const c = document.createElement('canvas'); c.width = 8; c.height = 128; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(120,255,200,0)'); gr.addColorStop(0.55, 'rgba(90,255,170,0.9)'); gr.addColorStop(0.85, 'rgba(150,120,255,0.5)'); gr.addColorStop(1, 'rgba(120,255,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128);
  const tex = new THREE.CanvasTexture(c);
  for (let i = 0; i < 3; i++) { const geo = new THREE.PlaneGeometry(190, 42, 40, 1); const p = geo.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin(p.getX(j) * 0.05 + i * 2) * 14);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(-10 + i * 12, 62 + i * 9, -120 - i * 22); aurora.add(m); } }

// the ocean far below is drawn by the sky dome (sky.js), so it reaches all the way to the horizon
// clouds: it is a sky island, so a ring of slow clouds around and below it
const clouds = new THREE.Group(); scene.add(clouds);
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.45, flatShading: true });
// Clouds thin out and shrink away when they drift into an island, or when the camera flies into them,
// so they never sit in front of what is going on. Each puff shrinks away as a whole (by its centre).
const ISLES = [{ x: 0, z: 0, r: WORLD.radius + 16, y: 0 },
  ...TOWN_ISLANDS.map(t => ({ x: Math.cos(t.a) * t.r, z: Math.sin(t.a) * t.r, r: (t.id === 'fountain' ? 16 : 13) * t.scale + 6, y: t.y })),
  ...LONE_ISLES.map(l => ({ x: Math.cos(l.a) * l.r, z: Math.sin(l.a) * l.r, r: 12 * l.scale + 6, y: l.y })),
  ...SKY_ISLANDS.map(s => ({ x: Math.cos(s.a) * s.r, z: Math.sin(s.a) * s.r, r: s.size + 8, y: s.y }))];
const cloudFade = { uIsles: { value: ISLES.slice(0, 16).map(i => new THREE.Vector4(i.x, i.z, i.r, i.y)).concat(Array(Math.max(0, 16 - ISLES.length)).fill().map(() => new THREE.Vector4(0, 0, -1, 0))) }, uCamPos: { value: new THREE.Vector3() } };
function fadeClouds(mat) {
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, cloudFade);
    sh.vertexShader = 'uniform vec4 uIsles[16]; uniform vec3 uCamPos; varying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ic = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float f = 1.0;
      for (int i = 0; i < 16; i++) { vec4 s = uIsles[i]; if (s.z < 0.0) continue; float d = length(ic.xz - s.xy);
        f = min(f, max(smoothstep(s.z * 0.85, s.z * 1.35 + 12.0, d), smoothstep(30.0, 60.0, abs(ic.y - s.w)))); }
      f = min(f, smoothstep(10.0, 34.0, distance(ic.xyz, uCamPos)));
      vFade = f; transformed *= f * f * (3.0 - 2.0 * f);`);
    sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('void main() {', `void main() {
      if (vFade < 0.02) discard;`).replace('#include <opaque_fragment>', `
      { // painted two-tone clouds: bright tops, lavender-blue bellies, a pink edge where they turn away
        float upn = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        vec3 base = diffuseColor.rgb;
        vec3 cel = mix(base * vec3(0.74, 0.8, 0.98), base * 1.04, smoothstep(-0.25, -0.05, upn));
        cel = mix(cel, base * vec3(1.0, 0.82, 0.9), (1.0 - smoothstep(0.0, 0.35, abs(normal.z))) * 0.5);
        outgoingLight = cel;
      }
      #include <opaque_fragment>`); }; }
fadeClouds(cloudMat);
{ const puff = new THREE.IcosahedronGeometry(1, 1), N = 80, PER = 7;
  const inst = new THREE.InstancedMesh(puff, cloudMat, N * PER), m = new THREE.Object3D();
  let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let c = 0, k = 0; c < N; c++) {
    const below = c < 26, a = rnd() * 6.283, r = below ? 40 + rnd() * 150 : 120 + rnd() * 260, y = below ? -30 - rnd() * 26 : -18 + rnd() * 44, size = below ? 7 + rnd() * 6 : 6 + rnd() * 8;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    const blocksView = false;   // clouds now melt away round the islands instead (fadeClouds)
    for (let i = 0; i < PER; i++, k++) {
      if (blocksView) { m.position.set(0, -9999, 0); m.scale.setScalar(0.001); m.updateMatrix(); inst.setMatrixAt(k, m.matrix); continue; }
      const s = size * (0.55 + rnd() * 0.5) * (i === 0 ? 1.3 : 1);
      m.position.set(cx + (rnd() - 0.5) * size * 2.4, y + rnd() * size * 0.35, cz + (rnd() - 0.5) * size * 1.4);
      m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); m.scale.set(s, s * 0.62, s); m.updateMatrix(); inst.setMatrixAt(k, m.matrix);
    }
  }
  clouds.add(inst); }
// a second, far ring of big clouds round the horizon; not fogged (they are past the fog), tinted into the haze instead
const farCloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, flatShading: true, fog: false }); fadeClouds(farCloudMat);
{ const puff = new THREE.IcosahedronGeometry(1, 0), N = 70, PER = 8,   // far away: plain puffs are enough
  inst = new THREE.InstancedMesh(puff, farCloudMat, N * PER), m = new THREE.Object3D();
  let seed = 41; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let c = 0, k = 0; c < N; c++) {
    const a = c / N * 6.283 + rnd() * 0.08, r = 480 + rnd() * 200, y = -70 + rnd() * 95, size = 14 + rnd() * 18, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    for (let i = 0; i < PER; i++, k++) { const s = size * (0.5 + rnd() * 0.55) * (i === 0 ? 1.35 : 1);
      m.position.set(cx + (rnd() - 0.5) * size * 2.8 * Math.abs(Math.sin(a)) + (rnd() - 0.5) * size * 0.8, y + rnd() * size * 0.3, cz + (rnd() - 0.5) * size * 2.8 * Math.abs(Math.cos(a)) + (rnd() - 0.5) * size * 0.8);
      m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); m.scale.set(s, s * 0.55, s); m.updateMatrix(); inst.setMatrixAt(k, m.matrix); } }
  inst.frustumCulled = false; clouds.add(inst); }
const CLOUD = { day: new THREE.Color(0xffffff), dusk: new THREE.Color(0xffc2b0), night: new THREE.Color(0x2a3263) };

// snow, and sparks used for both shooting stars and fireworks
const points = (n, size, color) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: color ?? 0xffffff, size, transparent: true, opacity: 0, fog: false, vertexColors: color === null })); if (color === null) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); scene.add(p); return p; };
const SNOW = 900, snow = points(SNOW, 0.22, 0xffffff);
{ const v = snow.geometry.attributes.position; for (let i = 0; i < SNOW; i++) v.setXYZ(i, (Math.random() - 0.5) * 80, Math.random() * 30, (Math.random() - 0.5) * 80); }
const METEORS = 5, meteors = points(METEORS * 8, 2.2, 0xffffff); meteors.material.sizeAttenuation = false;
const meteorState = Array.from({ length: METEORS }, () => ({ t: Math.random() * 6 }));
const FW = 420, fireworks = points(FW, 0.5, null), fw = Array.from({ length: FW }, () => ({ life: 0, v: new THREE.Vector3() }));
let fwTimer = 0;
function burst() {
  const c = new THREE.Color().setHSL(Math.random(), 0.9, 0.62), o = new THREE.Vector3((Math.random() - 0.5) * 34, 18 + Math.random() * 12, (Math.random() - 0.5) * 34);
  const pos = fireworks.geometry.attributes.position, col = fireworks.geometry.attributes.color; let n = 0;
  for (let i = 0; i < FW && n < 70; i++) if (fw[i].life <= 0) { fw[i].life = 1.6 + Math.random() * 0.6; fw[i].v.randomDirection().multiplyScalar(4 + Math.random() * 3); pos.setXYZ(i, o.x, o.y, o.z); col.setXYZ(i, c.r, c.g, c.b); n++; }
}

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, 0.5, 0.82); composer.addPass(bloom);
// A dot-screen "print" look: darker areas get bigger ink dots, lighter areas show warm paper.
const dots = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, cell: { value: 5 }, amount: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float cell; uniform float amount; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float lum = sqrt(clamp(dot(c.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0));
      mat2 rot = mat2(0.966, -0.259, 0.259, 0.966);
      vec2 f = fract(rot * gl_FragCoord.xy / cell) - 0.5;
      float radius = 0.66 * sqrt(1.0 - lum);
      float ink = 1.0 - smoothstep(radius - 0.09, radius + 0.09, length(f));
      vec3 inked = c.rgb * 0.5 + vec3(0.03, 0.02, 0.12);
      vec3 paper = mix(c.rgb, vec3(1.0, 0.95, 0.86), 0.16) * 1.06;
      gl_FragColor = vec4(mix(c.rgb, mix(paper, inked, ink), amount), c.a);
    }`,
});
dots.uniforms.cell.value = 5 * renderer.getPixelRatio();
composer.addPass(dots);
composer.addPass(new OutputPass());
const crt = crtPass(), pixel = pixelPass(), anime = animePass(); composer.addPass(anime); composer.addPass(crt); composer.addPass(pixel);
// picture style: 'anime' (painted TV anime), 'dots' (printed), 'crt' (old television), 'pixel' (chunky retro) or 'none'
function setLook(v) { settings.look = v; anime.enabled = v === 'anime'; dots.enabled = v === 'dots'; crt.enabled = v === 'crt'; pixel.enabled = v === 'pixel'; sizeLooks(); }
function sizeLooks() { const pr = renderer.getPixelRatio(), w = innerWidth * pr, h = innerHeight * pr; crt.uniforms.res.value = [w, h]; crt.uniforms.pr.value = pr; anime.uniforms.res.value = [w, h]; anime.uniforms.pr.value = pr; pixel.uniforms.res.value = [w, h]; pixel.uniforms.size.value = Math.round(5 * pr); }
const batcher = createBatcher(scene, { skip: o => o === nena.root || /^Interior_/.test(o.name) });   // see batch.js
if (!new URLSearchParams(location.search).has('nobatch')) { whenK(() => setTimeout(batcher.more, 1500)); whenFar(() => setTimeout(batcher.more, 1500)); }
const lights = createLights(scene, settings.quality === 'low' ? 4 : 8);   // see lights.js
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', () => { resize(); sizeLooks(); }); resize();

// ---- sky by the hour -------------------------------------------------------
const SKY = HORIZON;   // the horizon colour, which the fog matches
const skyDome = buildSky(scene);
const wild = buildWildlife(scene);
if (qs.has('fox')) setTimeout(() => wild.foxNow(), 9000);   // preview the fox
let skyHour = 12;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sky = new THREE.Color();
const wx = { snow: 0, aurora: 0, mist: 0, meteors: 0, rain: 0, storm: 0, cloudy: 0, wind: 0, heat: 0, rainbow: 0 };
let nightness = 0;
const WET = new Set(['rain', 'storm', 'snow']), front = { p: null, a: 0 };
const frontMat = new THREE.MeshLambertMaterial({ color: 0x8a93a8, flatShading: true, transparent: true, opacity: 0.9, depthWrite: false });
const frontBank = (() => { const N = 46, inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), frontMat, N), m = new THREE.Object3D(); let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { const s = 22 + r() * 26; m.position.set((r() - 0.5) * 110, 48 + r() * 18, (r() - 0.5) * 340); m.scale.set(s, s * 0.5, s * 1.2); m.rotation.set(r(), r() * 3, r()); m.updateMatrix(); inst.setMatrixAt(i, m.matrix); }
  inst.frustumCulled = false; const g = new THREE.Group(); g.add(inst); g.visible = false; scene.add(g); return g; })();
function setSky(hour, weather, dt, show) {
  const d = smooth(5, 7.5, hour) * (1 - smooth(18.5, 21, hour)), n = 1 - d; nightness = n; skyHour = hour;
  sky.copy(SKY.night).lerp(SKY.day, d).lerp(SKY.dusk, Math.min(1, 4 * d * (1 - d) * 0.85));
  const k = 1 - Math.exp(-dt * 1.5);
  // wet weather comes in on a front: a bank of dark cloud rolls in from upwind and the rain starts as it
  // arrives overhead; when it clears, the bank carries on and away the other side
  const wetNow = WET.has(weather);
  if (front.p === null) front.p = wetNow ? 0 : 1;   // on load: already raining, or already clear
  if (wetNow && front.p >= 0.999) { front.p = -1; front.a = Math.random() * Math.PI * 2; }
  if (wetNow && front.p < 0) front.p = Math.min(0, front.p + dt / 38);
  if (!wetNow && front.p < 1) front.p = Math.min(1, front.p + dt / 45);
  const cover = front.p < 0 ? smooth(-0.3, 0, front.p) : 1 - smooth(0, 0.3, front.p);
  for (const key of Object.keys(wx)) wx[key] += ((weather === key ? (WET.has(key) ? cover : 1) : 0) - wx[key]) * k;
  frontBank.visible = Math.abs(front.p) < 0.999;
  if (frontBank.visible) { const r = front.p * 320; frontBank.position.set(Math.cos(front.a) * r, 0, Math.sin(front.a) * r); frontBank.rotation.y = -front.a;
    frontMat.color.copy(cloudMat.color).multiplyScalar(0.55 + (1 - cover) * 0.2); frontMat.emissive.copy(frontMat.color).multiplyScalar(0.4);
    frontMat.opacity = 0.92 * Math.min(1, (1 - Math.abs(front.p)) * 3); }
  if (wx.mist > 0.01) sky.lerp(new THREE.Color(d > 0.5 ? 0xd8eef5 : 0x232a45), wx.mist * 0.6);
  scene.background = sky; scene.fog.color.copy(sky);
  scene.fog.near = 150 - wx.mist * 115; scene.fog.far = 470 - wx.mist * 330;   // misty, but she and the town stay in view
  hemi.intensity = 0.28 + d * 1.25; hemi.color.set(d > 0.5 ? 0xffffff : 0x8fa8ff); hemi.groundColor.set(d > 0.5 ? 0x9fd27a : 0x1d2545);
  sun.intensity = d * 2.0 + n * 0.25; sun.color.set(d > 0.5 ? 0xfff2d8 : 0x9bb4ff);
  stars.visible = false;   // the sky dome draws the stars now
  aurora.children.forEach((m, i) => { m.material.opacity = n * wx.aurora * (0.55 + 0.2 * Math.sin(performance.now() / 1700 + i * 2)); });
  snow.material.opacity = wx.snow * 0.9;
  cloudMat.color.copy(CLOUD.night).lerp(CLOUD.day, d).lerp(CLOUD.dusk, 4 * d * (1 - d) * 0.6); if (wx.mist > 0.01) cloudMat.color.lerp(sky, wx.mist * 0.5); cloudMat.emissive.copy(cloudMat.color);
  clouds.rotation.y += dt * 0.004;
  farCloudMat.color.copy(cloudMat.color).lerp(sky, 0.3 + wx.mist * 0.4); farCloudMat.emissive.copy(farCloudMat.color);
  bloom.strength = settings.quality === 'low' ? 0 : n * 0.45; bloom.enabled = settings.quality !== 'low' && bloom.strength > 0.002;   // nothing glows by day, so don't work it out
  setWeatherFx(dt, d, n, performance.now() / 1000);

  // shooting stars
  meteors.material.opacity = 0;   // the sky dome draws shooting stars as streaks
  if (wx.meteors > 0.02) { const p = meteors.geometry.attributes.position;
    meteorState.forEach((m, i) => { m.t += dt; if (m.t > 5) { m.t = Math.random() * -4; m.a = Math.random() * 6.28; m.e = 0.5 + Math.random() * 0.6; }
      for (let j = 0; j < 8; j++) { const tt = Math.max(0, m.t) * 0.35 - j * 0.012, a = (m.a || 0) + tt, e = (m.e || 0.8) - tt * 0.8, r = 250; p.setXYZ(i * 8 + j, Math.cos(a) * Math.cos(e) * r, m.t > 0 && m.t < 1.2 ? Math.sin(e) * r : -500, Math.sin(a) * Math.cos(e) * r); } });
    p.needsUpdate = true; }
  // fireworks
  const on = show === 'fireworks' && n > 0.5;
  fireworks.material.opacity = 1;
  if (on) { fwTimer -= dt; if (fwTimer <= 0) { burst(); fwTimer = 0.5 + Math.random() * 1.2; } }
  { const p = fireworks.geometry.attributes.position, c = fireworks.geometry.attributes.color;
    for (let i = 0; i < FW; i++) { const f = fw[i]; if (f.life <= 0) { p.setY(i, -500); continue; } f.life -= dt; f.v.y -= 2.2 * dt; p.setXYZ(i, p.getX(i) + f.v.x * dt, p.getY(i) + f.v.y * dt, p.getZ(i) + f.v.z * dt); if (f.life < 0.5) c.setXYZ(i, c.getX(i) * 0.95, c.getY(i) * 0.95, c.getZ(i) * 0.95); }
    p.needsUpdate = true; c.needsUpdate = true; }
}

// ---- weather: rain, storms, wind, heat haze and rainbows ----------------------------------
const RAIN = 1800, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN * 6);
for (let i = 0; i < RAIN; i++) { const x = (Math.random() - 0.5) * 90, y = Math.random() * 40, z = (Math.random() - 0.5) * 90; rainPos.set([x, y, z, x, y - 0.7, z], i * 6); }
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfe3f5, transparent: true, opacity: 0 })); scene.add(rain);
const LEAVES = 260, leaves = points(LEAVES, 0.35, null);
{ const p = leaves.geometry.attributes.position, c = leaves.geometry.attributes.color, cols = [0xf2792e, 0xffd93b, 0x4fae52, 0xe8452c, 0xffb7d0].map(h => new THREE.Color(h));
  for (let i = 0; i < LEAVES; i++) { p.setXYZ(i, (Math.random() - 0.5) * 100, 1 + Math.random() * 14, (Math.random() - 0.5) * 100); const k = cols[i % cols.length]; c.setXYZ(i, k.r, k.g, k.b); } }
leaves.material.sizeAttenuation = true;
// the season in the air: blossom drifting down in spring, seed fluff in summer, falling leaves in autumn
const DRIFT = 240, drift = points(DRIFT, 0.3, null); drift.material.sizeAttenuation = true; drift.frustumCulled = false;
const DRIFT_LOOK = { spring: { cols: [0xffc8d8, 0xffe4ec, 0xfff6f8, 0xf7a8c0], fall: 0.45, op: 0.9, size: 0.34 }, summer: { cols: [0xfffbe8, 0xfff3c4], fall: -0.05, op: 0.55, size: 0.16 },
  autumn: { cols: [0xf2792e, 0xe8452c, 0xffb347, 0xc9531c, 0xffd93b], fall: 0.9, op: 0.95, size: 0.44 }, winter: { cols: [0xffffff], fall: 0.6, op: 0, size: 0.2 } };
let driftSeason = '';
{ const p = drift.geometry.attributes.position; for (let i = 0; i < DRIFT; i++) p.setXYZ(i, (Math.random() - 0.5) * 70, Math.random() * 14, (Math.random() - 0.5) * 70); }
// rainbows: after rain, when the sun comes out, a big one with a faint second bow outside it,
// and smaller arcs here and there round the sky. Each is one soft band of colour, fading at its feet.
const rainbow = new THREE.Group(); scene.add(rainbow);
const bowMat = (outer) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  uniforms: { uOpacity: { value: 0 }, uIn: { value: 0 }, uOut: { value: 1 }, uFlip: { value: outer ? 1 : 0 } },
  vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uOpacity, uIn, uOut, uFlip; varying vec2 vP;
    vec3 spectrum(float t) { // t 0 = inner (violet) .. 1 = outer (red)
      vec3 c = mix(vec3(0.42, 0.18, 0.77), vec3(0.24, 0.45, 0.95), smoothstep(0.0, 0.2, t));
      c = mix(c, vec3(0.31, 0.75, 0.42), smoothstep(0.2, 0.42, t)); c = mix(c, vec3(1.0, 0.86, 0.24), smoothstep(0.42, 0.62, t));
      c = mix(c, vec3(0.98, 0.52, 0.2), smoothstep(0.62, 0.8, t)); return mix(c, vec3(0.93, 0.27, 0.2), smoothstep(0.8, 1.0, t)); }
    void main() { float r = length(vP), t = clamp((r - uIn) / (uOut - uIn), 0.0, 1.0); if (uFlip > 0.5) t = 1.0 - t;
      float edge = smoothstep(0.0, 0.18, t) * smoothstep(1.0, 0.82, t), feet = smoothstep(0.0, 0.35, vP.y / r);
      gl_FragColor = vec4(spectrum(t), edge * feet * uOpacity); }` });
function bow(R, w, az, dist, y, k, outer = false) {
  const m = new THREE.Mesh(new THREE.RingGeometry(R - w / 2, R + w / 2, 96, 1, 0, Math.PI), bowMat(outer));
  m.material.uniforms.uIn.value = R - w / 2; m.material.uniforms.uOut.value = R + w / 2; m.userData.k = k;
  m.position.set(Math.cos(az) * dist, y, Math.sin(az) * dist); m.lookAt(0, y, 0); rainbow.add(m); return m; }
{ const az = Math.atan2(-12, -20);
  bow(150, 16, az, 240, -40, 0.55); bow(190, 14, az, 250, -40, 0.22, true);   // the main bow and its faint double, colours reversed
  [[70, 9, az + 1.0, 280, -20, 0.38], [95, 10, az - 0.85, 300, -35, 0.32], [48, 7, az + 2.3, 230, -5, 0.3], [120, 12, az + 3.5, 330, -55, 0.28], [60, 8, az - 2.2, 260, -12, 0.3]]
    .forEach(([R, w, a, d, y, k]) => bow(R, w, a, d, y, k)); }
// lightning: a jagged bolt and a flash
const boltGeo = new THREE.BufferGeometry(); boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * 3), 3));
const bolt = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: 0xfffbe0, transparent: true, opacity: 0, fog: false })); scene.add(bolt);
let flash = 0, nextFlash = 3;
function strike() {
  const a = Math.random() * 6.283, r = 70 + Math.random() * 90, x = Math.cos(a) * r, z = Math.sin(a) * r, p = boltGeo.attributes.position;
  for (let i = 0; i < 14; i++) p.setXYZ(i, x + (Math.random() - 0.5) * (i ? 9 : 0), 90 - i * 9, z + (Math.random() - 0.5) * (i ? 9 : 0));
  p.needsUpdate = true; flash = 1; sound.thunder(Math.min(1, (r - 70) / 90));
}
const GREY_DAY = new THREE.Color(0x98a7b8), GREY_NIGHT = new THREE.Color(0x151a2c), HEAT = new THREE.Color(0xfff0c8), WHITE = new THREE.Color(0xffffff);
function setWeatherFx(dt, d, n, t) {
  const wet = Math.min(1, wx.rain + wx.storm), grey = Math.min(1, wx.rain * 0.55 + wx.storm * 0.85 + wx.cloudy * 0.45);
  if (grey > 0.01) sky.lerp(d > 0.5 ? GREY_DAY : GREY_NIGHT, grey * (d > 0.5 ? 0.7 : 0.5));
  if (wx.heat > 0.01) sky.lerp(HEAT, wx.heat * 0.28 * d);
  // lightning
  if (wx.storm > 0.5) { nextFlash -= dt; if (nextFlash <= 0) { strike(); nextFlash = 3 + Math.random() * 9; } }
  flash = Math.max(0, flash - dt * 3.2); bolt.material.opacity = flash > 0.4 ? 1 : 0;
  const fl = settings.flashes ? flash : 0;   // the bolt still shows when flashes are off; the screen does not light up
  if (fl > 0) sky.lerp(WHITE, fl * 0.45);
  scene.background = sky; scene.fog.color.copy(sky); document.body.style.background = `#${sky.getHexString()}`;
  skyDome.update(skyHour, d, sky, { grey, mist: wx.mist, flash: fl, meteors: wx.meteors }, dt, camera);
  scene.fog.near -= wet * 55; scene.fog.far -= wet * 110;
  hemi.intensity = hemi.intensity * (1 - grey * 0.45) + fl * 2.5 + wx.heat * 0.2 * d;
  sun.intensity = sun.intensity * (1 - grey * 0.75) + wx.heat * 0.6 * d;
  cloudMat.color.lerp(d > 0.5 ? new THREE.Color(0x7e8a99) : new THREE.Color(0x10142a), grey * 0.7); cloudMat.emissive.copy(cloudMat.color);
  farCloudMat.color.copy(cloudMat.color).lerp(sky, 0.3 + wx.mist * 0.4); farCloudMat.emissive.copy(farCloudMat.color);
  clouds.rotation.y += dt * wx.wind * 0.03;
  // rain falls around wherever the camera is looking
  const wind = wx.wind * 6 + wx.storm * 4;
  rain.material.opacity = wet * (0.35 + wx.storm * 0.25) * (1 - n * 0.3);
  if (wet > 0.02) { const p = rainGeo.attributes.position, c = controls.target, fall = (24 + wx.storm * 14) * dt;
    for (let i = 0; i < RAIN; i++) { const j = i * 2; let x = p.getX(j) + wind * dt, y = p.getY(j) - fall, z = p.getZ(j);
      if (y < 0) { y = 30 + Math.random() * 10; x = c.x + (Math.random() - 0.5) * 90; z = c.z + (Math.random() - 0.5) * 90; }
      p.setXYZ(j, x, y, z); p.setXYZ(j + 1, x - wind * 0.06, y - 0.8 - wx.storm * 0.4, z); }
    p.needsUpdate = true; }
  // leaves blown about in the wind
  leaves.material.opacity = wx.wind * 0.95;
  if (wx.wind > 0.02) { const p = leaves.geometry.attributes.position;
    for (let i = 0; i < LEAVES; i++) { let x = p.getX(i) + dt * (9 + (i % 5)), y = p.getY(i) + Math.sin(t * 3 + i) * dt * 1.5, z = p.getZ(i) + Math.sin(t + i * 0.7) * dt * 2;
      if (x > 55) { x = -55; y = 1 + Math.random() * 14; z = (Math.random() - 0.5) * 100; } p.setXYZ(i, x, y, z); }
    p.needsUpdate = true; }
  { const season = town.town.userData.season || 'summer', L = DRIFT_LOOK[season] || DRIFT_LOOK.summer;
    if (season !== driftSeason) { driftSeason = season; const c = drift.geometry.attributes.color; for (let i = 0; i < DRIFT; i++) { const k = new THREE.Color(L.cols[i % L.cols.length]); c.setXYZ(i, k.r, k.g, k.b); } c.needsUpdate = true; drift.material.size = L.size; }
    drift.material.opacity += ((L.op * (1 - wx.rain * 0.7) * (0.35 + d * 0.65)) - drift.material.opacity) * Math.min(1, dt);
    drift.visible = drift.material.opacity > 0.02;
    if (drift.visible) { drift.position.set(controls.target.x, 0, controls.target.z); const p = drift.geometry.attributes.position, w = wx.wind + wx.storm * 0.7;
      for (let i = 0; i < DRIFT; i++) { let x = p.getX(i) + (Math.sin(t * 0.9 + i) * 0.6 + w * 5) * dt, y = p.getY(i) - (L.fall + Math.sin(t * 1.7 + i * 1.3) * 0.25) * dt, z = p.getZ(i) + Math.cos(t * 0.7 + i * 0.5) * 0.5 * dt;
        if (y < 0 || y > 16) y = y < 0 ? 14 : 0.2; if (x > 35) x -= 70; if (x < -35) x += 70; if (z > 35) z -= 70; if (z < -35) z += 70; p.setXYZ(i, x, y, z); }
      p.needsUpdate = true; } }
  // snow settles on rooftops and tree tops in winter
  snowCover.value += ((driftSeason === 'winter' ? 0.85 : 0) + wx.snow * 0.15 - snowCover.value) * Math.min(1, dt * 0.3);
  // snow drifts sideways in the wind too
  if (wx.snow > 0.02 && wx.wind > 0.02) { const p = snow.geometry.attributes.position; for (let i = 0; i < SNOW; i++) p.setX(i, ((p.getX(i) + wx.wind * 5 * dt + 40) % 80) - 40); }
  rainbow.children.forEach(m => { m.material.uniforms.uOpacity.value = wx.rainbow * d * m.userData.k * 1.4; }); rainbow.visible = wx.rainbow * d > 0.01;
  town.setWind(wx.wind + wx.storm * 0.7, t);
  flutter.uT.value = t; flutter.uW.value += (Math.min(1, wx.wind + wx.storm * 0.7) - flutter.uW.value) * Math.min(1, dt);   // bunting and flags
}

// ---- live state: the real mind over WebSocket, or a stand-in in this browser ----------
let now = null, local = null, fails = 0, lifeVersion = -1, lifeData = null, socket = null, myId = null;
const chatLog = [];
const onChat = item => { if (item.kind === 'nena' && item.to?.includes(myName())) { sound.blip(); feelings.feel('happy', 3); } else if (item.kind !== 'nena') feelings.feel('surprised', 1.2); chatLog.push(item); if (chatLog.length > 200) chatLog.shift(); if (openPanel === 'chat') renderChat(); else if (item.kind === 'nena' && item.to?.includes(myName())) $('chat-dot').hidden = false; };
const sendMind = m => { if (socket?.readyState === 1) socket.send(JSON.stringify(m)); };
const feed = [];
const target = new THREE.Vector3(PLACES.home.x, 0, PLACES.home.z);
// Her position arrives a few times a second. Between updates she carries on at the speed she was going,
// so walking and riding glide instead of surging forward and easing off each time.
const lastPos = target.clone(), vel = new THREE.Vector3(); let lastPosAt = performance.now(), sincePos = 0;
const api = (path, opts) => fetch(MIND + path, opts).then(r => r.json());
function startStandIn() {
  if (local) return;
  local = startLocalMind(item => { feed.push(item); feelings.fromFeed(item); if (openPanel === 'feed') show('feed'); }, onChat);
  chatLog.length = 0; chatLog.push(...local.chat);
  feed.length = 0; feed.push(...local.feed); apply(local.now(), true);
  $('offline').textContent = "Nena's own mind isn't online yet. This is a stand-in running in your browser, just for you."; $('offline').hidden = freeCam;
  if (local.away?.hours > 3) {   // you've been gone a while: a line about what she did, instead of the notice you've already seen
    const w = local.away, bits = [w.best && `she ${w.best.split('. ')[0]}`, w.found > 0 && `gave the museum ${w.found} new thing${w.found > 1 ? 's' : ''}`, w.letter && 'wrote you a letter'].filter(Boolean);
    $('offline').hidden = true; if (bits.length) setTimeout(() => toast(`While you were away, ${bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits.at(-1)}` : bits[0]}.`), 4000); }
  setTimeout(() => { $('offline').hidden = true; }, 9000);   // the status card keeps saying so after this
}
// A page served over https may not open an insecure ws:// connection (browsers refuse outright),
// so with no secure mind address configured the stand-in starts straight away.
const mindReachable = !(location.protocol === 'https:' && MIND.startsWith('http:'));
function connect() {
  if (!mindReachable) { startStandIn(); return; }
  let opened = false, ws;
  try { ws = new WebSocket(MIND.replace(/^http/, 'ws')); } catch { startStandIn(); setTimeout(connect, 30000); return; }
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'hello') { myId = m.you; feed.length = 0; feed.push(...m.feed); chatLog.length = 0; chatLog.push(...(m.chat || [])); apply(m.now, true); if (openPanel === 'chat') renderChat(); }
    if (m.type === 'chat') onChat(m.item);
    if (m.type === 'now') apply(m.now);
    if (m.type === 'care') cared(m.r);
    if (m.type === 'feed') { feed.push(m.item); feelings.fromFeed(m.item); if (openPanel === 'feed') show('feed'); }
  };
  ws.onopen = () => { opened = true; fails = 0; socket = ws; ws.send(JSON.stringify({ type: 'hello', name: myName() })); if (local) { local.stop(); local = null; } $('offline').hidden = true; };
  ws.onclose = () => {
    socket = null; if (!opened) fails++;
    if (fails >= 2 || opened) startStandIn();
    setTimeout(connect, local ? 30000 : 2500);
  };
  ws.onerror = () => ws.close();
}
// start once this whole file has run: on https the stand-in starts straight away, and it
// uses things declared further down (the open panel, season names)
setTimeout(connect, 0);
setInterval(() => { if (local) apply(local.now()); }, 200);
$('status').onclick = () => $('status').classList.toggle('open');
const chartInfo = (extra = {}) => ({ flyTo: flyToIsle, islets: lifeData?.islets || [], far: Object.keys(lifeData?.farVisited || {}), at: (({ x, z }) => ({ x, z }))(nena.root.position), heading: now?.heading, cam: freeCam ? { x: camera.position.x, z: camera.position.z, yaw: 0 } : null, ...extra });
$('map-btn').onclick = () => (chartOpen() ? closeChart() : openChart(chartInfo()));
$('offline').onclick = () => { $('offline').hidden = true; };   // on phones the card starts small

const NEED_COLORS = { fullness: '#f2792e', energy: '#ffd93b', wonder: '#6a2fc4', joy: '#ff7fa3', calm: '#2fc6b3' };
const NEED_ICONS = { fullness: '🍙', energy: '⚡', wonder: '✨', joy: '💗', calm: '🍃' };
$('needs').innerHTML = NEEDS.map(k => `<div class="need" id="needbox-${k}" role="meter" aria-label="${k}" aria-valuemin="0" aria-valuemax="100"><svg aria-hidden="true" viewBox="0 0 40 40"><circle class="track" cx="20" cy="20" r="16"/><circle class="fill" id="need-${k}" cx="20" cy="20" r="16" stroke="${NEED_COLORS[k]}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="50"/></svg><span aria-hidden="true">${NEED_ICONS[k]}</span><small aria-hidden="true">${k[0].toUpperCase() + k.slice(1)}</small></div>`).join('');
const MOOD_FACES = { content: '🙂', curious: '🧐', delighted: '🤩', happy: '😊', hungry: '😋', 'put out': '😤', restless: '😣', sleepy: '🥱', asleep: '😴', unsettled: '😟', 'a little flat': '😔' };
const WEATHER_ICONS = { clear: '☀️', cloudy: '☁️', rain: '🌧️', storm: '⛈️', wind: '🌬️', heat: '🔥', rainbow: '🌈', snow: '❄️', mist: '🌫️', aurora: '🌌', meteors: '🌠' };
// the moon goes round its phases every eight days (full on day 4, 12, 20...)
const moonPhase = day => (((day ?? 1) % 8) + 8) % 8 / 8;
const moonFace = day => ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'][Math.round(moonPhase(day) * 8) % 8];
const SEASON_ICONS = { spring: '🌸', summer: '🌿', autumn: '🍂', winter: '❄️' };
const DOING_ICONS = [[/sleep|nap/, '💤'], [/eat|cook|bake|cookie|cocoa|lolly|drink/, '🍪'], [/fish/, '🎣'], [/read|library|letter/, '📖'], [/draw|paint|art|craft|compose|tune|record/, '🎨'], [/storm|rain/, '⛈️'], [/star|observ|sky|cloud|gaze|wish/, '🔭'], [/garden|flower|plant|crop|harvest|weed|tree/, '🌱'], [/swim|dive|boat|sea|beach|sunbathe/, '🌊'], [/film|cinema/, '🎬'], [/museum|fossil|dig/, '🦴'], [/buy|sell|shop|clothes|turnip|trade/, '🛍️'], [/chat|greet|friend|camper|hobby|gift/, '💬'], [/photo/, '📷'], [/snowman/, '⛄'], [/kite/, '🪁'], [/coin/, '🪙'], [/walk|wander|way|riding|going/, '👣']];
const doingIcon = (a = {}) => { const s = `${a.action || ''} ${a.label || ''}`; for (const [re, ic] of DOING_ICONS) if (re.test(s)) return ic; return '💭'; };
const clockText = h => { const hh = Math.floor(h) % 24, mm = String(Math.floor((h % 1) * 60)).padStart(2, '0'); return settings.clock24 ? `${String(hh).padStart(2, '0')}:${mm}` : `${hh % 12 || 12}:${mm} ${hh < 12 ? 'am' : 'pm'}`; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
import { voice } from '../../shared/voice.js';

// ---- looking after her (care.js, shared/care.js) ----
let careT = 0, calledFor = 0; const TITLE = document.title;
const doCare = (what, arg) => { if (local) cared(local.care(what, arg)); else if (socket?.readyState === 1) sendMind({ type: 'care', do: what, arg: arg || '' }); else careUI?.result({ ok: false, say: 'She cannot hear you just now. Try again in a moment.' }); };
function cared(r) {
  if (!r) return; careUI?.result(r);
  if (r.ok) { careT = elapsed + 4; careFx(r.fx); if (r.feel) feelings.feel(r.feel, 4); sound[r.up ? 'stamp' : 'blip']?.(); if (!/^\(/.test(r.say)) nenaSays(r.say); if (local) apply(local.now()); }
  else if (r.feel) { careT = elapsed + 3; feelings.feel(r.feel, 3); nenaSays(r.say); }
  if (r.up && !careUI?.isOpen) toast(`You and Nena: ${r.up.name}. She has written you a letter.`);
}
const FX = { heart: ['💛', '💗'], food: ['✨', '🍴'], star: ['⭐', '✨'], bubble: ['🫧', '🫧', '💧'], moon: ['🌙', '💤'] };
function careFx(kind) {   // little symbols floating up from where she is on the screen
  if (!FX[kind] || settings.calm) return; const v = nena.root.position.clone(); v.y += 1.8; v.project(camera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return;
  for (let i = 0; i < 6; i++) { const e = document.createElement('i'); e.className = 'care-fx'; e.setAttribute('aria-hidden', 'true'); e.textContent = pickOf(FX[kind]); e.style.left = `${(v.x * 0.5 + 0.5) * innerWidth + (Math.random() - 0.5) * 90}px`; e.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight + (Math.random() - 0.5) * 40}px`; e.style.animationDelay = `${i * 0.12}s`; document.body.append(e); setTimeout(() => e.remove(), 2200); }
}
const WANT_ICON = { snack: '🐟', play: '🎲', cuddle: '💛', wash: '🫧', tuck: '🌙', medicine: '🥄' }, wantBub = document.createElement('button');   // what she'd like, over her head: tap it to give it to her
wantBub.id = 'want-bub'; wantBub.type = 'button'; wantBub.hidden = true; wantBub.tabIndex = -1; wantBub.setAttribute('aria-hidden', 'true');   // (the heart button says the same to screen readers)
wantBub.innerHTML = '<span></span>'; wantBub.onclick = () => careUI?.open(wantBub.dataset.kind); $('world-view').append(wantBub);
function placeWant(pos) {
  const w = now?.care?.want; if (!w || !WANT_ICON[w.kind] || now.care.status === 'away' || walk?.on || careUI?.isOpen || chartOpen()) { wantBub.hidden = true; return; }
  scr.set(pos.x, pos.y + 1.9, pos.z).project(camera); const x = (scr.x * 0.5 + 0.5) * innerWidth, y = (-scr.y * 0.5 + 0.5) * innerHeight;
  if (scr.z > 1 || x < 10 || x > innerWidth - 60 || y < 40 || y > innerHeight - 90) { wantBub.hidden = true; return; }
  if (wantBub.dataset.kind !== w.kind) { wantBub.dataset.kind = w.kind; wantBub.firstChild.textContent = WANT_ICON[w.kind]; }
  const near = Math.max(0, 1 - camera.position.distanceTo(pos) / 60) * 34; wantBub.hidden = false; wantBub.style.transform = `translate(${Math.round(x + 10 + near)}px, ${Math.round(y - 18)}px)`;
}
function careNews(n) {
  if (qs.has('want') && n.care) n.care = { ...n.care, want: { id: 1, kind: qs.get('want'), say: 'please?' } };   // preview
  const c = n.care; careUI?.update(c, n.needs, n.day, n.night); if (!c) return;
  nena.setGrime(c.tidy < 0.18 ? 2 : c.tidy < 0.42 ? 1 : 0);
  const w = WANTS[c.want?.kind] ? c.want : null; document.title = w && c.status !== 'away' ? `${w.kind === 'tuck' ? 'Nena needs tucking in' : `Nena would like ${WANTS[w.kind].label}`} · Nena's World` : TITLE;
  if (w && w.id !== calledFor && c.status !== 'away') { calledFor = w.id; if (w.kind !== 'tuck') { nenaSays(w.say); sound.blip?.(); } }   // she calls once; the dot on the heart stays till you come
}

async function refreshLife() {
  try { lifeData = local ? local.life() : await api('/api/life'); checkLetters(); noticeStamps(lifeData.stamps || []); dyn.setDecor(lifeData.decorList || [], now?.day || 1); town.setOwned(qs.has('owned') ? { boat: 1, cabin: 1 } : lifeData.owned); town.setKeepsakes(lifeData.postcards || [], lifeData.items?.gift || 0); if (openPanel === 'things' || openPanel === 'makes') show(openPanel); } catch {}
}
function apply(n, snap) {
  now = n;
  { const t = performance.now(), gap = (t - lastPosAt) / 1000;
    if (n.pos.x !== lastPos.x || n.pos.z !== lastPos.z) {
      const v = new THREE.Vector3(n.pos.x - lastPos.x, 0, n.pos.z - lastPos.z).divideScalar(Math.max(0.05, gap));
      vel.copy(snap || v.length() > 12 || n.activity?.phase !== 'walking' ? v.set(0, 0, 0) : v);   // a jump (teleport, first load) or standing: no carrying on
      lastPos.set(n.pos.x, 0, n.pos.z); lastPosAt = t; sincePos = 0;
    } else if (gap > 0.6) vel.set(0, 0, 0); }
  target.set(n.pos.x, 0, n.pos.z);
  if (snap) nena.root.position.copy(target);
  const upcoming = n.event ? `${n.event.name} is on!` : (todaysEvent(n.day) ? `${todaysEvent(n.day).name} today` : '');
  skyDome.setMoonPhase(qs.has('moon') ? Number(qs.get('moon')) : moonPhase(n.day));
  { const w = qs.get('weather') || n.weather; $('clock').innerHTML = `<span>Day ${n.day}</span><span>${SEASON_ICONS[n.season] || ''} ${cap(n.season)} ${n.dayOfSeason}/7</span><span>${n.night ? moonFace(n.day) : '🕑'} ${clockText(n.hour)}</span><span>${WEATHER_ICONS[w] || ''} ${WET.has(w) && front.p !== null && front.p < -0.05 ? `${cap(w)} on the way` : cap(WEATHER_WORDS[w] || w)}</span>`; }
  $('mood').textContent = `${MOOD_FACES[n.mood] || '🙂'} ${n.mood}`;
  $('doing-ico').textContent = doingIcon(n.activity);
  { const pr = n.activity.phase === 'doing' && n.activity.progress > 0; $('doing-bar').hidden = !pr; if (pr) $('doing-bar').firstChild.style.width = `${Math.round(n.activity.progress * 100)}%`; }
  $('event').textContent = upcoming; $('event').hidden = !upcoming;
  { const v = n.activity.anim === 'voyage' && n.activity.phase === 'doing' ? voyagePose(n.activity) : null;
    $('doing').textContent = v ? v.text : n.activity.label + (n.activity.detail && n.activity.phase === 'doing' ? `: ${n.activity.detail}` : ''); }
  $('thought').textContent = n.thought ? `"${voice(n.thought)}"` : '';
  $('coins').innerHTML = `<i class="coin"></i>${n.coins}`;
  { const m = $('mind'); m.textContent = n.mind.local ? 'stand-in mind' : n.mind.model ? 'her own mind' : 'scripted mind'; m.className = n.mind.local ? 'standin' : n.mind.model ? 'live' : 'scripted';
    m.title = n.mind.local ? 'Her own mind is not online yet: a stand-in is running in your browser' : n.mind.model ? `Mind: ${n.mind.model} (last choice: ${n.mind.source})` : 'Scripted fallback: no model connected yet'; }
  for (const k of NEEDS) { const v = Math.round(n.needs[k] * 100); $(`need-${k}`).setAttribute('stroke-dashoffset', 100 - v); const b = $(`needbox-${k}`); b.title = `${cap(k)}: ${v}%`; b.setAttribute('aria-valuenow', v); b.setAttribute('aria-valuetext', `${v}%`); b.classList.toggle('low', v < 25); }
  updateChart({ at: n.activity.anim === 'sail' && n.activity.phase === 'doing' && n.activity.islet != null ? isletPos(n.activity.islet) : n.activity.anim === 'voyage' && n.activity.phase === 'doing' ? (({ x, z }) => ({ x, z }))(nena.root.position) : n.pos, heading: n.heading, far: Object.keys(lifeData?.farVisited || {}) });
  town.flag.rotation.z = n.mail ? 0 : -1.4; town.flag.position.y = n.mail ? 1.5 : 1.25;
  nena.setScarf(SCARVES[n.look.scarf] ?? SCARVES[0]);
  // what she wears depends on the weather as well as her wardrobe
  const w = qs.get('weather') || n.weather, wet = w === 'rain' || w === 'storm', ownHat = HATS[n.look.hat || 0], ownGlasses = GLASSES[n.look.glasses || 0];
  const hat = qs.get('hat') || (wet ? 'umbrella hat' : w === 'snow' && ownHat === 'none' ? 'pom-pom hat' : w === 'heat' && ownHat === 'none' ? 'sun hat' : ownHat);
  const glasses = qs.get('glasses') || (n.night || wet ? 'none' : w === 'heat' && ownGlasses === 'none' ? 'round sunglasses' : ownGlasses);
  nena.setHat(hat); nena.setGlasses(glasses); nena.setWeather(w === 'wind' ? 1 : w === 'storm' ? 0.8 : 0, wet);
  town.setHouse(n.look.house, n.look.level);
  town.setIsland(n.look.flag, n.painter, n.crops);
  parked.visible = !n.activity.ride;
  dyn.setCamper(qs.has('camper') ? CAMPERS.find(c => c.name === qs.get('camper') || c.kind === qs.get('camper')) || n.camper : n.camper);   // ?camper= previews a traveller
  const vs = n.visitors || []; $('visitors').textContent = vs.length ? `${vs.length} visitor${vs.length > 1 ? 's' : ''} here${vs.length < 5 ? ': ' + vs.map(v => v.name).join(', ') : ''}. Double-click the ground to fly your gull there, or say hello in Chat.` : ''; $('visitors').hidden = !vs.length;
  town.setAway(n.activity.phase === 'doing' && n.activity.anim === 'sail' ? n.activity.islet ?? 0 : null);
  dyn.setSpots(n.spots || []);
  careNews(n);
  if (n.lifeVersion !== lifeVersion) { lifeVersion = n.lifeVersion; refreshLife(); }
  if (lifeData?.drawings?.length) town.setEasel(lifeData.drawings[lifeData.drawings.length - 1]);
}

// ---- panels ------------------------------------------------------------------
let openPanel = null;
const letterKey = l => l.day + (l.k || 0) / 10;   // the letters about friendship (k) can share a day with the weekly one
const lettersRead = () => { try { return Number(localStorage.getItem('nena-letters-read')) || 0; } catch { return 0; } };
let letterSeen = null;
function checkLetters() {   // a dot on the Letters app (and the phone) while there's one you haven't opened; a note when a new one arrives
  try { checkLettersNow(); } catch {}   // (the phone may not be made yet on the first update)
}
function checkLettersNow() {
  const newest = lifeData?.letters?.[0]; const unread = !!newest && letterKey(newest) > lettersRead();
  phone?.letterDot(unread); phone?.badge(unread || !$('chat-dot').hidden);
  if (newest && letterSeen !== null && letterKey(newest) !== letterSeen && unread) toast('Nena wrote you a letter. It is in the phone, under Letters.');
  if (newest) letterSeen = letterKey(newest); else if (letterSeen === null) letterSeen = 0;
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const myName = () => { let n = localStorage.getItem('nena-name'); if (!n) { const a = ['soft', 'quiet', 'brave', 'tiny', 'sunny', 'frosty'], b = ['Snow', 'Pebble', 'Fish', 'Star', 'Mitten', 'Wave']; n = a[Math.random() * 6 | 0] + b[Math.random() * 6 | 0] + (10 + Math.random() * 90 | 0); localStorage.setItem('nena-name', n); } return n; };
const md = t => esc(t).replace(/^#+ (.*)$/gm, '<h3>$1</h3>').replace(/^- (.*)$/gm, '<div class="entry">$1</div>').replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
const feedHtml = () => [...feed].reverse().map(i => i.result
  ? `<div class="entry result">${esc(voice(i.label))}.<div class="dim">day ${i.day}, ${clockText(i.hour)}</div></div>`
  : `<div class="entry"><b>${esc(cap(i.label))}${i.detail ? `: ${esc(i.detail)}` : ''}</b>${esc(voice(i.reason))}<div class="dim">day ${i.day}, ${clockText(i.hour)} · ${esc(i.source)}</div></div>`).join('') || '<p>Nothing yet.</p>';
const standIn = '<p class="dim">This needs her real mind, which is not online yet.</p>';

// Belongings and Creations: tabs, item tiles and icons
const panelTab = { things: 'pockets', makes: 'drawings' };
const tabs = (panel, list) => `<div class="tabs-wrap"><button class="tabs-more left" aria-label="More tabs to the left" tabindex="-1">‹</button><div class="tabs">${list.map(([k, label]) => `<button class="${panelTab[panel] === k ? 'on' : ''}" data-tab="${k}">${label}</button>`).join('')}</div><button class="tabs-more right" aria-label="More tabs to the right" tabindex="-1">›</button></div>`;
const wireTabs = panel => {
  const body = $('panel-body'); body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { panelTab[panel] = b.dataset.tab; show(panel); });
  const wrap = body.querySelector('.tabs-wrap'), row = wrap?.querySelector('.tabs'); if (!row) return;
  const upd = () => { wrap.classList.toggle('more-right', row.scrollLeft + row.clientWidth < row.scrollWidth - 4); wrap.classList.toggle('more-left', row.scrollLeft > 4); };
  row.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
  wrap.querySelector('.tabs-more.right').onclick = () => row.scrollBy({ left: 160, behavior: 'smooth' }); wrap.querySelector('.tabs-more.left').onclick = () => row.scrollBy({ left: -160, behavior: 'smooth' });
  const on = row.querySelector('.on'); if (on) row.scrollLeft = Math.max(0, on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2); requestAnimationFrame(upd); };
const ICONS = { fruit: '🍎', veg: '🥕', shell: '🐚', 'sea glass': '🔹', stick: '🥢', stone: '🪨', ore: '⛏️', clay: '🟤', wood: '🪵', weeds: '🌿', gift: '🎁', sapling: '🌱', 'flower seeds': '🌼', 'hum seed': '🌰', mushroom: '🍄', 'blossom petals': '🌸', snowflake: '❄️', furnishing: '🪑',
  dates: '🌴', 'cactus fruit': '🌵', 'wild berries': '🫐', honeycomb: '🍯', 'ice fish': '🐟', 'snow berries': '🍒', obsidian: '🖤', 'fire opal': '💎', 'sand glass': '⏳', 'glow moss': '🌿', 'silver bark': '🪵', 'fairy dust': '✨', 'giant acorn': '🌰', 'clear ice': '🧊', 'old coins': '🪙', pearl: '🦪', 'sunken tile': '🔶',
  bench: '🪑', lantern: '🏮', cairn: '🪨', 'shell arch': '🐚', birdbath: '⛲', scarecrow: '🌾', signpost: '🪧', campfire: '🔥', 'wind chime': '🎐', 'log stool': '🪵', 'stepping stones': '🪨', 'clay pot': '🏺', 'stick fence': '🚧', 'blossom wreath': '💐', 'mushroom stool': '🍄', 'snow globe': '🔮', 'pearl lamp': '💡', 'gold trophy': '🏆', flowers: '🌷', tree: '🌳', 'coin tree': '🪙', 'singing stone': '🎶' };
Object.assign(ICONS, { squid: '🦑', lanternfish: '🐠', 'golden trout': '🐠', 'moon ray': '🐋', ladybird: '🐞', 'blue butterfly': '🦋', cricket: '🦗', 'stag beetle': '🪲', firefly: '✨', 'snow moth': '🦋', 'pond skater': '🦟', 'emerald dragonfly': '🪰',
  'sea star': '⭐', urchin: '🟣', scallop: '🐚', 'sea cucumber': '🥒', 'pearl oyster': '🦪', ammonite: '🐌', trilobite: '🪲', 'fern imprint': '🌿', 'old tooth': '🦷', 'giant feather': '🪶', 'tiny skull': '💀' });
const CAT_ICON = { fish: '🐟', bug: '🐞', sea: '🐚', fossil: '🦴', art: '🖼️' };
const itemIcon = (k, kind) => icon(k, kind);
const TREASURE = new Set(TRIP_ISLES.flatMap(i => i.resources || []).filter(k => !FORAGE.includes(k)));
const itemGroup = k => FORAGE.includes(k) || ['fruit', 'veg'].includes(k) || SPECIES[k]?.cat === 'fish' ? 'Food' : TREASURE.has(k) ? 'Treasures' : /seed|sapling/.test(k) ? 'Seeds and plants' : SPECIES[k] ? 'Collectables' : ['shell', 'sea glass', 'stick', 'stone', 'ore', 'clay', 'wood', 'weeds', 'blossom petals', 'snowflake'].includes(k) ? 'Materials' : 'Made and found';
const tile = (k, n, kind, cls = '') => `<div class="tile ${cls}" title="${esc(k)}"><span>${itemIcon(k, kind)}</span>${n ? `<b>${n}</b>` : ''}<small>${esc(k)}</small></div>`;
const dishIcon = d => { d = d.toLowerCase(); if (/cake|tart|crumble|bake|pancake/.test(d)) return icon('cake'); if (/soup|stew|tea/.test(d)) return icon('soup'); const hit = [...Object.keys(SPECIES), ...FORAGE, 'mushroom', 'fruit', 'veg'].filter(k => d.includes(k)).sort((a, b) => b.length - a.length)[0]; return icon(hit || 'dish'); };

async function show(name) {
  if ($('panel').hidden) lastFocus = document.activeElement;
  openPanel = name; $('panel').hidden = false; $('panel').setAttribute('aria-label', name);
  const body = $('panel-body');
  try {
    if (name === 'letters') {   // her letters to you: one at the end of each week, and a first one after her first day
      const ls = lifeData?.letters || [], para = t => t.split('\n\n').map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
      const list = () => { body.innerHTML = `<h2>Letters</h2>` + (ls.length
        ? `<p class="dim">Nena writes to you at the end of every week.</p><div class="letters">${ls.map((l, i) => `<button type="button" class="letter-card${letterKey(l) > lettersRead() ? ' new' : ''}" data-i="${i}"><span class="lc-top"><b>${esc(l.title)}</b><small>Day ${l.day}</small></span><span class="lc-peek">${esc((l.text.split('\n\n')[1] || '').slice(0, 96))}…</span></button>`).join('')}</div>`
        : `<p>No letters yet.</p><p class="dim">Nena writes her first letter after her first full day on the island, and then one at the end of every week.</p>`);
        for (const c of body.querySelectorAll('.letter-card')) c.onclick = () => read(ls[+c.dataset.i]); };
      const read = l => { body.innerHTML = `<button type="button" class="inline" id="letters-back">‹ All letters</button><article class="letter-paper" aria-label="${esc(l.title)}"><h2>${esc(l.title)}</h2><small>Day ${l.day}</small>${para(l.text)}</article>`;
        $('letters-back').onclick = () => { list(); body.querySelector('.letter-card')?.focus(); }; $('letters-back').focus();
        if (letterKey(l) > lettersRead()) { try { localStorage.setItem('nena-letters-read', String(Math.max(...ls.map(letterKey)))); } catch {} } checkLetters(); };
      list(); return;
    }
    if (name === 'diary') {
      if (local) { body.innerHTML = `<h2>Her diary</h2>${standIn}${feedHtml()}`; return; }
      const days = await api('/api/diary');
      body.innerHTML = `<h2>Her diary</h2>` + (days.length ? days.map(d => md(d.text)).join('') : '<p>Nothing written yet.</p>');
    } else if (name === 'feed') {
      body.innerHTML = `<h2>Lately</h2><p class="dim">Every choice she makes, with her reason, and what came of it.</p>${feedHtml()}`;
    } else if (name === 'things') {
      const l = lifeData; if (!l) { body.innerHTML = '<h2>Belongings</h2><p>Nothing yet.</p>'; return; }
      const tab = panelTab.things, got = Object.values(l.museum).reduce((t, a) => t + a.length, 0);
      let html = '';
      if (tab === 'pockets') {
        const groups = {}; for (const [k, v] of Object.entries(l.items)) (groups[itemGroup(k)] ||= []).push([k, v]);
        html = `${l.hot ? `<div class="banner">${icon('shop')} The shop pays double for <b>${esc(l.hot)}</b> today</div>` : ''}
          ${['Food', 'Treasures', 'Materials', 'Seeds and plants', 'Made and found', 'Collectables'].filter(g => groups[g]).map(g => `<h3>${g}</h3><div class="tiles">${groups[g].sort((a, b) => b[1] - a[1]).map(([k, v]) => tile(k, v)).join('')}</div>`).join('') || '<p class="dim">Her pockets are empty.</p>'}
          ${Object.keys(l.golden || {}).length ? `<h3>Golden tools</h3><div class="tiles">${Object.keys(l.golden).map(k => tile(`golden ${k}`)).join('')}</div>` : ''}
          ${l.turnips.n ? `<h3>Turnips</h3><div class="card-row">${icon('turnip')} Holding <b>${l.turnips.n}</b> bought at ${l.turnips.paid}. Today's price: <b>${l.turnipPrice}</b> ${l.turnipPrice > l.turnips.paid ? '(up)' : '(down)'}</div>` : ''}`;
      } else if (tab === 'collections') {
        html = `<div class="card-row big"><span>${icon('museum')} Museum</span><b>${got}/${l.total}</b></div><div class="meter"><i style="width:${got / l.total * 100}%"></i></div>
          ${Object.entries(CATS).map(([cat, label]) => { const all = Object.keys(SPECIES).filter(k => SPECIES[k].cat === cat), has = l.museum[cat] || [];
            return `<h3>${label} <span class="dim">${has.length}/${all.length}</span></h3><div class="tiles small">${all.map(k => has.includes(k) ? tile(k, 0, '', SPECIES[k].rare ? 'rare' : '') : '<div class="tile unknown"><span class="q">?</span></div>').join('')}</div>`; }).join('')}
          <h3>Flower colours <span class="dim">${l.blooms.length}/${Object.keys(BLOOMS).length}</span></h3><div class="swatches">${Object.keys(BLOOMS).map(k => l.blooms.includes(k) ? `<span title="${k}"><i style="background:#${BLOOMS[k].toString(16).padStart(6, '0')}"></i>${k}</span>` : '<span class="dim"><i></i>?</span>').join('')}</div>
          <h3>Star chart <span class="dim">${(l.sky || []).length}/${SKY_LIST.length + SKY_RARE.length}</span></h3><div class="chips-list">${(l.sky || []).map(x => `<span>${icon('star')} ${esc(x)}</span>`).join('') || '<span class="dim">Nothing spotted yet</span>'}</div>
          <h3>Records <span class="dim">${l.songs.length}</span></h3><div class="chips-list">${l.songs.map(x => `<span>${icon('record')} ${esc(x)}</span>`).join('') || '<span class="dim">None yet</span>'}</div>
          <h3>Stamps <span class="dim">${l.stamps.length}/${STAMPS.length}</span></h3><p><button class="inline" id="to-stamps">Open her stamp book</button></p>`;
      } else if (tab === 'wardrobe') {
        const look = now?.look || {};
        html = `<h3>Hats</h3><div class="tiles">${(l.hats || [0]).filter(i => i).map(i => tile(HATS[i], 0, 'wear', i === look.hat ? 'worn' : '')).join('') || '<p class="dim">No hats yet. The clothes shop sells them.</p>'}</div>
          <h3>Sunglasses</h3><div class="tiles">${(l.glasses || [0]).filter(i => i).map(i => tile(GLASSES[i], 0, 'wear', i === look.glasses ? 'worn' : '')).join('') || '<p class="dim">None yet.</p>'}</div>
          <h3>Scarf</h3><div class="swatches">${SCARVES.map((c, i) => `<span class="${i === look.scarf ? 'on' : ''}"><i style="background:#${c.toString(16).padStart(6, '0')}"></i>${i === look.scarf ? 'wearing' : ''}</span>`).join('')}</div>
          <p class="dim">Gold outline: what she is wearing now.</p>`;
      } else if (tab === 'home') {
        html = `<div class="home-card"><div class="house-lv">${[1, 2, 3].map(n => `<i class="${n <= l.house.level ? 'on' : ''}">${icon('house')}</i>`).join('')}</div><b>House level ${l.house.level} of 3</b>
            ${l.loan ? `<div class="meter"><i style="width:${l.house.paid / l.loan * 100}%"></i></div><small>${l.house.paid} of ${l.loan} coins paid toward the next</small>` : '<small>As big as it gets.</small>'}</div>
          ${l.goal ? `<div class="home-card"><b>Saving up for ${esc(l.goal.name)}</b><div class="meter"><i style="width:${Math.min(100, l.goal.saved / l.goal.cost * 100)}%"></i></div><small>${l.goal.saved} of ${l.goal.cost} coins in the jar</small></div>` : ''}
          <div class="stat-grid">${[['coin', l.coins, 'coins'], ['cosiness', l.cosy, 'cosiness'], ['outside', l.decor, 'things placed outside'], ['photos', l.photos, 'photos taken'], ['rides', l.rides, 'robot rides'], ['stamps', l.stamps.length, 'stamps']].map(([i, v, t]) => `<div><span>${icon(i)}</span><b>${v}</b><small>${t}</small></div>`).join('')}</div>
          ${l.tune ? `<h3>Island tune</h3><div class="card-row">${icon('record')} ${esc(l.tune)}</div>` : ''}`;
      } else if (tab === 'travels') {
        const far = l.farVisited || {};
        html = `<h3>By balloon <span class="dim">${TRIP_ISLES.filter(i => far[i.id]).length}/${TRIP_ISLES.length}</span></h3><div class="travel">${TRIP_ISLES.map(isl => `<div class="${far[isl.id] ? 'been' : ''}"><span>${icon({ ember: 'ember', wood: 'wood_isle', glass: 'glass', bloom: 'bloom_isle', ruin: 'hotel_isle', pompom: 'pompom_isle', pavilion: 'quarry_isle' }[isl.id])}</span><b>${esc(cap(isl.name))}</b><small>${far[isl.id] ? `visited ${far[isl.id]} time${far[isl.id] > 1 ? 's' : ''}` : 'not yet'}</small></div>`).join('')}</div>
          <h3>Islets <span class="dim">${l.islets.length}/${ISLETS.length}</span></h3><div class="travel">${ISLETS.map(isl => `<div class="${l.islets.includes(isl.name) ? 'been' : ''}"><span>${icon('islet')}</span><b>${esc(isl.name)}</b><small>${l.islets.includes(isl.name) ? 'rowed to' : 'not yet'}</small></div>`).join('')}</div>
          <h3>Travellers met <span class="dim">${l.metCampers.length}/${CAMPERS.length}</span></h3><div class="travel">${CAMPERS.map(c => { const met = l.metCampers.includes(c.name), home = TOWN_ISLANDS.find(t => t.id === c.home); return `<div class="${met ? 'been' : ''}"><span>${icon(c.kind)}</span><b>${met ? esc(c.name) : '?'}</b><small>${met ? `the ${esc(c.kind)}, from ${esc(home?.name || 'far off')}` : 'not met yet'}</small></div>`; }).join('')}</div>
          ${l.camper ? `<div class="banner">${icon('tent')} ${esc(l.camper.name)} the ${esc(l.camper.kind)} is at the campsite today${l.camper.from ? `, over from ${esc(l.camper.from)}` : ''}.</div>` : ''}
          ${l.inspo?.length ? `<h3>Things she wants to draw</h3><div class="chips-list">${l.inspo.map(x => `<span>${icon('pencil')} ${esc(x)}</span>`).join('')}</div>` : ''}`;
      } else if (tab === 'friends') {
        html = `<p class="dim">How close she is to each neighbour.</p>${Object.entries(l.friends).map(([k, v]) => `<div class="friend"><b>${esc(k)}</b><span class="hearts">${'♥'.repeat(Math.round(v / 2))}<i>${'♥'.repeat(5 - Math.round(v / 2))}</i></span></div>`).join('')}`
          + `<h3>Postcards from travellers</h3>${(l.postcards || []).length ? `<div class="postcards">${l.postcards.map(p => `<div class="postcard">${icon('postcard')}<span><b>${esc(p.name)}</b> the ${esc(p.kind)}<small>from ${esc(p.from)}, day ${p.day}</small></span></div>`).join('')}</div>` : '<p class="dim">Travellers she sits with at the campsite send one when they leave.</p>'}`;
      }
      body.innerHTML = `<div class="panel-head"><h2>Belongings</h2><div class="purse">${icon('coin')} <b>${l.coins.toLocaleString()}</b></div></div>${tabs('things', [['pockets', 'Pockets'], ['collections', 'Collections'], ['wardrobe', 'Wardrobe'], ['home', 'Home'], ['travels', 'Travels'], ['friends', 'Friends']])}<div class="tab-body">${html}</div>`;
      wireTabs('things'); if ($('to-stamps')) $('to-stamps').onclick = () => show('stamps');
    } else if (name === 'chat') {
      $('chat-dot').hidden = true;
      body.innerHTML = `<h2>Chat</h2><p class="dim">Say something to Nena. She answers when she can, while she gets on with her day. Everyone on the island can see what is said.${local ? ' (Right now you are talking to the stand-in in your browser.)' : ''}</p>
        <div id="chat-log"></div>
        <form id="say"><input name="text" maxlength="140" autocomplete="off" placeholder="Say something to Nena" aria-label="Message" /><button>Say</button></form>
        <p class="row"><button class="inline" id="wave2" type="button">Wave</button><span class="dim">You are <b>${esc(myName())}</b>${local ? '' : ' (your gull on the island)'}</span></p>`;
      renderChat();
      const f = $('say'); f.onsubmit = e => { e.preventDefault(); const text = f.text.value.trim(); if (!text) return;
        if (local) local.say(myName(), text); else sendMind({ type: 'say', text });
        f.text.value = ''; const b = f.querySelector('button'); b.disabled = true; let left = 6; b.textContent = `${left}s`; const iv = setInterval(() => { left--; b.textContent = left ? `${left}s` : 'Say'; if (!left) { clearInterval(iv); b.disabled = false; } }, 1000); };
      $('wave2').onclick = () => sendMind({ type: 'wave' });
      f.text.focus();
    } else if (name === 'stamps') {
      const l = lifeData, got = new Set(l?.stamps || []), days = l?.stampDays || {};
      body.innerHTML = `<h2>Her stamp book</h2><p class="dim">She earns these just by living. Each one pays a few coins.</p>
        <div class="meter"><i style="width:${got.size / STAMPS.length * 100}%"></i></div><p><b>${got.size} of ${STAMPS.length}</b> collected</p>
        <div class="stampbook">${[...STAMPS].sort((a, b) => (got.has(b.id) - got.has(a.id)) || ((days[a.id] || 0) - (days[b.id] || 0))).map(st => `<figure title="${esc(got.has(st.id) ? st.name : 'Hint: ' + st.hint)}"><canvas width="240" height="300" data-stamp="${st.id}"></canvas><figcaption>${got.has(st.id) ? `day ${days[st.id] ?? '?'}` : `${esc(st.hint)}${(() => { const pr = l?.stampProg?.[st.id]; return pr && pr[1] > 1 ? `<span class="sp"><i style="width:${Math.round(pr[0] / pr[1] * 100)}%"></i></span><small>${pr[0]} of ${pr[1]}</small>` : ''; })()}`}</figcaption></figure>`).join('')}</div>`;
      body.querySelectorAll('canvas[data-stamp]').forEach(c => { const st = STAMPS.find(x => x.id === c.dataset.stamp); drawStamp(c, st, got.has(st.id) ? (days[st.id] ?? '?') : null); });
    } else if (name === 'settings') {
      const row = (key, label, hint) => `<label class="set"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><input type="checkbox" class="switch" data-set="${key}" ${settings[key] ? 'checked' : ''} /></label>`;
      body.innerHTML = `<h2>Settings</h2><p class="dim">Saved in this browser.</p>
        <h3>Sound</h3>
        ${row('sound', 'Sounds', 'Rain, wind, the sea, birds, thunder and little chimes')}
        <label class="set"><span><b>Volume</b></span><input type="range" min="0" max="1" step="0.05" value="${settings.volume}" data-set="volume" ${settings.sound ? '' : 'disabled'} /></label>
        <h3>Look</h3>
        <label class="set"><span><b>Picture style</b><small>A filter over everything. Also in the Camera app</small></span><select data-set="look">${LOOKS.map(([v, l]) => `<option value="${v}"${settings.look === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="set"><span><b>Graphics</b><small>Lower is smoother on phones and older computers</small></span><select data-set="quality"><option value="high"${settings.quality === 'high' ? ' selected' : ''}>High</option><option value="low"${settings.quality === 'low' ? ' selected' : ''}>Low</option></select></label>
        <label class="set"><span><b>Resolution</b><small>Auto lowers it if things get slow, so it stays smooth</small></span><select data-set="res">${[['auto', 'Auto'], ['1', '100%'], ['0.75', '75%'], ['0.5', '50%']].map(([v, l]) => `<option value="${v}"${String(settings.res) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        ${row('flashes', 'Lightning flashes', 'Turn off if flashing light bothers you')}
        <details class="advanced"><summary>Advanced</summary>
          <label class="set"><span><b>Draw distance</b><small>How far you can see. Shorter is faster on slower machines</small></span><input type="range" min="0.3" max="1" step="0.05" value="${settings.draw ?? 1}" data-set="draw" /></label>
        </details>
        <h3>On the island</h3>
        ${row('labels', 'Name tags', 'Names over neighbours, campers and visitors')}
        ${row('bubbles', 'Speech bubbles', 'What Nena and visitors say, over their heads')}
        ${row('follow', 'Camera follows Nena', 'Off: the camera stays where you put it')}
        ${row('calm', 'Reduce motion', 'Camera jumps instead of gliding, no drifting views or confetti')}
        ${row('clock24', '24-hour clock', 'Off: 9:30 pm instead of 21:30')}
        <h3>You</h3>
        <label class="set"><span><b>Your name</b><small>Shown on your gull, in chat and on notes</small></span><input type="text" id="set-name" maxlength="16" value="${esc(myName())}" /></label>
        <p class="row"><button class="inline" id="set-reset" type="button">Reset to defaults</button> <button class="inline" id="set-guide" type="button">Show the welcome tour</button></p>
        <p class="dim">Looking after Nena? <a href="/world.html">Read the world diary</a>, a day-by-day record of the island, and leave feedback.</p>`;
      body.querySelectorAll('[data-set]').forEach(el => el.onchange = el.oninput = () => {
        const k = el.dataset.set; settings[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value; saveSettings(); applySettings(k);
        if (k === 'sound') body.querySelector('[data-set=volume]').disabled = !settings.sound;
      });
      $('set-name').onchange = () => { const v = $('set-name').value.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 16); if (!v) return; localStorage.setItem('nena-name', v); $('set-name').value = v; if (socket) { socket.close(); } };
      $('set-guide').onclick = () => { close(); tour(); };
      $('set-reset').onclick = () => { Object.assign(settings, DEFAULTS, { look: DEFAULTS.dots ? 'dots' : 'none' }); saveSettings(); for (const k of Object.keys(DEFAULTS)) applySettings(k); applySettings('look'); show('settings'); };
    } else if (name === 'board') {
      if (local) { body.innerHTML = `<h2>The noticeboard</h2>${standIn}`; return; }
      const notes = await api('/api/board');
      const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
      body.innerHTML = `<h2>The noticeboard</h2><p class="dim">Everything people have left for Nena, and what she said back.</p>` +
        (notes.map(n => `<div class="note"><div class="note-from"><b>${esc(n.name)}</b> <span class="dim">${ago(n.at)}</span></div><p>${esc(n.text)}</p>${n.read ? `<div class="reply"><b>Nena:</b> ${esc(voice(n.reply))}</div>` : '<div class="dim">Still in her mailbox. She has not read it yet.</div>'}</div>`).join('') || '<p>Nothing pinned up yet. Be the first to leave her something.</p>') +
        `<p><button class="inline" id="board-leave">Leave her something</button></p>`;
      $('board-leave').onclick = () => show('leave');
    } else if (name === 'makes') {
      const l = lifeData; if (!l) { body.innerHTML = '<h2>Creations</h2><p>Nothing yet.</p>'; return; }
      const tab = panelTab.makes, built = {}; for (const d of l.decorList || []) (built[d.kind] ||= []).push(d);
      const names = { flowers: ['flower patch', 'flower patches'], 'stepping stones': ['set of stepping stones', 'sets of stepping stones'], 'stick fence': ['stick fence', 'stick fences'], 'wind chime': ['wind chime', 'wind chimes'] };
      const named = (k, n) => names[k] ? names[k][n > 1 ? 1 : 0] : n > 1 ? (k.endsWith('s') ? k : k.endsWith('h') ? k + 'es' : k + 's') : k;
      let html = '';
      if (tab === 'drawings') html = l.drawings.length ? `<p class="dim">${l.drawings.length} drawing${l.drawings.length > 1 ? 's' : ''}. Her latest is on the easel outside the studio. Tap one to see it bigger.</p><div class="gallery framed">${[...l.drawings].reverse().slice(0, 16).map((d, i) => `<figure data-big="${i}"><canvas width="320" height="214" data-draw="${i}"></canvas><figcaption>${esc(d.title)}<span class="dim">day ${d.day}</span></figcaption></figure>`).join('')}</div>` : '<p class="empty">No drawings yet. She draws at the studio, often things she saw on her travels.</p>';
      else if (tab === 'photos') html = l.photoLog.length ? `<p class="dim">Taken from where she stood, shown in today's light.</p><div class="gallery framed">${[...l.photoLog].reverse().slice(0, 10).map((p, i) => `<figure><canvas width="320" height="214" data-photo="${i}"></canvas><figcaption>day ${p.day}, ${clockText(p.hour)}</figcaption></figure>`).join('')}</div>` : '<p class="empty">No photos yet.</p>';
      else if (tab === 'built') html = Object.keys(built).length ? `<p class="dim">Out on the island. Tap to fly over and look.</p><div class="tiles wide">${Object.entries(built).map(([k, list]) => `<button class="tile" data-fly="${esc(k)}"><span>${itemIcon(k)}</span><b>${list.length}</b><small>${esc(named(k, list.length))}</small></button>`).join('')}</div>` : '<p class="empty">Nothing out on the island yet.</p>';
      else if (tab === 'kitchen') html = l.dishes.length ? `<p class="dim">The last ${Math.min(14, l.dishes.length)} things she cooked, newest first.</p>${[...l.dishes].reverse().slice(0, 14).map(d => `<div class="dish"><span>${dishIcon(d.name)}</span><div><b>${esc(cap(d.name))}</b><small>day ${d.day}</small></div></div>`).join('')}` : '<p class="empty">She has not cooked anything yet.</p>';
      else if (tab === 'music') html = `<h3>Her island tune</h3>${l.tune ? `<div class="card-row">${icon('record')} <b>${esc(l.tune)}</b> <button class="inline" id="play-tune">Play it</button></div>` : '<p class="dim">She has not made one up yet.</p>'}
        <h3>Her flag</h3><div class="flag-card"><span class="flag" style="background:#${(FLAGS[l.flag] ?? FLAGS[0]).toString(16).padStart(6, '0')}"></span><small>Flying in the square</small></div>`;
      body.innerHTML = `<h2>Creations</h2>${tabs('makes', [['drawings', 'Drawings'], ['photos', 'Photos'], ['built', 'Built & planted'], ['kitchen', 'Kitchen'], ['music', 'Tune & flag']])}<div class="tab-body">${html}</div>`;
      wireTabs('makes');
      const ds = [...l.drawings].reverse(), ps = [...l.photoLog].reverse();
      body.querySelectorAll('canvas[data-draw]').forEach(c => { const d = ds[+c.dataset.draw]; drawPicture(c, d.title, d.seed); });
      body.querySelectorAll('canvas[data-photo]').forEach(c => renderPhoto(c, ps[+c.dataset.photo]));
      body.querySelectorAll('figure[data-big]').forEach(f => f.onclick = () => f.classList.toggle('big'));
      body.querySelectorAll('[data-fly]').forEach(b => b.onclick = () => { const list = built[b.dataset.fly], p = nena.root.position; const d = list.reduce((a, x) => Math.hypot(x.x - p.x, x.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? x : a); flyTo(d.x, d.z); });
      if ($('play-tune')) $('play-tune').onclick = () => { if (!playTune(l.tune)) $('play-tune').textContent = 'Sound is off (see Settings)'; };
    } else if (name === 'memory') {
      if (local) { body.innerHTML = `<h2>What she is carrying</h2>${standIn}`; return; }
      const m = await api('/api/memory');
      body.innerHTML = `<h2>What she is carrying</h2><p class="dim">${m.memories.length} of ${m.slots} slots. Each one fades a little every day; the weakest are forgotten.</p>` +
        (m.memories.map(x => `<div class="entry">${esc(x.text)}<div class="meter"><i style="width:${Math.round(x.strength * 100)}%"></i></div></div>`).join('') || '<p>Nothing yet. Leave her something.</p>') +
        `<h3>Lately interested in</h3><p>${Object.keys(m.interests).map(esc).join(', ') || 'nothing in particular'}</p>`;
    } else if (name === 'leave') {
      if (local) { body.innerHTML = `<h2>Leave her something</h2>${standIn}`; return; }
      const mine = await api(`/api/notes?name=${encodeURIComponent(myName())}`).catch(() => []);
      body.innerHTML = `<h2>Leave her something</h2><p>It goes in her mailbox. She reads it in her own time and remembers who left it. Notes and her replies are pinned to the noticeboard in the square, where everyone can read them.</p>
        <form id="note"><input name="name" maxlength="24" value="${esc(myName())}" aria-label="Your name" /><textarea name="text" maxlength="240" placeholder="A message for Nena" required></textarea><button>Put it in the mailbox</button><p id="note-msg" class="dim"></p></form>
        ${mine.length ? '<h3>What you have left</h3>' + mine.map(n => `<div class="entry">${esc(n.text)}<div class="dim">${n.read ? `She said: "${esc(voice(n.reply))}"` : 'Still in the mailbox.'}</div></div>`).join('') : ''}`;
      $('note').onsubmit = async e => {
        e.preventDefault(); const f = new FormData(e.target); localStorage.setItem('nena-name', f.get('name'));
        const r = await api('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: f.get('name'), text: f.get('text') }) }).catch(() => ({ error: "Couldn't reach her." }));
        if (r.ok) show('leave'); else $('note-msg').textContent = r.error;
      };
    }
  } catch { body.innerHTML = `<h2>Hm.</h2><p>Couldn't reach Nena's mind right now.</p>`; }
}
document.querySelectorAll('#nav button[data-panel], #tools button[data-panel]').forEach(b => b.onclick = () => (openPanel === b.dataset.panel ? close() : show(b.dataset.panel)));
const close = () => { openPanel = null; $('panel').hidden = true; if (lastFocus?.isConnected) lastFocus.focus(); lastFocus = null; };
let lastFocus = null;
// keyboard: Escape closes the open panel; opening one moves focus to its heading
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('panel').hidden && $('views').hidden && !document.getElementById('guide')) close(); });
new MutationObserver(() => { const h = $('panel-body').querySelector('h2'); if (h && !$('panel').hidden && !$('panel').contains(document.activeElement)) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }).observe($('panel-body'), { childList: true });
// On a phone the panel is a sheet: drag the handle up for more room, down to make it smaller or close it
{ const panel = $('panel'), grab = $('grab'), phone = matchMedia('(max-width: 700px)');
  const SNAP = [0.42, 0.64, 0.9]; let snap = 1, drag = null;
  const setH = (vh, anim) => { panel.style.transition = anim ? 'height .25s ease' : 'none'; panel.style.height = phone.matches ? `${vh * 100}vh` : ''; panel.classList.toggle('tall', vh > 0.8); };
  new MutationObserver(() => { if (!panel.hidden) { snap = 1; setH(SNAP[1], false); } }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  grab.addEventListener('pointerdown', e => { if (!phone.matches) return; drag = { y: e.clientY, h: panel.getBoundingClientRect().height, moved: false }; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', e => { if (!drag) return; const dy = drag.y - e.clientY; if (Math.abs(dy) > 4) drag.moved = true; setH(Math.max(0.2, Math.min(0.92, (drag.h + dy) / innerHeight)), false); });
  const end = e => { if (!drag) return; const h = panel.getBoundingClientRect().height / innerHeight, d = drag; drag = null;
    if (!d.moved) { snap = (snap + 1) % SNAP.length; return setH(SNAP[snap], true); }   // a tap steps through the sizes
    if (h < 0.3) return close();
    snap = SNAP.reduce((b, v, i) => Math.abs(v - h) < Math.abs(SNAP[b] - h) ? i : b, 0); setH(SNAP[snap], true); };
  grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
  phone.addEventListener('change', () => setH(SNAP[snap], false)); }
$('close').onclick = close;

var wasHome = false;   // was she in a room with you last frame (see homeSpot)

// ---- keeping her in view: if a lamp, tree or building stands between the camera and Nena, the camera glides round
// her to the nearest clear angle. It leaves you alone for a few seconds after you move the camera yourself.
let camTouched = 0, occluders = [], occAt = -1e9, occCheck = 0, occTurn = 0;
const occRay = seeAll(new THREE.Raycaster()), occFrom = new THREE.Vector3(), occTo = new THREE.Vector3();
controls.addEventListener('start', () => { camTouched = performance.now(); occTurn = 0; });
canvas.addEventListener('wheel', () => { camTouched = performance.now(); occTurn = 0; }, { passive: true });
function gatherOccluders() {   // solid things worth looking round: not the ground, sea, sky, clouds, grass or Nena herself
  const list = [], skip = new Set(); nena.root.traverse(o => skip.add(o));
  scene.traverse(o => {
    if (!(o.isMesh || o.isInstancedMesh) || skip.has(o) || o.userData.noOcclude) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || (m.transparent && m.opacity < 0.6) || m.side === THREE.BackSide || m.isShaderMaterial) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const r = o.geometry.boundingSphere.radius * o.getWorldScale(occTo).x;
    if (r > 28 || r < 0.35) return;   // the island and the sea are too big; petals and pebbles too small
    list.push(o); });
  return list;
}
function blocked(cam, at) {   // three lines from the camera to her: middle, and a little either side
  let hits = 0;
  for (const side of [0, -0.45, 0.45]) {
    occTo.copy(at); if (side) { occFrom.subVectors(at, cam).cross(UP).setLength(side); occTo.add(occFrom); }
    occFrom.copy(cam); const dir = occTo.clone().sub(occFrom), len = dir.length() - 0.9;   // stop short of her
    occRay.set(occFrom, dir.normalize()); occRay.far = Math.max(0.1, len); occRay.near = 0.3;
    if (occRay.intersectObjects(occluders, false).length) { if (!side) return true; hits++; } }
  return hits >= 2;
}
function keepInView(dt) {
  const now = performance.now();
  if (occTurn) { const step = occTurn * Math.min(1, dt * 1.8); occTurn -= step;
    const off = camera.position.clone().sub(controls.target).applyAxisAngle(UP, step); camera.position.copy(controls.target).add(off);
    if (Math.abs(occTurn) < 0.002) occTurn = 0; return; }
  if (now - camTouched < 3500 || keys.size || view === 'drift' || (occCheck -= dt) > 0) return;
  occCheck = 0.4;
  if (now - occAt > 15000) { occluders = gatherOccluders(); occAt = now; }   // things load and come and go, so look again now and then
  const at = controls.target, off = camera.position.clone().sub(at);
  if (!blocked(camera.position, at)) return;
  for (const deg of [25, -25, 45, -45, 70, -70, 100, -100, 140, -140]) {
    const a = deg * Math.PI / 180, cand = at.clone().add(off.clone().applyAxisAngle(UP, a));
    if (!blocked(cand, at)) { occTurn = a; return; } }
}

// ---- camera: follow her, or roam free ----------------------------------------------
let freeCam = false, view = 'follow';
const UP = new THREE.Vector3(0, 1, 0);
// a link to exactly what you are looking at: ?view=camera x,y,z,target x,y,z (opens in free camera there)
function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600); }
async function shareView() {
  const r = v => [v.x, v.y, v.z].map(n => n.toFixed(1)).join(','), url = `${location.origin}${location.pathname}?view=${r(camera.position)},${r(controls.target)}`;
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: "Nena's World", text: now?.activity?.label ? `Nena is ${now.activity.label}` : "Nena's World", url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } }
  catch { prompt('Copy this link', url); }
}
// from the chart: fly the camera over to an island to have a look (null: back to Nena)
function flyToIsle(f) {
  if (!f) { setView('follow'); return; }
  if (freeCam) $('cam').click();
  view = 'away'; for (const b of document.querySelectorAll('#views [data-view]')) b.setAttribute('aria-checked', 'false'); $('views-btn').classList.add('on');
  const r = f.r || 10, to = new THREE.Vector3(f.x, (f.y || 0) + r * 0.6, f.z), dir = new THREE.Vector3(f.x, 0, f.z).normalize(), d = Math.min(160, Math.max(85, r * 6));
  if (dir.lengthSq() < 0.5) dir.set(0, 0, 1);
  const cam = to.clone().addScaledVector(dir, -d).add(new THREE.Vector3(0, d * 0.5, 0));   // seen from the home side, a little above
  flight = { from: controls.target.clone(), fromCam: camera.position.clone(), to, toCam: cam, t: 0, sp: 0.32 };
  $('back-nena').hidden = false;
}
// camera views: follow (default), close-up, slow drift round her, or the whole island from above
function setView(v) {
  view = v; $('back-nena').hidden = true; if (freeCam) $('cam').click();
  for (const b of document.querySelectorAll('#views [data-view]')) b.setAttribute('aria-checked', String(b.dataset.view === v));
  $('views-btn').classList.toggle('on', v !== 'follow');
  if (v === 'island') flight = { from: controls.target.clone(), fromCam: camera.position.clone(), to: new THREE.Vector3(0, 0, 0), toCam: new THREE.Vector3(70, 95, 105), t: 0 };
  else if (v === 'follow') { const p = nena.root.position, off = camera.position.clone().sub(controls.target).setLength(22); off.y = Math.max(off.y, 7); flight = { from: controls.target.clone(), fromCam: camera.position.clone(), to: new THREE.Vector3(p.x, 1, p.z), toCam: new THREE.Vector3(p.x, 1, p.z).add(off), t: 0 }; }
}
{ const menu = $('views'), btn = $('views-btn');
  const toggle = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); if (open) menu.querySelector('[aria-checked=true]')?.focus(); };
  btn.onclick = e => { e.stopPropagation(); toggle(menu.hidden); };
  menu.onclick = e => { if (e.target.id === 'share-view') { shareView(); toggle(false); return; } const b = e.target.closest('[data-view]'); if (!b) return; setView(b.dataset.view); toggle(false); };
  addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); btn.focus(); }
    if (/^[1-4]$/.test(e.key) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) setView(['follow', 'close', 'drift', 'island'][e.key - 1]); }); }
const keys = new Set();
addEventListener('keydown', e => { if (chartOpen() && e.key.startsWith('Arrow')) return;   // with the chart open the arrows pick squares; WASD still flies
  if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) keys.add(e.key.toLowerCase()); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
$('cam').onclick = () => {
  freeCam = !freeCam; if (freeCam && view !== 'follow') { view = 'follow'; for (const b of document.querySelectorAll('#views [data-view]')) b.setAttribute('aria-checked', String(b.dataset.view === 'follow')); $('views-btn').classList.remove('on'); }
  controls.enablePan = freeCam; controls.maxDistance = freeCam ? 300 : 165; controls.maxPolarAngle = freeCam ? Math.PI * 0.94 : 1.45;
  $('cam').classList.toggle('on', freeCam); $('cam').title = freeCam ? 'Follow Nena again' : 'Roam the island yourself';
  $('camhelp').hidden = !freeCam; if (freeCam) $('offline').hidden = true; $('back-nena').hidden = !freeCam; $('back-nena').textContent = freeCam ? 'Follow Nena again' : 'Back to Nena';
  if (matchMedia('(pointer: coarse)').matches) $('camhelp').textContent = 'Drag to look · pinch to zoom · two fingers to move';
  if (!freeCam) { const p = nena.root.position; const off = camera.position.clone().sub(controls.target).setLength(22); controls.target.set(p.x, 1, p.z); camera.position.copy(controls.target).add(off); if (camera.position.y < 6) camera.position.y = 6; }
};

// ---- applying settings ----------------------------------------------------------------------
function applySettings(k) {
  if (!k || k === 'calm') document.body.classList.toggle('calm', !!settings.calm);
  if (!k || k === 'look') setLook(settings.look);
  if (k === 'sound') sound.setEnabled(settings.sound);
  if (k === 'volume') sound.setVolume(settings.volume);
  if (k === 'labels') display.labels = settings.labels;
  if (k === 'bubbles') display.bubbles = settings.bubbles;
  if (k === 'quality' || k === 'res') { if (k === 'res') res.auto = 1; renderer.setPixelRatio(pixelRatio()); dots.uniforms.cell.value = 5 * renderer.getPixelRatio(); resize(); sizeLooks(); }
  if (k === 'clock24' && now) apply(now);
}
for (const k of ['labels', 'bubbles', 'volume', 'calm', 'look']) applySettings(k);
sound.setVolume(settings.volume);
if (settings.sound) sound.setEnabled(true);
const unlock = () => { sound.unlock(); }; addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
// taps on the page's buttons and panels (not the 3D view) mark the next frame to be skipped, for a quick response
var uiTap = false;
addEventListener('pointerdown', e => { if (e.target !== canvas && e.target.closest?.('button, a, input, select, label, [role=radio], [role=dialog], .need')) uiTap = true; }, true);
addEventListener('keydown', e => { if (e.target !== document.body && e.target !== canvas) uiTap = true; }, true);

// ---- chat log -------------------------------------------------------------------------------
function renderChat() {
  const box = $('chat-log'); if (!box) return;
  const me = myName(), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  box.innerHTML = chatLog.length ? chatLog.map(c => c.kind === 'nena'
    ? `<div class="msg nena${c.asleep ? ' asleep' : ''}"><b>Nena</b>${c.to?.length ? `<span class="dim"> to ${c.to.map(esc).join(', ')}</span>` : ''}<p>${esc(voice(c.text))}</p><span class="when">${clockText(c.hour)}</span></div>`
    : `<div class="msg visitor${c.name === me ? ' mine' : ''}"><b>${esc(c.name)}</b><p>${esc(c.text)}</p><span class="when">${clockText(c.hour)}</span></div>`).join('')
    : '<p class="dim">Nobody has said anything yet. Say hello.</p>';
  if (stick || box.dataset.first !== '1') { box.scrollTop = box.scrollHeight; box.dataset.first = '1'; }
}

// ---- stamps: a little pop-up when she earns one ----------------------------------------------
let knownStamps = null; const stampQueue = []; let stampShowing = false;
function noticeStamps(list) {
  if (knownStamps) for (const id of list) if (!knownStamps.has(id)) stampQueue.push(id);
  knownStamps = new Set(list); nextStamp();
}
function nextStamp() {
  if (stampShowing || !stampQueue.length) return;
  const id = stampQueue.shift(), st = STAMPS.find(x => x.id === id); if (!st) return nextStamp();
  stampShowing = true;
  const el = $('stamp-pop'); el.innerHTML = `<canvas width="240" height="300"></canvas><div><b>Nena earned a stamp!</b><span>${esc(st.name)}</span><span class="dim">+${st.coins} coins</span></div>`;
  drawStamp(el.querySelector('canvas'), st, lifeData?.stampDays?.[st.id] ?? now?.day ?? 1); sound.stamp();
  el.hidden = false; el.classList.remove('go', 'out'); void el.offsetWidth; el.classList.add('go');
  el.onclick = () => show('stamps');
  if (!settings.calm) requestAnimationFrame(() => { const r = el.getBoundingClientRect(), cx = r.left + 60, cy = r.top + r.height / 2;   // confetti from the stamp
    for (let i = 0; i < 26; i++) { const c = document.createElement('i'); c.className = 'confetti'; const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 130;
      Object.assign(c.style, { left: `${cx}px`, top: `${cy}px`, background: ['#f2792e', '#ffd93b', '#2fc6b3', '#e8452c', '#6a2fc4', '#58b7e8'][i % 6] });
      c.style.setProperty('--dx', `${Math.cos(a) * d}px`); c.style.setProperty('--dy', `${Math.sin(a) * d + 90}px`); c.style.setProperty('--r', `${(Math.random() - 0.5) * 720}deg`);
      document.body.append(c); setTimeout(() => c.remove(), 1500); } });
  setTimeout(() => el.classList.add('out'), 5800);
  setTimeout(() => { el.hidden = true; stampShowing = false; nextStamp(); }, 6500);
}
if (qs.has('stamp')) setTimeout(() => { stampQueue.push(qs.get('stamp')); nextStamp(); }, 2500);   // preview a stamp pop-up

// how close the camera is to each place that makes its own sound (0 far .. 1 right there)
const SOUND_AT = (() => { const fire = site('camp'), [fx, fz] = RIVER[RIVER.length - 1], ruin = islePos(RUIN_ISLE), bloom = islePos(BLOOM_ISLE), pond = site('pond');
  return [['fire', fire.x, 0.5, fire.z, 14], ['fall', fx, -4, fz, 30], ['gulls', ruin.x, ruin.y + 4, ruin.z, 120], ['goats', bloom.x, bloom.y + 4, bloom.z, 110], ['frogs', pond.x, 0.3, pond.z, 16]]; })();
function nearSounds() { const c = camera.position, out = {};
  for (const [k, x, y, z, range] of SOUND_AT) { const d = Math.hypot(c.x - x, (c.y - y) * 0.6, c.z - z); out[k] = Math.max(0, 1 - d / range) ** 1.5; }
  if (!now?.camper) out.fire *= 0.4;   // the fire is lower when nobody is camping
  return out; }

// ---- photos: render the view from where she stood ------------------------------------
const photoCam = new THREE.PerspectiveCamera(50, 1.5, 0.5, 800);
function renderPhoto(canvas, p) {
  const w = renderer.domElement.width, h = renderer.domElement.height;
  photoCam.aspect = w / h; photoCam.updateProjectionMatrix();
  photoCam.position.set(p.x, 1.7, p.z); photoCam.lookAt(p.x + Math.sin(p.h) * 12, 1.3, p.z + Math.cos(p.h) * 12);
  const hid = nena.root.visible; nena.root.visible = false;
  renderer.render(scene, photoCam);
  const g = canvas.getContext('2d'), cw = canvas.width, ch = canvas.height, sw = Math.min(w, h * cw / ch), sh = sw * ch / cw;
  g.drawImage(renderer.domElement, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, cw, ch);
  nena.root.visible = hid;
}

// ---- show me: fly the camera to something on the island ----------------------------------
function flyTo(x, z) {
  if (!freeCam) $('cam').click();
  const off = new THREE.Vector3(6, 6, 9);
  flight = { from: controls.target.clone(), fromCam: camera.position.clone(), to: new THREE.Vector3(x, 0.6, z), toCam: new THREE.Vector3(x, 0.6, z).add(off), t: 0 };
}
let flight = null;
// the tour's island stops: glide over to a place and frame it, then back to following her at the end
const tourCam = {
  fly(key) {
    if (!freeCam) $('cam').click();
    let to, cam;
    if (key === 'plaza') { to = new THREE.Vector3(0, 2, 0); cam = new THREE.Vector3(9, 17, 24); }
    else if (key === 'balloon') { const b = new THREE.Vector3(BALLOON.x, 0, BALLOON.z), u = b.clone().normalize(), side = new THREE.Vector3(-u.z, 0, u.x);
      to = b.clone().setY(7); cam = b.clone().addScaledVector(u, -24).addScaledVector(side, 8).setY(13); }
    else if (['home', 'museum'].includes(key)) { const st = site(key), f = new THREE.Vector3(Math.sin(st.ry), 0, Math.cos(st.ry)), side = new THREE.Vector3(f.z, 0, -f.x);
      to = new THREE.Vector3(st.x, 2.4, st.z); cam = to.clone().addScaledVector(f, 10.5).addScaledVector(side, 2.5).setY(5.2); }   // close in, in front of the trees, so you see the front of it
    else { const p = PLACES[key], u = new THREE.Vector3(p.x, 0, p.z).normalize(), side = new THREE.Vector3(-u.z, 0, u.x);
      to = new THREE.Vector3(p.x, 1, p.z); cam = to.clone().addScaledVector(u, -17).addScaledVector(side, 6).setY(11); }
    flight = { from: controls.target.clone(), fromCam: camera.position.clone(), to, toCam: cam, t: 0, sp: 0.45 };
  },
  home() { if (freeCam) $('cam').click(); setView('follow'); },
};
const tour = () => { document.body.classList.add('touring'); showGuide(() => document.body.classList.remove('touring'), tourCam); };

// ---- the noticeboard is clickable ---------------------------------------------------------
const pickRay = seeAll(new THREE.Raycaster()), ptr = new THREE.Vector2();
const clickableAt = e => { ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); pickRay.setFromCamera(ptr, camera); const hit = pickRay.intersectObject(town.board, true)[0]; return hit?.object.userData.clickable || null; };
let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => { if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6 && clickableAt(e) === 'board') show('board'); downAt = null; });
let hoverT = 0;
canvas.addEventListener('pointermove', e => { if (walk?.on || performance.now() - hoverT < 80) return; hoverT = performance.now(); canvas.style.cursor = clickableAt(e) || buildingAt(e) || isleAt(e) ? 'pointer' : ''; });

// ---- the other islands: tap one to see what it is ----------------------------------------
const ISLES_INFO = [
  ...TOWN_ISLANDS.map(t => { const p = townPos(t); return { id: t.id, name: t.name, about: t.about, kind: 'town', x: p.x, y: t.y - 4 * t.scale, z: p.z, r: (t.id === 'fountain' ? 16 : 13) * t.scale }; }),
  ...TRIP_ISLES.map(i => { const c = islePos(i); return { id: i.id, name: i.name, about: i.about, kind: 'trip', x: c.x, y: c.y - 3 * (i.scale || 1), z: c.z, r: SKY_ISLANDS.includes(i) ? i.size + 4 : 12 * i.scale }; }),
  ...ISLETS.map((il, i) => { const p = isletPos(i); return { id: 'islet' + i, name: il.name, about: `A little islet in the lagoon. She rows out here for ${il.gives.join(', ')}.`, kind: 'islet', x: p.x, y: -1, z: p.z, r: 7 }; })];
function isleAt(e) {
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); pickRay.setFromCamera(ptr, camera);
  const o = pickRay.ray.origin, d = pickRay.ray.direction; let best = null;
  for (const I of ISLES_INFO) { const t = (I.x - o.x) * d.x + (I.y - o.y) * d.y + (I.z - o.z) * d.z; if (t < 0) continue;
    const dist = Math.hypot(o.x + d.x * t - I.x, o.y + d.y * t - I.y, o.z + d.z * t - I.z); if (dist < I.r && (!best || t < best.t)) best = { ...I, t }; }
  return best; }
function showIsle(I, e) {
  let card = $('isle-card'); if (!card) { card = document.createElement('div'); card.id = 'isle-card'; document.body.append(card); }
  const visits = lifeData?.farVisited?.[I.id] || 0, folk = CAMPERS.filter(c => c.home === I.id), met = lifeData?.metCampers || [];
  const iconKey = { ember: 'ember', wood: 'wood_isle', glass: 'glass', bloom: 'bloom_isle', ruin: 'hotel_isle', pompom: 'pompom_isle', pavilion: 'quarry_isle' }[I.id] || 'island';
  card.innerHTML = `<button class="x" aria-label="Close">×</button><div class="ic">${icon(iconKey)}</div><h3>${esc(I.name.replace(/^the /, 'The '))}</h3><p>${esc(I.about)}</p>
    ${I.kind === 'trip' ? `<p class="dim">${visits ? `Nena has flown here ${visits} time${visits > 1 ? 's' : ''} by balloon.` : 'Nena hasn\'t flown here yet. One day, by balloon.'}</p>` : ''}
    ${folk.length ? `<p class="dim">Travellers from here: ${folk.map(c => met.includes(c.name) ? `${esc(c.name)} the ${esc(c.kind)}` : 'someone she hasn\'t met yet').join(', ')}.</p>` : ''}
    <button class="map">Show on the map</button>`;
  card.style.left = Math.min(innerWidth - 300, Math.max(12, e.clientX - 140)) + 'px'; card.style.top = Math.min(innerHeight - 260, Math.max(70, e.clientY - 40)) + 'px'; card.hidden = false;
  card.querySelector('.x').onclick = () => { card.hidden = true; };
  card.querySelector('.map').onclick = () => { card.hidden = true; openChart(chartInfo({ focus: { x: I.x, z: I.z } })); };
}
// the buildings you can go into: tap one from outside
const INSIDE = { home: ["Nena's house", 'Her bed, her kitchen, her desk, and whatever she has collected lately.'], museum: ['The museum', 'Everything she has found and given, with a plaque for each.'],
  cookie: ['The Cookie Shop', 'A badger bakes here. It smells of butter.'], cinema: ['The cinema', 'Five little films, one after another, all day.'],
  library: ['The library', 'Two floors of books, a very big globe, and an owl who knows where everything is.'], studio: ['The studio', 'Her drawings on the wall, the newest on the easel, and paint on everything else.'],
  shop: ['The shop', 'A raccoon will buy nearly anything. The board says what is worth double today.'], tailor: ['The clothes shop', 'Hats, scarves, three mirrors, and a hare with a tape measure.'],
  igloo: ['The igloo', 'There is a fire inside. The walrus says not to worry about it.'], observatory: ['The observatory', 'The big telescope, and a chart of every star shape she has named.'], lighthouse: ['The lighthouse', 'Forty steps up to the lamp, with the sea all the way round.'] };
const buildingBoxes = {}, boxHit = new THREE.Vector3();
function buildingAt(e) {
  const doors = town.town.userData.doors || {}; ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); pickRay.setFromCamera(ptr, camera); let best = null;
  for (const key in INSIDE) { const D = doors[key]; if (!D) continue;
    const b = buildingBoxes[key] ||= (() => { D.group.updateWorldMatrix(true, false); const c = D.group.localToWorld(new THREE.Vector3(0, 2, 0)), s = D.at.z * D.group.getWorldScale(new THREE.Vector3()).z; return new THREE.Box3(new THREE.Vector3(c.x - s, 0, c.z - s), new THREE.Vector3(c.x + s, c.y * 2.1, c.z + s)); })();
    if (pickRay.ray.intersectBox(b, boxHit)) { const d = boxHit.distanceTo(pickRay.ray.origin); if (d < 90 && (!best || d < best.d)) best = { key, d }; } }
  return best?.key || null; }
function showBuilding(key, e) {
  let card = $('isle-card'); if (!card) { card = document.createElement('div'); card.id = 'isle-card'; document.body.append(card); }
  const here = now?.activity?.phase === 'doing' && now.activity.anim === 'inside' && now.activity.place === key;
  card.innerHTML = `<button class="x" aria-label="Close">×</button><h3>${INSIDE[key][0]}</h3><p>${INSIDE[key][1]}</p>${here ? '<p class="dim">Nena is in there now.</p>' : ''}<button class="map">Go inside</button>`;
  card.style.left = Math.min(innerWidth - 300, Math.max(12, e.clientX - 140)) + 'px'; card.style.top = Math.min(innerHeight - 220, Math.max(70, e.clientY - 40)) + 'px'; card.hidden = false;
  card.querySelector('.x').onclick = () => { card.hidden = true; };
  card.querySelector('.map').onclick = () => { card.hidden = true; careUI?.close(); phone.close(false); walk.start(); interiors.enter(key); };
}
const homeBall = new THREE.Sphere(new THREE.Vector3(0, -6, 0), WORLD.radius + 4), homeHit = new THREE.Vector3();
canvas.addEventListener('pointerup', e => { if (walk?.on || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return; if (clickableAt(e)) return;
  const I = isleAt(e), card = $('isle-card');
  // a tap on Nena herself is a cuddle
  { const at = nena.root.position.clone(); at.y += 1.1; pickRay.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera); if (pickRay.ray.distanceToPoint(at) < 1.1 && now?.care) { const w = now.care.want; if (w && w.kind !== 'cuddle' && now.care.status !== 'away') careUI?.open(w.kind); else doCare('pet'); return; } }   // (or, if she has asked for something, that)
  const B = buildingAt(e); if (B) { showBuilding(B, e); return; }
  // her island in front wins (a quick test against a ball round it: testing every part of the town took long enough to make the page stutter)
  if (I) { const near = pickRay.ray.intersectSphere(homeBall, homeHit); if (!near || pickRay.ray.origin.distanceTo(homeHit) > I.t - I.r) { showIsle(I, e); return; } }
  if (card) card.hidden = true; }, true);

// ---- visitors: your gull ----------------------------------------------------------------
const ray = seeAll(new THREE.Raycaster()), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
canvas.addEventListener('dblclick', e => {
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hit = new THREE.Vector3(); if (ray.ray.intersectPlane(groundPlane, hit)) sendMind({ type: 'move', x: hit.x, z: hit.z });
});

// ---- the sky balloon: waits by the lookout, carries her to the big islands -------------------
const balloon = new THREE.Group(), balloonPad = new THREE.Group(); scene.add(balloon, balloonPad);
balloonPad.position.set(BALLOON.x, 0, BALLOON.z); balloon.position.set(BALLOON.x, 0.45, BALLOON.z); balloon.scale.setScalar(2.64); balloonPad.scale.setScalar(2.36);   // big enough for her to stand in the basket
const balloonGlow = { value: 0 }; let balloonFlame = null, balloonHeat = 0;
whenK(() => {
  const b = kitM('SkyBalloon', { glow_flame: new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.9, depthWrite: false }) });
  if (b) { let ropeMat = null;
    b.traverse(o => { if (!o.isMesh) return; const n = o.material.name;
      if (n === 'ex_rope') { ropeMat = o.material; o.visible = false; }
      else if (n === 'ex_basket') {   // the modelled basket is a solid block: swap it for an open one she can stand inside
        const W = 0.55, H = 0.8, T = 0.06, g = new THREE.Group(), inner = o.material.clone(); inner.color.multiplyScalar(0.62);
        const slab = (w, h, d, x, y, z, m) => { const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); s.position.set(x, y, z); g.add(s); };
        slab(W * 2, T, W * 2, 0, T / 2, 0, inner);                                   // the floor
        for (const sgn of [1, -1]) { slab(W * 2, H, T, 0, H / 2, sgn * (W - T / 2), o.material); slab(T, H, W * 2 - T * 2, sgn * (W - T / 2), H / 2, 0, o.material); }
        slab(W * 2 - T * 2.2, H - T, W * 2 - T * 2.2, 0, (H + T) / 2, 0, new THREE.MeshLambertMaterial({ color: inner.color, side: THREE.BackSide }));   // the darker wicker inside
        o.visible = false; o.parent.add(g); g.position.copy(o.position); }
      else if (n === 'ex_basket_rim') {   // the rim was a flat lid too: make it a frame round the top edge
        const R = 0.61, w = 0.1, h = 0.12, g = new THREE.Group();
        for (const sgn of [1, -1]) for (const along of [0, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(along ? w : R * 2, h, along ? R * 2 - w * 2 : w), o.material); m.position.set(along ? sgn * (R - w / 2) : 0, 0.82, along ? 0 : sgn * (R - w / 2)); g.add(m); }
        o.visible = false; o.parent.add(g); g.position.copy(o.position); }
      else if (n === 'ex_brass') o.position.y = -0.7;   // the burner hangs lower, so the flame shows in the gap below the envelope's mouth   // the modelled ropes stop short of the basket: new ones are strung below
      else if (/^ex_(flag_pink|balloon_b|balloon_c)$/.test(n)) {   // the envelope glows from inside when the burner's on: brightest low down, fading to the crown
        const m = o.material.clone(); m.customProgramCacheKey = () => 'balloon-glow';
        m.onBeforeCompile = sh => { sh.uniforms.uGlow = balloonGlow;
          sh.vertexShader = 'varying float vBy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBy = position.y;');
          sh.fragmentShader = 'uniform float uGlow; varying float vBy;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n totalEmissiveRadiance += uGlow * diffuseColor.rgb * vec3(1.0, 0.72, 0.45) * (0.25 + 0.75 * (1.0 - smoothstep(2.2, 7.6, vBy)));'); };
        o.material = m; }
      else if (o.material.color?.getHex() === 0xffb04a) { balloonFlame = o; o.visible = false;
        const core = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.95, depthWrite: false })); core.scale.set(0.55, 0.8, 0.55); core.position.y = 2.1 * 0.2; core.renderOrder = 2; o.add(core); } });
    // four ropes from the basket's corners up to the skirt, and a little frame holding the burner
    const rod = (a, c, r) => { const d = new THREE.Vector3().subVectors(c, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 5), ropeMat || new THREE.MeshLambertMaterial({ color: 0x6b5236 }));
      m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); b.add(m); };
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const low = new THREE.Vector3(sx * 0.56, 0.84, sz * 0.56), high = new THREE.Vector3(sx * 0.62, 2.24, sz * 0.62);
      rod(low, high, 0.022); rod(new THREE.Vector3(sx * 0.13, 1.3, sz * 0.13), high.clone().lerp(low, 0.08), 0.014); }
    balloon.add(b); }
  const p = kitM('Sky_Pad'); if (p) balloonPad.add(p); });
// where she and the balloon are during a trip: flying out (first 10%), walking from spot to spot, flying home (last 10%)
const V3 = THREE.Vector3;
function voyagePose(act) {
  const isl = TRIP_ISLES.find(i => i.id === act.isle); if (!isl) return null;
  const p = act.smoothP ?? act.progress ?? 0, home = new V3(BALLOON.x, 0.45, BALLOON.z), padP = isleSpot(isl, 'pad'), land = new V3(padP.x, padP.y, padP.z);
  if (p < 0.1 || p > 0.9) {
    const u = p < 0.1 ? p / 0.1 : 1 - (p - 0.9) / 0.1, e = u * u * (3 - 2 * u), b = home.clone().lerp(land, e); b.y += Math.sin(e * Math.PI) * 45;
    const dir = p < 0.1 ? land.clone().sub(home) : home.clone().sub(land);
    return { flying: true, balloon: b, pos: b.clone().add(new V3(0, 1.18, 0)), heading: Math.atan2(dir.x, dir.z), act: { ...act, ride: false, phase: 'doing', anim: 'lookup', flying: true }, isl, text: p < 0.1 ? `flying the balloon to ${isl.name}` : 'flying home in the balloon' };
  }
  const stops = ['pad', ...(act.route || []), 'pad'], segs = stops.length - 1, x = (p - 0.1) / 0.8 * segs, i = Math.min(segs - 1, Math.floor(x)), f = x - i;
  const A = isleSpot(isl, stops[i]), B = isleSpot(isl, stops[i + 1]), walk = f < 0.3, w = walk ? f / 0.3 : 1;
  const pos = new V3(A.x + (B.x - A.x) * w, A.y + (B.y - A.y) * w, A.z + (B.z - A.z) * w), sp = isl.spots[stops[i + 1]][2];
  return { flying: false, balloon: land, pos, heading: Math.atan2(B.x - A.x, B.z - A.z), act: { ...act, ride: false, phase: walk ? 'walking' : 'doing', anim: !sp ? 'stand' : sp.draw && !sp.food ? 'flap' : 'peck' }, isl,
    text: walk ? (sp ? `on ${isl.name}, heading off ${sp.food ? 'to find food' : 'exploring'}` : `on ${isl.name}, back to the balloon`) : sp ? `on ${isl.name}: ${sp.does}` : `on ${isl.name}, packing up the balloon` };
}

// ---- speech and thought bubbles: one crisp layer over the scene for everyone who talks or thinks ----
const bubbleLayer = document.createElement('div'); bubbleLayer.id = 'bubbles'; ($('world-view') || document.body).appendChild(bubbleLayer);   // inside the island's landmark
const bubbles = new Map(), chatter = new Map();
let lastThought = '', thoughtUntil = 0, curAct = null;
const THINKS = { lie: ['so warm.', 'mm. sun.', 'five more minutes.'], sit: ['nice and quiet here.', 'i wonder what nena is up to.', 'hm.'], jog: ['left, right, left.', 'one more lap!', 'puff puff.'], jump: ['and up!', 'nine... ten...'],
  peck: ['ooh, a good one.', 'what is this?', 'that one is mine.'], dig: ['dig dig dig.', 'nearly there.', 'the ground is soft here.'], chop: ['timber!', 'one more swing.', 'hup!'], sing: ['♪ la la laaa ♪', '♪ hm hm hmm ♪'] };
// what Nena and a traveller say to each other at the campsite
function visitScript(c, met) {
  if (!c) return [];
  const home = c.from.split(',')[0];
  const first = [['camper', `oh, hello! i'm ${c.name}.`], ['nena', `hello ${c.name}! i'm nena. is that your tent?`], ['camper', `it is. i came all the way from ${home}.`],
    ['nena', pickOf([`what is it like there?`, `is it far?`, `i have never been to ${home}.`])], ['camper', c.says], ['nena', pickOf(['i would like to see that.', 'that sounds nice.', 'oh! i will remember that.'])],
    ['camper', pickOf(['you have a lovely island.', 'your fire is very warm.', 'stay a bit, if you like.'])]];
  const again = [['nena', `${c.name}! you are still here.`], ['camper', pickOf(['the island grows on you.', 'i like the quiet here.', 'one more night, i think.'])],
    ['nena', pickOf(['have you seen the pond yet?', 'did you sleep well?', 'want to sit by the fire?'])], ['camper', c.says], ['nena', pickOf(['ha. i like that.', 'mm.', 'i will tell my diary.'])]];
  return met ? again : first;
}
const NPC_COLOR = { Bo: '#7f8fa6', Pip: '#3a3f6b', Suvi: '#e8743a' };
const pickOf = a => a[Math.floor(Math.random() * a.length)];
// who is saying or thinking something right now: Nena, visitors' gulls, the neighbours and the camper
function talkers(pos) {
  const list = [], t = Date.now();
  const thought = qs.get('think') || now?.thought, says = qs.get('say') || now?.say;   // ?say= / ?think= preview a bubble
  if (thought && thought !== lastThought) { lastThought = thought; thoughtUntil = qs.has('think') ? Infinity : t + 9000; }
  const nenaAt = new THREE.Vector3(pos.x, pos.y + 2.5, pos.z);
  if (localSay && t < localSay.until) list.push({ key: 'nena', name: 'Nena', text: localSay.text, kind: 'say', pos: nenaAt, color: '#c74f12', main: true });
  else if (says) list.push({ key: 'nena', name: 'Nena', text: says, kind: 'say', pos: nenaAt, color: '#c74f12', main: true });
  else if (t < thoughtUntil && lastThought) list.push({ key: 'nena', name: 'Nena', text: lastThought, kind: 'think', pos: nenaAt, color: '#c74f12', main: true });
  list.push(...dyn.talkers());
  // the neighbours say something when she is close, and think to themselves now and then
  for (const n of now?.npcs || []) {
    const at = dyn.npcAt(n.name); if (!at || !n.out) continue;
    let c = chatter.get(n.name); if (!c) { c = { next: t + 4000 + Math.random() * 20000 }; chatter.set(n.name, c); }
    if (qs.has('chatter') && !c.text) c.next = 0;
    if (t > c.next && !n.moving) { const near = Math.hypot(at.x - pos.x, at.z - pos.z) < 6, info = NEIGHBOURS.find(x => x.name === n.name);
      if (near && info?.says) Object.assign(c, { text: pickOf(info.says), kind: 'say', until: t + 7000 });
      else if (Math.random() < 0.55 && THINKS[n.anim]) Object.assign(c, { text: pickOf(THINKS[n.anim]), kind: 'think', until: t + 5500 });
      c.next = t + 18000 + Math.random() * 30000; }
    if (c.until > t) list.push({ key: `n:${n.name}`, name: n.name, text: c.text, kind: c.kind, pos: at.clone().setY(at.y + 2.1), color: NPC_COLOR[n.name] || '#6a6f94' });
  }
  const camp = dyn.camperAt(), who = dyn.camperWho();
  // a proper visit: when Nena goes to the campsite they talk, taking turns, and the traveller turns to face her
  const visiting = camp && curAct?.action === 'visit_camper' && curAct.phase === 'doing' && Math.hypot(camp.x - pos.x, camp.z - pos.z) < 7;
  dyn.camperTalk(visiting ? pos : null);
  if (visiting) { const info = CAMPERS.find(x => x.name === who);
    let v = chatter.get('visit'); if (!v || v.who !== info?.name) { v = { who: info?.name, lines: visitScript(info, (lifeData?.metCampers || []).includes(info?.name)), i: 0, next: t + 600 }; chatter.set('visit', v); }
    if (t > v.next && v.i < v.lines.length) { v.cur = v.lines[v.i++]; v.until = t + 4200; v.next = t + 4600; }
    if (v.cur && v.until > t) { const [who, text] = v.cur;
      if (who === 'nena') { for (let i = list.length - 1; i >= 0; i--) if (list[i].key === 'nena') list.splice(i, 1); list.push({ key: 'nena', name: 'Nena', text, kind: 'say', pos: nenaAt, color: '#c74f12', main: true }); }
      else list.push({ key: 'camper', name: info?.name || 'camper', text, kind: 'say', pos: camp.clone().setY(camp.y + 2.2), color: '#25806a' }); }
    return list; }
  else chatter.delete('visit');
  if (camp) { const info = CAMPERS.find(x => x.name === who); let c = chatter.get('camper'); if (!c) { c = { next: t + 8000 }; chatter.set('camper', c); }
    if (t > c.next && info) { const near = Math.hypot(camp.x - pos.x, camp.z - pos.z) < 7; Object.assign(c, near ? { text: info.says, kind: 'say', until: t + 8000 } : { text: pickOf(['nice island.', 'my tent is very straight today.', `i miss ${TOWN_ISLANDS.find(x => x.id === info.home)?.name || 'home'} a little.`]), kind: 'think', until: t + 5500 }); c.next = t + 25000 + Math.random() * 30000; }
    if (c.until > t) list.push({ key: 'camper', name: info?.name || 'camper', text: c.text, kind: c.kind, pos: camp.clone().setY(camp.y + 2.2), color: '#25806a' }); }
  return list;
}
const scr = new THREE.Vector3();
function placeBubbles(list) {
  const seen = new Set(), rects = [], W = innerWidth, H = innerHeight;
  const items = list.map(it => { scr.copy(it.pos).project(camera); return { ...it, sx: (scr.x * 0.5 + 0.5) * W, sy: (-scr.y * 0.5 + 0.5) * H, behind: scr.z > 1, d: camera.position.distanceTo(it.pos) }; })
    .filter(it => !it.behind && it.d < (it.main ? 220 : 95)).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.d - b.d);
  for (const it of items) {
    let b = bubbles.get(it.key);
    if (!b) { const el = document.createElement('div'); el.className = 'bub-at'; el.innerHTML = '<div class="bub"><b class="who"></b><span class="txt"></span></div>'; bubbleLayer.appendChild(el); b = { el, inner: el.firstChild }; bubbles.set(it.key, b); }
    if (b.text !== it.text || b.kind !== it.kind) {
      b.text = it.text; b.kind = it.kind; b.inner.className = `bub ${it.kind}`; b.inner.style.setProperty('--who', it.color);
      b.inner.querySelector('.who').textContent = it.kind === 'think' ? `${it.name} thinks` : it.name; b.inner.querySelector('.txt').textContent = it.key.startsWith('v') ? it.text : voice(it.text);   // visitors' own words stay as they typed them
      b.inner.classList.remove('pop'); void b.inner.offsetWidth; b.inner.classList.add('pop'); b.w = b.inner.offsetWidth; b.h = b.inner.offsetHeight + (it.kind === 'think' ? 30 : 16);
    }
    seen.add(it.key); b.el.classList.remove('out');
    const s = it.main ? Math.max(0.8, Math.min(1.05, 1.2 - it.d / 120)) : Math.max(0.62, Math.min(1, 1.15 - it.d / 80)), w = b.w * s, h = b.h * s;
    let x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, it.sx)), y = it.sy;
    for (let k = 0; k < 4; k++) { const hit = rects.find(r => x - w / 2 < r.x + r.w && x + w / 2 > r.x && y - h < r.y + r.h && y > r.y); if (!hit) break; y = hit.y - 4; }
    y = Math.max(h + 8, y); rects.push({ x: x - w / 2, y: y - h, w, h });
    b.inner.style.setProperty('--tx', `${Math.max(-b.w / 2 + 22, Math.min(b.w / 2 - 22, (it.sx - x) / s))}px`);
    b.el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }
  for (const [k, b] of bubbles) if (!seen.has(k) && !b.el.classList.contains('out')) { b.el.classList.add('out'); setTimeout(() => { if (b.el.classList.contains('out')) { b.el.remove(); bubbles.delete(k); } }, 300); }
}

// ---- frame loop ----------------------------------------------------------------
const clock = new THREE.Clock(), bubble = $('bubble'), head = new THREE.Vector3();
let swimT = 0, heading = 0, elapsed = 0, lastSay = null, talkUntil = 0;
let chopT = null, chopping = null, voyS = null, voyRun = null;
// meeting you in first person: what she says (shown only here, in your bubble), and how she reacts
let meet = null, localSay = null, door = null;
const nenaSays = text => { localSay = { text, until: Date.now() + 6000, talk: elapsed + Math.min(2.5, 0.6 + text.length * 0.04) }; };
const greeting = () => { const h = now?.hour ?? 12;
  return pickOf(h >= 21 || h < 6 ? ["Oh! You're up late too.", 'Hello! Look at all the stars.', 'Shh, everyone is asleep. Hello though!']
    : h < 10 ? ['Good morning! You made me jump.', 'Oh, hello! Did you sleep well?', 'Morning! I was just getting started.']
    : ['Oh! Hello there.', "Hello! You're just my height.", 'Hi! I wondered who that was.', 'Oh, a visitor! Hello!']); };
const HELLOS = ['Hello again!', 'I like having company.', 'Do you want to see the pond?', 'Shall we look for bugs later?', 'Watch this!', "You can stay as long as you like.", 'Mind the lagoon, it is cold.', 'Have you been up the lookout? There is a ladder.'];
function hello() { if (!meet) return; meet.emote = pickOf(['heart', 'exclaim', 'heart']); meet.pop = elapsed + 2.2; meet.hop = elapsed + 0.7;
  const doing = now?.activity?.phase === 'doing' && now.activity.label; nenaSays(doing && Math.random() < 0.3 ? `I'm ${doing}. Come and watch!` : pickOf(HELLOS)); sound.pop?.(); if (now?.care && local) { const r = local.care('pet'); if (r.ok) careFx('heart'); } }   // saying hello up close counts as a cuddle
addEventListener('keydown', e => { if (e.key.toLowerCase() !== 'e' || !walk?.on || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; if (door?.near) door.go(); else if (meet) hello(); });   // the woodlot tree she is chopping, and how far she got
function frame() {
  const dt = Math.min(0.1, clock.getDelta()); elapsed += dt;
  const act = now?.activity || { phase: 'idle', action: 'idle', anim: 'stand' };
  if (qs.has('ride')) { act.phase = 'walking'; act.ride = true; }   // preview her on the robot
  if (qs.has('voyage')) { const [id, pr] = qs.get('voyage').split(':'), isl = TRIP_ISLES.find(i => i.id === id) || SKY_ISLANDS[0]; Object.assign(act, { action: 'voyage', anim: 'voyage', phase: 'doing', isle: isl.id, route: Object.keys(isl.spots).filter(k => k !== 'pad').slice(0, 4), progress: window.__world?.vp ?? Number(pr || 0.5), dur: ACTIONS.voyage.dur }); }   // preview a trip: ?voyage=wood:0.5
  if (qs.has('act')) { const [a, pr] = qs.get('act').split(':'); if (ACTIONS[a]) Object.assign(act, { action: a, anim: ACTIONS[a].anim, place: ACTIONS[a].place ?? act.place, phase: 'doing', progress: Number(pr ?? 0.5), label: ACTIONS[a].label }); }   // preview: doing something
  curAct = act;
  if (act.anim === 'voyage' && act.phase === 'doing' && !(qs.has('voyage') && !qs.has('voyrun'))) {   // her mind only reports progress every second or so: run it on between reports, and ease out the difference, so the balloon glides
    const t = performance.now(), dur = act.dur || ACTIONS.voyage.dur;
    if (qs.has('voyrun')) { voyRun ||= { p: act.progress, at: t }; act.progress = Math.min(1, voyRun.p + Math.floor((t - voyRun.at) / 1000) / dur); }   // preview: let the trip play
    if (!voyS || voyS.src !== act.progress || voyS.isle !== act.isle) Object.assign(voyS ||= {}, { src: act.progress, isle: act.isle, at: t, shown: voyS?.shown ?? act.progress });
    const want = Math.min(1, voyS.src + (t - voyS.at) / 1000 / dur);
    voyS.shown = Math.abs(want - voyS.shown) > 0.05 ? want : Math.min(1, voyS.shown + dt / dur + (want - voyS.shown) * (1 - Math.exp(-dt * 1.5)));
    act.smoothP = voyS.shown; } else voyS = null;
  if (qs.has('at')) { const [ax, az] = qs.get('at').split(',').map(Number); target.set(ax, 0, az); if (!qs.has('ride') && !qs.has('act')) { act.phase = 'idle'; act.anim = 'stand'; } }   // preview: stand her somewhere
  const pos = nena.root.position, k = 1 - Math.exp(-dt * 6), doing = act.phase === 'doing';

  sincePos += dt;
  const goal = target.clone().addScaledVector(vel, Math.min(sincePos, 0.35)); let voy = null;   // where she'll be by now
  if (doing && act.anim === 'swim') { swimT += dt * 0.55; goal.set(town.pond.x + Math.cos(swimT) * 5.5, 0.12, town.pond.z + Math.sin(swimT) * 5.5); heading = -swimT; }            // circles on the pond
  else if (doing && act.anim === 'dive') { swimT += dt * 0.5; const l = Math.hypot(target.x, target.z); goal.set(target.x / l * (WORLD.radius + 3.5) + Math.cos(swimT) * 2, 0, target.z / l * (WORLD.radius + 3.5) + Math.sin(swimT) * 2); heading = -swimT; }   // out in the sea
  else if (doing && act.anim === 'voyage' && (voy = voyagePose(act))) { goal.copy(voy.pos); heading = voy.heading; if (voy.flying || pos.distanceTo(goal) > 6) pos.copy(goal); }   // out on a big island
  else if (doing && act.action === 'stay_cabin') { const ip = isletPos(act.islet ?? 0), a = CABIN_FACE; goal.set(ip.x + Math.sin(a) * 2.5, 0.35, ip.z + Math.cos(a) * 2.5); heading = a; if (pos.distanceTo(goal) > 12) pos.copy(goal); }   // on the step of her cabin
  else if (doing && act.anim === 'sail') { swimT += dt * 0.5; const ip = isletPos(act.islet ?? 0); goal.set(ip.x + Math.cos(swimT) * 1.6, 0.35, ip.z + Math.sin(swimT) * 1.6); heading = -swimT; if (pos.distanceTo(goal) > 12) pos.copy(goal); }   // ashore on a little island
  else if (doing && act.anim === 'chop' && (chopT = chopT && town.woodlot.standing().includes(chopT) ? chopT : town.woodlot.standing().sort((a, b) => Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z))[0] || null)) {
    // walk up to a standing woodlot tree and face it
    const dx = target.x - chopT.x, dz = target.z - chopT.z, d = Math.hypot(dx, dz) || 1; goal.set(chopT.x + dx / d * 1.3, 0, chopT.z + dz / d * 1.3); heading = Math.atan2(chopT.x - goal.x, chopT.z - goal.z); }
  else if (doing && act.anim === 'inside' && act.place) { const s = site(act.place); goal.set(s.x, 0, s.z); heading = 0; }                                           // indoors
  else if (doing && ['read', 'sit', 'lie'].includes(act.anim) || (doing && act.place === 'beach' && act.anim !== 'fish')) heading = Math.atan2(-target.x, -target.z);   // back to the wall / the sea
  else if (doing && act.anim === 'fish') heading = act.place === 'river' ? 0 : Math.atan2(target.x, target.z);                                                       // facing the water
  else if (now) heading = now.heading;
  // you, walking about in first person: when you come close she notices you, turns to you and says hello
  { const me = walk?.where;
    // (indoors she only says hello if you're in there with her, and awake)
    if (me && !voy && !(doing && act.anim === 'inside' && !(homeSpot && act.action !== 'sleep'))) { const dx = me.x - pos.x, dz = me.z - pos.z, d = Math.hypot(dx, dz);
      if (d < 4.2 && Math.abs(me.y - pos.y) < 2.5) { if (!meet) { meet = { at: elapsed, emote: 'heart', pop: elapsed + 2.5, hop: elapsed + 0.6 }; nenaSays(greeting()); }
        meet.dx = dx; meet.dz = dz; meet.dy = me.y - pos.y; if (act.phase !== 'walking') heading = Math.atan2(dx, dz); }
      else if (meet && d > 6.5) meet = null;
      const touch = matchMedia('(pointer: coarse)').matches; door = interiors?.update(dt, nightness);   // a door you can go through comes first
      if (door?.near) walk.setHint(touch ? door.text.replace('Press E to', 'Tap to') : door.text, door.go);
      else walk.setHint(meet ? (touch ? 'Tap to say hello' : 'Press E to say hello') : '', meet ? hello : null); }
    else { meet = null; if (walk?.on) { door = interiors?.update(dt, nightness); walk.setHint(door?.near ? (matchMedia('(pointer: coarse)').matches ? door.text.replace('Press E to', 'Tap to') : door.text) : '', door?.go); } else door = interiors?.update(dt, nightness); } }
  // at home while you're in her house: she's in there with you, in bed, in her armchair, at her desk or in the kitchen
  var homeSpot = doing && act.place && act.place === interiors?.inside ? interiors.spot(act.action) : null;   // (her house, or the museum)
  if (homeSpot) { goal.copy(homeSpot.pos); pos.copy(goal); heading = homeSpot.heading; nena.root.rotation.y = heading; }
  else if (wasHome) pos.copy(goal);   // you've gone out (or she has): back at the house at once, not gliding over from the room
  wasHome = !!homeSpot;
  if (elapsed < careT && act.phase !== 'walking' && !voy && !homeSpot) heading = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);   // she turns to you while you're looking after her
  if (qs.has('face')) heading = Number(qs.get('face'));   // preview: which way she faces
  pos.lerp(goal, act.phase === 'walking' && vel.lengthSq() > 0 ? 1 - Math.exp(-dt * 14) : k);   // on the move: follow closely; settling: ease in
  let dh = heading - nena.root.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  nena.root.rotation.y += dh * k;
  { const want = 1.45 * (Number(qs.get('size')) || 1) ; nena.root.scale.setScalar(nena.root.scale.x + (want - nena.root.scale.x) * Math.min(1, dt * 8)); }   // smaller in the basket, so she fits inside it
  // her face: mood, weather, what she's doing and what just happened
  if (now?.say !== lastSay) { lastSay = now?.say; if (lastSay) talkUntil = elapsed + Math.min(2.5, 0.6 + lastSay.length * 0.04); }
  const f = feelings.compute(now && { ...now, weather: qs.get('weather') || now.weather }, elapsed, qs.get('feel') || window.__world?.feel);
  f.talk = elapsed < talkUntil || elapsed < (localSay?.talk ?? 0);
  if (meet) {   // looking at you: eyes follow you round, a smile, and a little hop when you say hello
    let rel = Math.atan2(meet.dx, meet.dz) - nena.root.rotation.y; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    f.lookX = Math.max(-1, Math.min(1, Math.sin(rel) * 1.4)); f.lookY = Math.max(-0.6, Math.min(0.6, meet.dy * 0.3));
    f.happy = Math.max(f.happy || 0, 0.7); if (elapsed < meet.pop) f.emote = meet.emote; if (elapsed < meet.hop) f.bounce = 1; }
  nena.setFeeling(f);
  const tool = nena.animate(dt, voy ? voy.act : homeSpot ? { ...act, anim: homeSpot.anim } : act);
  // chopping: each blow shakes the tree; when she finishes, the tree comes down, away from her
  if (doing && act.anim === 'chop' && chopT) { if (tool?.hit) town.woodlot.hit(chopT); chopping = { t: chopT, p: act.progress ?? 0 }; }
  else if (chopping) { if (chopping.p > 0.7 || qs.has('act')) town.woodlot.fell(chopping.t, Math.atan2(chopping.t.x - pos.x, chopping.t.z - pos.z), now?.day ?? 0); chopping = null; chopT = null; }
  town.woodlot.tick(dt, now?.day ?? 0, elapsed);
  balloonHeat += ((voy?.flying ? 1 : 0) - balloonHeat) * (1 - Math.exp(-dt * 2.5));   // the burner roars while she's in the air
  { const fl = 0.85 + Math.sin(elapsed * 23) * 0.08 + Math.sin(elapsed * 37.7) * 0.07;
    balloonGlow.value = balloonHeat * (0.55 + 0.25 * fl) * (0.8 + nightness * 0.6);
    if (balloonFlame) { balloonFlame.visible = balloonHeat > 0.03; balloonFlame.scale.set(1.3, balloonHeat * (2.3 + fl * 1.3), 1.3); balloonFlame.position.y = 1.35 - 2.01 * balloonFlame.scale.y; } }   // the flame grows up out of the burner
  if (voy) { balloon.position.copy(voy.balloon); } else balloon.position.set(BALLOON.x, 0.45 + Math.sin(elapsed * 0.8) * 0.05, BALLOON.z);   // waiting at the lookout, tugging gently at its rope

  const hour = qs.has('hour') ? Number(qs.get('hour')) : now ? now.hour : 12;
  const showEv = qs.get('show') || now?.event?.show || null;
  setSky(hour, qs.get('weather') || now?.weather || 'clear', dt, showEv);
  wild.update(dt, elapsed, { hour, season: town.town.userData.season || 'summer', rain: wx.rain + wx.storm });
  // draw distance: pull the haze in and stop drawing what is past it (the sky dome shrinks to stay inside)
  { const D = settings.draw ?? 1; scene.fog.near *= D; scene.fog.far *= D;
    const far = Math.max(scene.fog.far + 60, 1400 * Math.pow(D, 1.5)); if (Math.abs(camera.far - far) > 1) { camera.far = far; camera.updateProjectionMatrix(); }
    skyDome.dome.scale.setScalar(Math.min(1, far * 0.92 / 700)); }
  // Auto resolution: every second or so, look at how long frames are taking
  if (settings.res === 'auto' && dt > 0 && dt < 0.25) { res.acc += dt; res.n++;
    if (res.acc > 1.2) { const ms = res.acc / res.n * 1000; res.acc = 0; res.n = 0;
      if (ms > 24 && res.auto > 0.5) { res.auto = Math.max(0.5, res.auto - 0.125); res.good = 0; renderer.setPixelRatio(pixelRatio()); resize(); }
      else if (ms < 17.5 && res.auto < 1 && ++res.good >= 4) { res.auto = Math.min(1, res.auto + 0.125); res.good = 0; renderer.setPixelRatio(pixelRatio()); resize(); } } }
  town.setNight(nightness, doing && act.action === 'watch_film', elapsed); tickWater(elapsed, nightness);
  town.setSeason(qs.get('season') || now?.season || 'summer', !lifeData || lifeData.shaken !== now?.day);
  town.setEvent(showEv);
  town.setClock(hour);
  town.setObservatory(nightness, doing && act.action === 'observe', elapsed);
  town.setLights(nightness, elapsed);
  far.update(elapsed, nightness, sky);
  bugs.update(elapsed, nightness);
  crt.uniforms.time.value = elapsed; anime.uniforms.time.value = elapsed;
  dots.uniforms.amount.value = 1 - nightness * 0.5;   // lighter touch at night so the glow reads
  dyn.update(dt, elapsed, qs.get('npcs') ? now?.npcs?.map(n => ({ ...n, out: true })) : now?.npcs, nightness);   // ?npcs=1 shows everyone (previews)
  { const p = nena.root.position, edge = Math.hypot(controls.target.x, controls.target.z) / WORLD.radius;
    sound.update(dt, { ...wx, day: 1 - nightness, summer: (now?.season || '') === 'summer', winter: (now?.season || '') === 'winter', seaNear: 0.35 + Math.max(0, edge - 0.4) * 1.2, near: nearSounds() }); void p; }
  dyn.setVisitors([...(now?.visitors || []), ...(qs.get('gull') && now ? [{ id: -1, name: 'a gull', x: now.pos.x + 1.6, z: now.pos.z + 1.2, wave: Date.now() }] : [])], elapsed, dt);   // ?gull=1 previews a visitor
  const sp = snow.geometry.attributes.position;
  if (wx.snow > 0.02) { for (let i = 0; i < SNOW; i++) { let y = sp.getY(i) - dt * (1.5 + (i % 5) * 0.3); if (y < 0) y = 30; sp.setY(i, y); } sp.needsUpdate = true; }

  if (flight) { flight.t = settings.calm ? 1 : Math.min(1, flight.t + dt * (flight.sp || 0.7)); const e = flight.t * flight.t * (3 - 2 * flight.t); controls.target.lerpVectors(flight.from, flight.to, e); camera.position.lerpVectors(flight.fromCam, flight.toCam, e); if (flight.t >= 1 || keys.size) flight = null; }
  if (walk?.on) { /* walking: walk.update moves the camera */ }
  else if (freeCam) {
    const sp = (keys.has('shift') ? 40 : 16) * dt, f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize(); const r = new THREE.Vector3(-f.z, 0, f.x), mv = new THREE.Vector3();
    if (keys.has('w') || keys.has('arrowup')) mv.add(f); if (keys.has('s') || keys.has('arrowdown')) mv.sub(f); if (keys.has('d') || keys.has('arrowright')) mv.add(r); if (keys.has('a') || keys.has('arrowleft')) mv.sub(r);
    if (keys.has('e')) mv.y += 1; if (keys.has('q')) mv.y -= 1;
    mv.multiplyScalar(sp); camera.position.add(mv); controls.target.add(mv);
    // over her island the ground is the floor, or once you are underneath, the bottom of the island is the ceiling.
    // Anywhere else you can sink a long way down towards the sea.
    const L = town.town.userData.lagoon, wet = L && L.inLagoon(camera.position.x, camera.position.z), wasWet = L && L.inLagoon(camera.position.x - mv.x, camera.position.z - mv.z);
    if (L && wasWet && !wet && camera.position.y < L.surf && camera.position.y - mv.y < L.surf) { camera.position.x -= mv.x; camera.position.z -= mv.z; controls.target.x -= mv.x; controls.target.z -= mv.z; }   // underwater, the lagoon's sides are walls
    else if (wet && camera.position.y < L.bed + 0.4 && camera.position.y > L.bed - 18) { const P = camera.position, prev = P.y - mv.y, to = prev >= L.bed + 0.4 ? L.bed + 0.4 : L.bed - 18; controls.target.y += to - P.y; P.y = to; }   // the seabed
    else { const P = camera.position, TOP = 1.5, BOT = -46, R = WORLD.radius + 8, inBand = y => y < TOP && y > BOT;
      const over = Math.hypot(P.x, P.z) < R && !wet, wasOver = Math.hypot(P.x - mv.x, P.z - mv.z) < R && !wasWet;
      if (over && inBand(P.y)) {
        if (!wasOver) { P.x -= mv.x; P.z -= mv.z; controls.target.x -= mv.x; controls.target.z -= mv.z; }   // the island's side is a wall
        else { const prev = P.y - mv.y, to = prev >= TOP ? TOP : prev <= BOT ? BOT : P.y > -20 ? TOP : BOT; controls.target.y += to - P.y; P.y = to; } }
      if (P.y < -400) { controls.target.y += -400 - P.y; P.y = -400; } }
  } else if (!window.__world?.freeze && settings.follow && view !== 'island' && view !== 'away') {
    controls.maxPolarAngle = doing && act.anim === 'dive' ? 2.15 : 1.45;
    { const L = town.town.userData.lagoon; if (L && camera.position.y < L.bed + 0.6) { const d = L.bed + 0.6 - camera.position.y; camera.position.y += d; } }
    const before = controls.target.clone();
    controls.target.lerp(new THREE.Vector3(pos.x, pos.y + 1, pos.z), 1 - Math.exp(-dt * 2.5));
    camera.position.add(controls.target.clone().sub(before));   // camera travels with her
    if (view === 'close' || view === 'drift') { const off = camera.position.clone().sub(controls.target), e = 1 - Math.exp(-dt * 1.2);
      const want = view === 'close' ? 8.5 : 19, len = off.length(); off.setLength(len + (want - len) * e);
      off.y += (want * (view === 'close' ? 0.32 : 0.42) - off.y) * e;
      if (view === 'drift' && !keys.size && !settings.calm) off.applyAxisAngle(UP, dt * 0.12);
      camera.position.copy(controls.target).add(off); }
    keepInView(dt);
  }
  cloudFade.uCamPos.value.copy(camera.position);
  if (walk?.on) walk.update(dt); else controls.update();
  { const L = town.town.userData.lagoon, under = L && camera.position.y < L.surf - 0.02 && L.inLagoon(camera.position.x, camera.position.z);
    $('underwater').classList.toggle('on', !!under);
    if (under) { const lum = scene.background?.isColor ? Math.min(1, 0.35 + scene.background.r + scene.background.g) : 1; scene.fog.color.set(0x1f8fa8).multiplyScalar(Math.min(1, lum)); scene.fog.near = 1; scene.fog.far = 34; } }
  if (chartOpen()) { const d = camera.getWorldDirection(new THREE.Vector3()); updateChart({ cam: freeCam ? { x: camera.position.x, z: camera.position.z, yaw: Math.atan2(d.x, d.z) } : null }); }
  if (interiors?.inside) { hemi.groundColor.set(interiors.bounce); hemi.intensity *= interiors.dim; sun.intensity *= interiors.dim; }
  lights.settle(dt, !!interiors?.inside, () => renderer.compile(scene, camera));
  lights.update(dt, walk?.on ? camera.position : controls.target);
  { const L = town.town.userData.seaLife; if (L) L.group.visible = !interiors?.inside && camera.position.distanceTo(L.at) < 130; }
  batcher.update(dt, elapsed);
  if (uiTap) uiTap = false; else if (!careUI?.playing || ++playSkip % 4 === 0) composer.render();   // (and while you play Fish catch, the island behind draws one frame in four, so the game runs smoothly)
    // right after a tap on a button, skip one 3D frame so the button answers at once

  bubble.hidden = true;
  placeBubbles(settings.bubbles ? talkers(pos) : []); placeWant(pos);
  requestAnimationFrame(frame);
}
frame();
balloon.userData.noWalk = true;
window.__world = { batcher, THREE, get care() { return careUI; }, qs, wild, front, wx, balloon, bugs, get walk() { return walk; }, get interiors() { return interiors; }, guide: tour, renderer, dyn, scene, camera, controls, nena, sound, site, town, now: () => now, npcs: () => now?.npcs || [], camper: () => now?.camper, pos: () => now?.pos };   // handy in the console

// Phone tab row scrolls sideways: fade the right edge until you reach the end, so it's clear there's more
{ const nav = document.getElementById('nav');
  const edge = () => nav.classList.toggle('end', nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 4);
  nav.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); edge(); }

// First visit: a short welcome tour once the island has loaded (not for automated browsers)
if (!guideSeen() && !navigator.webdriver) whenK(() => setTimeout(() => { if (!guideSeen()) tour(); }, 1800));

// opened from a shared view link: go to that spot in free camera
if (qs.has('view')) { const v = qs.get('view').split(',').map(Number); if (v.length === 6 && v.every(Number.isFinite)) setTimeout(() => { if (!freeCam) $('cam').click(); camera.position.set(v[0], v[1], v[2]); controls.target.set(v[3], v[4], v[5]); controls.update(); }, 300); }

// which graphics the visitor has, sent along with any error report
try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); setGpu(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch {}
renderer.domElement.addEventListener('webglcontextlost', () => report('WebGL context lost', '', 'renderer'));

// iPhone: a two-finger pinch that starts on a card or button zooms the whole page instead of the island,
// and there was no way back. Pinches on the page are stopped (the island still zooms with two fingers),
// and if the page ever does end up zoomed, it snaps back as soon as the fingers lift.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && !e.target.closest?.('canvas')) e.preventDefault(); }, { passive: false });
{ const meta = document.querySelector('meta[name=viewport]'), base = meta?.content || '';
  const unzoom = () => { const vv = window.visualViewport; if (!meta || !vv || vv.scale <= 1.02) return;
    meta.content = base.replace(/maximum-scale=[^,]*,?\s*/, '') + ', maximum-scale=1.0001'; requestAnimationFrame(() => { meta.content = base; }); window.scrollTo(0, 0); };
  addEventListener('touchend', e => { if (!e.touches.length) setTimeout(unzoom, 60); }, { passive: true });
  window.visualViewport?.addEventListener('resize', () => setTimeout(unzoom, 300)); }

$('back-nena').onclick = () => (freeCam ? $('cam').click() : setView('follow'));

// ---- the phone: every app and option lives here (the old toolbar and tab row stay in the page, hidden, and do the work) ----
const STICKER = { 'railroad worm': 'railroadworm', 'fire beetle': 'firebeetle', 'candle beetle': 'candlebeetle', cucubano: 'cucubano', 'glowing cockroach': 'glowroach', 'soldier beetle': 'soldierbeetle' };
const BUG_EMOJI = { ladybird: '🐞', 'blue butterfly': '🦋', cricket: '🦗', 'stag beetle': '🪲', firefly: '✨', 'snow moth': '🦋', 'pond skater': '🦟', 'emerald dragonfly': '🪰' };
const phone = initPhone({
  show: p => show(p), openChart: () => $('map-btn').click(), guide: () => { close(); tour(); }, shareView,
  toggleFreeCam: () => $('cam').click(), isFreeCam: () => freeCam, setView, getView: () => view,
  LOOKS, getLook: () => settings.look, setLook: v => { settings.look = v; saveSettings(); applySettings('look'); },
  stampCount: () => (lifeData?.stamps || []).length, onOpen: () => { camUI?.close(); careUI?.close(); },
  bugbook: () => lifeData?.bugbook || {},
  bugs: () => Object.keys(SPECIES).filter(k => SPECIES[k].cat === 'bug').map(name => { const s = SPECIES[name], isl = TRIP_ISLES.find(i => i.id === s.isle);
    return { name, glow: s.glow, fact: s.fact, img: STICKER[name] ? `${import.meta.env.BASE_URL}stickers/${STICKER[name]}.png` : null, emoji: BUG_EMOJI[name] || '🐛',
      where: isl ? `Lives on ${isl.name}${s.home ? ', and visits her garden on summer nights' : ''}.` : s.s ? `In her garden in ${s.s.map(i => ['spring', 'summer', 'autumn', 'winter'][i]).join(' and ')}.` : 'Around her island all year.' }; }),
  status: () => ({ time: now ? clockText(now.hour) : '--:--', day: now ? `Day ${now.day}` : '', weather: WEATHER_ICONS[qs.get('weather') || now?.weather] || '' }),
});
// walking about yourself, at her height (walk.js), from the camera button beside the phone
var walk = createWalk({ camera, controls, scene, renderer, keys, town, sound, nena, onChange: on => { if (on && freeCam) $('cam').click(); $('back-nena').hidden = !on && !freeCam; if (on) $('back-nena').hidden = true; } });
var interiors = createInteriors({ scene, walk, town, sound, lights, collection: () => qs.has('fullmuseum') ? Object.entries(SPECIES).reduce((m, [k, v]) => ((m[v.cat] ||= []).push(k), m), {}) : lifeData?.museum, species: SPECIES, life: () => lifeData, watching: () => (now?.activity?.action === 'watch_film' ? now.activity.detail : null) })   // ?fullmuseum: preview every exhibit, wasHome = false;
var camUI = initCamera({ toggleWalk: () => walk.toggle(), isWalking: () => walk.on, toggleFreeCam: () => $('cam').click(), isFreeCam: () => freeCam,
  setView, getView: () => view, LOOKS, getLook: () => settings.look, setLook: v => { settings.look = v; saveSettings(); applySettings('look'); }, shareView,
  onOpen: () => { phone.close(false); careUI?.close(); } });
var playSkip = 0, careUI = initCare({ send: doCare, calm: () => settings.calm, sound: k => sound[k]?.(), onOpen: () => { phone.close(false); camUI?.close(); } });
new MutationObserver(() => checkLetters()).observe($('chat-dot'), { attributes: true, attributeFilter: ['hidden'] });
