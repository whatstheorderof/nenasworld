// Lamps, without paying for every one of them. A real light costs something for every pixel on the screen, even
// when it's off or far away, and changing how many there are makes every material rebuild (a visible hitch). So the
// island's lamps, the great tree and the rooms only describe their light here, and a small fixed set of real lights
// moves to whichever of them matter most from where you are.
import * as THREE from 'three';

const wanted = [], real = [];
export function softLight(color, intensity, distance, decay) {   // use it like a PointLight: place it, set .intensity
  const l = new THREE.PointLight(color, intensity, distance, decay); l.visible = false; wanted.push(l); return l;
}
const at = new THREE.Vector3(), last = new THREE.Vector3(1e9, 0, 0);
let clock = 0;
const shown = o => { for (let p = o.parent; p; p = p.parent) { if (!p.visible) return false; if (!p.parent) return p.isScene === true; } return false; };

export function createLights(scene, count) {
  const fill = new THREE.HemisphereLight(0xfff4e0, 0x8a6a4a, 0); scene.add(fill);   // the soft light in a room; always there, dark outdoors
  for (let i = 0; i < count; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.8); l.userData.k = 0; scene.add(l); real.push(l); }
  function choose(focus, jump) {
    const best = wanted.filter(l => l.intensity > 0.01 && shown(l)).map(l => ({ l, d: l.getWorldPosition(at).distanceTo(focus) - l.distance * 0.5 - (real.some(r => r.userData.of === l) ? 3 : 0) }))   // the ones already lit get a little head start, so they don't flicker between two
      .sort((a, b) => a.d - b.d).slice(0, count).map(x => x.l);
    for (const r of real) { if (jump) { r.userData.of = null; r.userData.k = 0; } r.userData.keep = best.includes(r.userData.of); }
    r: for (const l of best) { if (real.some(r => r.userData.of === l)) continue;
      for (const r of real) if (!r.userData.keep && r.userData.k < 0.02) { r.userData.of = l; r.userData.keep = true; if (jump) r.userData.k = 1; continue r; } }
  }
  // by day there's nothing to light, so the lamps leave the sums altogether. The surfaces for lamplight are prepared in the background first, so dusk doesn't stutter
  let burning = true, idle = 0, getting = false;
  const set = v => { for (const r of real) r.visible = v; };
  function switchTo(v, now, prepare) {
    if (now) { burning = v; set(v); return; }
    getting = true; set(v); prepare(); set(!v); setTimeout(() => { getting = false; burning = v; set(v); }, 1500);
  }
  return {
    fill,
    // indoors: you've just walked in, so there's no time to prepare (and it's behind the fade to black)
    settle(dt, indoors, prepare) {
      if (getting) return; const need = indoors || wanted.some(l => l.intensity > 0.002 && shown(l));
      if (need) { idle = 0; if (!burning) switchTo(true, indoors, prepare); } else if (burning && (idle += dt) > 6) switchTo(false, false, prepare);
    },
    update(dt, focus) {
      const jump = focus.distanceTo(last) > 60; last.copy(focus);
      if (jump || (clock -= dt) <= 0) { clock = 0.3; choose(focus, jump); }
      for (const r of real) { const u = r.userData, l = u.of;
        u.k += ((u.keep ? 1 : 0) - u.k) * Math.min(1, dt * 6);
        if (!l) { r.intensity = 0; continue; }
        l.getWorldPosition(r.position); r.color.copy(l.color); r.distance = l.distance; r.decay = l.decay; r.intensity = l.intensity * u.k; }
    },
  };
}
