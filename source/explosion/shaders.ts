/**
 * How the explosion and its universe look, in GLSL. `universe.ts` says when and where. Sizes are in px of the window, and
 * whatever glows goes through `fire()` from `tone.ts`.
 */

const NOISE = `
/** All eight corners at once, which compiles and runs a lot faster than one by one. */
float n(vec3 x) {
  vec3 i = floor(x), f = fract(x), a = fract(i * .3183099 + .1) * 17., b = fract((i + 1.) * .3183099 + .1) * 17.;
  f = f * f * (3. - 2. * f);
  vec4 u = vec4(a.x, b.x, a.x, b.x), v = vec4(a.y, a.y, b.y, b.y);
  vec4 c = mix(fract(u * v * a.z * (u + v + a.z)), fract(u * v * b.z * (u + v + b.z)), f.z);
  vec2 d = mix(c.xy, c.zw, f.y);
  return mix(d.x, d.y, f.x);
}
float fb(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }`;

const FLAT = `
float h2(vec2 p) { vec3 v = fract(vec3(p.xyx) * .1031); v += dot(v, v.yzx + 33.33); return fract((v.x + v.y) * v.z); }
float n2(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}`;

const ROUND = `
float box(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;

/** Numbers that look thrown, always the same ones for the same \`s\`. */
const ROLL = `
uint s;
float roll() {
  s = s * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return float((w >> 22u) ^ w) / 4294967296.;
}`;

const WARM = `
vec3 warm(float v) { return fire(v < .3 ? vec3(1., .95, .86) : v < .6 ? vec3(1., .81, .49) : v < .82 ? vec3(1., .62, .25) : vec3(.85, .47, .34)); }`;

/** A square of \`half\` around \`at\`, with \`k\` going from -1 to 1 over it. */
export const SQUARE = `
uniform vec2 size;
vec2 corner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; }
vec4 on(vec2 at) { return vec4((at / size * 2. - 1.) * vec2(1., -1.), 0., 1.); }`;

export const FULL = 'void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }';

/** From the darkest brown over Clay and orange to a soft yellow, and never white. */
const HEAT = `
vec3 heat(float x) {
  vec3 k = mix(vec3(.13, .035, .015), vec3(.56, .17, .07), smoothstep(0., .22, x));
  k = mix(k, vec3(.85, .42, .22), smoothstep(.18, .4, x));
  k = mix(k, vec3(1., .6, .16), smoothstep(.36, .58, x));
  return fire(mix(k, vec3(1., .83, .45), smoothstep(.55, .8, x)));
}`;

/** The explosion's light, and what the vacuum pulls in like smoke. Its first row is the window's top. */
export const LIGHT = `${NOISE}${HEAT}
uniform vec2 mid;
uniform float step_, rad, amp, flow, run, reach, t;
out vec4 o;
void main() {
  vec2 at = gl_FragCoord.xy * step_ - mid;
  o = vec4(0.);
  if (amp > 0.) {
    vec2 p = at / rad;
    float r = length(p);
    vec2 d = p / max(r, .001);
    // Its brightest part stays in the middle.
    vec2 bend = (vec2(fb(vec3(p * .75, t)), fb(vec3(p * .75 + 5.2, t + 1.7))) - .5) * smoothstep(0., .8, r);
    float R = length(p * mat2(.93, -.36, .36, .93) * vec2(.66, 1.06) + bend * 1.5);
    float veil = fb(vec3(p * 1.5 + bend * 2.4, t + 2.));
    float thread = pow(1. - abs(2. * fb(vec3(d * 2.6 + bend * 1.3, t + R * .55)) - 1.), 4.);
    float rays = pow(fb(vec3(d * 5.5 + bend, t + R * .3)), 2.2) * 2.3;
    float out_ = smoothstep(.12, 1.1, r);
    float L = .95 * exp(-R * R * 4.6) + .42 * exp(-R * 1.5) * (.25 + 1.25 * veil)
      + .34 * rays * out_ * exp(-R * .95) + .26 * thread * out_ * exp(-R * .8);
    float x = (1. - exp(-L * 1.55)) * .93 * amp;
    float a = smoothstep(0., .42, x);
    float haze = .16 * exp(-R * .62) * amp;
    o = vec4(heat(x) * a + fire(vec3(1., .5, .19)) * haze * (1. - a), a + haze * .5 * (1. - a));
  }
  if (flow > 0.) {
    float r = length(at) / reach;
    float th = atan(at.y, at.x) + .85 * log(r + .07) + .22 * sin(r * 6. - run * .35);
    float smoke = fb(vec3(cos(th) * 3.1, sin(th) * 3.1, log(r + .04) * 1.5 + run));
    float lane = .3 + .7 * pow(.5 + .5 * cos(7. * th + 1.6 * sin(th * 2.)), 1.4);
    // Fine threads along the stream, and darker gaps between them.
    float thin = pow(1. - abs(2. * fb(vec3(vec3(cos(th), sin(th), 0.) * 11. + vec3(0., 0., log(r + .04) * 2.2 + run * 1.15) + smoke * 2.)) - 1.), 3.);
    smoke *= .8 + .42 * thin;
    float x = flow * (2.9 * pow(smoke, 2.1) * lane * exp(-r * 2.) + .55 * exp(-r * 24.));
    float a = smoothstep(0., .5, x) * .9;
    // Its brightest parts still have shades in them.
    x = x < .55 ? x : .55 + .5 * (1. - exp(-(x - .55) / .5));
    o = vec4(mix(heat(min(x, .86)), fire(vec3(1., .93, .74)), smoothstep(.74, 1.02, x)) * a, a) + o * (1. - a);
  }
}`;

/** Clouds of dust far behind, and how uneven they are in \`a\`. They don't move, so they're drawn once. */
export const HAZE = `${NOISE}
uniform vec2 mid;
uniform float step_, reach;
out vec4 o;
void main() {
  vec2 p = (gl_FragCoord.xy * step_ - mid) / reach;
  vec2 bend = vec2(fb(vec3(p * 1.4, 1.)), fb(vec3(p * 1.4 + 4., 2.))) - .5;
  float a = fb(vec3(p * 2. + bend * 2.6, 3.)), b = fb(vec3(p * 4.1 - bend * 2., 8.));
  float cloud = smoothstep(.4, .86, a) * (.45 + .9 * b) * mix(1., .4, smoothstep(.3, 1.3, length(p)));
  o = vec4(fire(vec3(.52, .19, .085)) * cloud + fire(vec3(.55, .3, .13)) * pow(cloud, 2.6), a);
}`;

/**
 * The black, which is a cloth that lies over the page's canvas: it opens up from the middle, and in the end it's pulled
 * into it, folds first and corners last. The stars and the clouds are printed on it.
 */
export const CLOTH = `${FLAT}
uniform sampler2D light, haze;
uniform vec2 size, mid, star, mouse;
uniform float dpr, reach, open, pull, life, clock, glow, lit;
uniform vec3 night;
out vec4 o;
float specks(vec2 w, float g, float many, float big, float seed) {
  vec2 c = floor(w / g);
  float v = h2(c + seed);
  if (v > many) return 0.;
  vec2 at = (c + .2 + .6 * vec2(h2(c + seed + 7.), h2(c + seed + 13.))) * g;
  float z = big * (.6 + .9 * h2(c + seed + 21.));
  return smoothstep(z, z * .2, length(w - at)) * (.35 + .65 * h2(c + seed + 31.)) * (.72 + .28 * sin(clock * (.5 + 1.4 * h2(c + seed + 3.)) + v * 900.));
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr, p = at - mid;
  float r = length(p) + .001, th = atan(p.y, p.x);
  float grip = smoothstep(0., .35, pull);
  float m = th + .2 * grip * sin(r / reach * 5. - life * 24. + sin(th * 2.));
  float taken = pull * reach * 1.5 * (1. + .16 * sin(m * 2. + 1.) + .1 * sin(m * 3. + 4.)), rho = r + taken;
  vec2 dir = vec2(cos(m), sin(m)), w = dir * rho;
  vec2 side = mix(size - mid, mid, step(dir, vec2(0.)));
  float edge = min(side.x / max(abs(dir.x), .001), side.y / max(abs(dir.y), .001)) * 1.05;
  float tight = clamp(taken / (r + .22 * reach), 0., 1.6);
  float a = m * 11. + 2.2 * sin(m * 3. + rho / reach * 1.3) + 1.2 * sin(rho / reach * 4.);
  float b = m * 23. + 3. * sin(m * 2. + 2.) + 1.5 * sin(rho / reach * 3. + 1.);
  edge += reach * .045 * tight * (sin(a) + .5 * sin(b));
  float d = edge - rho;
  vec4 dust = texture(haze, (star + w + mouse * 4.) / size);
  float wide = open * reach * (1. + .12 * sin(th * 3. + 1.) + .08 * sin(th * 7. + 2.) + 1.5 * (texture(haze, at / size).a - .48)) - r;
  float there = smoothstep(0., 1.6, d) * smoothstep(-.1 * reach, .08 * reach, wide);
  float ridge = .5 + .35 * sin(a) + .25 * sin(b), slope = cos(a) * .65 + cos(b) * .5, held = min(tight, 1.);
  vec3 k = night + dust.rgb * .3 * (1. - .7 * held);
  k += held * (max(0., slope) * ridge * vec3(.34, .25, .19) - max(0., -slope) * vec3(.07));
  k += vec3(.5, .33, .2) * exp(-max(d, 0.) / 2.2) * grip * .7;
  float seen = 1. - smoothstep(.5, 1.4, tight);
  if (seen > 0.) {
    vec2 far = w + mouse * 6., near = w + mouse * 11.;
    k += seen * (vec3(1., .78, .56) * .55 * specks(far, 19., .24, 1., 0.) + vec3(1., .88, .7) * .9 * specks(near, 83., .3, 1.7, 40.));
  }
  float from = length(at - star) / reach;
  k += fire(vec3(1., .5, .2)) * glow * (.2 * exp(-from * 4.2) + .05 * exp(-from * 1.6));
  // It's hot where it opens, and gets dark where it's pulled in.
  k += fire(vec3(1., .5, .18)) * .55 * exp(-abs(wide) / (.05 * reach)) * lit;
  k *= mix(1., smoothstep(-.02 * reach, .2 * reach, r), grip * .8);
  float shade = .42 * step(d, 0.) * exp(min(d, 0.) / (.07 * reach)) * grip * (1. - there);
  vec4 l = texture(light, at / size) * mix(.25 * lit, 1., there);
  o = vec4(max(k, 0.) * there, there + shade);
  o = l + o * (1. - l.a);
  o.rgb += (h2(gl_FragCoord.xy + fract(clock) * 61.) - .5) / 255. * o.a;
}`;

/** Whatever flies: dust that's thrown out, dust that gathers into the galaxy, and air, which is only seen as it streams in. */
export const DUST = {
  vertex: `${SQUARE}${ROLL}${WARM}
uniform vec2 from, star, hub, mouse;
uniform float life, clock, reach, blast;
uniform int air, seeds;
out vec2 k;
out vec4 tint;
out float long_;
const float TAU = 6.2831853;
float angle, far, luck, near;
int kind;
vec2 way(float l) {
  vec2 mid = mix(from, star, smoothstep(blast, .62, l));
  mid = mix(mid, hub, smoothstep(1.2, 1.6, l));
  if (kind == 2) {
    float t = clamp((l - .5 - .16 * luck) / .28, 0., 1.), e = t * t * (3. - 2. * t);
    float r = reach * mix(.3 + .5 * far, .02 + .16 * far, e), a = angle + 2.6 * e * e + .3 * e / (.25 + far);
    vec2 q = vec2(cos(a), sin(a) * (1. - .62 * e)) * r;
    return mid + vec2(q.x * .91 - q.y * .41, q.x * .41 + q.y * .91);
  }
  float r = reach * (.1 + 1.25 * far);
  float t = clamp((l - blast - .03 * luck) / (1. - blast), 0., 1.);
  // Pushed, braked by the air, and slowly at rest, like the pieces.
  float s = clamp((t - .4) / .6, 0., 1.);
  t = (t - .6 * (s * s * s - .5 * s * s * s * s)) / .7;
  if (kind == 0) r *= log(1. + 160. * t * t / (t + .04)) / 5.042;
  r *= 1. + .13 * smoothstep(1., 1.45, l);
  // Whatever is farther out holds on for longer. Then all of it streams along a few bent ways.
  float held = clamp((l - 1.07 - .34 * far - .08 * luck) / .46, 0., 1.), e = .1 * held * (2. - held) + .9 * pow(held, 3.1);
  r *= 1. - e;
  float lane = floor(angle / TAU * 7. + .5) / 7. * TAU, a = mix(angle, lane + (angle - lane) * .22, smoothstep(0., .8, held));
  a += (.55 * sin(r / reach * 3.4 + lane * 3.) - .5 * log(r / reach + .3) * .8) * smoothstep(0., .55, held);
  return mid + vec2(cos(a), sin(a)) * r;
}
void main() {
  s = uint(gl_InstanceID) * 1973u + 9277u;
  roll();
  angle = roll() * TAU; far = roll(); luck = roll(); near = roll();
  kind = gl_InstanceID < air ? 1 : gl_InstanceID < air + seeds ? 2 : 0;
  if (kind == 1) far = sqrt(far); else if (kind == 0) far = pow(far, .8);
  vec2 now = way(life), was = way(life - .011), moved = now - was;
  float speed = length(moved);
  vec2 along = speed > .01 ? moved / speed : vec2(1., 0.);
  float thick = kind == 1 ? .35 + .4 * near : .45 + 1.15 * near * near;
  long_ = min(speed * (kind == 1 ? 1.3 : .8), kind == 1 ? 90. : 46.) * .5;
  float a = kind == 1 ? clamp(speed / 16. - .12, 0., .42) * smoothstep(1.03, 1.2, life)
    : kind == 2 ? smoothstep(.5 + .16 * luck, .56 + .16 * luck, life) * (1. - smoothstep(.72 + .16 * luck, .8 + .16 * luck, life))
    : smoothstep(blast, blast + .03, life) * (.45 + .55 * near) * (.75 + .25 * sin(clock * (.4 + luck) + luck * 40.));
  a *= 1. - smoothstep(1.58, 1.75, life);
  now -= mouse * (4. + 13. * near) * step(float(kind), .5);
  now += vec2(sin(clock * .21 + luck * 30.), cos(clock * .17 + luck * 50.)) * 8. * step(float(kind), .5);
  k = corner() * vec2(long_ + thick + 1., thick + 1.);
  tint = vec4(kind == 1 ? vec3(.95, .85, .72) : kind == 0 && luck < .35 ? vec3(.5, .45, .4) : warm(roll()), a);
  // What's stretched has the same light on more of its way.
  tint.a *= mix(1., .55, clamp(long_ / 20., 0., 1.));
  long_ = max(long_, .001);
  gl_Position = on(now - along * long_ + along * k.x + vec2(-along.y, along.x) * k.y);
  k = vec2(k.x / long_, k.y / thick);
  tint.rgb *= tint.a;
}`,
  fragment: `
in vec2 k;
in vec4 tint;
in float long_;
out vec4 o;
void main() {
  float over = max(abs(k.x) - 1., 0.) * long_;
  o = tint * smoothstep(1.25, .35, length(vec2(over, abs(k.y)))) * mix(1., .5 + .5 * k.x, clamp(long_ / 8., 0., 1.));
}`
};

/** The light behind the cracks, in the shape of the frame, and the frame's shadow on the canvas. */
export const GROUND = {
  vertex: `${SQUARE}
uniform vec2 hub, frame;
uniform vec4 shake;
out vec2 p;
void main() {
  p = corner() * (frame * .5 + 90.);
  float c = cos(shake.z), n = sin(shake.z);
  gl_Position = on(hub + shake.xy + vec2(p.x * c - p.y * n, p.x * n + p.y * c) * shake.w);
}`,
  fragment: `${ROUND}
uniform vec2 frame, origin;
uniform float hot, shade, round_;
in vec2 p;
out vec4 o;
void main() {
  float under = box(p - vec2(0., 26.), frame * .5 - 14., 12.), line = box(p, frame * .5 + 1., round_ + 1.);
  float dark = shade * (.24 * (1. - smoothstep(-34., 46., under)) + .08 * smoothstep(1., -.5, line));
  float far = length(p - origin) / (frame.x * .62);
  vec3 k = mix(mix(vec3(1., .84, .54), vec3(.96, .6, .25), smoothstep(0., .5, far)), vec3(.82, .43, .27), smoothstep(.5, 1., far));
  // It goes from its edges to the middle, or they'd show once the pieces are gone.
  float a = hot * smoothstep(.5, mix(-frame.y * .5, -.5, smoothstep(.75, 1., hot)), box(p, frame * .5 - 1., max(round_ - 1., 0.)));
  o = vec4(fire(k) * a, a + dark * (1. - a));
}`
};

/** Where a piece is, and how it's turned and rolled up, from the numbers in `state`, and which side of it burns. */
const PIECE = `
uniform sampler2D shape, state;
uniform vec2 star, frame, origin;
uniform float bulge;
vec4 at, x, y, more;
vec4 head;
vec2 dir, roll_;
vec3 up;
void load(int i) {
  at = texelFetch(state, ivec2(0, i), 0); x = texelFetch(state, ivec2(1, i), 0); y = texelFetch(state, ivec2(2, i), 0);
  more = texelFetch(state, ivec2(3, i), 0); head = texelFetch(shape, ivec2(0, i), 0);
  vec2 d = at.xy - star;
  d = vec2(dot(d, x.xy), dot(d, y.xy));
  dir = d / max(length(d), .001);
  float a = float(i) * 2.4 + 1.;
  roll_ = vec2(cos(a), sin(a));
}
float reachOf(int i) {
  float far = 1.;
  for (int c = 0; c < int(head.w); c++) far = max(far, dot(texelFetch(shape, ivec2(13 + c, i), 0).xy, dir));
  return far;
}
/** How much is left of a burning piece: up to where, from its middle to its far side. */
float until() { return mix(3., -1.8, y.w); }
vec4 put(vec2 p) {
  // The sheet swells where the pressure is.
  vec2 v = p + head.xy - origin;
  p += v * bulge * (1. - x.w) * .16 * exp(-dot(v, v) / (.09 * frame.x * frame.x));
  float bend = at.w / head.z, along = dot(p, roll_), t = along * bend, z = 0.;
  if (abs(bend) > 1e-5) { p += roll_ * (sin(t) / bend - along); z = (1. - cos(t)) / bend; }
  up = cross(x.xyz, y.xyz);
  vec3 q = (p.x * x.xyz + p.y * y.xyz + z * up) * at.z;
  up = up * cos(t) - (roll_.x * x.xyz + roll_.y * y.xyz) * sin(t);
  float w = 1. - q.z / 900.;
  return on(at.xy + q.xy / w) * w;
}`;

/** How many squares a piece is made of, each way, so it can roll up. */
export const SQUARES = 10;

/** A piece of the website, which is printed on paper: it burns from one spot, tears, and rolls up as it flies and burns on. */
export const PIECES = {
  vertex: `${SQUARE}${PIECE}
out vec2 p;
out vec3 normal;
flat out int id;
flat out vec4 lay;
flat out vec4 look;
flat out vec4 mood;
flat out vec3 burns;
flat out float spared;
void main() {
  id = gl_InstanceID;
  load(id);
  int c = gl_VertexID / 6, v = gl_VertexID % 6;
  vec2 k = vec2(c % ${SQUARES}, c / ${SQUARES}) + vec2(v == 1 || v == 3 || v == 4, v == 2 || v == 4 || v == 5);
  p = (k / ${SQUARES}. * 2. - 1.) * (head.z * .5 + 20.);
  lay = vec4(head.xyz, dir.x);
  look = vec4(x.w, y.w, more.xy);
  mood = vec4(more.zw, dir.y, 0.);
  burns = vec3(until(), reachOf(id), at.z);
  spared = texelFetch(shape, ivec2(13, id), 0).z;
  gl_Position = put(p);
  normal = up;
  vec2 to = star - at.xy;
  mood.w = atan(to.y, to.x);
}`,
  fragment: `${FLAT}${ROUND}
uniform sampler2D shape, page, back;
uniform vec2 frame, origin;
uniform float paper, hole, clock, bulge, round_;
in vec2 p;
in vec3 normal;
flat in int id;
flat in vec4 lay;
flat in vec4 look;
flat in vec4 mood;
flat in vec3 burns;
flat in float spared;
out vec4 o;
/** How far this is from where the fire starts, in widths of the frame, and as uneven as fire is. */
float way(vec2 q) {
  vec2 u = q / frame.x * 860.;
  return length((q - origin) * vec2(1., 1.2)) / frame.x + (n2(u * .011 + 3.) - .5) * .17 + (n2(u * .036 + 8.) - .5) * .07
    + (n2(u * .13) - .5) * .022 + (n2(u * .42) - .5) * .007;
}
/** Folds that were pressed flat again. */
float folds(vec2 q) {
  vec2 u = q / frame.x * 3.1;
  u += .34 * vec2(n2(u * 1.3), n2(u * 1.3 + 9.));
  return abs(fract(dot(u, vec2(.83, .55)) + .1) - .5) + .8 * abs(fract(dot(u, vec2(-.42, 1.13)) + .3) - .5)
    + .6 * abs(fract(dot(u, vec2(1.9, -.7)) + .7) - .5) + .4 * abs(fract(dot(u, vec2(1.3, 2.6)) + .2) - .5);
}
void main() {
  float size = lay.z, loose = look.x, heat = look.w, near = mood.x, shine = mood.y;
  vec2 dir = vec2(lay.w, mood.z), q = p + lay.xy, u = q / frame.x * 860.;
  // Paper doesn't tear straight. Both sides of a tear are bent in the same way, so they still fit.
  vec2 t = p + (vec2(n2(u * .04), n2(u * .04 + 31.)) - .5) * 17. + (vec2(n2(u * .19 + 9.), n2(u * .19 + 57.)) - .5) * 5.
    + (vec2(n2(u * .7 + 5.), n2(u * .7 + 77.)) - .5) * 1.8;
  float m = -1e5;
  for (int i = 0; i < 12; i++) {
    vec4 l = texelFetch(shape, ivec2(1 + i, id), 0);
    if (l.w < .5) break;
    // The page's own edges are straight.
    if (l.w < 1.5) m = max(m, dot(l.xy, t) - l.z);
  }
  float d = max(m + look.z, box(q, frame * .5, round_));
  float aa = max(fwidth(d), .001), a = smoothstep(aa * .5, -aa * .5, d);
  vec3 n = normalize(normal);
  bool behind = n.z < 0.;
  if (a <= 0.) { o = vec4(0.); return; }
  vec3 k = texture(page, q / frame + .5).rgb;
  float grain = n2(u * vec2(.9, .35) + 4.) * .5 + n2(u * 1.7) * .5 - .5, fibre = n2(u * .32 + 20.);
  if (behind) k = texture(back, q / frame + .5).rgb;
  if (paper > 0.) {
    float f = folds(q), fx = folds(q + vec2(1.5, 0.)) - f, fy = folds(q + vec2(0., 1.5)) - f;
    float lit = (fx * .75 + fy) * (behind ? -1. : 1.) * 3.2 * smoothstep(.25, .75, n2(u * .006 + 60.));
    // And soft waves.
    lit += (n2(u * vec2(.009, .013) + 80.) - .5) * .14;
    vec2 v = (q - origin) / frame.x;
    // Where it swells, the light from above is on its upper side.
    lit -= bulge * (1. - loose) * dot(v, vec2(.5, .86)) * 2.2 * exp(-dot(v, v) * 8.);
    vec3 g = k * vec3(1., .985, .95) * (1. + grain * .1 + clamp(lit, -.3, .3)) + vec3(.014, .01, .0) * lit;
    // Edges that lift a little from the canvas.
    float in_ = -box(q, frame * .5, round_);
    g *= 1. - .1 * exp(-in_ / 16.) * (.4 + n2(u * .012 + 40.));
    k = mix(k, g, paper);
  }
  // A tear shows what paper is made of.
  float open = max(loose, smoothstep(-.2, .5, look.z));
  k = mix(k, vec3(.97, .94, .88), open * smoothstep(1., 0., (-m - look.z) / (1. + 3.4 * fibre)) * .9);
  float over = 0.;
  if (loose > 0.) {
    // The star is a little in front of it all.
    vec3 l = normalize(vec3(cos(mood.w), sin(mood.w), .75));
    float to = dot(behind ? -n : n, l), light = .3 + .8 * max(to, 0.) + .34 * max(-to, 0.);
    vec3 g = k * light * mix(vec3(1.), vec3(1.04, .88, .7), .8) * mix(.5, 1.06, near);
    // It lets some light through.
    g += k * vec3(.36, .15, .04) * max(-to, 0.);
    k = mix(k, g * (1. + .55 * shine) + vec3(.1, .06, .03) * shine, loose);
  }
  // What the fire has done here: from what's gone, over glowing and black, to brown and yellow.
  // It goes around what's worth keeping.
  float spare = spared * .22 * exp(-dot(p, p) / (.06 * size * size));
  float left = way(q) + spare - hole, flames = left;
  if (loose > 0.) {
    float side = dot(p, dir) / burns.y, s = n2(p / size * 5. + float(id)) * .5 + n2(p / size * 12.) * .28 + n2(p / size * 31.) * .14;
    left = min(left, (burns.x - side - (s - .46) * 1.15) * .22 + spare);
    float rim = -d / size * .7 + max(0., n2(p / size * 3.4 + float(id) * 3.) - .4) * .34;
    left = min(left, mix(.4, rim + .012, loose));
  }
  float live = max(1. - loose, .3 + .7 * heat) * (.75 + .5 * n2(u * .09 + vec2(clock * 1.7, -clock * 1.1)));
  k *= mix(vec3(1.), vec3(.95, .77, .52), smoothstep(.2, .07, left));
  k = mix(k, vec3(.25, .12, .055) * (.8 + grain), smoothstep(.09, .036, left) * .92);
  k = mix(k, vec3(.05, .034, .028) * (1. + 1.4 * grain), smoothstep(.046, .014, left));
  k += fire(vec3(1., .4, .09)) * live * (.95 * exp(-max(left, 0.) / .0045) + .2 * exp(-max(left, 0.) / .02));
  // Small flames above whatever burns.
  if (loose < 1. && hole > -.1) {
    vec2 lick = vec2((n2(vec2(u.x * .05, u.y * .03 + clock * 2.6)) - .5) * 26., 17. + 15. * n2(vec2(u.x * .045, clock * 1.3))) * frame.x / 860.;
    float g = way(q + lick) + spare - hole;
    float tongue = smoothstep(.035, -.02, g) * smoothstep(-.1, -.02, g) * smoothstep(.3, .75, n2(vec2(u.x * .085, u.y * .045 + clock * 3.4)));
    over = tongue * smoothstep(-.1, .06, hole) * (1. - loose);
    // Thin paper glows with the light behind it.
    k += k * fire(vec3(1., .5, .16)) * .8 * exp(-max(flames, 0.) / .1) * smoothstep(-.1, .2, hole) * (1. - loose);
  }
  k += fire(mix(vec3(1., .42, .1), vec3(1., .82, .42), over)) * over * .6;
  float af = max(fwidth(left), .0004);
  a *= smoothstep(-af, af, left);
  // The light behind the tears falls on their edges.
  k = mix(k, fire(vec3(1., .72, .36)), heat * (1. - loose * .7) * .8 * exp(d / 2.4));
  o = vec4(min(k, 1.) * a, a);
}`
};

/** What comes loose from a burning edge: it glows at first, and then it's ash. */
export const GRAINS = {
  vertex: `${SQUARE}${ROLL}${WARM}${PIECE}
uniform float clock;
uniform int each;
out vec2 k;
out vec4 tint;
void main() {
  int i = gl_InstanceID / each;
  load(i);
  s = uint(gl_InstanceID) * 2657u + 71u;
  roll();
  int c = int(roll() * head.w), next = (c + 1) % int(head.w);
  float u = sqrt(roll()), v = roll();
  vec2 p = u * mix(texelFetch(shape, ivec2(13 + c, i), 0).xy, texelFetch(shape, ivec2(13 + next, i), 0).xy, v);
  float side = dot(p, dir) / reachOf(i), burnt = y.w;
  float t = fract(roll() + clock * (.018 + .03 * roll())), go = t * t * head.z * (.5 + .8 * roll());
  p += dir * go + vec2(-dir.y, dir.x) * (roll() - .5) * (go * .55 + 3.);
  float near = more.z, z = (.4 + .95 * pow(roll(), 3.)) * mix(.8, 1.35, near);
  float gone = side - until();
  float a = smoothstep(.1, .4, burnt) * (1. - smoothstep(.9, 1., burnt)) * smoothstep(-.3, .05, gone) * smoothstep(1.6, .2, gone);
  a *= smoothstep(0., .06, t) * pow(1. - t, 1.3) * (.35 + .65 * roll()) * mix(.5, 1., near);
  vec3 ash = mix(vec3(.46, .41, .37), vec3(.24, .21, .19), roll());
  tint = vec4(mix(warm(roll()), ash, smoothstep(.02, .3, t)), 1.) * a;
  k = corner() * 1.5;
  vec4 spot = put(p);
  gl_Position = spot + vec4(corner() * (z + .75) / size * 2. * spot.w, 0., 0.);
}`,
  fragment: `
in vec2 k;
in vec4 tint;
out vec4 o;
void main() { o = tint * smoothstep(1.5, .5, length(k)); }`
};

/** Sparks that rise from the hole while the sheet still holds. */
export const SPARKS = {
  vertex: `${SQUARE}${ROLL}${WARM}
uniform vec2 at;
uniform float wide, much, clock;
out vec2 k;
out vec4 tint;
void main() {
  s = uint(gl_InstanceID) * 3571u + 17u;
  roll();
  float a = roll() * 6.2832, t = fract(roll() + clock * (.35 + .5 * roll())), sway = roll() * 6.;
  vec2 p = at + vec2(cos(a), sin(a) * .8) * wide * (.35 + .7 * sqrt(roll()));
  p += vec2(sin(t * 7. + sway) * 16. * t + (roll() - .5) * 90. * t, -t * (90. + 190. * roll()));
  float z = .7 + 1.5 * pow(roll(), 2.);
  k = corner() * 1.5;
  tint = vec4(mix(warm(roll()), vec3(.3, .24, .21), smoothstep(.45, .8, t)), 1.) * much * smoothstep(0., .08, t) * (1. - smoothstep(.6, 1., t));
  gl_Position = on(p + corner() * (z + .75));
}`,
  fragment: GRAINS.fragment
};

/** A glow over everything where it breaks first. It only adds light. */
export const HALO = {
  vertex: `${SQUARE}
uniform vec2 at;
uniform float half_;
out vec2 k;
void main() { k = corner(); gl_Position = on(at + k * half_); }`,
  fragment: `
uniform float much;
in vec2 k;
out vec4 o;
void main() {
  float r = length(k), f = pow(max(1. - r, 0.), 2.2);
  o = vec4(fire(mix(vec3(.85, .36, .16), vec3(1., .7, .38), f)) * f * much, 0.);
}`
};
