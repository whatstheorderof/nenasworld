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
