import { createProgram, smooth } from './profileParticles';
import { KIND, LAND_FIT, WORLDS, buildIcon, buildRoute, createIconMask, drawLands } from './planetShapes';

const TAU = Math.PI * 2;
const PIXEL_RATIO = 2;
const STRIDE = 12;
const FULL = { surface: 27000, icon: 96, detail: 64000, detailIcon: 190, edge: 40 };
const COMPACT = { surface: 13000, icon: 74, detail: 22000, detailIcon: 120, edge: 14 };
const COMPACT_RADIUS = 80;
const REVEAL_RATIO = .3;
const STAGGER = .26;
const LANDING = 850;
const BODY_START = 1.2;
const HOLD = 450;
const RETURN = 950;
const WIDE_PIXELS = 3.5e6;
const BUILD_BUDGET = 5;
const NIGHT = [.008, .02, .042];
const NIGHT_DEPTH = .86;
const FORMED = 100;
const DELAY = 1.3;
const TRAVEL = 2;
const SETTLED = DELAY + TRAVEL + .2;
const DUST = 380;
const ICON_REACH = .66;
const GLOW = .2;
const GLOW_STRIDE = 4;
const TEAR_FROM = .35;
const TEAR_FULL = 1.1;
const REST = 2500;
const WOUNDS = 8;
const WOUND_GAP = 18;
const HEALING = 480;

const POSE = `
const vec3 SUN = vec3(-.52, -.58, .627);
const float ICON_REACH = ${ICON_REACH};
const float CAMERA = 7.6;
uniform vec4 u_planets[${WORLDS.length}];
uniform vec4 u_states[${WORLDS.length}];
uniform vec2 u_canvas;
uniform highp float u_ratio;
uniform highp float u_time;
uniform sampler2D u_lands;
vec2 sway(int owner) {
    float phase = u_time * (.42 + float(owner) * .045) + float(owner) * 1.7;
    return vec2(.24 * sin(phase), .1 * sin(phase * 1.37 + 1.));
}
vec3 facing(vec3 p, vec2 angle) {
    vec2 c = cos(angle), s = sin(angle);
    p = vec3(p.x * c.x + p.z * s.x, p.y, p.z * c.x - p.x * s.x);
    return vec3(p.x, p.y * c.y - p.z * s.y, p.y * s.y + p.z * c.y);
}
vec3 unfaced(vec3 p, vec2 angle) {
    vec2 c = cos(angle), s = sin(angle);
    p = vec3(p.x, p.y * c.y + p.z * s.y, p.z * c.y - p.y * s.y);
    return vec3(p.x * c.x - p.z * s.x, p.y, p.x * s.x + p.z * c.x);
}
vec2 landUV(vec3 normal, int owner) {
    vec3 p = unfaced(normal, sway(owner));
    if (p.z < .1) return vec2(0.);
    float angle = acos(min(1., p.z));
    return p.xy / max(.001, sin(angle)) * angle / ICON_REACH * ${LAND_FIT / 2} + .5;
}
float land(vec2 at, int owner, float layer) {
    if (min(at.x, at.y) < .01 || max(at.x, at.y) > .99) return 0.;
    return textureLod(u_lands, vec2(at.x, (at.y + layer) * .5), 0.)[owner];
}`;

const VERTEX = `#version 300 es
precision highp float;
in vec4 a_point;
in vec4 a_look;
in vec4 a_seed;
in vec4 a_state;
uniform vec2 u_poses[${WORLDS.length}];
uniform vec3 u_cursor;
uniform vec2 u_sweep;
uniform vec2 u_heading;
uniform float u_tear;
uniform float u_step;
uniform float u_glow;
uniform float u_detail;
uniform float u_landed;
out float v_light;
out float v_alpha;
out vec4 v_state;
${POSE}
vec3 pose(vec3 p, vec2 lean) {
    float c = cos(lean.x), s = sin(lean.x);
    p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
    c = cos(lean.y);
    s = sin(lean.y);
    return vec3(p.x * c - p.y * s, p.y * c + p.x * s, p.z);
}
vec3 spun(vec3 p, float angle) {
    float c = cos(angle), s = sin(angle);
    return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
}
void main() {
    gl_Position = vec4(2., 2., 0., 1.);
    gl_PointSize = 1.;
    int kind = int(a_point.w), owner = int(a_look.w);
    vec4 planet = u_planets[owner], state = u_states[owner];
    float light = a_look.x, size = a_look.y, flow = a_look.z;
    float radius = planet.z, shown = planet.w * u_detail;
    vec2 place;
    float grown = 1.;
    bool dust = gl_VertexID < ${DUST};
    float formed = clamp((state.z - a_seed.x * ${DELAY}) / ${TRAVEL}., 0., 1.);
    formed = formed * formed * (3. - 2. * formed);

    if (kind == ${KIND.route}) {
        vec4 next = u_planets[int(flow)];
        vec2 along = next.xy - planet.xy;
        float t = a_point.x;
        place = planet.xy + along * t + vec2(-along.y, along.x) * .12 * sin(t * 3.14159);
        float clear = min(distance(place, planet.xy) / radius, distance(place, next.xy) / next.z);
        float wave = fract(u_time * .16 + float(owner) * .3) * 1.4 - .2;
        light += 1.1 * exp(-pow((t - wave) * 13., 2.));
        shown *= smoothstep(1.3, 1.5, clear) * smoothstep(1.6, 2.6, min(state.z, u_states[int(flow)].z)) * .75;
        shown *= max(0., 1. - u_landed * 3.);
    } else {
        vec3 p = a_point.xyz;
        vec2 lean = u_poses[owner];
        if (kind <= ${KIND.aloft}) {
            p = pose(spun(p, state.x), lean);
            vec3 normal = normalize(p);
            float sun = max(0., dot(normal, SUN));
            if (kind == ${KIND.surface}) {
                shown *= smoothstep(0., .16, p.z);
                light = light * (.34 + 1.05 * sun) + .3 * pow(1. - max(0., p.z), 3.) * (.3 + sun);
            }
            if (p.z > 0.) {
                float cleared = land(landUV(normal, owner), owner, 1.);
                shown *= 1. - smoothstep(.1, .75, cleared);
            }
            if (kind == ${KIND.aloft}) shown *= 1. - smoothstep(1.02, 1.16, p.y);
            light += step(0., flow) * 1.2 * pow(max(0., cos((flow - state.x * .9) * ${TAU})), 14.);
        } else if (kind == ${KIND.ring}) {
            float angle = p.y - state.x * 1.6 / p.x;
            p = pose(vec3(cos(angle) * p.x, p.z, sin(angle) * p.x), lean);
            float toward = dot(p, SUN);
            float shade = toward < 0. ? smoothstep(.92, 1.06, length(p - SUN * toward)) : 1.;
            light *= mix(.12, 1., shade) * (.92 + .22 * p.z);
        } else if (kind == ${KIND.icon}) {
            float angle = length(p.xy) * ICON_REACH;
            float bend = sin(angle) / max(.0001, length(p.xy));
            float glint = pow(max(0., cos((p.x + p.y) * 1.5 - u_time * .9)), 24.);
            light = light * (.72 + .5 * smoothstep(.6, -.8, p.x * .5 + p.y * .7)) + .5 * glint * p.z;
            p = facing(vec3(p.xy * bend, cos(angle)) * (1.005 + .075 * p.z), sway(owner));
        } else {
            float angle = kind == ${KIND.moon} ? -state.x * 1.7 : p.x;
            vec3 center = pose(vec3(cos(angle), 0., sin(angle)) * 1.42, vec2(-.72, .3));
            if (kind == ${KIND.moon}) light = .22 + 1.2 * max(0., dot(p, SUN));
            p = kind == ${KIND.moon} ? center + p * .105 : center;
        }
        if (kind != ${KIND.surface} && kind != ${KIND.icon} && p.z < 0. && dot(p.xy, p.xy) < 1.) shown = 0.;

        float drift = u_time * .1 + a_seed.y * 40.;
        vec2 home = a_seed.zw * u_canvas + vec2(sin(drift), cos(drift * .83)) * 46.;
        if (!dust) {
            float apart = a_seed.z * ${TAU};
            home = planet.xy + vec2(cos(apart), sin(apart)) * sqrt(-2. * log(1. - a_seed.w * .999)) * .24 * max(u_canvas.x, u_canvas.y);
        }
        float swirl = (1. - formed) * 2.4;
        mat2 turn = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl));
        float zoom = CAMERA / (CAMERA - p.z);
        place = planet.xy + turn * mix((home - planet.xy) * turn, p.xy * zoom * radius, formed);
        float arrived = smoothstep(.72, 1., formed);
        float flight = dust ? .4 + .35 * a_seed.x : .62 * smoothstep(.3, .8, formed);
        shown = mix(flight * planet.w, shown, arrived);
        light = mix(.4 + .5 * a_seed.x, light, arrived) + state.y * .16 + .1 * sin(u_time * 2.2 + a_seed.y * ${TAU});
        zoom = mix(1., zoom, formed);
        grown = zoom * pow(radius / state.w, .5);
    }

    vec2 away = place - u_cursor.xy;
    float reach = state.w * .5;
    float push = max(0., 1. - dot(away, away) / (reach * reach)) * u_cursor.z;
    push *= .35 + .65 * a_seed.w;

    vec2 shift = a_state.xy, speed = a_state.zw;
    if (u_step != 0. && kind != ${KIND.route}) {
        float loose = kind == ${KIND.icon} ? .4 : kind == ${KIND.surface} ? .85 : 1.3;
        float tension = (kind == ${KIND.icon} ? .0065 : .0045) * (.85 + .3 * a_seed.y);
        vec2 gap = u_cursor.xy - place - shift;
        gap -= u_sweep * clamp(dot(gap, u_sweep) / max(.001, dot(u_sweep, u_sweep)), 0., 1.);
        float near = smoothstep(0., .7, 1. - dot(gap, gap) / (reach * reach));
        float hold = min(1., near * u_tear * loose * (1. - exp(-u_step / 28.)));
        float turn = a_seed.y * ${TAU};
        vec2 thrown = u_heading * (.45 + .75 * a_seed.x) + vec2(cos(turn), sin(turn)) * .26;
        speed += (thrown * .0095 * state.w - speed) * hold;
        speed = (speed - shift * tension * tension * u_step) * exp(-2. * tension * u_step);
        shift += speed * u_step;
    }
    v_state = vec4(shift, speed);
    place += shift + away / max(1., length(away)) * 17. * push * push;
    float flown = length(shift) / state.w;
    float haze = smoothstep(.1, .9, flown);
    light += push * .5 + min(.45, length(speed) / state.w * 60.) * (1. - haze) - .3 * haze;
    shown *= mix(1., .5, haze) * (1. - smoothstep(.8, 1.4, flown));

    if (shown < .02 || light < .03) return;
    v_light = light;
    v_alpha = shown * min(1., .35 + light);
    float dots = max(1., 1.32 * size * (.75 + .5 * a_seed.y)) * grown;
    if (u_glow > 0.) {
        if (light < .95) return;
        dots *= 7.;
        v_alpha = shown * (light - .9) * u_glow;
    }
    gl_PointSize = dots * u_ratio;
    gl_Position = vec4(place / u_canvas * 2. - 1., 0., 1.);
    gl_Position.y *= -1.;
}`;

const FADE = `
uniform float u_edge;
float inside() {
    vec2 at = gl_FragCoord.xy / u_ratio;
    vec2 room = min(at, u_canvas - at);
    return u_edge > 0. ? smoothstep(0., u_edge, min(room.x, room.y)) : 1.;
}`;

const RAMP = `
vec3 ramp(float light) {
    vec3 tint = mix(vec3(.03, .2, .42), vec3(.05, .52, .8), smoothstep(.0, .42, light));
    tint = mix(tint, vec3(.2, .8, .98), smoothstep(.42, .85, light));
    tint = mix(tint, vec3(.62, .94, 1.), smoothstep(.85, 1.25, light));
    return mix(tint, vec3(.93, .99, 1.), smoothstep(1.25, 1.75, light));
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_canvas;
uniform float u_ratio;
uniform float u_glow;
in float v_light;
in float v_alpha;
out vec4 color;
${FADE}
${RAMP}
void main() {
    float distance = length(gl_PointCoord - .5) * 2.;
    float alpha = v_alpha * inside();
    if (u_glow > 0.) {
        float glow = alpha * exp(-4.5 * distance * distance) * (1. - smoothstep(.7, 1., distance));
        color = vec4(vec3(.12, .62, 1.) * glow, 0.);
        return;
    }
    alpha *= 1. - smoothstep(.62, 1., distance);
    color = vec4(ramp(v_light) * alpha, alpha);
}`;

const BODY_REACH = 1.75;
const BODY_VERTEX = `#version 300 es
precision highp float;
uniform vec4 u_planets[${WORLDS.length}];
uniform vec2 u_canvas;
uniform int u_owner;
out vec2 v_at;
flat out int v_owner;
void main() {
    vec4 planet = u_planets[u_owner];
    v_owner = u_owner;
    v_at = (vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.) * ${BODY_REACH};
    vec2 place = planet.xy + v_at * planet.z;
    gl_Position = vec4(place / u_canvas * 2. - 1., 0., 1.);
    gl_Position.y *= -1.;
}`;

const BODY_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_at;
flat in int v_owner;
out vec4 color;
uniform vec3 u_wounds[${WOUNDS}];
${POSE}
${FADE}
void main() {
    vec4 state = u_states[v_owner];
    float ready = smoothstep(${BODY_START}, 2.6, state.z) * u_planets[v_owner].w * inside();
    float r = length(v_at);
    float soft = 1.5 / u_planets[v_owner].z;
    float lit = .5 + .5 * dot(v_at / max(r, .001), SUN.xy) / .78;
    float halo = exp(-max(0., r - 1.) * 6.5) * (.1 + .32 * lit + .16 * state.y);
    halo *= smoothstep(${BODY_REACH}, 1.2, r);
    vec4 air = vec4(vec3(.06, .5, .95) * halo, halo * .25);
    float disc = 1. - smoothstep(1. - soft, 1. + soft * .3, r);
    if (disc == 0.) {
        color = air * ready;
        return;
    }
    vec3 normal = vec3(v_at, 0.);
    for (int i = 0; i < 3; i++) {
        normal.z = sqrt(max(0., 1. - dot(normal.xy, normal.xy)));
        normal.xy = v_at * (CAMERA - normal.z) / CAMERA;
    }
    float sun = max(0., dot(normal, SUN));
    vec3 ground = mix(vec3(.012, .035, .075), vec3(.035, .24, .4), pow(sun, 1.4));
    float rim = pow(1. - normal.z, 3.2);
    ground += vec3(.1, .62, .95) * rim * (.12 + .85 * lit * lit);
    vec2 at = landUV(normal, v_owner);
    float shore = land(at, v_owner, 1.), icon = land(at, v_owner, 0.);
    ground = mix(ground, ground * .68, smoothstep(.1, .8, shore));
    ground = mix(ground, vec3(.03, .36, .56) * (.7 + .5 * sun), icon * .85);
    float whole = 1.;
    for (int i = 0; i < ${WOUNDS}; i++) {
        if (u_wounds[i].z == 0.) continue;
        vec2 off = (u_planets[v_owner].xy + v_at * u_planets[v_owner].z - u_wounds[i].xy) / (state.w * .42);
        whole *= 1. - u_wounds[i].z * exp(-dot(off, off));
    }
    ground *= mix(.3, 1., whole);
    color = (mix(air, vec4(ground, 1.), disc * mix(.6, .97, whole))) * ready;
}`;

export function createPlanetScene(canvas, globes, { still = false } = {}) {
    if (!window.Path2D || !window.WebGL2RenderingContext) return null;
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
    const points = gl && createProgram(gl, VERTEX, FRAGMENT, ['v_state']);
    const bodies = gl && createProgram(gl, BODY_VERTEX, BODY_FRAGMENT);
    if (!points || !bodies) return null;

    const icons = globes.map(globe => globe.querySelector('svg'));
    const worlds = globes.map((_, i) => ({
        x: 0, y: 0, radius: 1, spin: i * 1.3, hover: 0, age: still ? FORMED : -i * STAGGER,
    }));
    const planets = new Float32Array(worlds.length * 4);
    const states = new Float32Array(worlds.length * 4);
    const order = worlds.map((_, i) => i);
    const size = { width: 0, height: 0, ratio: 1 };
    const cursor = { x: 0, y: 0, sweepX: 0, sweepY: 0, tear: 0, strength: 0 };
    const wounds = new Float32Array(WOUNDS * 3);
    let wound = 0;
    let stirred = 0;
    let step = 0;
    let pointer = null;
    let hovered = -1;
    let landing = null;
    let visible = false;
    let revealed = still;
    let settled = still;
    let frame = 0;
    let previous = 0;
    let time = 0;

    const locate = (program, names) => Object.fromEntries(
        names.map(name => [name, gl.getUniformLocation(program, `u_${name}`)]),
    );
    const shared = ['planets', 'states', 'canvas', 'ratio', 'time', 'edge'];
    const programs = [
        [bodies, locate(bodies, [...shared, 'owner', 'wounds'])],
        [points, locate(points, [...shared, 'cursor', 'sweep', 'heading', 'tear', 'step', 'glow', 'poses', 'detail', 'landed'])],
    ];
    const [[, bodyUniforms], [, uniforms]] = programs;

    const texture = gl.createTexture();
    const lands = drawLands(icons);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lands.width, lands.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, lands.data);
    for (const [name, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, name, value);

    const amount = globes[0].clientWidth / 2 < COMPACT_RADIUS ? COMPACT : FULL;
    const samplers = WORLDS.map(({ create }) => create());
    const masks = [];
    const layer = (owner, surface, cells, route) => {
        masks[owner] ??= createIconMask(icons[owner]);
        const extras = buildIcon(masks[owner], cells);
        extras.push(...route);
        return { owner, surface, extras, data: new Float32Array((surface + extras.length) * STRIDE), done: 0 };
    };
    const jobs = [
        ...WORLDS.map((_, i) => () => layer(i, amount.surface, amount.icon, i + 1 < WORLDS.length ? buildRoute(i + 1) : [])),
        ...WORLDS.map((_, i) => () => layer(i, amount.detail, amount.detailIcon, [])),
    ];
    const clouds = [];
    const glowIndices = gl.createBuffer();
    let glowCapacity = 0;
    const feedback = gl.createTransformFeedback();
    let job = null;

    const attributes = ['a_point', 'a_look', 'a_seed'].map(name => gl.getAttribLocation(points, name));
    const stateLocation = gl.getAttribLocation(points, 'a_state');

    function readAttribute(location, stride, offset) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, 4, gl.FLOAT, false, stride, offset);
    }

    function createCloud(data, movable) {
        const count = data.length / STRIDE;
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const states = movable ? [gl.createBuffer(), gl.createBuffer()] : [null];
        const vertices = states.map(state => {
            const array = gl.createVertexArray();
            gl.bindVertexArray(array);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, glowIndices);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            attributes.forEach((location, i) => readAttribute(location, STRIDE * 4, i * 16));
            if (state) {
                gl.bindBuffer(gl.ARRAY_BUFFER, state);
                gl.bufferData(gl.ARRAY_BUFFER, count * 16, gl.DYNAMIC_COPY);
                readAttribute(stateLocation, 16, 0);
            }
            return array;
        });
        if (count > glowCapacity) {
            glowCapacity = count;
            const indices = new Uint32Array(Math.ceil(count / GLOW_STRIDE));
            for (let i = 0; i < indices.length; i++) indices[i] = i * GLOW_STRIDE;
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        return { vertices, buffer, states, count, current: 0 };
    }

    function build(budget) {
        const limit = performance.now() + budget;
        while (clouds.length < jobs.length) {
            job ??= jobs[clouds.length]();
            const total = job.data.length / STRIDE;
            while (job.done < total) {
                if (job.done % 64 === 0 && performance.now() > limit) return;
                const at = job.done * STRIDE;
                job.data.set(job.done < job.surface ? samplers[job.owner]() : job.extras[job.done - job.surface], at);
                job.data[at + 7] = job.owner;
                for (let i = 8; i < STRIDE; i++) job.data[at + i] = Math.random();
                job.done++;
            }
            clouds.push(createCloud(job.data, !still && clouds.length < WORLDS.length));
            job = null;
        }
        masks.length = 0;
        samplers.length = 0;
    }

    gl.vertexAttrib4f(stateLocation, 0, 0, 0, 0);
    gl.useProgram(points);
    gl.uniform2fv(uniforms.poses, WORLDS.flatMap(({ tilt, roll }) => [tilt, roll]));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    function measure() {
        const { clientWidth, clientHeight } = canvas;
        if (!clientWidth || !clientHeight) return;
        const density = Math.min(PIXEL_RATIO, Math.max(1.5, window.devicePixelRatio || 1));
        const ratio = landing || !settled ? Math.min(density, Math.sqrt(WIDE_PIXELS / (clientWidth * clientHeight))) : density;
        if (size.width !== clientWidth || size.height !== clientHeight || size.ratio !== ratio) {
            Object.assign(size, { width: clientWidth, height: clientHeight, ratio });
            canvas.width = Math.round(clientWidth * ratio);
            canvas.height = Math.round(clientHeight * ratio);
            gl.viewport(0, 0, canvas.width, canvas.height);
        }
        const area = canvas.getBoundingClientRect();
        globes.forEach((globe, i) => {
            const place = globe.getBoundingClientRect();
            worlds[i].x = place.left - area.left + place.width / 2;
            worlds[i].y = place.top - area.top + place.height / 2;
            worlds[i].radius = place.width / 2 * WORLDS[i].size;
        });
    }

    function resize() {
        measure();
        if (still) draw(performance.now());
        else schedule();
    }

    function schedule() {
        if ((visible || landing || !settled) && !still && !frame) frame = requestAnimationFrame(draw);
    }

    function raise() {
        canvas.dataset.landing = 'true';
        if (canvas.showPopover) {
            canvas.popover = 'manual';
            canvas.showPopover();
        }
    }

    function lower() {
        clearTimeout(landing?.timer);
        landing = null;
        if (canvas.showPopover) canvas.popover = null;
        delete canvas.dataset.landing;
    }

    function approach(dt) {
        if (!landing) return 0;
        if (!landing.open) {
            landing.passed = Math.min(LANDING, landing.passed + dt * 1000);
            return smooth(landing.passed / LANDING);
        }
        landing.rest += dt * 1000;
        return 1 - smooth((landing.rest - HOLD) / RETURN);
    }

    function advance(now) {
        const dt = Math.min(50, now - previous) / 1000;
        previous = now;
        time += dt;
        const ease = 1 - Math.exp(-dt * 7);
        const closeness = approach(dt);
        const wasFullscreen = Boolean(landing) || !settled;
        if (landing?.rest >= HOLD + RETURN) lower();
        if (!settled && worlds.every(({ age }) => age > SETTLED)) {
            settled = true;
            delete canvas.dataset.free;
        }
        if (wasFullscreen) measure();
        const target = landing?.index;
        worlds.forEach((world, i) => {
            world.hover += ((hovered === i ? 1 : 0) - world.hover) * ease;
            world.spin += dt * WORLDS[i].spin * (1 + world.hover * 1.4 + (target === i ? closeness * 2 : 0));
            if (revealed && clouds[i]) world.age = Math.min(FORMED, world.age + dt);
            let { x, y } = world, radius = world.radius * (1 + world.hover * .05), alpha = 1;
            if (target === i) {
                const cover = Math.min(size.height * .37, size.width * .47 / WORLDS[i].reach);
                x += (size.width / 2 - x) * closeness;
                y += (size.height / 2 - y) * closeness;
                radius += (cover - radius) * closeness;
            } else {
                radius *= 1 - closeness * .24;
                alpha -= closeness * .82;
            }
            const at = i * 4;
            planets[at] = x;
            planets[at + 1] = y;
            planets[at + 2] = radius;
            planets[at + 3] = alpha;
            states[at] = world.spin;
            states[at + 1] = world.hover;
            states[at + 2] = world.age;
            states[at + 3] = world.radius;
        });
        cursor.strength += ((pointer && !landing ? 1 : 0) - cursor.strength) * ease;
        step = dt * 1000;
        sweep(step);
        return closeness;
    }

    function sweep(elapsed) {
        const decay = Math.exp(-elapsed / HEALING);
        for (let i = 2; i < wounds.length; i += 3) wounds[i] *= decay;
        stirred = Math.max(0, stirred - elapsed);
        cursor.sweepX = cursor.sweepY = cursor.tear = 0;
        if (!pointer || !elapsed) return;
        const pace = 1 - Math.exp(-elapsed / 45);
        cursor.sweepX = (pointer.x - cursor.x) * pace;
        cursor.sweepY = (pointer.y - cursor.y) * pace;
        cursor.x += cursor.sweepX;
        cursor.y += cursor.sweepY;
        if (!pointer.tears || !settled || landing) return;
        const speed = Math.hypot(cursor.sweepX, cursor.sweepY) / elapsed;
        cursor.tear = smooth((speed - TEAR_FROM) / (TEAR_FULL - TEAR_FROM));
        if (!cursor.tear) return;
        stirred = REST;
        const last = wound * 3;
        if (Math.hypot(cursor.x - wounds[last], cursor.y - wounds[last + 1]) > WOUND_GAP) wound = (wound + 1) % WOUNDS;
        const at = wound * 3;
        wounds.set([cursor.x, cursor.y, Math.max(wounds[at + 2], cursor.tear * .8)], at);
    }

    function drawCloud(cloud, share, limit = cloud.count) {
        const next = 1 - cloud.current;
        const flows = stirred > 0 && cloud.states[next] && limit === cloud.count;
        gl.bindVertexArray(cloud.vertices[cloud.current]);
        gl.uniform1f(uniforms.detail, share);
        gl.uniform1f(uniforms.glow, 0);
        if (flows) {
            gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
            gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, cloud.states[next]);
            gl.beginTransformFeedback(gl.POINTS);
        }
        gl.drawArrays(gl.POINTS, 0, limit);
        if (flows) {
            gl.endTransformFeedback();
            gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
            gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
        }
        gl.uniform1f(uniforms.glow, GLOW);
        gl.drawElements(gl.POINTS, Math.ceil(limit / GLOW_STRIDE), gl.UNSIGNED_INT, 0);
        if (flows) cloud.current = next;
    }

    function draw(now) {
        frame = 0;
        if (!size.width) return;
        const closeness = advance(now);
        const night = closeness * NIGHT_DEPTH;
        gl.clearColor(NIGHT[0] * night, NIGHT[1] * night, NIGHT[2] * night, night);
        gl.clear(gl.COLOR_BUFFER_BIT);
        for (const [program, at] of programs) {
            gl.useProgram(program);
            gl.uniform4fv(at.planets, planets);
            gl.uniform4fv(at.states, states);
            gl.uniform2f(at.canvas, size.width, size.height);
            gl.uniform1f(at.ratio, size.ratio);
            gl.uniform1f(at.time, time);
            gl.uniform1f(at.edge, landing || !settled ? 0 : amount.edge);
            if (program === bodies) gl.uniform3fv(at.wounds, wounds);
        }
        const length = Math.hypot(cursor.sweepX, cursor.sweepY) || 1;
        gl.uniform3f(uniforms.cursor, cursor.x, cursor.y, cursor.strength);
        gl.uniform2f(uniforms.sweep, cursor.sweepX, cursor.sweepY);
        gl.uniform2f(uniforms.heading, cursor.sweepX / length, cursor.sweepY / length);
        gl.uniform1f(uniforms.tear, cursor.tear);
        gl.uniform1f(uniforms.step, stirred > 0 ? step : 0);
        gl.uniform1f(uniforms.landed, closeness);
        for (const i of landing?.order ?? order) {
            if (worlds[i].age > BODY_START) {
                gl.useProgram(bodies);
                gl.uniform1i(bodyUniforms.owner, i);
                gl.bindVertexArray(null);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                gl.useProgram(points);
            }
            if (clouds[i]) drawCloud(clouds[i], 1, worlds[i].age > 0 ? undefined : DUST);
            const detail = clouds[WORLDS.length + i];
            if (i === landing?.index && detail) drawCloud(detail, closeness);
        }
        if (!landing && clouds.length < jobs.length) build(BUILD_BUDGET);
        schedule();
    }

    function locatePointer(event) {
        const area = canvas.getBoundingClientRect();
        const next = { x: event.clientX - area.left, y: event.clientY - area.top, tears: event.pointerType !== 'touch' };
        if (!pointer) Object.assign(cursor, { x: next.x, y: next.y });
        pointer = next;
    }

    function releasePointer() {
        pointer = null;
    }

    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    const stage = canvas.parentElement;
    const observer = new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        visible = entry.isIntersecting;
        if (entry.intersectionRatio >= REVEAL_RATIO) revealed = true;
        previous = performance.now();
        schedule();
    }, { threshold: [0, REVEAL_RATIO] });
    const sizeObserver = new ResizeObserver(resize);

    function stop() {
        cancelAnimationFrame(frame);
        lower();
        listeners.abort();
        observer.disconnect();
        sizeObserver.disconnect();
        visible = false;
        delete canvas.dataset.free;
        delete canvas.dataset.ready;
    }

    if (still) {
        jobs.length = WORLDS.length;
        build(Infinity);
    } else {
        observer.observe(stage);
        stage.addEventListener('pointermove', locatePointer, options);
        stage.addEventListener('pointerdown', locatePointer, options);
        stage.addEventListener('pointerleave', releasePointer, options);
        stage.addEventListener('pointercancel', releasePointer, options);
    }
    canvas.addEventListener('webglcontextlost', stop, options);
    canvas.dataset.ready = 'true';
    if (!still) canvas.dataset.free = 'true';
    sizeObserver.observe(stage);
    sizeObserver.observe(canvas);

    return {
        hover(index) {
            hovered = index;
        },
        land(index, open) {
            if (landing) return true;
            if (!visible || !settled) return false;
            const drawOrder = order.filter(i => i !== index);
            drawOrder.push(index);
            landing = { index, order: drawOrder, passed: 0, rest: 0, open: false };
            landing.timer = setTimeout(() => {
                landing.open = true;
                open();
            }, LANDING);
            raise();
            measure();
            cancelAnimationFrame(frame);
            draw(performance.now());
            return true;
        },
        destroy() {
            stop();
            for (const { vertices, buffer, states } of clouds) {
                for (const used of [buffer, ...states]) gl.deleteBuffer(used);
                for (const array of vertices) gl.deleteVertexArray(array);
            }
            gl.deleteTransformFeedback(feedback);
            gl.deleteBuffer(glowIndices);
            gl.deleteTexture(texture);
            for (const [program] of programs) gl.deleteProgram(program);
        },
    };
}
