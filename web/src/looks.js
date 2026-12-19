// Picture styles laid over the finished frame (after colour output, so they work in screen colours):
// an old CRT television, and chunky pixels with a small retro palette. The printed-dots look lives in main.js.
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

export function crtPass() {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, res: { value: [1, 1] }, pr: { value: 1 }, time: { value: 0 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float pr; uniform float time; varying vec2 vUv;
      void main(){
        vec2 c = vUv * 2.0 - 1.0; c *= 1.0 + dot(c, c) * vec2(0.035, 0.05); vec2 uv = c * 0.5 + 0.5;    // a gently curved glass screen
        vec2 ed = min(uv, 1.0 - uv) * res / pr; float edge = smoothstep(0.0, 2.5, min(ed.x, ed.y));     // a soft edge to the glass
        if (edge <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
        float sh = 1.2 * pr / res.x;                                                                   // colour fringing
        vec3 col = vec3(texture2D(tDiffuse, uv + vec2(sh, 0.0)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - vec2(sh, 0.0)).b);
        float line = 0.5 + 0.5 * sin(uv.y * res.y / pr * 3.14159 / 1.5);                              // scanlines, one every 3 css pixels
        col *= mix(0.72, 1.06, line);
        float m = mod(floor(gl_FragCoord.x / pr), 3.0);                                                // the red/green/blue stripes of the tube
        col *= vec3(m == 0.0 ? 1.08 : 0.94, m == 1.0 ? 1.08 : 0.94, m == 2.0 ? 1.08 : 0.94);
        col *= 1.0 - 0.32 * pow(length(c * vec2(0.62, 0.7)), 2.6);                                    // darker at the corners
        col *= 0.985 + 0.015 * sin(time * 50.0);                                                       // the faintest flicker
        col = pow(col, vec3(0.95)) * 1.06 * edge;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

export function pixelPass() {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, res: { value: [1, 1] }, size: { value: 4 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float size; varying vec2 vUv;
      float bayer(vec2 p){ vec2 q = mod(p, 4.0); int i = int(q.x) + int(q.y) * 4;
        float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
        for (int k = 0; k < 16; k++) if (k == i) return m[k] / 16.0 - 0.47; return 0.0; }
      void main(){
        vec2 cell = floor(vUv * res / size), uv = (cell + 0.5) * size / res;                         // one colour per big pixel
        vec3 col = texture2D(tDiffuse, uv).rgb;
        col = floor(col * 11.0 + bayer(cell) * 0.6 + 0.5) / 11.0;                                              // a small palette, with ordered dithering
        vec2 e = fract(vUv * res / size);
        col *= (e.x < 0.07 || e.y < 0.07) ? 0.93 : 1.0;                                                // a faint grid between the pixels
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// A painted-anime look, after the skies in TV anime backgrounds: pink and cyan colour fringing that grows
// toward the edges, fine diagonal hatching laid over the shadows, broad soft light shafts and a warm light
// leak from the top corner, thin pastel streaks across the bright sky, a richer grade and a little grain.
export function animePass() {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, res: { value: [1, 1] }, pr: { value: 1 }, time: { value: 0 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float pr; uniform float time; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 px = gl_FragCoord.xy / pr;                                                             // css pixels
        vec2 c = vUv - 0.5; float r2 = dot(c, c);
        vec2 sh = c * (0.0015 + r2 * 0.006) + vec2(0.6 * pr / res.x, 0.0);                          // fringe: stronger out at the edges
        vec3 col = vec3(texture2D(tDiffuse, vUv + sh).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - sh).b);
        vec3 bl = texture2D(tDiffuse, vUv + sh * 2.5).rgb;
        col += (vec3(1.0, 0.55, 0.75) * max(0.0, bl.r - col.r) + vec3(0.45, 0.9, 1.0) * max(0.0, col.b - bl.b)) * 0.22;   // pink and cyan halos on edges
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        // the grade: a touch more colour, shadows lifted toward teal, highlights a little creamy
        col = mix(vec3(lum), col, 1.14);
        col += vec3(-0.01, 0.025, 0.045) * (1.0 - smoothstep(0.0, 0.55, lum)) + vec3(0.03, 0.02, -0.01) * smoothstep(0.6, 1.0, lum);
        // fine diagonal hatching over the darker parts, like the shadow lines painted over foliage and rock
        vec2 dir = normalize(vec2(1.0, 1.0));
        float s = dot(px, vec2(dir.x, -dir.y)) / 6.0;
        float line = smoothstep(0.32, 0.0, abs(fract(s) - 0.5) - 0.18) * (0.6 + 0.4 * vn(px * 0.02 + time * 0.05));
        col *= 1.0 - line * 0.13 * (1.0 - smoothstep(0.25, 0.85, lum));
        // broad light shafts falling from the top right, drifting slowly, and a warm leak in that corner
        vec2 q = vUv - vec2(1.05, 1.1); float a = atan(q.y, q.x);
        float shaft = smoothstep(0.5, 1.0, sin(a * 26.0 + time * 0.12) * 0.5 + sin(a * 11.0 - time * 0.07) * 0.5 + 0.2);
        float fall = exp(-length(q) * 1.6);
        col += vec3(1.0, 0.97, 0.88) * shaft * fall * 0.12;
        col += vec3(1.0, 0.92, 0.78) * exp(-length(q * vec2(1.0, 1.4)) * 3.2) * 0.22;
        col += vec3(1.0, 0.7, 0.82) * exp(-length(vUv - vec2(-0.1, -0.1)) * 3.5) * 0.06;         // a faint pink leak low left
        // thin pastel streaks across the bright sky: a few rows, broken into dashes
        float row = floor(px.y / 2.0), pick = hash(vec2(row, 3.0)), band = floor(px.y / 90.0);
        float dash = smoothstep(0.55, 0.7, vn(vec2(px.x / 60.0 + pick * 40.0 + time * 0.3, row)));
        float streak = step(0.93, pick) * dash * smoothstep(0.55, 0.85, lum) * step(0.5, hash(vec2(band, 9.0)));
        col = mix(col, hash(vec2(row, 1.0)) < 0.6 ? vec3(1.0, 0.78, 0.9) : vec3(0.78, 0.95, 1.0), streak * 0.35);
        col += (hash(px + fract(time * 7.0) * 100.0) - 0.5) * 0.025;                               // grain
        col *= 1.0 - 0.18 * pow(r2 * 2.2, 1.6);                                                     // soft corners
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`,
  });
}
