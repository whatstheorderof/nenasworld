// Loading her models. The build also makes a squeezed copy of each one (about a third of the size) under a name
// that changes with its contents, so browsers can keep it for good; vite.config.js makes them. In development, or in
// a browser that can't unsqueeze, the plain .glb is used instead.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';   // models are meshopt-compressed

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), BASE = import.meta.env.BASE_URL;
const SMALL = typeof __MODELS__ === 'undefined' ? {} : __MODELS__;   // name -> { file, size }

export function loadModel(name, ok, progress, fail = e => console.warn(`[models] ${name}`, e)) {
  const plain = () => loader.load(`${BASE}models/${name}.glb`, ok, progress, fail), small = SMALL[name];
  if (!small || typeof DecompressionStream === 'undefined') return plain();
  unsqueeze(small, progress).then(buf => loader.parseAsync(buf, `${BASE}models/`)).then(g => { try { ok(g); } catch (e) { fail(e); } },
    e => { console.warn(`[models] ${name}: using the plain copy`, e); plain(); });
}
async function unsqueeze({ file, size }, progress) {
  const res = await fetch(BASE + file); if (!res.ok || !res.body) throw new Error(`${file} ${res.status}`);
  let got = 0;
  const count = new TransformStream({ transform(chunk, c) { got += chunk.byteLength; progress?.({ loaded: got, total: size }); c.enqueue(chunk); } });
  return new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
