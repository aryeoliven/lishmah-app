/** GLSL of the Mount Sinai scene. All light is baked in textures; nothing here is lit live. */

const OUTPUT = '#include <colorspace_fragment>';
const PLACE = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);';

const NOISE = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float softNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

/** For a moment after an aliyah is completed, everything darkens to a night purple. */
const STORM = /* glsl */ `
uniform float storm;
uniform vec3 flash;
vec3 lit(vec3 c) { return mix(c, c * vec3(.44, .35, .64), storm); }`;

/** The app's paper behind the mountain, and the storm that covers it. */
const SKY = /* glsl */ `
uniform sampler2D paperMap;
uniform vec2 res, source;
uniform float seed;
vec3 paper(vec2 at) {
  vec2 u = at / res;
  float wide = res.x / res.y, own = .5628;
  if (wide > own) u.y = (u.y - .5) * (own / wide) + .5;
  else u.x = (u.x - .5) * (wide / own) + .5;
  return texture2D(paperMap, u).rgb;
}
vec3 sky(vec2 at) {
  vec3 day = paper(at);
  if (storm < .002) return day;
  vec2 q = (at - source * res) / res.y;
  float d = length(q), h = clamp(at.y / res.y, 0., 1.);
  float n = softNoise(q * 2.6 + seed) * .55 + softNoise(q * 6.5 - seed) * .45;
  vec3 g = mix(vec3(.22, .14, .19), vec3(.016, .012, .040), smoothstep(.18, .92, h));
  g *= .34 + .66 * smoothstep(.0, .40, h);
  // A glow from behind the tablets
  g += vec3(.46, .33, .54) * exp(-d * d * 30.) * .30 + vec3(.95, .85, .95) * exp(-d * d * 90.) * .50;
  g *= .78 + .44 * n;
  float k = smoothstep(0., 1., storm * 1.15);
  return pow(mix(pow(day, vec3(.4545)), min(g, vec3(1.)), k), vec3(2.2));
}`;

export const SKY_VERTEX = 'void main() { gl_Position = vec4(position.xy, 1., 1.); }';
export const SKY_FRAGMENT = /* glsl */ `
uniform float storm;
${NOISE}${SKY}
void main() {
  gl_FragColor = vec4(sky(gl_FragCoord.xy), 1.);
  ${OUTPUT}
}`;

/** The ground is the paper itself: baked shadow, a warm wash and hand drawn contour lines. */
export const GROUND_VERTEX = `varying vec2 v; void main() { v = uv; ${PLACE} }`;
export const groundFragment = (size: number) => /* glsl */ `
varying vec2 v;
uniform sampler2D map;
${NOISE}${STORM}${SKY}
void main() {
  vec3 k = texture2D(map, v).rgb / .98;
  k = mix(k, vec3(1.), smoothstep(.5, .84, length(v - .5) * 2.));
  vec2 w = vec2(v.x - .5, .5 - v.y) * ${size.toFixed(1)};
  float r = length(w);
  float wobble = (softNoise(w * .75 + 3.) - .5) * .95 + (softNoise(w * 2.1) - .5) * .30;
  float near = (r + wobble * smoothstep(2.4, 4.2, r)) * 2.9;
  near -= .028 * near * near * .5;
  float wash = pow(1. - smoothstep(3.6, 7.2, r + wobble * .8), 1.2) * (.78 + .22 * softNoise(w * .55 + 9.));
  vec3 color = mix(vec3(1.), vec3(.975, .945, .905), wash);
  color *= 1. - .035 * (softNoise(w * 34.) * .5 + softNoise(w * 83.) * .5 - .5) * wash;
  float step1 = fwidth(near) + 1e-5, d1 = abs(fract(near) - .5) / step1;
  float line1 = (1. - smoothstep(.45, 1.35, d1)) * (1. - smoothstep(.35, .8, step1));
  float far = (r + (softNoise(w * .45 + 7.) - .5) * 2.6) * 1.15;
  float step2 = fwidth(far) + 1e-5, d2 = abs(fract(far) - .5) / step2;
  float line2 = (1. - smoothstep(.4, 1.2, d2)) * (1. - smoothstep(.35, .8, step2));
  float strength = smoothstep(7.6, 3.4, r) * (.55 + .45 * softNoise(w * 1.3 + 20.));
  k = min(k, vec3(1.)) * color;
  k = mix(k, k * vec3(.76, .66, .57), max(line1 * strength * .55, line2 * .5 * smoothstep(10., 4., r)));
  gl_FragColor = vec4(sky(gl_FragCoord.xy) * k, 1.);
  ${OUTPUT}
}`;

/** Every facet has its own painted gradient and its own straight lines, which break at the fold. */
export const MOUNTAIN_VERTEX = /* glsl */ `
attribute float hue, line;
varying float vStrength, vLine;
varying vec2 v;
varying vec3 p, n, paint;
void main() {
  paint = pow(color, vec3(2.2));
  vStrength = hue; vLine = line; v = uv; p = position; n = normal;
  ${PLACE}
}`;
export const MOUNTAIN_FRAGMENT = /* glsl */ `
varying float vStrength, vLine;
varying vec2 v;
varying vec3 p, n, paint;
uniform sampler2D lightOut, lightIn;
uniform float turn;
uniform float pressed[7];
uniform vec3 stones[7];
uniform vec4 pulse;
${STORM}
void main() {
  vec3 N = normalize(n), V = normalize(cameraPosition - p);
  // While turning, only the shine of a facet changes, never its hue
  float facing = dot(N.xz, vec2(sin(turn), cos(turn))) - N.z;
  vec3 k = paint * (1. + .16 * sin(facing * 1.5));
  // Around each stone, the shadow of a stone that is out or in
  float weight = 0., sunk = 0.;
  for (int i = 0; i < 7; i++) {
    vec3 q = p - stones[i];
    float g = exp(-dot(q, q) * 2.2);
    weight += g; sunk += g * pressed[i];
  }
  sunk /= max(weight, 1e-4);
  vec3 light = mix(texture2D(lightOut, v).rgb, texture2D(lightIn, v).rgb, clamp(sunk, 0., 1.)) * 1.35;
  float lum = dot(light, vec3(.3, .5, .2));
  float sun = dot(N, normalize(vec3(-.45, .62, .64)));
  vec3 c = k * (.50 + .72 * lum) * (.80 + .50 * max(sun, 0.)) * mix(vec3(1.), light / (lum + .02), .35);
  float edge = 1. - abs(dot(N, V));
  c += pow(edge, 4.) * vec3(.03, .035, .05) * (.3 + lum);
  // Contour lines
  float width = fwidth(vLine) + 1e-5, d = abs(fract(vLine - .5) - .5) / width;
  float core = 1. - smoothstep(.15, .85, d), halo = exp(-d * d * .10);
  float amber = smoothstep(.02, .22, k.r - k.b), blue = smoothstep(.02, .25, k.b - k.r);
  vec3 lineColor = mix(mix(vec3(.60, .55, .78), vec3(.20, .66, 1.), blue), vec3(1., .80, .50), amber);
  float ink = vStrength * (1. - smoothstep(.30, .60, width) * .8);
  // The wave of light that leaves a stone as it sinks
  float wave = exp(-pow((length(p - pulse.xyz) - pulse.w * 3.4) * 2.1, 2.)) * step(pulse.w, 2.4) * (1. - pulse.w / 2.4);
  ink *= (1. + blue * .5) * (1. + storm * .35);
  ink += wave * 1.6;
  c += wave * k * 1.2;
  c = lit(c) + flash * storm * pow(edge, 2.) * .22;
  c = mix(c, lineColor * (.5 + .5 * lum) * (1. + .8 * wave + .3 * storm), core * clamp(ink * .95, 0., .92));
  c += lineColor * halo * ink * .05;
  c *= .80 + .20 * smoothstep(0., .10, p.y);
  gl_FragColor = vec4(c, 1.);
  ${OUTPUT}
}`;

/** Stones, tablets and summit. A completed stone is night purple, and the active one sunny yellow. */
export const ROCK_VERTEX = `varying vec2 v; varying vec3 p; void main() { v = uv; p = position; ${PLACE} }`;
export const ROCK_FRAGMENT = /* glsl */ `
varying vec2 v;
varying vec3 p;
uniform sampler2D map;
uniform float done, today, glow, offset, turn;
${STORM}
void main() {
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  vec3 k = texture2D(map, v).rgb * (.60 + .68 * max(0., dot(n, normalize(vec3(-.5, .84, .2))))) * vec3(1.09, 1.04, .99);
  float l = dot(k, vec3(.3, .5, .2));
  float t = clamp((.065 + .03 * sin(p.x * 3. + p.y * 2. + offset + turn * 1.4)) / .10, 0., 1.);
  vec3 night = mix(vec3(.0078, .0029, .0254), vec3(.0385, .0189, .0824), t) * (.10 + l * 2.3) + vec3(l * .035);
  vec3 sun = vec3(1., .56, .035) * (.30 + l * 3.1);
  k = mix(mix(k, sun * (1. + glow), today), night, done);
  // The tablets keep their light in the storm
  float tablets = smoothstep(4.34, 4.42, p.y);
  gl_FragColor = vec4(mix(lit(k), k * (1. + .55 * storm), tablets), 1.);
  ${OUTPUT}
}`;

/** Fence and anything else that carries its own paint. */
export const PAINTED_VERTEX = `varying vec3 c; void main() { c = pow(color, vec3(2.2)); ${PLACE} }`;
export const FLAT_FRAGMENT = /* glsl */ `
varying vec3 c;
${STORM}
void main() {
  gl_FragColor = vec4(lit(c), 1.);
  ${OUTPUT}
}`;

/** Each lump of cloud drifts by itself, swells and changes. The small torn ones fade and are born again. */
export const CLOUD_VERTEX = /* glsl */ `
attribute float lump;
attribute vec3 middle;
uniform float time, gust;
varying vec3 c;
float sway(float a) { return sin(a) * .55 + sin(a * 1.73 + 1.1) * .30 + sin(a * 2.91 + 4.) * .15; }
vec3 spin(vec3 p, float a) { float s = sin(a), k = cos(a); return vec3(p.x * k + p.z * s, p.y, -p.x * s + p.z * k); }
void main() {
  c = pow(color, vec3(2.2));
  vec3 p = position;
  float piece = mod(lump, 4.), side = lump < 3.5 ? -1. : 1., phase = lump * 2.39;
  if (piece < .5) {
    float run = atan(p.x, p.z) * side * 2.6 - time * .34;
    vec3 out_ = normalize(vec3(p.x, 0., p.z));
    p += out_ * (sin(run + p.y * 2.) * .075 + sin(run * 1.9 - time * .11 + 2.) * .035);
    p.y += (p.y - 3.38) * (.16 * sin(run * 1.3 + .7) + .08 * sin(run * 2.7 + time * .2)) + .045 * sin(run * .8 + 1.);
    p = spin(p, side * (.10 * sway(time * .105 + phase) + gust * .22));
    p.y += .05 * sway(time * .083 + phase * 1.7);
    p.xz *= 1. + .030 * sway(time * .069 + phase * .6) + gust * .10;
  } else {
    float life = fract(time / (34. + piece * 9.) + phase * .37);
    float grown = smoothstep(0., .22, life) * (1. - smoothstep(.70, 1., life));
    vec3 l = (p - middle) * (.35 + grown) * step(.001, grown);
    l *= 1. + .12 * sin(l.yzx * 9. + time * .4 + phase);
    l = spin(l, time * .03 * side + phase) * smoothstep(0., .12, grown);
    p = spin(middle, side * ((life - .5) * .95 + gust * .3));
    p.xz *= 1. + .10 * life + .03 * sway(time * .13 + phase);
    p.y += .10 * sway(time * .11 + phase * 2.) + .12 * (life - .5);
    p += l;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

/** The crowd. When a stone sinks, a wave of awe leaves it: people duck, jump and step back, then return. */
export const FIGURE_VERTEX = /* glsl */ `
attribute float part;
uniform vec4 fear;
varying vec3 c;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 n = normalize(mat3(instanceMatrix) * normal);
  vec3 a = part < .5 ? vec3(0.) : part < 1.5 ? instanceColor : part < 2.5 ? instanceColor * .42
    : part < 3.5 ? vec3(.055, .035, .03) : instanceColor * 1.35 + .05;
  float l = .42 + .55 * max(0., dot(n, vec3(-.58, .74, .34))) + .22 * n.y;
  l *= mix(.7, 1., smoothstep(0., .08, position.y));
  c = a * l * 1.5;
  vec3 o = instanceMatrix[3].xyz;
  float r = hash(o.xz), r2 = hash(o.zx + 3.1);
  float u = fear.w - distance(o, fear.xyz) * .075 - r * .22, hold = 1.5 + r2 * 1.5;
  float go = smoothstep(0., .42, u), back = smoothstep(hold, hold + 2.2, u);
  float away = go * (1. - back), runs = step(.72, r2);
  float moving = smoothstep(0., .08, u) * (1. - smoothstep(.5, .8, u))
    + .55 * smoothstep(hold, hold + .3, u) * (1. - smoothstep(hold + 1.7, hold + 2.2, u));
  float shake = away * (1. - go * back);
  vec3 p = position;
  float turned = runs * 3.14 * smoothstep(.02, .22, u) * (1. - smoothstep(hold + 1.9, hold + 2.3, u));
  p.xz = vec2(p.x * cos(turned) + p.z * sin(turned), -p.x * sin(turned) + p.z * cos(turned));
  p.y *= 1. - .16 * away * step(r2, .45);
  p.x += sin(u * 21. + r * 40.) * .10 * p.y * moving;
  vec4 w = instanceMatrix * vec4(p, 1.);
  vec3 dir = normalize(vec3(o.x, 0., o.z));
  dir = normalize(dir + vec3(-dir.z, 0., dir.x) * (r - .5) * 1.1);
  w.xyz += dir * (away * (.05 + .13 * r + .20 * runs)
    + w.y * (.42 * smoothstep(0., .1, u) * (1. - smoothstep(.25, .9, u)) + .10 * away));
  w.y += abs(sin(u * 11. + r * 6.)) * .045 * moving * step(0., u) + .09 * exp(-pow((u - .16) * 11., 2.)) * step(.3, r);
  w.x += sin(u * 38. + r * 50.) * .0035 * shake * step(r2, .45);
  gl_Position = projectionMatrix * modelViewMatrix * w;
}`;

export const CLIMBER_VERTEX = /* glsl */ `
varying vec3 c;
void main() {
  vec3 n = normalize(mat3(modelMatrix) * normal);
  c = color * (.42 + .55 * max(0., dot(n, vec3(-.58, .74, .34))) + .22 * n.y) * 1.5;
  ${PLACE}
}`;

/** Lightning as thin as hair, from behind the tablets. */
export const BOLT_VERTEX = `attribute vec3 along; varying vec3 v; void main() { v = along; ${PLACE} }`;
export const BOLT_FRAGMENT = /* glsl */ `
varying vec3 v;
uniform float alpha, reach;
void main() {
  float x = abs(v.x), core = 1. - smoothstep(.0, .30, x), glow = 1. - smoothstep(.0, 1., x);
  glow *= glow;
  float shown = smoothstep(reach, reach - .10, v.y) * (1. - smoothstep(.80, 1., v.y)) * smoothstep(reach - 2.6, reach - 2.0, v.y);
  vec3 color = mix(vec3(.40, .22, .92), vec3(.96, .92, 1.), smoothstep(.0, 1., core));
  gl_FragColor = vec4(color, (glow * .40 + core * .95) * shown * v.z * alpha);
  ${OUTPUT}
}`;

export const BIRD_VERTEX = /* glsl */ `
attribute vec2 flap;
varying float shade;
void main() {
  float a = flap.x * smoothstep(.0, .03, abs(position.x));
  vec3 q = position;
  float x = abs(q.x);
  q.x = sign(q.x) * x * cos(a);
  q.y += sin(a) * x;
  shade = .75 + .35 * sin(a);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(q, 1.);
}`;
export const BIRD_FRAGMENT = /* glsl */ `
varying float shade;
void main() {
  gl_FragColor = vec4(vec3(mix(.80, 1., smoothstep(.5, 1.05, shade))), 1.);
  ${OUTPUT}
}`;
