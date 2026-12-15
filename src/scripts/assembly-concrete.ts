export const vertexShader = `
uniform vec4 place;
uniform mat3 turn;
uniform mat4 sunMatrix;
uniform vec4 motion[PARTS];
uniform float glow[LAYERS];
flat varying vec2 kind;
varying vec2 skin;
varying vec2 seat;
varying vec3 bearing;
varying vec3 sunlit;
varying vec4 shade;

void main() {
  float code = floor(color.a * 255. + .5);
  float lamp = floor(color.b * 255. + .5);
  float layer = floor(lamp / 32.);
  float reach = (lamp - layer * 32.) / 31.;
  float finish = floor(code / 32.);
  float part = code - finish * 32.;
  vec4 shift = motion[int(part)];
  vec3 point = position * place.w + place.xyz;
  vec3 moved = point + shift.xyz;
  vec3 side = abs(normal);
  float axis = finish < .5 || max(side.x, side.y) < .71 ? 0. : side.y > .71 ? 1. : 2.;
  kind = vec2(finish, axis);
  skin = axis == 1. ? point.xz : axis == 2. ? point.zy : point.xy;
  skin += vec2(part * 1.24, .92 + part * 2.325);
  bearing = turn * normal;
  seat = (turn * moved).xy;
  shade = vec4(color.r, color.g * 4.0476, reach * reach * glow[int(layer)], shift.w);
  sunlit = (sunMatrix * vec4(moved + normal * .012, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(moved, 1.);
}
`

export const depthVertexShader = `
uniform vec4 place;
uniform vec4 motion[PARTS];

void main() {
  float code = floor(color.a * 255. + .5);
  vec3 shift = motion[int(mod(code, 32.))].xyz;
  vec3 moved = position * place.w + place.xyz + shift;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(moved, 1.);
}
`

export const depthFragmentShader = `
void main() {
  gl_FragColor = vec4(1.);
}
`

const surface = `
uniform sampler2D grain;
uniform mat3 turn;
flat varying vec2 kind;
varying vec2 skin;
varying vec2 seat;
varying vec3 bearing;
varying vec4 shade;

const float LIFT = .465;
const float BOARD = .0775;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float line(float gap, float width, float px) {
  return clamp((width - abs(gap)) / px + .5, 0., 1.) * min(1., 2. * width / px);
}

float plank(float id, float run, float stagger) {
  return hash(vec2(id, floor(run + stagger * hash(vec2(id, 3.)))));
}

vec3 boards(vec2 uv, float px) {
  float stagger = step(2.5, kind.x);
  float row = uv.x / BOARD;
  float id = floor(row + .5);
  float gap = (row - id) * BOARD;
  float run = uv.y / (LIFT * (1. + stagger));
  float lower = plank(id - 1., run, stagger);
  float upper = plank(id, run, stagger);
  float rise = upper - lower;
  float mark = line(gap, .0026, px) * smoothstep(.1, .7, abs(rise));
  return vec3(mix(lower, upper, step(0., gap)) - .5, mark, rise * line(gap, .006, px));
}

vec3 panels(vec2 uv, float px) {
  vec2 pitch = vec2(BOARD * 8., LIFT);
  vec2 id = floor(uv / pitch);
  vec2 cell = uv - (id + .5) * pitch;
  float seam = line(pitch.x * .5 - abs(cell.x), .0024, px);
  float radius = length(abs(cell) - pitch * .25);
  float hole = smoothstep(.0088 + px * .7, .0088 - px * .7, radius) * min(1., .014 / px);
  return vec3(hash(vec2(id.x, 11.)) - .5, seam, hole);
}
`

export const fragmentShader = `
${surface}
uniform highp sampler2DShadow sunMap;
uniform float sunTexel;
varying vec3 sunlit;

uniform vec3 sunDirection;
uniform vec3 rimDirection;
uniform vec3 fillDirection;
uniform vec4 power;

float sunshine() {
  vec4 taps = vec4(-.63, -1.9, 1.9, .63) * sunTexel;
  return .25 * (
    texture(sunMap, sunlit + vec3(taps.xy, 0.)) +
    texture(sunMap, sunlit + vec3(taps.zx, 0.)) +
    texture(sunMap, sunlit + vec3(taps.wz, 0.)) +
    texture(sunMap, sunlit + vec3(taps.yw, 0.))
  );
}

void main() {
  float finish = kind.x;
  if (finish == 6.) {
    gl_FragColor = vec4(vec3(mix(.0012, .92, shade.z)), 1.);
    #include <colorspace_fragment>
    return;
  }
  bool level = kind.y == 1.;
  float px = max(length(dFdx(skin)), length(dFdy(skin)));

  float speck = texture2D(grain, skin * 1.1).r;
  float cloud = texture2D(grain, skin * .13).g;
  float tone = shade.x * (1. + .16 * (speck - .5));
  vec3 normal = bearing;

  if (finish > .5) {
    tone *= .88 + .24 * cloud;
    tone *= 1. - .3 * smoothstep(.8, .95, speck);
    if (level) tone *= 1. - .13 * smoothstep(.3, .9, texture2D(grain, skin * .23).g);
  }
  if (finish > .5 && !level) {
    float streak = texture2D(grain, vec2(skin.x * 1.7, skin.y * .075 + skin.x * .2)).g;
    float stain = smoothstep(.5, .95, streak) * smoothstep(.35, .7, cloud);
    float wet = finish == 2. ? smoothstep(.45, 1., fract(skin.y / LIFT)) : .4;
    tone *= 1. - .3 * stain * (.45 + .55 * wet);
    if (finish == 4.) {
      vec3 panel = panels(skin, px);
      tone *= (1. + .09 * panel.x) * (1. - .45 * panel.y) * (1. - .75 * panel.z);
    } else if (finish == 2. || finish == 3.) {
      bool laid = finish == 3.;
      vec2 wood = laid ? skin.yx : skin;
      float fibre = texture2D(grain, vec2(wood.x * .5, wood.y * .02)).r;
      vec3 board = boards(wood, px);
      tone *= (1. + .13 * board.x + .1 * (fibre - .5)) * (1. - .42 * board.y);
      normal += (laid ? turn[1] : kind.y == 2. ? turn[2] : turn[0]) * board.z * .8;
    }
  }

  normal = normalize(normal);
  float open = shade.y;
  float facingSun = dot(normal, sunDirection);
  float sun = facingSun > 0. ? facingSun * sunshine() * mix(.7, 1., open) : 0.;
  float rim = max(dot(normal, rimDirection), 0.) * open;
  float fill = max(dot(normal, fillDirection), 0.) * open;
  float sky = (.62 + .38 * normal.y) * open;
  float bounce = .035 * max(-normal.y, 0.);
  float worn = finish == 5. ? .2 * open : 0.;
  float falloff = exp2(dot(seat, vec2(-.1, .13)));
  float light = dot(vec4(sun, rim, fill, sky), power) * falloff + worn + bounce;
  float gloss = pow(max(dot(normal, normalize(sunDirection + vec3(0., 0., 1.))), 0.), 26.) * sun;
  float lit = tone * tone * (light + shade.z * 2.4 + shade.w * .35);
  lit += gloss * .02 * smoothstep(.1, .35, shade.x);
  gl_FragColor = vec4(vec3(lit), 1.);
  #include <colorspace_fragment>
}
`
