import { DIALS, INKS } from '../light';
import { ALBEDO, DEEP, HORIZON, MATERIAL_ID } from './layer';

export const LAMPS = 14;

export const VERTEX = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;

/** Stacks the layers, lights them, puts haze between them and reduces it all to a dithered palette. */
export const FRAGMENT = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
out vec4 o;
uniform usampler2D uStreet, uLeaves, uTown, uFar, uCloud;
uniform vec3 uInk[${INKS.length}], uMat[${ALBEDO.length}], uLamp[${LAMPS}];
uniform float uDial[${DIALS.length}], uTime, uOpen, uNight, uRows;
uniform ivec4 uShift; uniform float uWidth;
${INKS.map((n, i) => `#define ${n} uInk[${i}]`).join('\n')}
${DIALS.map((n, i) => `#define d_${n} uDial[${i}]`).join('\n')}
float bayer(ivec2 p) { int v = 0; for (int b = 0; b < 3; b++) { int x = (p.x >> b) & 1, y = (p.y >> b) & 1; v += ((x ^ y) * 2 + y) * (16 >> (b * 2)); } return (float(v) + .5) / 64.; }
float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 40000); uint h = q.x * 374761393u + q.y * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return float((h ^ (h >> 16)) & 0xffffffu) / 16777216.; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float step5(float v, float n, float b) { return floor(clamp(v, 0., 1.) * n + b) / n; }
vec4 at(usampler2D t, int x, int y) { ivec2 s = textureSize(t, 0); if (y < 0 || y >= s.y || x < 0 || x >= s.x) return vec4(0); uvec4 v = texelFetch(t, ivec2(x, y), 0); return vec4(float(v.r), vec3(v.gba) / 255.); }
vec3 leafy(float s) { return s < .5 ? mix(leafLo, leafMid, s * 2.) : mix(leafMid, leafHi, s * 2. - 1.); }
vec3 surface(vec4 m, float b, float depth) {
  int id = int(m.x + .5); float s = step5(m.y, 5., b * .8 + .1), snow = d_snow * m.w;
  vec3 lightSum = amb * 1.02 + key * s * 1.25, c;
  if (id == ${MATERIAL_ID.window}) { bool on = m.z < d_lit * .82; return on ? mix(lamp, vec3(1., .96, .82), hash(vec2(m.z * 255., 3.)) * .45) : mix(uMat[${MATERIAL_ID.window}] * lightSum * .72, skyMid, .28 * m.y); }
  if (id == ${MATERIAL_ID.leaf}) c = leafy(s) * mix(1., .9, depth);
  else if (id == ${MATERIAL_ID.grass}) { c = m.z > .82 ? mix(grassLo, grassHi, .2) : mix(grassLo, grassHi, s); if (m.z > .955) c = mix(leafMid, leafHi, s); if (d_snow > m.z * .75 + .1) c = mix(cloudLo, cloudHi, s); return c; }
  else if (id == ${MATERIAL_ID.pine}) c = mix(pine * .52, pine * 1.3, s);
  else if (id == ${MATERIAL_ID.lamp}) { float on = max(uNight, d_lit); return mix(uMat[${MATERIAL_ID.cream}] * lightSum, mix(lamp, vec3(1., .97, .86), .45), step(.3, on)); }
  else c = uMat[id] * lightSum;
  bool road = id == ${MATERIAL_ID.road};
  float lay = road ? step(.62, d_snow + (b - .5) * .7) * .92 : step(b * .7 + .28, snow);
  if (id != ${MATERIAL_ID.hill} && lay > 0.) c = mix(c, mix(cloudLo, cloudHi, .55 + s * .45), road ? lay * (.75 + .25 * s) : 1.);
  return c;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); float b = bayer(p); int y = p.y - ${DEEP}; float X = float(p.x), Y = float(y), H = ${HORIZON}.;
  float gate = 0.;
  if (uOpen < 1.) {
    float soft = 60. + uWidth * .14, reach = length(vec2(uWidth * .5, uRows)) + soft, r = length(vec2(X - uWidth * .5, max(0., Y) * 1.05)) - (Y < 0. ? 26. : 0.);
    float k = clamp((reach * uOpen - r) / soft, 0., 1.); gate = 1. - k * k * (3. - 2. * k);
    if (b * .5 + hash(vec2(p)) * .2 + noise(vec2(p) / 7.) * .3 < gate) { o = vec4(0); return; }
  }
  // A breeze moves the treetops, dot by dot.
  int sway = int(floor(sin(uTime * 1.1 + Y * .05 + float(p.x + uShift.x) * .013) * clamp((Y - 40.) / 50., 0., 1.) * 1.3 + .5));
  vec4 leaves = at(uLeaves, p.x + uShift.x + sway, p.y), m = at(uStreet, p.x + uShift.x, p.y);
  vec3 c; bool done = false; float wet = 0.;
  if (leaves.x > 0. && leaves.z < d_leaf * 1.02) { c = surface(leaves, b, 0.); done = true; }
  else if (m.x > 0.) { c = surface(m, b, 0.); done = true; }
  if (!done && y < -9) { o = vec4(0); return; }
  if (!done) {
    m = at(uTown, p.x + uShift.y, p.y);
    if (m.x > 0.) {
      c = surface(m, bayer(p + ivec2(uShift.y, 0)), 1.);
      bool on = int(m.x + .5) == ${MATERIAL_ID.window} && m.z < d_lit * .82;
      float f = d_haze * clamp(.12 + Y / 120., 0., .62) + (1. - clamp(Y / 26., 0., 1.)) * .22 * d_haze;
      if (!on) c = mix(c, fog, step5(f, 7., b)); done = true;
    }
  }
  float sx = d_sunX * uWidth, sr = d_sunR, sy = min(H + d_sunY, uRows - float(${DEEP}) - sr - uRows * .12), r = length(vec2(X - sx, Y - sy));
  if (!done) {
    m = at(uFar, p.x + uShift.z, p.y);
    if (m.x > 0.) {
      bool island = m.z > .9; float s = step5(m.y, 4., b);
      c = hill * mix(vec3(.74, .76, .84), vec3(1.14, 1.08, 1.02), s); if (!island && m.z + d_snow * .5 > .34 + (1. - s) * .16) c = mix(cloudLo, cloudHi, s);
      c = mix(c, fog, step5((island ? .12 : .34) + d_haze * .62 * (1. - clamp((Y - H) / 46., 0., 1.)), 7., b)); done = true;
    }
  }
  if (!done && Y < H) {
    // Bands of sea that glint, and the path of the sun on the water.
    float d = (H - Y) / H, wave = noise(vec2((X + float(uShift.z)) / (7. + d * 26.) + uTime * .22, Y / (.9 + d * 1.6) - uTime * .16)), path = exp(-pow((X - sx) / (5. + d * 46.), 2.)) * (1. - uNight * .15);
    c = mix(seaHi, seaLo, step5(pow(d, .55) * .9 + (wave - .5) * .5, 6., b));
    if (wave + path * .42 > .93 - path * .12) c = mix(seaHi, sun, .35 + path * .6);
    c = mix(c, fog, step5(exp(-d * 9.) * .6, 6., b)); done = true;
  }
  if (!done) {
    float t = clamp((Y - H) / (uRows - float(${DEEP}) - H), 0., 1.), warp = (noise(vec2(X / 90. + 3., Y / 26.)) - .5) * .12, g = step5(t + warp, 15., b);
    c = g < .4 ? mix(skyLow, skyMid, g / .4) : mix(skyMid, skyTop, (g - .4) / .6);
    if (d_stars > 0. && hash(vec2(p) + 9.) > .9972 - t * .0015 && t > .12) { float tw = sin(uTime * 2. + hash(vec2(p.yx)) * 60.); if (hash(vec2(p.yx) + 5.) < d_stars) c = mix(c, vec3(1., .97, .92), .55 + .4 * tw); }
    float halo = exp(-max(0., r - sr) / (sr * 1.9 + 16.));
    c = mix(c, sun, step5(halo * mix(.62, .3, uNight), 7., b));
    if (r < sr) { c = sun; if (uNight > .5) { float cr = noise(vec2(X - sx, Y - sy) / 4.2 + 20.); c = mix(c, skyMid, step5((cr - .56) * 1.4, 4., b)); } else c = mix(mix(sun, vec3(1., .95, .76), .72), sun, step5(clamp(.42 - (Y - sy) / sr * .7, 0., 1.) * .8, 5., b)); }
    // High wisps and, in summer, the cumulus towers.
    float wisp = noise(vec2((X + uTime * .8 + float(uShift.w)) / 88. + Y / 60., Y / 5.)) * .66 + noise(vec2((X + uTime * 1.1 + float(uShift.w)) / 26. + Y / 30., Y / 2.2)) * .34;
    float w = smoothstep(.6, .92, wisp) * d_cirrus * smoothstep(0., .1, t) * 1.25; if (w > .08) { float under = clamp((Y - sy) / 90. + .5, 0., 1.); c = mix(c, mix(cloudHi, cloudLo, step5(under * (1. - uNight) * .55 + uNight * .3, 4., b)), step5(w, 5., b) * .86); }
    vec4 k = at(uCloud, (p.x + uShift.w + int(uTime * .9)) % textureSize(uCloud, 0).x, p.y);
    if (k.x > 0. && noise(vec2(float(p.x + uShift.w) / 3., Y / 3.)) * .3 + b * .2 + (Y - H) / 330. < d_cumulus * 1.1 - .12) { vec3 q = mix(cloudLo, cloudHi, step5(k.y * 1.12, 5., b)); c = mix(q, fog, step5((1. - clamp((Y - H) / 42., 0., 1.)) * .85, 6., b)); }
  }
  // Lamps, with a stepped halo.
  float glow = 0.; for (int i = 0; i < ${LAMPS}; i++) { vec3 l = uLamp[i]; if (l.z <= 0.) break; float d = length(vec2(X - l.x, (Y - l.y) * (Y < l.y ? .8 : 1.25))) / l.z; glow += max(0., 1. - d) * max(0., 1. - d); }
  glow *= smoothstep(.3, 1., d_lit) * mix(.4, .62, uNight); if (Y > -10.) { float q = step5(glow, 6., b); c = mix(c, max(c, mix(c * (1. + lamp * .7), lamp, .5)), q); }
  if (gate > 0.) c = mix(c, fog, gate * .7);
  o = vec4(min(c, 1.), 1);
}`;
