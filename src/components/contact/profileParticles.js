import { createGlowLayer, createProgram, linkGlowProgram, linkProgram, programsReady } from '../sectionIcon/particleWebGL';

const SIDE = 164;
const MASK = 328;
const FILL = .84;
const DENSITY = .16;
const GLOW = .11;
const MIN_COUNT = 9000;
const FLOAT_ZERO = -0;
const MAX_COUNT = 26000;
const HOLOGRAM_BATCH = 512;
const PREPARATION_BUDGET = 5;
const IDLE_PREPARATION_BUDGET = 8;
const REST_YAW = -.06;
const REST_PITCH = -.045;
const MODEL_PITCH = -.14;
const SPIN_PERIOD = 26000;
const CAMERA = 920;
const GRAB_RADIUS = 31;
const SCATTER = .16;
const BOUNCE = .5;
const PHYSICS = {
    walled: { speed: 1.64, pull: .000014, friction: .0045, shine: .75, warmth: 1, fade: 5, haze: 0 },
    hologram: { speed: .8, pull: .000014, friction: .0078, shine: .2, warmth: 1, fade: 30, haze: 0 },
    scattered: { speed: 1.2, pull: .000009, friction: .006, shine: .2, warmth: .5, fade: 30, haze: 1 },
};
const GLASS_SEGMENTS = 96;
const GLASS_MARGIN = 6;
const GLASS_RATIO = 1.28;
const OPEN_RADIUS = 118;
const OPEN_HEIGHT = 100;
const THROW = 1.65 / 110;
const CAP_CELLS = 8;
const HIT_BINS = 16;
const TAU = Math.PI * 2;
const FORMED = { duration: 1, stagger: 0, swirl: 0 };
const FIRST = { duration: 2100, stagger: .5, swirl: 0 };
const BURST = { duration: 1380, stagger: .38, swirl: .54, turns: 1 };
const CHANGE = { duration: 1050, stagger: .23, swirl: 1 };
const MORPH = { duration: 3000, stagger: .34, swirl: 1.15, turns: 2, dissolved: .26, swap: .42, settling: .58 };
const FLOW = { duration: 2400, stagger: .42, swirl: 1, turns: 1, dissolved: .2, swap: .4, settling: .62, streaming: true };
const REVEAL_RATIO = .55;
const REVEAL_DELAY = 350;
const PIXEL_RATIO = 2;
const STRIDE = 11;
const SURFACE_STRIDE = 6;
const PULSE_PERIOD = SPIN_PERIOD / 4;
const AURA_SPRITES = 90;
const AURA_POWER = 2.2;
const AURA_SIZE = 4.2;
const AURA_LIMIT = 140;
const SWAY_PERIOD = 7000;
const FIELD_DEPTH = 16;
const STREAM_LAYERS = 4;
const STREAM_STEPS = 6;
const BEAM_SPRITES = 16;
const HEAT_STRIDE = 11;
const HEAT_THRESHOLD = .035;
const STREAM_LIFE = TAU * 10 / 14;

const VERTEX = `#version 300 es
const float PI = 3.14159265;
in vec3 a_position;
in vec3 a_offset;
in vec4 a_look;
in float a_flow;
in vec3 a_normal;
in vec2 a_view;
in float a_reach;
uniform vec2 u_extent;
uniform vec2 u_size;
uniform vec4 u_rotation;
uniform float u_heading;
uniform float u_scale;
uniform float u_time;
uniform float u_glow;
uniform float u_solid;
uniform float u_twofold;
uniform float u_pulse;
uniform vec2 u_aura;
uniform float u_current;
uniform float u_copies;
uniform float u_fade;
uniform float u_haze;
uniform sampler2D u_field;
flat out vec4 v_color;
vec4 fieldAt(vec2 at) {
    return textureLod(u_field, at / ${SIDE}. + .5, 0.);
}
vec2 swirl(vec2 at) {
    float a = at.x * .075 + u_time * .2, b = at.y * .085 - u_time * .3, c = (at.x - at.y) * .11 + u_time * .4;
    return vec2(-sin(a) * sin(b) - .7 * cos(c), -cos(a) * cos(b) - .7 * cos(c));
}
void main() {
    gl_Position = vec4(2., 2., 0., 1.);
    gl_PointSize = 1.;
    mat2 turn = mat2(u_rotation.x, -u_rotation.y, u_rotation.y, u_rotation.x);
    mat2 tilt = mat2(u_rotation.z, u_rotation.w, -u_rotation.w, u_rotation.z);
    vec3 normal = a_normal;
    normal.xz = turn * normal.xz;
    float faced = step(.5, dot(normal, normal));
    float side = u_twofold > 0. && normal.z < 0. ? -1. : 1.;
    normal.xz *= side;
    normal.yz = tilt * normal.yz;
    float heading = u_heading + (side < 0. ? PI : 0.);
    float away = abs(mod(heading - a_view.x + PI, 2. * PI) - PI);
    float surface = a_look.z * 1.5 * mix(1., smoothstep(.02, .22, normal.z), faced);
    if (a_view.y < PI) surface *= smoothstep(-.12, .12, a_view.y - away);
    if (u_solid == 1. && surface == 0. && (u_glow == 0. || a_look.w == 0.)) return;

    float layer = float(gl_InstanceID) / u_copies;
    vec3 p = a_position;
    float circuit = 0.;
    float signal = 0.;
    float life = 1.;
    float tone = 0.;
    bool halo = gl_VertexID % ${BEAM_SPRITES} == 0 || gl_VertexID % int(u_aura.y) == 0;
    bool anchor = gl_InstanceID == 0 && u_glow == 0.;
    if (!anchor && u_current > 0. && abs(a_normal.z) > .5 && (u_glow == 0. || halo)) {
        float face = a_normal.z < 0. ? -1. : 1.;
        vec2 at = vec2(p.x * face, p.y);
        vec4 field = fieldAt(at);
        float rest = (field.r - .5) * ${FIELD_DEPTH}.;
        circuit = step(.5, field.a);
        float rim = (1. - circuit) * step(rest, 2.6);
        float inward = fract(float(gl_VertexID) * .754878 + layer * .5698);
        if (layer >= 2. && rim > 0.) {
            at += (field.gb * 2. - 1.) * inward * 13.;
            field = fieldAt(at);
            rim = 0.;
            tone = -.5;
        }
        tone -= rim * .28;
        float age = fract(u_time / ${STREAM_LIFE} + float(gl_VertexID) * .618034 + layer * .381966);
        vec2 outward = vec2(.707, -.707) * (at.x > at.y ? 1. : -1.);
        float stride = age * ${STREAM_LIFE / STREAM_STEPS} * mix(mix(5.5, 8., rim), 12., circuit);
        for (int i = 0; i < ${STREAM_STEPS}; i++) {
            float inside = (field.r - .5) * ${FIELD_DEPTH}.;
            vec2 slope = field.gb * 2. - 1.;
            vec2 heading = outward;
            if (rim > 0.) {
                heading = vec2(-slope.y, slope.x);
            } else if (circuit == 0.) {
                heading = swirl(at);
                heading -= slope * dot(heading, slope) * (1. - smoothstep(.5, 6., inside));
            }
            vec2 next = at + heading * stride;
            vec4 ahead = fieldAt(next);
            inside = (ahead.r - .5) * ${FIELD_DEPTH}.;
            if (inside < -3.) break;
            at = next + (ahead.gb * 2. - 1.) * mix(max(0., .4 - inside), rest - inside, rim);
            field = fieldAt(at);
        }
        life = smoothstep(.47, .52, field.r);
        signal = circuit * pow(.5 + .5 * sin(dot(at, outward) * .17 - u_time * 5.), 5.);
        life *= min(1., min(age, 1. - age) * 7.);
        p.xy = mix(p.xy, vec2(at.x * face, at.y), u_current);
    }
    float flown = length(a_offset);
    float haze = u_haze * smoothstep(10., 150., flown);
    float heat = a_look.w * (1. - haze);
    float logo = step(.07, a_reach) * step(a_reach, 1.) * u_solid;
    float spill = step(1.01, a_reach) * exp(1.1 - 1.1 * a_reach) * u_solid;
    float since = u_pulse - .3 - a_reach * .5;
    float wave = exp(-since * since * 42.);
    float ember = smoothstep(0., .22, since) * exp(-1.15 * since);
    ember *= .82 + .18 * sin(u_pulse * 17.) * sin(u_pulse * 7.3);
    float power = logo * (wave + .6 * ember) + spill * wave * .75;
    float aura = logo * (.14 + .06 * sin(u_time) + ember + .35 * wave);
    aura *= gl_VertexID % int(u_aura.y) == 0 ? ${AURA_POWER / AURA_SPRITES} : 0.;
    heat *= gl_VertexID % ${HEAT_STRIDE} == 0 ? step(${HEAT_THRESHOLD}, heat) : 0.;
    float beam = circuit * u_current * (gl_VertexID % ${BEAM_SPRITES} == 0 ? .05 + .09 * signal : 0.);
    if (u_glow > 0. && heat + aura + beam == 0.) return;
    float phase = float(gl_VertexID) * (2.39996 + layer * 1.41421);
    float streamX = sin(p.y * .128 + u_time * 2.5 + p.z * .06);
    float streamY = cos(p.x * .105 - u_time * 2.1 + streamX);
    float eddy = phase + streamX + streamY + mix(4.1, -3.4, layer) * u_time;
    float depthFlow = sin(phase + u_time * 3.2 + p.x * .085);
    float flow = anchor ? a_flow * (1. - u_solid) : a_flow;
    p.xy += vec2(cos(eddy), sin(eddy)) * (1.5 + .85 * depthFlow) * flow;
    p.xy += vec2(streamX, streamY) * 1.65 * flow;
    p.z += depthFlow * 4.8 * flow;
    float thickness = side * p.z * u_rotation.x;
    p.xz = turn * p.xz * side;
    p.yz = tilt * p.yz;
    p += a_offset;
    p.xz *= min(1., u_size.x / max(length(p.xz), .001));
    p.y = clamp(p.y, -u_size.y, u_size.y);
    float zoom = ${CAMERA}. / (${CAMERA}. - p.z);
    vec2 position = p.xy * zoom;
    vec2 room = u_extent - abs(position);
    float volume = clamp(a_look.z + thickness * .023, min(.19, a_look.z), 1.);
    surface *= mix(.3, 1., smoothstep(-46., 4., p.z));
    float alpha = mix(volume, min(1., surface), u_solid) * clamp(min(room.x, room.y) / u_fade, 0., 1.);
    alpha *= mix(layer < 2. ? 1. : 0., life, u_current);
    alpha *= mix(1., mix(1., .35, smoothstep(10., 70., flown)) * (1. - smoothstep(110., 190., flown)), u_haze);
    if (u_glow > 0.) alpha = heat * heat * u_glow * u_copies + (aura + beam * u_copies) * alpha;
    if (alpha == 0.) return;
    gl_Position = vec4(position.x / u_extent.x, -position.y / u_extent.y, 0., 1.);
    if (u_glow > 0.) {
        gl_PointSize = max(heat > 0. ? 15. + heat * 27. : 13., aura > 0. ? u_aura.x : 0.) * u_scale;
        float hot = step(aura, heat * heat * u_glow);
        v_color = vec4(mix(vec3(.04, .5, 1.), vec3(.53, .88, 1.), hot), 1.) * alpha;
        return;
    }
    float diameter = mix(a_look.x, .96, .55 * u_solid);
    gl_PointSize = max(2.7 - .65 * u_current, diameter * zoom * u_scale) * (1. + .15 * power);
    float gleam = sin(p.y * .105 + p.x * .058 - u_time * 2.8 + streamY);
    float light = a_look.y + .12 * gleam + .006 * p.z + .07 * depthFlow;
    float shine = pow(max(0., dot(normal, vec3(-.24, -.3, .923))), 22.);
    float rim = 1. - max(0., normal.z);
    light += faced * u_solid * (.39 * dot(normal, vec3(-.35, -.62, .7)) - .32 + .3 * shine + .42 * rim * rim);
    float spark = pow(.5 + .5 * sin(u_time * 1.7 + phase * 5.), 40.);
    light += logo * (.06 + .65 * spark) + power * .66 - .5 * haze;
    if (u_current > 0.) {
        float grain = fract(phase * 7.31);
        float stream = sin(dot(a_position.xy, vec2(.09, .13)) - u_time * 3. + 2. * streamY);
        light += u_current * (tone + .33 * (grain - .5) + .38 * step(.95, grain) + .12 * stream + circuit * (.36 + .6 * signal));
    }
    vec3 tint = mix(vec3(.015, .24, .69), vec3(.045, .72, 1.), smoothstep(0., .55, light));
    tint = mix(tint, vec3(.36, .92, 1.), smoothstep(.55, 1., light));
    tint = mix(tint, vec3(.91, .99, 1.), smoothstep(1., 1.7, light));
    v_color = vec4(tint, 1.) * alpha;
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
uniform highp float u_glow;
flat in vec4 v_color;
out vec4 color;
void main() {
    vec2 offset = gl_PointCoord * 2. - 1.;
    float radiusSq = dot(offset, offset);
    if (u_glow > 0.) {
        color = v_color * exp(-4. * radiusSq) * (1. - smoothstep(.49, 1., radiusSq));
        return;
    }
    color = v_color * (1. - smoothstep(.09, .85, radiusSq));
}`;

const GLASS_VERTEX = `#version 300 es
uniform vec2 u_extent;
uniform vec2 u_size;
uniform vec4 u_hits[${HIT_BINS}];
out vec2 v_position;
out vec2 v_surface;
out vec4 v_hits;
void main() {
    float turn = float(gl_VertexID / 2) / ${GLASS_SEGMENTS}. - .5;
    float angle = turn * ${TAU};
    float height = float(gl_VertexID % 2) * 2. - 1.;
    float depth = cos(angle) * u_size.x;
    float zoom = ${CAMERA}. / (${CAMERA}. - depth);
    v_position = vec2(sin(angle), height) * u_size * zoom;
    v_surface = vec2(angle * u_size.x, height * u_size.y);
    float bin = fract(turn) * ${HIT_BINS}.;
    int low = int(bin);
    v_hits = mix(u_hits[low], u_hits[(low + 1) % ${HIT_BINS}], fract(bin));
    gl_Position = vec4(v_position.x / u_extent.x, -v_position.y / u_extent.y, 0., 1.);
}`;

const GLASS_MESH = `
float mesh(vec2 surface) {
    vec2 grid = vec2(1., 1.732);
    vec2 uv = surface / 3.2;
    vec2 a = mod(uv, grid) - grid * .5;
    vec2 b = mod(uv + grid * .5, grid) - grid * .5;
    vec2 cell = abs(dot(a, a) < dot(b, b) ? a : b);
    return smoothstep(.38, .5, max(cell.x, dot(cell, vec2(.5, .866))));
}`;

const CAP_VERTEX = `#version 300 es
uniform vec2 u_extent;
uniform vec2 u_size;
uniform float u_side;
out vec2 v_position;
out vec2 v_plane;
void main() {
    float angle = float(gl_VertexID - 1) / ${GLASS_SEGMENTS}. * ${TAU};
    v_plane = gl_VertexID == 0 ? vec2(0.) : vec2(sin(angle), cos(angle));
    float depth = v_plane.y * u_size.x;
    float w = (${CAMERA}. - depth) / ${CAMERA}.;
    vec2 position = vec2(v_plane.x * u_size.x, u_side * u_size.y);
    v_position = position / w;
    gl_Position = vec4(position.x / u_extent.x, -position.y / u_extent.y, 0., w);
}`;

const CAP_FRAGMENT = `#version 300 es
precision highp float;
${GLASS_MESH}
uniform vec2 u_size;
uniform vec2 u_cursor;
uniform float u_reveal;
uniform float u_hits[${CAP_CELLS * CAP_CELLS}];
in vec2 v_position;
in vec2 v_plane;
out vec4 color;
float cell(ivec2 at) {
    at = clamp(at, 0, ${CAP_CELLS - 1});
    return u_hits[at.y * ${CAP_CELLS} + at.x];
}
void main() {
    vec2 at = (v_plane * .5 + .5) * ${CAP_CELLS}. - .5;
    ivec2 low = ivec2(floor(at));
    vec2 blend = smoothstep(0., 1., fract(at));
    float hit = mix(
        mix(cell(low), cell(low + ivec2(1, 0)), blend.x),
        mix(cell(low + ivec2(0, 1)), cell(low + ivec2(1, 1)), blend.x), blend.y);
    float rim = smoothstep(.8, 1., length(v_plane));
    float near = 1. - smoothstep(0., 56., distance(v_position, u_cursor));
    float light = hit + u_reveal * near;
    float line = mesh(v_plane * u_size.x);
    float alpha = light * (.03 + .09 * line + .16 * rim) + hit * (.42 + .22 * line + .36 * rim);
    color = vec4(mix(vec3(.18, .68, 1.), vec3(.63, .98, 1.), hit) * alpha, alpha);
}`;

const GLASS_FRAGMENT = `#version 300 es
precision highp float;
${GLASS_MESH}
uniform vec2 u_size;
uniform vec2 u_cursor;
uniform float u_reveal;
in vec2 v_position;
in vec2 v_surface;
in vec4 v_hits;
out vec4 color;
void main() {
    float depth = cos(v_surface.x / u_size.x);
    float height = clamp((v_surface.y / u_size.y + 1.) * 1.5, 0., 3.);
    int row = int(height);
    float hit = mix(v_hits[row], v_hits[min(row + 1, 3)], fract(height));
    float near = 1. - smoothstep(0., 56., distance(v_position, u_cursor));
    float edge = 1. - smoothstep(0., .54, abs(depth - u_size.x / ${CAMERA}.));
    float rim = smoothstep(.87, 1., abs(v_surface.y / u_size.y));
    float reflection = smoothstep(.26, .95, abs(v_position.x) / u_size.x);
    float lip = smoothstep(.97, 1., abs(v_surface.y / u_size.y)) * reflection;
    float light = hit + u_reveal * (.18 * edge + near * smoothstep(-.4, .25, depth));
    float sheen = .01 + .075 * edge + .025 * rim + .075 * lip;
    if (light < .005) {
        color = vec4(vec3(.18, .68, 1.) * sheen, sheen);
        return;
    }
    float line = mesh(v_surface);
    float alpha = sheen + light * (.028 + .22 * edge + .065 * line);
    alpha += hit * (.18 + .4 * edge + .25 * rim);
    color = vec4(mix(vec3(.18, .68, 1.), vec3(.63, .98, 1.), hit) * alpha, alpha);
}`;

function sampleVolume(svg, count) {
    const mask = document.createElement('canvas');
    mask.width = mask.height = MASK;
    const ctx = mask.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    const { width, height } = svg.viewBox.baseVal;
    const scale = MASK / Math.max(width, height);
    ctx.translate((MASK - width * scale) / 2, (MASK - height * scale) / 2);
    ctx.scale(scale, scale);
    for (const path of svg.querySelectorAll('path')) ctx.fill(new Path2D(path.getAttribute('d')));

    const data = ctx.getImageData(0, 0, MASK, MASK).data;
    const pixels = [];
    const edges = [];
    const inside = i => data[i * 4 + 3] > 128;
    for (let i = 0; i < MASK * MASK; i++) {
        if (!inside(i)) continue;
        pixels.push(i);
        if (i % MASK === 0 || i % MASK === MASK - 1 ||
            !inside(i - 1) || !inside(i + 1) || !inside(i - MASK) || !inside(i + MASK)) {
            edges.push(i);
        }
    }
    if (!pixels.length) return [];
    return Array.from({ length: count }, (_, i) => {
        const contour = i % 7 === 0;
        const pixel = contour
            ? edges[Math.floor(Math.random() * edges.length)]
            : pixels[Math.floor((i + Math.random()) * pixels.length / count)];
        const x = (pixel % MASK + Math.random()) * SIDE / MASK - SIDE / 2;
        const y = (Math.floor(pixel / MASK) + Math.random()) * SIDE / MASK - SIDE / 2;
        const z = contour ? Math.random() * 28 - 14 : 14 - Math.random() ** 2 * 28;
        const light = (z * .65 - y * .44 - x * .2 + Math.random() * 19) / 16;
        return {
            x, y, z, normalX: Math.random() * .8 - .4, normalY: 0, normalZ: 1,
            viewCenter: 0, viewRange: TAU,
            light: Math.max(0, Math.min(1, (1.4 + light) / 4)), size: 1, flow: 1,
        };
    });
}

export const smooth = value => {
    const t = Math.min(1, Math.max(0, value));
    return t * t * (3 - 2 * t);
};

class Particle {
    constructor(target, halfWidth, wall, formed) {
        this.wall = wall;
        this.phase = Math.random() * TAU;
        this.x = (target.x / SIDE + (Math.random() - .5) * .12) * halfWidth * 1.8;
        const spread = 3 + Math.random() ** 3 * 62;
        const wave = Math.sin(this.x / 42 + Math.floor(this.phase) * .32);
        this.y = wave * 30 - this.x * .24 + Math.cos(this.phase) * spread;
        this.z = formed ? target.z : FLOAT_ZERO;
        this.opacity = .64 * Math.max(0, 1 - Math.abs(this.x) / halfWidth);
        if (formed) {
            this.x = target.x;
            this.y = target.y;
        }
        this.drift = Math.random() ** 3;
        this.stretch = .45 + Math.random() * .75;
        this.size = 1.15 + Math.random() ** 2 * 1.15;
        this.dx = this.dy = this.dz = FLOAT_ZERO;
        this.vx = this.vy = this.vz = FLOAT_ZERO;
        this.brightness = this.heat = FLOAT_ZERO;
        this.delay = FLOAT_ZERO;
        this.bend = this.phase;
        this.aim(target, false);
    }

    aim(target, flipped) {
        this.target = target;
        this.resting = false;
        this.halfTurns = flipped ? 1 : 0;
        this.fromX = this.x;
        this.fromY = this.y;
        this.fromZ = this.z;
        const side = flipped ? -1 : 1;
        this.travelX = side * target.x - this.x;
        this.travelY = target.y - this.y;
        this.travelZ = side * target.z - this.z;
        this.sizeDelta = target.size - 1;
        this.targetLight = target.light;
        this.flowDelta = target.flow - 1;
    }

    flip() {
        this.x = -this.x;
        this.z = -this.z;
        this.halfTurns++;
    }
}

function particleLayout(canvas, { fill = FILL, density = DENSITY, minCount = MIN_COUNT, physics }) {
    if (!window.Path2D || !window.WebGL2RenderingContext || !window.ResizeObserver) return null;
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
    if (!gl) return null;
    const stage = canvas.parentElement;
    const span = Math.min(stage.clientWidth, stage.clientHeight) * fill;
    if (!span) return null;
    const wanted = Math.max(minCount, Math.round(span * span * density));
    const copies = physics === 'hologram' && wanted > MAX_COUNT ? 2 : 1;
    return { gl, stage, copies, sampleCount: Math.min(MAX_COUNT, Math.ceil(wanted / copies)) };
}

function isTurned(normalX, normalZ, cosY, sinY) {
    return normalZ * cosY < normalX * sinY;
}

class ParticleSurface {
    constructor(count, beams) {
        this.surfaces = new Float32Array(count * SURFACE_STRIDE);
        this.glowIndices = new Uint32Array(count * 2);
        this.beams = beams;
        this.reset();
    }

    reset() {
        this.minX = this.minY = Infinity;
        this.maxX = this.maxY = -Infinity;
        this.logoCount = this.glowCount = this.haloCount = 0;
    }

    include({ target, halfTurns }) {
        if (!target.logo) return;
        this.logoCount++;
        const x = halfTurns % 2 ? -target.x : target.x;
        this.minX = Math.min(this.minX, x);
        this.maxX = Math.max(this.maxX, x);
        this.minY = Math.min(this.minY, target.y);
        this.maxY = Math.max(this.maxY, target.y);
    }

    write(points, start, end) {
        const { minX, maxX, minY, maxY, logoCount, surfaces, glowIndices } = this;
        const hasLogo = logoCount > 0;
        const centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
        const logoRadius = Math.max(.001, (maxY - minY) / 2);
        const auraStride = Math.max(1, Math.ceil(logoCount / AURA_SPRITES));
        this.auraStride = auraStride;
        this.auraSize = hasLogo ? Math.min(AURA_LIMIT, (maxX - minX) / 2 * AURA_SIZE) : 0;
        for (let i = start; i < end; i++) {
            const { target, halfTurns } = points[i];
            const { x, y, logo: ring } = target;
            const side = halfTurns % 2 ? -1 : 1;
            const at = i * SURFACE_STRIDE;
            surfaces[at] = target.normalX * side;
            surfaces[at + 1] = target.normalY;
            surfaces[at + 2] = target.normalZ * side;
            surfaces[at + 3] = target.viewCenter + halfTurns * Math.PI;
            surfaces[at + 4] = target.viewRange;
            surfaces[at + 5] = !hasLogo ? 0
                : ring || Math.max(1.02, Math.hypot(x * side - centerX, y - centerY) / logoRadius);
            const halo = (ring && i % auraStride === 0) || (this.beams && i % BEAM_SPRITES === 0);
            if (halo) glowIndices[points.length + this.haloCount++] = i;
            if (halo || i % HEAT_STRIDE === 0) glowIndices[this.glowCount++] = i;
        }
    }
}

function planMotion(points, targets, style, twoSided, yaw, from = 0, to = points.length) {
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    for (let i = from; i < to; i++) {
        const p = points[i];
        const target = targets[i];
        if (style !== FORMED) p.aim(target, twoSided && isTurned(target.normalX, target.normalZ, cosY, sinY));
        const across = style.streaming ? (p.target.x + p.target.y) / 2 : p.target.x;
        const order = style === FIRST || style.streaming
            ? Math.min(1, Math.max(0, across / SIDE + .5)) * .85 + Math.random() * .15
            : Math.random();
        p.bend = style.streaming ? p.x * .021 - p.y * .027 + p.phase * .16 : p.phase;
        const start = style === BURST ? .2 : 0;
        p.delay = start + order * (style.stagger - start);
        if (style === BURST) {
            const angle = p.phase + p.x * .015 + p.y * .01;
            const speed = .025 + p.stretch * .074;
            p.vx = Math.cos(angle) * speed - p.y * .0011;
            p.vy = Math.sin(angle) * speed + p.x * .0011;
            p.vz = (Math.random() - .5) * .5;
        }
    }
}

function writeVertex(vertices, warmth, i, p, size, light, alpha, flow) {
    const at = i * STRIDE;
    vertices[at] = p.x;
    vertices[at + 1] = p.y;
    vertices[at + 2] = p.z + 0;
    vertices[at + 3] = p.dx + 0;
    vertices[at + 4] = p.dy + 0;
    vertices[at + 5] = p.dz + 0;
    vertices[at + 6] = size;
    vertices[at + 7] = light;
    vertices[at + 8] = alpha;
    vertices[at + 9] = p.heat * warmth + 0;
    vertices[at + 10] = flow;
}

function nextPreparationSlice() {
    return new Promise(resolve => {
        if (window.requestIdleCallback) {
            window.requestIdleCallback(deadline => {
                const budget = Math.min(IDLE_PREPARATION_BUDGET, Math.max(0, deadline.timeRemaining() - 2));
                resolve(performance.now() + budget);
            }, { timeout: 50 });
        } else {
            requestAnimationFrame(() => resolve(performance.now() + PREPARATION_BUDGET));
        }
    });
}

export async function createHologramParticles(canvas, models, options, signal) {
    const layout = particleLayout(canvas, options);
    if (!layout || signal.aborted) return null;
    const { gl, sampleCount } = layout;
    const program = linkProgram(gl, VERTEX, FRAGMENT);
    const glowProgram = layout.copies > 1 ? linkGlowProgram(gl) : null;
    gl.flush();
    let engine;
    try {
        const shapes = models.map(() => []);
        const points = new Array(sampleCount);
        const vertices = new Float32Array(sampleCount * STRIDE);
        const surface = new ParticleSurface(sampleCount, options.fields.length > 0);
        const cosY = Math.cos(REST_YAW), sinY = Math.sin(REST_YAW);
        let deadline = -Infinity;
        for (let start = 0; start < sampleCount; start += HOLOGRAM_BATCH) {
            if (performance.now() >= deadline) deadline = await nextPreparationSlice();
            if (signal.aborted) return null;
            const length = Math.min(HOLOGRAM_BATCH, sampleCount - start);
            for (const [index, model] of models.entries()) {
                const chunk = options.sample(model, length, start);
                if (chunk.length !== length) throw new Error('Incomplete particle model');
                shapes[index].push(...chunk);
            }
            for (let i = start; i < start + length; i++) {
                const target = shapes[0][i];
                const point = new Particle(target, OPEN_RADIUS, .78 + Math.random() * .22, true);
                if (isTurned(Math.fround(target.normalX), Math.fround(target.normalZ), cosY, sinY)) point.flip();
                points[i] = point;
                surface.include(point);
            }
        }
        for (let start = 0; start < sampleCount; start += HOLOGRAM_BATCH) {
            if (performance.now() >= deadline) deadline = await nextPreparationSlice();
            if (signal.aborted) return null;
            const end = Math.min(start + HOLOGRAM_BATCH, sampleCount);
            surface.write(points, start, end);
            planMotion(points, shapes[0], FORMED, false, REST_YAW, start, end);
            for (let i = start; i < end; i++) {
                const p = points[i];
                writeVertex(vertices, PHYSICS.hologram.warmth, i, p, p.size, p.targetLight, .62, 1);
            }
        }
        for (let start = 0; start < sampleCount; start += HOLOGRAM_BATCH) {
            if (performance.now() >= deadline) deadline = await nextPreparationSlice();
            if (signal.aborted) return null;
            const end = Math.min(start + HOLOGRAM_BATCH, sampleCount);
            planMotion(points, shapes[0], FLOW, true, REST_YAW, start, end);
        }
        if (!await programsReady(gl, [program], signal)) return null;
        const glowReady = glowProgram && await programsReady(gl, [glowProgram], signal);
        await nextPreparationSlice();
        if (signal.aborted) return null;
        if (glowProgram && !glowReady) gl.deleteProgram(glowProgram);
        engine = mountParticles(canvas, layout, shapes, options, program, {
            points, surface, vertices, glowProgram: glowReady ? glowProgram : null,
        });
        return engine;
    } finally {
        if (!engine) {
            gl.deleteProgram(program);
            gl.deleteProgram(glowProgram);
        }
    }
}

export function createProfileParticles(canvas, icons, options = {}) {
    const layout = particleLayout(canvas, options);
    if (!layout) return null;
    const { gl, sampleCount } = layout;
    const { sample = sampleVolume, physics = 'walled' } = options;
    const shapes = Array.from(icons, icon => sample(icon, sampleCount));
    const count = shapes[0]?.length;
    if (physics !== 'walled' && shapes.some(shape => shape.length !== sampleCount)) {
        throw new Error('Incomplete particle model');
    }
    if (!count || shapes.some(shape => shape.length !== count)) return null;
    const program = createProgram(gl, VERTEX, FRAGMENT);
    if (!program) return null;
    return mountParticles(canvas, layout, shapes, options, program);
}

function mountParticles(canvas, { gl, stage, copies }, shapes, {
    glass = true, fill = FILL, glow = GLOW, sample = sampleVolume,
    twofold = [], formed = false, sway = 0, swayPeriod = SWAY_PERIOD, fields = [], physics = 'walled',
}, program, prepared) {
    const count = shapes[0].length;
    const doubleSided = shapes.map((_, index) => twofold[index] !== false);
    const glassProgram = glass && createProgram(gl, GLASS_VERTEX, GLASS_FRAGMENT);
    const capProgram = glass && createProgram(gl, CAP_VERTEX, CAP_FRAGMENT);
    if (glass && (!glassProgram || !capProgram)) {
        gl.deleteProgram(program);
        gl.deleteProgram(glassProgram);
        gl.deleteProgram(capProgram);
        return null;
    }

    const extent = { x: 0, y: 0, scale: 1 };
    const solid = !glass;
    const open = physics !== 'walled';
    const { speed: maxSpeed, pull: pullBack, friction: drag, shine, warmth, fade, haze } = PHYSICS[physics];
    const morphStyle = fields.length ? FLOW : MORPH;
    const restPitch = solid ? MODEL_PITCH : REST_PITCH;
    let radius, halfHeight;
    const locate = (owner, names) => Object.fromEntries(
        names.map(name => [name, gl.getUniformLocation(owner, `u_${name}`)]),
    );
    const uniforms = locate(program, ['extent', 'scale', 'time', 'size', 'rotation', 'heading', 'glow', 'solid', 'twofold', 'pulse', 'aura', 'current', 'copies', 'fade', 'haze']);
    const glassUniforms = glass && locate(glassProgram, ['extent', 'size', 'cursor', 'reveal', 'hits']);
    const capUniforms = glass && locate(capProgram, ['extent', 'size', 'side', 'cursor', 'reveal', 'hits']);
    const cloud = gl.createVertexArray();
    const buffer = gl.createBuffer();
    const surfaceBuffer = gl.createBuffer();
    const glowBuffer = gl.createBuffer();
    let glowLayer;

    function resize() {
        const { clientWidth: width, clientHeight: height } = canvas;
        const scale = Math.min(stage.clientWidth, stage.clientHeight) * fill / SIDE;
        if (!scale) return;
        const pixelWidth = Math.round(width * PIXEL_RATIO);
        const pixelHeight = Math.round(height * PIXEL_RATIO);
        if (solid && radius && canvas.width === pixelWidth && canvas.height === pixelHeight && extent.scale === scale) return;
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
        extent.x = width / scale / 2;
        extent.y = height / scale / 2;
        extent.scale = scale;
        const inner = size => (size / 2 - GLASS_MARGIN) / scale;
        const widthLimit = inner(stage.clientWidth);
        radius = Math.min(widthLimit / Math.hypot(1, widthLimit / CAMERA), SIDE * GLASS_RATIO / 2);
        halfHeight = Math.min(inner(stage.clientHeight) * (1 - radius / CAMERA), SIDE * .64);
        if (solid) {
            radius = Math.min(OPEN_RADIUS, extent.x - GLASS_MARGIN);
            halfHeight = Math.min(OPEN_HEIGHT, extent.y - GLASS_MARGIN);
        }
        if (open) radius = halfHeight = CAMERA;
        if (glowLayer && !glowLayer.resize()) {
            glowLayer.destroy();
            glowLayer = null;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(program);
        gl.uniform2f(uniforms.extent, extent.x, extent.y);
        gl.uniform1f(uniforms.scale, scale * PIXEL_RATIO);
        gl.uniform1f(uniforms.fade, fade);
        gl.uniform1f(uniforms.haze, haze);
        gl.uniform2f(uniforms.size, radius, halfHeight);
        if (!glass) return;
        for (const [owner, { extent: area, size }] of [[glassProgram, glassUniforms], [capProgram, capUniforms]]) {
            gl.useProgram(owner);
            gl.uniform2f(area, extent.x, extent.y);
            gl.uniform2f(size, radius, halfHeight);
        }
    }

    resize();
    if (copies > 1 || physics === 'scattered') glowLayer = createGlowLayer(gl, prepared?.glowProgram);
    gl.useProgram(program);
    gl.uniform1f(uniforms.copies, copies);
    const points = prepared?.points ?? shapes[0].map(target => new Particle(target, solid ? OPEN_RADIUS : radius, solid ? .78 + Math.random() * .22 : 1, formed));
    const vertices = prepared?.vertices ?? new Float32Array(count * STRIDE);

    gl.bindVertexArray(cloud);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (!formed) {
        points.forEach((p, i) => writeVertex(vertices, warmth, i, p, p.size, .5, p.opacity, 1));
    }
    gl.bufferData(gl.ARRAY_BUFFER, formed ? vertices.byteLength : vertices, gl.DYNAMIC_DRAW);
    [['a_position', 3, 0], ['a_offset', 3, 3], ['a_look', 4, 6], ['a_flow', 1, 10]].forEach(([name, size, offset]) => {
        const location = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
    });
    const surface = prepared?.surface ?? new ParticleSurface(count, fields.length > 0);
    const { surfaces, glowIndices } = surface;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, glowBuffer);
    if (prepared) uploadSurfaces();
    else setSurfaces();
    [['a_normal', 3, 0], ['a_view', 2, 3], ['a_reach', 1, 5]].forEach(([name, size, offset]) => {
        const location = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, SURFACE_STRIDE * 4, offset * 4);
    });
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    const currents = fields.map(({ size, data }) => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return texture;
    });
    if (currents.length) gl.bindTexture(gl.TEXTURE_2D, currents[0]);

    let peakHeat = 0;
    let pulseStart = 0;
    let frame = 0;
    let visible = false;
    let moving = false;
    let selected = 0;
    let motionStyle = null;
    let opening = false;
    let started = 0;
    let previous = 0;
    let created = performance.now();
    let spinStart = Infinity;
    let pointer = null;
    let trailX = 0, trailY = 0;
    let reveal = 0;
    const hits = glass && new Float32Array(HIT_BINS * 4);
    const caps = glass && [-1, 1].map(side => ({ side, hits: new Float32Array(CAP_CELLS * CAP_CELLS) }));
    let rotation = 0;
    let initialRotation = 0;
    let yaw = REST_YAW;
    let pitch = restPitch;
    let spread = solid ? 1 : 0;
    let spreadStart = 0;
    let mirrored = !prepared && doubleSided[0];
    let swapped = true;
    let releaseTimer;
    let revealTimer;

    function setSurfaces() {
        surface.reset();
        for (const point of points) surface.include(point);
        surface.write(points, 0, count);
        uploadSurfaces();
    }

    function uploadSurfaces() {
        const { glowCount, haloCount, auraSize, auraStride } = surface;
        gl.useProgram(program);
        gl.uniform2f(uniforms.aura, auraSize, auraStride);
        glowIndices.copyWithin(glowCount, count, count + haloCount);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, glowIndices, gl.STATIC_DRAW, 0, glowCount + haloCount);
        gl.bindBuffer(gl.ARRAY_BUFFER, surfaceBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, surfaces, gl.DYNAMIC_DRAW);
    }

    function unfold(now) {
        if (!mirrored) return;
        const heading = rotation + idleHeading(now);
        const cosY = Math.cos(heading), sinY = Math.sin(heading);
        for (let i = 0; i < count; i++) {
            const at = i * SURFACE_STRIDE;
            if (!isTurned(surfaces[at], surfaces[at + 2], cosY, sinY)) continue;
            points[i].flip();
        }
        setSurfaces();
        mirrored = false;
    }

    function morph(index) {
        const now = performance.now();
        unfold(now);
        selected = index;
        rotation += spinAngle(now);
        spinStart = now + morphStyle.duration;
        form(morphStyle);
        spreadStart = spread;
        swapped = false;
    }

    function schedule() {
        if (visible && !frame) frame = requestAnimationFrame(draw);
    }

    function form(style) {
        opening = !!prepared && !motionStyle && selected === 0 && style === FLOW;
        motionStyle = style;
        initialRotation = rotation % TAU;
        if (initialRotation > Math.PI) initialRotation -= TAU;
        if (!opening) {
            const twoSided = style === morphStyle && doubleSided[selected];
            planMotion(points, shapes[selected], style, twoSided, yaw);
        }
        started = performance.now();
        if (spinStart === Infinity) spinStart = started + FIRST.duration;
        moving = true;
        schedule();
    }

    function select(index, burst = false) {
        if (listeners.signal.aborted) return;
        if (!observer) {
            created = performance.now();
            activate();
        }
        if (solid) {
            clearTimeout(revealTimer);
            morph(index);
            return;
        }
        if (index === selected && !burst) return;
        selected = index;
        if (burst) {
            clearTimeout(revealTimer);
            form(BURST);
        } else if (motionStyle) {
            form(CHANGE);
        }
    }

    function hit(nx, nz, height, strength) {
        if (!glass || strength < .04) return;
        const angle = Math.atan2(nx, nz) / TAU;
        const bin = Math.round((angle + 1) * HIT_BINS) % HIT_BINS;
        const row = Math.round(Math.max(0, Math.min(3, (height + 1) * 1.5)));
        const at = bin * 4 + row;
        hits[at] = Math.min(1, hits[at] + strength * .045);
    }

    function hitCap(cap, x, z, strength) {
        if (strength < .04) return;
        const cell = value => Math.max(0, Math.min(CAP_CELLS - 1, Math.floor((value / radius + 1) / 2 * CAP_CELLS)));
        const column = cell(x), row = cell(z);
        for (let v = Math.max(0, row - 2); v <= Math.min(CAP_CELLS - 1, row + 2); v++) {
            for (let u = Math.max(0, column - 2); u <= Math.min(CAP_CELLS - 1, column + 2); u++) {
                const at = v * CAP_CELLS + u;
                const share = Math.exp(-.7 * ((u - column) ** 2 + (v - row) ** 2));
                cap.hits[at] += Math.max(0, share - cap.hits[at]) * Math.min(1, strength * .3);
            }
        }
    }

    function spinAngle(now) {
        if (sway) return sway * Math.sin(Math.max(0, now - spinStart) / swayPeriod * TAU);
        const spin = Math.max(0, now - spinStart) / SPIN_PERIOD * TAU;
        return spin - .3 * Math.sin(spin * 2);
    }

    function idleHeading(now) {
        return yaw + spinAngle(now);
    }

    function orient(now) {
        const time = (now - created) / 1000;
        const heading = rotation + idleHeading(now);
        const tilt = pitch + .115 * Math.sin(time * 1.14);
        const cosY = Math.cos(heading), sinY = Math.sin(heading);
        const cosX = Math.cos(tilt), sinX = Math.sin(tilt);
        gl.uniform4f(uniforms.rotation, cosY, sinY, cosX, sinX);
        gl.uniform1f(uniforms.heading, heading % TAU);
        return { cosY, sinY, cosX, sinX };
    }

    function update(now, dt) {
        const elapsed = motionStyle ? Math.max(0, Math.min(1, (now - started) / motionStyle.duration)) : 0;
        const ease = 1 - Math.exp(-dt / 110);
        const settling = motionStyle === BURST ? Math.max(0, Math.min(1, (elapsed - .22) / .32, (1 - elapsed) / .14)) : 0;
        const pull = pullBack + settling * .00009;
        const friction = Math.exp(-dt * (drag + settling * .012));
        const grip = 1 - Math.exp(-dt / 32);
        let dragX = 0, dragY = 0;
        let pushX = 0, pushY = 0;
        if (pointer) {
            trailX += (pointer.x - trailX) * ease;
            trailY += (pointer.y - trailY) * ease;
            const dx = pointer.x - trailX, dy = pointer.y - trailY;
            const reach = Math.hypot(26, dx, dy);
            dragX = dx / reach;
            dragY = dy / reach;
            const limit = Math.min(THROW, maxSpeed / Math.max(1, Math.hypot(dx, dy)));
            pushX = dx * limit;
            pushY = dy * limit;
        }
        const motion = Math.hypot(dragX, dragY);
        const turn = REST_YAW + dragX * .2;
        const tilt = restPitch + dragY * .15;
        yaw += (turn - yaw) * ease;
        pitch += (tilt - pitch) * ease;
        const turnProgress = elapsed * elapsed * (3 - 2 * elapsed);
        const endRotation = (motionStyle?.turns ?? 0) * TAU;
        rotation = initialRotation + (endRotation - initialRotation) * turnProgress;
        if (motionStyle === morphStyle) {
            const formed = smooth((elapsed - morphStyle.settling) / (1 - morphStyle.settling));
            const dissolved = smooth(elapsed / morphStyle.dissolved);
            spread = Math.max(spreadStart * (1 - formed), dissolved * (1 - formed));
            if (!swapped && elapsed >= morphStyle.swap) {
                setSurfaces();
                if (currents.length) gl.bindTexture(gl.TEXTURE_2D, currents[selected]);
                swapped = true;
            }
            if (elapsed === 1) mirrored = doubleSided[selected];
        } else if (motionStyle) {
            spread = 1 - smooth(elapsed * 2 - 1);
        }
        const { cosY, sinY, cosX, sinX } = orient(now);
        const cooling = Math.exp(-dt / 205);
        peakHeat = 0;
        if (opening && (elapsed >= motionStyle.stagger || motion > .003)) opening = false;
        moving = opening || motion > .003 || Math.abs(turn - yaw) + Math.abs(tilt - pitch) > .001;

        if (!motionStyle) return;

        function simulate(p, i) {
            const wall = radius * p.wall, limit = halfHeight * p.wall;
            let impact = 0;
            const at = i * SURFACE_STRIDE;
            const side = mirrored && isTurned(surfaces[at], surfaces[at + 2], cosY, sinY) ? -1 : 1;

            const depth = side * (p.z * cosY - p.x * sinY);
            const x = side * (p.x * cosY + p.z * sinY);
            const y = p.y * cosX - depth * sinX;
            const z = depth * cosX + p.y * sinX;
            p.vx = (p.vx - p.dx * pull * dt) * friction;
            p.vy = (p.vy - p.dy * pull * dt) * friction;
            p.vz = (p.vz - p.dz * pull * dt) * friction;
            if (motion > .003) {
                const plane = 1 - (z + p.dz) / CAMERA;
                const rx = trailX * plane - x - p.dx, ry = trailY * plane - y - p.dy;
                const inside = 1 - (rx * rx + ry * ry) / GRAB_RADIUS ** 2;
                if (inside > 0) {
                    const near = open ? smooth(inside) : inside;
                    const hold = near * motion * grip * (1 - .94 * p.drift);
                    p.heat = Math.max(p.heat, near * motion * .85);
                    const spin = open
                        ? 3 * Math.sin(p.y * .06 + now * .0021) + 3 * Math.cos(p.x * .05 - now * .0017)
                        : p.phase + now * .004;
                    const scatter = p.drift * SCATTER * motion;
                    p.vx += (pushX * p.stretch + Math.cos(spin) * scatter - p.vx) * hold;
                    p.vz += (scatter * Math.sin(spin * 2) - p.vz) * hold;
                    p.vy += (pushY * p.stretch + Math.sin(spin) * scatter - p.vy) * hold;
                }
            }
            p.dx += p.vx * dt;
            p.dy += p.vy * dt;
            p.dz += p.vz * dt;

            const px = x + p.dx, pz = z + p.dz;
            const distanceSq = px * px + pz * pz;
            if (distanceSq > wall * wall) {
                const distance = Math.sqrt(distanceSq);
                const nx = px / distance, nz = pz / distance;
                impact = Math.max(0, p.vx * nx + p.vz * nz);
                p.dx = nx * wall - x;
                p.dz = nz * wall - z;
                const rebound = (1 + BOUNCE * p.stretch) * impact;
                p.vx -= rebound * nx;
                p.vz -= rebound * nz;
                hit(nx, nz, (y + p.dy) / halfHeight, impact);
            }
            if (Math.abs(y + p.dy) > limit) {
                const end = Math.sign(y + p.dy);
                const vertical = Math.max(0, p.vy * end);
                impact = Math.max(impact, vertical);
                p.dy = end * limit - y;
                p.vy -= end * vertical * (1 + BOUNCE * p.stretch);
                if (glass) hitCap(caps[end < 0 ? 0 : 1], x + p.dx, z + p.dz, vertical);
            }
            const velocity = Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz);
            const energy = Math.max(0, velocity - .14) * 2.35 + impact * 3;
            p.heat = Math.min(1, Math.max(p.heat * cooling, energy));
            if (Math.abs(p.dx) + Math.abs(p.dy) + Math.abs(p.dz) > .05) moving = true;
            return impact;
        }

        updatePoints(elapsed, dt, ease, motion, cooling, simulate);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
    }

    function updatePoints(elapsed, dt, ease, motion, cooling, simulate) {
        const duration = 1 - motionStyle.stagger;
        const swirlStrength = motionStyle.swirl;
        const first = motionStyle === FIRST;
        const free = open && motion <= .003;
        for (let i = 0; i < points.length; i++) {
            const p = points[i];
            if ((free && p.resting) || (opening && elapsed <= p.delay)) continue;
            const t = Math.min(1, Math.max(0, (elapsed - p.delay) / duration));
            const travel = t * t * (3 - 2 * t);
            const oldX = p.x + p.dx, oldY = p.y + p.dy;
            p.x = p.fromX + p.travelX * travel;
            p.y = p.fromY + p.travelY * travel;
            p.z = p.fromZ + p.travelZ * travel;
            if (swirlStrength && t > 0 && t < 1) {
                const swirl = Math.sin(t * Math.PI) * swirlStrength;
                const angle = p.bend + travel * 2.5;
                const lift = swirl * Math.sin(angle);
                p.x += swirl * Math.cos(angle) * 32;
                p.y += lift * 26;
                p.z += lift * 34;
            }
            let impact = 0;
            const undisturbed = free && !p.vx && !p.vy && !p.vz && !p.dx && !p.dy && !p.dz
                && p.x * p.x + p.y * p.y + p.z * p.z < (radius * p.wall) ** 2;
            if (undisturbed) {
                p.heat *= cooling;
            } else {
                impact = simulate(p, i);
            }
            const speed = (Math.abs(p.x + p.dx - oldX) + Math.abs(p.y + p.dy - oldY)) / dt;
            p.brightness = Math.max(Math.min(1, speed * 2.4 + impact * 3), p.brightness * (1 - ease));
            p.resting = undisturbed && t === 1 && p.brightness <= .012 && !p.heat;
            if (p.resting) p.brightness = 0;
            peakHeat = Math.max(peakHeat, p.heat);
            if (t < 1 || p.brightness > .012 || p.heat > HEAT_THRESHOLD) moving = true;

            const size = p.size * (1 + p.sizeDelta * travel) * (1 + p.brightness * .28);
            const shape = .62 + p.brightness * .28;
            const alpha = first ? p.opacity + (shape - p.opacity) * travel : shape;
            const flow = 1 + p.flowDelta * travel * (1 - p.brightness);
            writeVertex(vertices, warmth, i, p, size, p.targetLight + p.brightness * shine + p.heat * warmth * 1.05, alpha, flow);
        }
    }

    function draw(now) {
        frame = 0;
        if (!visible) return;
        const dt = Math.max(1, Math.min(42, now - previous));
        previous = now;
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindVertexArray(cloud);
        if (moving) update(now, dt);
        else orient(now);
        gl.uniform1f(uniforms.solid, solid ? 1 - spread : 0);
        gl.uniform1f(uniforms.twofold, mirrored ? 1 : 0);
        const current = currents.length ? 1 - spread : 0;
        gl.uniform1f(uniforms.current, current);
        gl.uniform1f(uniforms.time, now / 1000 % (TAU * 10));
        if (spread > 0) pulseStart = now;
        const lit = now - pulseStart;
        const pulse = lit < PULSE_PERIOD / 2 ? lit : (lit - PULSE_PERIOD / 2) % PULSE_PERIOD;
        gl.uniform1f(uniforms.pulse, pulse / 1000);
        gl.drawArraysInstanced(gl.POINTS, 0, count, copies * (current > .02 ? STREAM_LAYERS : 2));
        if (peakHeat > HEAT_THRESHOLD || (surface.logoCount && spread < 1)) {
            gl.blendEquation(gl.FUNC_ADD);
            gl.blendFunc(gl.ONE, gl.ONE);
            if (glowLayer) gl.uniform1f(uniforms.scale, extent.scale * PIXEL_RATIO * glowLayer.begin());
            gl.uniform1f(uniforms.glow, glow);
            const heated = Math.fround(peakHeat * warmth) >= Math.fround(HEAT_THRESHOLD);
            const { glowCount, haloCount } = surface;
            const offset = heated ? 0 : glowCount * glowIndices.BYTES_PER_ELEMENT;
            gl.drawElements(gl.POINTS, heated ? glowCount : haloCount, gl.UNSIGNED_INT, offset);
            gl.uniform1f(uniforms.glow, 0);
            if (glowLayer) {
                gl.uniform1f(uniforms.scale, extent.scale * PIXEL_RATIO);
                glowLayer.composite();
            }
            gl.blendEquation(gl.MAX);
        }
        if (glass) drawGlass(dt);
        schedule();
    }

    function drawGlass(dt) {
        reveal += ((pointer ? 1 : 0) - reveal) * (1 - Math.exp(-dt / 180));
        const fade = Math.exp(-dt / 320);
        for (const surface of [hits, ...caps.map(cap => cap.hits)]) {
            for (let i = 0; i < surface.length; i++) surface[i] *= fade;
        }
        if (!motionStyle) return;
        gl.useProgram(glassProgram);
        gl.bindVertexArray(null);
        gl.uniform2f(glassUniforms.cursor, trailX, trailY);
        gl.uniform1f(glassUniforms.reveal, reveal);
        gl.uniform4fv(glassUniforms.hits, hits);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (GLASS_SEGMENTS + 1) * 2);
        gl.useProgram(capProgram);
        gl.uniform2f(capUniforms.cursor, trailX, trailY);
        gl.uniform1f(capUniforms.reveal, reveal);
        for (const cap of caps) {
            gl.uniform1f(capUniforms.side, cap.side);
            gl.uniform1fv(capUniforms.hits, cap.hits);
            gl.drawArrays(gl.TRIANGLE_FAN, 0, GLASS_SEGMENTS + 2);
        }
    }

    function observeVisibility(entries) {
        if (listeners.signal.aborted) return;
        const entry = entries[entries.length - 1];
        visible = entry.isIntersecting;
        clearTimeout(revealTimer);
        if (visible && !motionStyle && entry.intersectionRatio >= revealThreshold) {
            revealTimer = setTimeout(() => form(FIRST), REVEAL_DELAY);
        }
        schedule();
    }

    let observer, revealThreshold;
    function observeStage() {
        if (observer && motionStyle) return;
        const fraction = window.innerHeight / stage.clientHeight;
        const threshold = fraction < REVEAL_RATIO ? fraction * REVEAL_RATIO : REVEAL_RATIO;
        if (threshold === revealThreshold) return;
        revealThreshold = threshold;
        observer?.disconnect();
        observer = new IntersectionObserver(observeVisibility, { threshold: [0, threshold] });
        observer.observe(stage);
    }

    const sizeObserver = new ResizeObserver(() => {
        resize();
        observeStage();
    });

    function wake(next) {
        pointer = next;
        moving = true;
        schedule();
    }

    function move(event, area = canvas.getBoundingClientRect()) {
        clearTimeout(releaseTimer);
        const x = (event.clientX - area.left - area.width / 2) / extent.scale;
        const y = (event.clientY - area.top - area.height / 2) / extent.scale;
        if (!pointer) {
            trailX = event.pointerType === 'touch' ? x - 24 : x;
            trailY = y;
        }
        wake({ x, y });
    }

    function reset(event) {
        clearTimeout(releaseTimer);
        if (event.pointerType === 'touch') releaseTimer = setTimeout(wake, 180, null);
        else wake(null);
    }

    function follow(event) {
        if (!pointer || stage.contains(event.target)) return;
        const area = canvas.getBoundingClientRect();
        const inside = event.clientX > area.left && event.clientX < area.right
            && event.clientY > area.top && event.clientY < area.bottom;
        if (inside) move(event, area);
        else reset(event);
    }

    function releaseTouch(event) {
        if (event.pointerType === 'touch') reset(event);
    }

    function stop() {
        clearTimeout(releaseTimer);
        clearTimeout(revealTimer);
        cancelAnimationFrame(frame);
        observer?.disconnect();
        sizeObserver.disconnect();
        listeners.abort();
        visible = false;
        delete canvas.dataset.ready;
    }

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    canvas.addEventListener('webglcontextlost', stop, options);
    function activate() {
        observeStage();
        sizeObserver.observe(stage);
        stage.addEventListener('pointermove', move, options);
        stage.addEventListener('pointerdown', move, options);
        stage.addEventListener('pointerup', releaseTouch, options);
        if (physics === 'scattered') {
            window.addEventListener('resize', observeStage, options);
            window.addEventListener('pointermove', follow, options);
            document.documentElement.addEventListener('pointerleave', reset, options);
        } else {
            stage.addEventListener('pointerleave', reset, options);
        }
        stage.addEventListener('pointercancel', reset, options);
        if (formed) {
            spread = 0;
            if (!prepared) form(FORMED);
        }
        canvas.dataset.ready = 'true';
    }
    if (!prepared) activate();

    return {
        select,
        morphDuration: morphStyle.duration,
        add(icon, twoSided = twofold[shapes.length]) {
            const shape = sample(icon, count);
            if (shape.length !== count) throw new Error('Incomplete particle model');
            doubleSided.push(twoSided !== false);
            shapes.push(shape);
        },
        destroy() {
            if (listeners.signal.aborted) return;
            stop();
            glowLayer?.destroy();
            for (const used of [buffer, surfaceBuffer, glowBuffer]) gl.deleteBuffer(used);
            for (const used of currents) gl.deleteTexture(used);
            gl.deleteVertexArray(cloud);
            gl.deleteProgram(program);
            if (glass) {
                gl.deleteProgram(glassProgram);
                gl.deleteProgram(capProgram);
            }
        },
    };
}
