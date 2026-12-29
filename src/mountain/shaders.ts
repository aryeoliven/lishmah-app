/** GLSL of the Mount Sinai scene. All light is baked in textures; nothing here is lit live. */

/** The colors of the mountain face, from black through amber and turquoise to cobalt. */
const RAMP = /* glsl */ `
vec3 ramp(float t) {
  const int N = 11;
  vec3 c[N];
  float s[N];
  c[0] = vec3(.018, .017, .022); s[0] = 0.;
  c[1] = vec3(.030, .022, .022); s[1] = .09;
  c[2] = vec3(.20, .115, .065); s[2] = .18;
  c[3] = vec3(.20, .030, .012); s[3] = .29;
  c[4] = vec3(.90, .22, .03); s[4] = .42;
  c[5] = vec3(1.0, .60, .07); s[5] = .52;
  c[6] = vec3(.45, .72, .09); s[6] = .62;
  c[7] = vec3(.03, .50, .42); s[7] = .71;
  c[8] = vec3(.03, .42, .86); s[8] = .79;
  c[9] = vec3(.010, .055, .70); s[9] = .88;
  c[10] = vec3(.010, .012, .085); s[10] = 1.;
  vec3 r = c[0];
  for (int i = 0; i < N - 1; i++) r = mix(r, c[i + 1], smoothstep(s[i], s[i + 1], t));
  return r;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float softNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

const PLACE = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);';

/** The baked shadow melts into the page color, so the ground has no edge. */
export const GROUND_VERTEX = `varying vec2 v; void main() { v = uv; ${PLACE} }`;
export const GROUND_FRAGMENT = /* glsl */ `
varying vec2 v;
uniform sampler2D map;
uniform vec3 page;
void main() {
  vec3 k = texture2D(map, v).rgb / .98;
  k = mix(k, vec3(1.), smoothstep(.62, .95, length(v - .5) * 2.));
  gl_FragColor = vec4(page * min(k, vec3(1.)), 1.);
  #include <colorspace_fragment>
}`;

export const MOUNTAIN_VERTEX = /* glsl */ `
attribute float hue, line;
varying float vHue, vLine;
varying vec2 v;
varying vec3 p, n, paint;
void main() {
  paint = pow(color, vec3(2.2));
  vHue = hue; vLine = line; v = uv; p = position; n = normal;
  ${PLACE}
}`;
export const MOUNTAIN_FRAGMENT = /* glsl */ `
varying float vHue, vLine;
varying vec2 v;
varying vec3 p, n, paint;
uniform sampler2D lightOut, lightIn;
uniform float turn;
uniform float pressed[7];
uniform vec3 stones[7];
uniform vec4 pulse;
${RAMP}
void main() {
  vec3 N = normalize(n), V = normalize(cameraPosition - p);
  // The colors flow while the mountain turns, and rest exactly as painted at the front
  float dl = dot(N.xz, vec2(sin(turn), cos(turn))) - N.z;
  float t = clamp(vHue + .17 * sin(dl * 1.5), 0., 1.);
  float back = smoothstep(.2, -.5, cos(atan(p.x, p.z)));
  float flow = max(back * .55, smoothstep(.05, .9, abs(sin(dl * 1.5))) * .5);
  vec3 k = mix(paint, ramp(t) * .85 + paint * .25, flow);
  float top = max(k.r, max(k.g, k.b));
  float sat = top - min(k.r, min(k.g, k.b));
  vec3 tint = k / (top + .02);

  // Two baked lights, stones out and stones in, mixed around each stone
  float w = 0., dn = 0.;
  for (int i = 0; i < 7; i++) {
    vec3 q = p - stones[i];
    float g = exp(-dot(q, q) * 2.2);
    w += g; dn += g * pressed[i];
  }
  dn /= max(w, 1e-4);
  vec3 L = mix(texture2D(lightOut, v).rgb, texture2D(lightIn, v).rgb, clamp(dn, 0., 1.)) * 1.35;
  float lum = dot(L, vec3(.3, .5, .2));
  vec3 c = k * (.42 + .72 * L) * (.72 + .62 * max(dot(N, normalize(vec3(-.45, .62, .64))), 0.));
  c += pow(1. - abs(dot(N, V)), 3.) * vec3(.05, .055, .075) * (.3 + lum);
  c += vec3(.010, .009, .012) * smoothstep(.45, 1.1, lum);

  // Contour lines, drawn by the screen's pixels so they stay sharp at every zoom
  float fw = fwidth(vLine) + 1e-5;
  float d = abs(fract(vLine - .5) - .5) / fw;
  float core = 1. - smoothstep(.25, 1.05, d), halo = exp(-d * d * .055);
  float blue = smoothstep(.05, .4, k.b - k.r);
  vec3 lc = mix(vec3(.42, .41, .46), tint * vec3(.75, .85, 1.) + vec3(.22, .24, .2), smoothstep(.02, .16, sat));
  lc = mix(lc, vec3(.16, .80, 1.), blue * .75);
  float it = (1. - .45 * smoothstep(1.6, 2.6, p.y)) * (.10 + .95 * softNoise(vec2(atan(p.x, p.z) * 5., p.y * 2.3)));
  it *= 1. - smoothstep(.32, .6, fw) * .8;
  it *= 1. + blue * .5;
  // The wave of light that leaves a stone when its day is completed
  float ring = exp(-pow((length(p - pulse.xyz) - pulse.w * 3.4) * 2.1, 2.)) * step(pulse.w, 2.4) * (1. - pulse.w / 2.4);
  it += ring * 1.6;
  c += ring * k * 1.2;
  c = mix(c, lc * (.5 + .5 * lum), core * clamp(it, 0., .9));
  c += lc * halo * it * .07;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

export const ROCK_VERTEX = `varying vec2 v; varying vec3 p; void main() { v = uv; p = position; ${PLACE} }`;
export const ROCK_FRAGMENT = /* glsl */ `
varying vec2 v;
varying vec3 p;
uniform sampler2D map;
uniform float done, offset, turn, glow;
uniform vec3 warm;
${RAMP}
void main() {
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  vec3 k = texture2D(map, v).rgb * (.70 + .52 * max(0., dot(n, normalize(vec3(-.5, .84, .2)))));
  float l = dot(k, vec3(.3, .5, .2));
  // A completed stone takes the blue of the mountain and keeps its own cracks
  float t = .845 + .055 * sin(p.x * 3. + p.y * 2. + offset + turn * 1.4);
  vec3 q = ramp(t) * (.16 + l * 3.4) + vec3(l * .10);
  k = mix(k * mix(vec3(1.), warm * 2.1, glow), q, done);
  gl_FragColor = vec4(k, 1.);
  #include <colorspace_fragment>
}`;

export const PAINTED_VERTEX = `varying vec3 c; void main() { c = pow(color, vec3(2.2)); ${PLACE} }`;
export const FLAT_FRAGMENT = /* glsl */ `
varying vec3 c;
void main() {
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/** `part`: 1 robe, 2 legs, 3 head, 4 head covering. */
export const FIGURE_VERTEX = /* glsl */ `
attribute float part;
varying vec3 c;
void main() {
  vec3 n = normalize(mat3(instanceMatrix) * normal);
  vec3 a = part < 1.5 ? instanceColor
    : part < 2.5 ? instanceColor * .42
    : part < 3.5 ? vec3(.055, .035, .03)
    : instanceColor * 1.35 + .05;
  float l = .42 + .55 * max(0., dot(n, vec3(-.58, .74, .34))) + .22 * n.y;
  l *= mix(.7, 1., smoothstep(0., .08, position.y));
  c = a * l * 1.5;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
}`;
