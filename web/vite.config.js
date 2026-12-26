import { defineConfig } from 'vite';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

// a squeezed copy of every model, named after its contents (src/models.js loads these)
const dir = new URL('./public/models/', import.meta.url), squeezed = {}, bytes = {};
function squeeze() {
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glb'))) {
    const raw = fs.readFileSync(new URL(f, dir)), name = f.slice(0, -4), file = `assets/models/${name}-${crypto.createHash('sha1').update(raw).digest('hex').slice(0, 10)}.glbz`;
    bytes[file] = zlib.gzipSync(raw, { level: 9 }); squeezed[name] = { file, size: bytes[file].length };
  }
}

// Link previews need the full address of the preview image. Set SITE_URL (for example
// https://nenasworld.com); on Vercel the project's production address is used automatically.
const site = () => (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '');

export default defineConfig(({ command }) => { if (command === 'build') squeeze(); return {
  define: { __MODELS__: JSON.stringify(squeezed) },
  server: { fs: { allow: ['..'] } },
  build: { chunkSizeWarningLimit: 800,
    rollupOptions: { input: { main: 'index.html', world: 'world.html' },   // world.html: the world diary for her creator
      // three.js in a file of its own: it rarely changes, so returning visitors keep it cached when the game's code does
      output: { manualChunks: id => (id.includes('node_modules/three') ? 'three' : undefined) } } },
  plugins: [{ name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE_URL%', site()) },
    { name: 'squeezed-models', apply: 'build', generateBundle() { for (const [fileName, source] of Object.entries(bytes)) this.emitFile({ type: 'asset', fileName, source }); } }],
}; });
