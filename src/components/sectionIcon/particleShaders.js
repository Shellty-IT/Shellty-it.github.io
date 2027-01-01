export const SIDE = 164;
export const CAMERA = 920;
export const HEAT_STRIDE = 11;
export const BEAM_SPRITES = 16;
export const AURA_SPRITES = 90;

const SNAP = .54;
const HEAT_THRESHOLD = .035;
const AURA_POWER = 2.2;
const FIELD_DEPTH = 16;
const STREAM_STEPS = 6;
const STREAM_LIFE = Math.PI * 20 / 14;

export const TURBULENCE = `
vec3 curl(vec3 p, float time) {
    p += vec3(.7, -.5, .3) * time;
    return vec3(sin(p.z) + cos(p.y), sin(p.x) + cos(p.z), sin(p.y) + cos(p.x)) * .5;
}
vec3 turbulence(vec3 p, float time) {
    vec3 flow = curl(p, time) + .55 * curl(p.yzx * 2.1 + 4., -time).zxy + .3 * curl(p.zxy * 4.3, 2. * time).yzx;
    return flow / max(1., length(flow));
}`;

const POSE = `
uniform vec4 u_rotation;
uniform vec2 u_facing;
uniform float u_twofold;
float sideOf(vec3 normal) {
    return u_twofold > 0. && normal.z * u_facing.x < normal.x * u_facing.y ? -1. : 1.;
}
vec3 rotated(vec3 p) {
    p.xz = vec2(p.x * u_rotation.x + p.z * u_rotation.y, p.z * u_rotation.x - p.x * u_rotation.y);
    p.yz = vec2(p.y * u_rotation.z - p.z * u_rotation.w, p.z * u_rotation.z + p.y * u_rotation.w);
    return p;
}`;

export const MOTION_OUTPUTS = ['v_place', 'v_drift', 'v_speed'];

export const MOTION_VERTEX = `#version 300 es
precision highp float;
const float PI = 3.14159265;
layout(location = 0) in vec4 a_place;
layout(location = 1) in vec4 a_drift;
layout(location = 2) in vec4 a_speed;
layout(location = 3) in vec3 a_from;
layout(location = 4) in vec4 a_target;
layout(location = 5) in vec4 a_normal;
uniform vec2 u_elapsed;
uniform vec2 u_front;
uniform float u_stagger;
uniform float u_swirl;
uniform float u_ignition;
uniform float u_dust;
uniform float u_step;
uniform float u_time;
uniform float u_pull;
uniform float u_gust;
uniform vec3 u_cursor;
uniform vec2 u_sweep;
uniform vec2 u_push;
uniform vec2 u_size;
out vec4 v_place;
out vec4 v_drift;
out vec4 v_speed;
${POSE}
${TURBULENCE}
vec4 randomOf(int id) {
    uvec4 v = uvec4(id) * uvec4(1664525u, 22695477u, 1103515245u, 134775813u) + 1013904223u;
    v ^= v >> 16u;
    v *= 0x45d9f3bu;
    v ^= v >> 16u;
    return vec4(v & 0xffffffu) / 16777216.;
}
vec3 along(vec3 target, float t, vec4 random) {
    float eased = t * t * (3. - 2. * t);
    vec3 place = mix(a_from, target, eased);
    float bend = dot(a_from, vec3(.021, -.027, .018)) + 2.5 * eased;
    vec3 ribbon = vec3(cos(bend) * 32., sin(bend) * vec2(26., 34.));
    vec3 filaments = turbulence(place * .031, u_time) * 15. + (random.xyz - .5) * 9.;
    return place + (ribbon + filaments) * sin(t * PI) * u_swirl;
}
vec3 arriving(vec3 target, vec2 t, vec4 random) {
    float gathered = smoothstep(.1, .62, t.x);
    float turn = gathered * 2.4 + t.x * .5;
    vec3 cloud = a_from * mix(1., .4, gathered);
    cloud.xz = vec2(cloud.x * cos(turn) + cloud.z * sin(turn), cloud.z * cos(turn) - cloud.x * sin(turn));
    cloud *= 1. + .5 * gathered * turbulence(a_from * .022 + 3., .5 * u_time);
    cloud += turbulence(cloud * .026, .6 * u_time) * 24.;
    float snapped = smoothstep(0., 1., 1. - pow(1. - t.y, 2.2));
    vec3 filaments = turbulence(cloud * .034, u_time) * 26. + (random.xyz - .5) * 8.;
    return mix(cloud, target, snapped) + filaments * sin(snapped * PI);
}
void main() {
    vec4 random = randomOf(gl_VertexID);
    float side = sideOf(a_normal.xyz);
    vec3 target = a_target.xyz * vec3(side, 1., side);
    float clump = .5 + .5 * sin(target.x * .047 + 2. * sin(target.y * .041) + target.z * .06);
    float wave = clamp(dot(target.xy, u_front) / ${SIDE}. + .5, 0., 1.);
    float delay = (mix(clump, wave, step(.01, dot(u_front, u_front))) * .8 + random.w * .2) * u_stagger;
    vec2 progress = clamp((u_elapsed - delay) / (1. - u_stagger), 0., 1.);
    vec3 place, before;
    if (u_dust > 0.) {
        progress = clamp((u_elapsed - ${SNAP} - .55 * delay) / .24, 0., 1.);
        place = arriving(target, vec2(u_elapsed.x, progress.x), random);
        before = arriving(target, vec2(u_elapsed.y, progress.y), random);
    } else {
        place = along(target, progress.x, random);
        before = along(target, progress.y, random);
    }
    vec3 travel = (place - before) / u_step;

    float formed = progress.x == 0. || progress.x == 1. ? 1. : smoothstep(.75, 1., progress.x);
    formed = mix(formed, progress.x, u_dust);
    formed = mix(a_place.w, formed, 1. - exp(-u_step / 140.));

    vec3 p = rotated(place);
    vec3 shift = a_drift.xyz, speed = a_speed.xyz;
    float heat = a_drift.w * exp(-u_step / 360.);
    float pull = u_pull * (.68 + .64 * random.w);
    vec3 eddy = turbulence((p + shift) * .034, u_time);
    float gust = smoothstep(.35, .85, turbulence(p * .017 + 9., .5 * u_time).x) * (.25 + 2.2 * random.z * random.z * random.z);
    speed += eddy * (.6 * pull * pull * length(shift) + gust * u_gust) * u_step;

    if (u_cursor.z > 0.) {
        vec2 gap = u_cursor.xy * (1. - (p.z + shift.z) / ${CAMERA}.) - p.xy - shift.xy;
        gap -= u_sweep * clamp(dot(gap, u_sweep) / max(.001, dot(u_sweep, u_sweep)), 0., 1.);
        float near = smoothstep(0., 1., 1. - dot(gap, gap) / 961.) * u_cursor.z;
        float stubborn = random.x * random.x * random.x;
        float hold = near * (1. - exp(-u_step / 32.)) * (1. - .94 * stubborn);
        vec3 thrown = vec3(u_push * (.45 + .75 * random.y), 0.) + eddy * .16 * u_cursor.z * (.35 + stubborn);
        speed += (thrown - speed) * hold;
        heat = max(heat, near * .85);
    }

    vec3 pace = speed + shift * pull;
    float settling = exp(-pull * u_step);
    vec3 lag = shift;
    shift = (shift + pace * u_step) * settling;
    speed = (speed - pace * pull * u_step) * settling;

    float impact = 0.;
    vec3 reached = p + shift;
    float across = length(reached.xz);
    if (across > u_size.x) {
        vec2 outward = reached.xz / across;
        impact = max(0., dot(speed.xz, outward));
        shift.xz -= outward * (across - u_size.x);
        speed.xz -= outward * impact * (1.2 + .4 * random.y);
    }
    if (abs(reached.y) > u_size.y) {
        float end = sign(reached.y);
        float vertical = max(0., speed.y * end);
        impact = max(impact, vertical);
        shift.y = end * u_size.y - p.y;
        speed.y -= end * vertical * (1.2 + .4 * random.y);
    }

    float energy = max(0., dot(abs(speed), vec3(1.)) - .14) * 2.35 + impact * 3.;
    float flare = smoothstep(.1, .9, turbulence(place * .03, u_time).y);
    energy += u_ignition * flare * smoothstep(mix(.02, .12, u_dust), mix(.11, .5, u_dust), length(travel));
    heat = min(1., max(heat, energy));
    vec2 shown = abs(travel.xy + (shift.xy - lag.xy) / u_step);
    float brightness = max(min(1., (shown.x + shown.y) * 2.4 + impact * 3.), a_speed.w * exp(-u_step / 110.));

    v_place = vec4(place, formed);
    v_drift = vec4(shift, heat);
    v_speed = vec4(speed, brightness);
}`;

export const MOTION_FRAGMENT = `#version 300 es
precision lowp float;
out vec4 color;
void main() {
    color = vec4(0.);
}`;

export const VERTEX = `#version 300 es
const float PI = 3.14159265;
layout(location = 0) in vec4 a_place;
layout(location = 1) in vec4 a_drift;
layout(location = 2) in vec4 a_speed;
layout(location = 4) in vec4 a_target;
layout(location = 5) in vec4 a_normal;
layout(location = 6) in vec2 a_view;
uniform vec2 u_extent;
uniform vec2 u_size;
uniform float u_heading;
uniform float u_scale;
uniform float u_time;
uniform float u_glow;
uniform float u_solid;
uniform float u_dust;
uniform float u_born;
uniform float u_shine;
uniform float u_warmth;
uniform float u_pulse;
uniform vec2 u_aura;
uniform float u_current;
uniform float u_copies;
uniform float u_fade;
uniform float u_haze;
uniform float u_detail;
uniform sampler2D u_field;
flat out vec4 v_color;
${POSE}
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
    float rank = fract(float(gl_VertexID) * .618034);
    if (rank >= u_born) return;
    vec3 p = a_place.xyz;
    float formed = a_place.w, brightness = a_speed.w, reach = a_normal.w;
    float side = sideOf(a_normal.xyz);
    vec3 facing = a_normal.xyz * vec3(side, 1., side);
    vec3 normal = rotated(facing);
    float faced = step(.5, dot(normal, normal));
    float density = .62 + .28 * brightness;
    float away = abs(mod(u_heading + (side < 0. ? PI : 0.) - a_view.x + PI, 2. * PI) - PI);
    float seen = a_view.y < PI ? smoothstep(-.12, .12, a_view.y - away) : 1.;
    float surface = density * 1.5 * seen * mix(1., smoothstep(.02, .22, normal.z), faced);
    float warmed = a_drift.w * u_warmth;
    if (u_solid == 1. && surface == 0. && (u_glow == 0. || warmed == 0.)) return;

    float layer = float(gl_InstanceID) / u_copies;
    float circuit = 0.;
    float signal = 0.;
    float life = 1.;
    float tone = 0.;
    bool halo = gl_VertexID % ${BEAM_SPRITES} == 0 || gl_VertexID % int(u_aura.y) == 0;
    bool anchor = gl_InstanceID == 0 && u_glow == 0.;
    if (!anchor && u_current > 0. && abs(facing.z) > .5 && (u_glow == 0. || halo)) {
        float face = facing.z < 0. ? -1. : 1.;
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
    float plain = (1. - smoothstep(.3, .45, a_target.w)) * (reach > 0. ? step(1.15, reach) : 1.);
    float fine = u_detail * step(2., layer) * plain;
    if (fine > 0.) {
        float angle = float(gl_VertexID) * 2.39996;
        vec3 across = normalize(vec3(facing.z, 0., -facing.x) + vec3(.001, 0., 0.));
        p += (across * cos(angle) + cross(facing, across) * sin(angle)) * 3. * sqrt(fract(float(gl_VertexID) * .754878)) * u_solid;
    }
    float flown = length(a_drift.xyz);
    float haze = u_haze * smoothstep(40., 190., flown);
    float heat = warmed * (1. - .6 * haze);
    float logo = step(.07, reach) * step(reach, 1.) * u_solid;
    float spill = step(1.01, reach) * exp(1.1 - 1.1 * reach) * u_solid;
    float since = u_pulse - .3 - reach * .5;
    float wave = exp(-since * since * 42.);
    float ember = smoothstep(0., .22, since) * exp(-1.15 * since);
    ember *= .82 + .18 * sin(u_pulse * 17.) * sin(u_pulse * 7.3);
    float power = logo * (wave + .6 * ember) + spill * wave * .75;
    float aura = logo * (.14 + .06 * sin(u_time) + ember + .35 * wave);
    aura *= gl_VertexID % int(u_aura.y) == 0 ? ${AURA_POWER / AURA_SPRITES} : 0.;
    float glowing = gl_VertexID % ${HEAT_STRIDE} == 0 ? step(${HEAT_THRESHOLD}, heat) * heat : 0.;
    float beam = circuit * u_current * (gl_VertexID % ${BEAM_SPRITES} == 0 ? .05 + .09 * signal : 0.);
    if (u_glow > 0. && glowing + aura + beam == 0.) return;
    float phase = float(gl_VertexID) * (2.39996 + layer * 1.41421);
    float streamX = sin(p.y * .128 + u_time * 2.5 + p.z * .06);
    float streamY = cos(p.x * .105 - u_time * 2.1 + streamX);
    float eddy = phase + streamX + streamY + mix(4.1, -3.4, layer) * u_time;
    float depthFlow = sin(phase + u_time * 3.2 + p.x * .085);
    float flow = (1. - .92 * formed * (1. - brightness)) * (anchor ? 1. - u_solid : 1.);
    p.xy += vec2(cos(eddy), sin(eddy)) * (1.5 + .85 * depthFlow) * flow;
    p.xy += vec2(streamX, streamY) * 1.65 * flow;
    p.z += depthFlow * 4.8 * flow;
    float thickness = p.z * u_rotation.x;
    p = rotated(p) + a_drift.xyz;
    p.xz *= min(1., u_size.x / max(length(p.xz), .001));
    p.y = clamp(p.y, -u_size.y, u_size.y);
    float zoom = ${CAMERA}. / (${CAMERA}. - p.z);
    vec2 position = p.xy * zoom;
    vec2 room = u_extent - abs(position);
    float volume = clamp(density + thickness * .023 + .5 * warmed, min(.19, density), 1.);
    surface *= mix(.3, 1., smoothstep(-46., 4., p.z));
    float alpha = mix(volume * mix(1., seen, formed), min(1., surface), u_solid) * clamp(min(room.x, room.y) / u_fade, 0., 1.);
    alpha *= smoothstep(0., .3, 1. - rank / u_born);
    alpha *= mix(layer < 2. ? 1. : fine * .8, life, u_current);
    alpha *= mix(1., mix(1., .6, smoothstep(20., 90., flown)) * (1. - smoothstep(130., 230., flown)), u_haze);
    if (u_glow > 0.) alpha = glowing * glowing * u_glow * u_copies + (aura + beam * u_copies) * alpha;
    if (alpha == 0.) return;
    gl_Position = vec4(position.x / u_extent.x, -position.y / u_extent.y, 0., 1.);
    if (u_glow > 0.) {
        gl_PointSize = max(glowing > 0. ? 15. + glowing * 27. : 13., aura > 0. ? u_aura.x : 0.) * u_scale;
        float hot = step(aura, glowing * glowing * u_glow);
        v_color = vec4(mix(vec3(.04, .5, 1.), vec3(.53, .88, 1.), hot), 1.) * alpha;
        return;
    }
    float grade = fract(float(gl_VertexID) * .56984029);
    float grain = (1.15 + 1.15 * grade * grade) * mix(1., .62, formed) * (1. + .28 * brightness);
    gl_PointSize = max(2.7 - .65 * u_current, mix(grain, .96, .55 * u_solid) * zoom * u_scale) * (1. + .15 * power);
    float gleam = sin(p.y * .105 + p.x * .058 - u_time * 2.8 + streamY);
    float light = a_target.w + brightness * u_shine + 1.05 * warmed + .12 * gleam + .006 * p.z + .07 * depthFlow;
    float shine = pow(max(0., dot(normal, vec3(-.24, -.3, .923))), 22.);
    float rim = 1. - max(0., normal.z);
    light += faced * u_solid * (.39 * dot(normal, vec3(-.35, -.62, .7)) - .32 + .3 * shine + .42 * rim * rim);
    float spark = pow(.5 + .5 * sin(u_time * 1.7 + phase * 5.), 40.);
    light += logo * (.06 + .65 * spark) + power * .66 - .25 * haze;
    light -= u_dust * (1. - u_solid) * .3;
    light -= (1. - u_solid) * 1.1 * max(0., .62 - volume);
    if (u_current > 0.) {
        float speck = fract(phase * 7.31);
        float stream = sin(dot(a_place.xy, vec2(.09, .13)) - u_time * 3. + 2. * streamY);
        light += u_current * (tone + .33 * (speck - .5) + .38 * step(.95, speck) + .12 * stream + circuit * (.36 + .6 * signal));
    }
    vec3 tint = mix(vec3(.015, .24, .69), vec3(.045, .72, 1.), smoothstep(0., .55, light));
    tint = mix(tint, vec3(.36, .92, 1.), smoothstep(.55, 1., light));
    tint = mix(tint, vec3(.91, .99, 1.), smoothstep(1., 1.7, light));
    v_color = vec4(tint, 1.) * alpha;
}`;

export const FRAGMENT = `#version 300 es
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
