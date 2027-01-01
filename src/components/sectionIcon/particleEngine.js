import { smooth } from '../../utils/smooth';
import { POINT_STRIDE, decodeModel } from './particleModel';
import {
    CAMERA, FRAGMENT, MOTION_FRAGMENT, MOTION_OUTPUTS, MOTION_VERTEX, SIDE, VERTEX,
} from './particleShaders';
import { prepareGlow } from './particleShape';
import { createGlowLayer, linkGlowProgram, linkProgram, programsReady } from './particleWebGL';

const TAU = Math.PI * 2;
const MIN_COUNT = 9000;
const MAX_COUNT = 26000;
const PIXEL_RATIO = 2;
const GLOW = .035;
const REST_YAW = -.06;
const REST_PITCH = -.14;
const SPIN_PERIOD = 26000;
const SWAY_PERIOD = 7000;
const PULSE_PERIOD = SPIN_PERIOD / 4;
const TIME_PERIOD = TAU * 20;
const MARGIN = 6;
const OPEN_RADIUS = 118;
const OPEN_HEIGHT = 100;
const THROW = 1.65 / 110;
const STIRRING = .003;
const AFTERGLOW = 2200;
const REVEAL_RATIO = .55;
const AVALANCHE = 6.8;
const ALL_BORN = 1.45;
const BIRTH_SHARE = .58;
const CATCH_UP = 400;
const SCATTER = { x: 205, y: 125, z: 120 };
const STREAM_LAYERS = 4;
const STATE_STRIDE = 12;
const FLOAT_BYTES = 4;

const PHYSICS = {
    walled: { speed: 1.64, pull: .0042, gust: 0, shine: .75, warmth: 1, fade: 5, haze: 0, detail: 0 },
    hologram: { speed: .9, pull: .0038, gust: .00002, shine: .2, warmth: 1, fade: 30, haze: 0, detail: 0 },
    scattered: { speed: 1.2, pull: .003, gust: .000022, shine: .2, warmth: .5, fade: 30, haze: 1, detail: 1 },
};
const FIRST = { duration: 2600, stagger: .34, swirl: 0, turns: 0, front: [0, 0], ignition: .5 };
const MORPH = { duration: 3000, stagger: .34, swirl: 1.15, turns: 2, front: [0, 0], ignition: .5, dissolved: .26, swap: .42, settling: .58 };
const FLOW = { duration: 2400, stagger: .42, swirl: 1, turns: 1, front: [.5, .5], ignition: .4, dissolved: .2, swap: .4, settling: .62 };

const clamp = value => Math.min(1, Math.max(0, value));
const avalanche = elapsed => ALL_BORN * Math.expm1(AVALANCHE * clamp(elapsed / BIRTH_SHARE)) / Math.expm1(AVALANCHE);

function measureLayout(stage, { density, minCount = MIN_COUNT, physics }) {
    const span = Math.min(stage.clientWidth, stage.clientHeight);
    if (!span) return null;
    const wanted = Math.max(minCount, Math.round(span * span * density));
    const copies = physics === 'hologram' && wanted > MAX_COUNT ? 2 : 1;
    return { copies, count: Math.min(MAX_COUNT, Math.ceil(wanted / copies)) };
}

function restingState(points) {
    const state = new Float32Array(points.length / POINT_STRIDE * STATE_STRIDE);
    for (let from = 0, to = 0; to < state.length; from += POINT_STRIDE, to += STATE_STRIDE) {
        state[to] = points[from];
        state[to + 1] = points[from + 1];
        state[to + 2] = points[from + 2];
        state[to + 3] = 1;
    }
    return state;
}

function scatteredState(count) {
    const state = new Float32Array(count * STATE_STRIDE);
    for (let to = 0; to < state.length; to += STATE_STRIDE) {
        const phase = Math.random() * TAU;
        const height = Math.random() * 2 - 1;
        const across = Math.sqrt(1 - height * height);
        const radius = Math.sqrt(Math.random());
        state[to] = Math.cos(phase) * across * radius * SCATTER.x;
        state[to + 1] = height * radius * SCATTER.y;
        state[to + 2] = Math.sin(phase) * across * radius * SCATTER.z;
    }
    return state;
}

export async function createParticles(canvas, models, options, signal) {
    const stage = canvas.parentElement;
    const layout = measureLayout(stage, options);
    const gl = layout && canvas.getContext('webgl2', { antialias: false, depth: false });
    if (!gl || signal.aborted) return null;
    const programs = {
        motion: linkProgram(gl, MOTION_VERTEX, MOTION_FRAGMENT, MOTION_OUTPUTS),
        cloud: linkProgram(gl, VERTEX, FRAGMENT),
    };
    if (layout.copies > 1 || options.physics === 'scattered') programs.glow = linkGlowProgram(gl);
    gl.flush();
    let engine;
    try {
        const loading = Promise.all(models);
        loading.catch(() => {});
        if (!await programsReady(gl, Object.values(programs), signal)) return null;
        const shapes = (await loading).map(model => decodeModel(model, layout.count));
        if (!signal.aborted) engine = mountParticles(canvas, gl, layout, shapes, programs, options);
        return engine ?? null;
    } finally {
        if (!engine) Object.values(programs).forEach(program => gl.deleteProgram(program));
    }
}

function mountParticles(canvas, gl, { count, copies }, models, programs, {
    physics, twofold = [], fields = [], formed = false, dormant = false, sway = 0, swayPeriod = SWAY_PERIOD,
}) {
    const stage = canvas.parentElement;
    const walled = physics === 'walled';
    const { speed: maxSpeed, pull, gust, shine, warmth, fade, haze, detail } = PHYSICS[physics];
    const morphStyle = fields.length ? FLOW : MORPH;
    const extent = { x: 0, y: 0, scale: 1 };
    const buffers = [];
    const shapes = [];
    const locate = (program, names) => Object.fromEntries(
        names.map(name => [name, gl.getUniformLocation(program, `u_${name}`)]),
    );
    const motion = locate(programs.motion, [
        'rotation', 'facing', 'twofold', 'elapsed', 'front', 'stagger', 'swirl', 'ignition', 'dust',
        'step', 'time', 'pull', 'gust', 'cursor', 'sweep', 'push', 'size',
    ]);
    const cloud = locate(programs.cloud, [
        'rotation', 'facing', 'twofold', 'extent', 'size', 'heading', 'scale', 'time', 'glow', 'solid', 'dust', 'born',
        'shine', 'warmth', 'pulse', 'aura', 'current', 'copies', 'fade', 'haze', 'detail',
    ]);

    function createBuffer(target, data, usage) {
        const buffer = gl.createBuffer();
        buffers.push(buffer);
        gl.bindBuffer(target, buffer);
        gl.bufferData(target, data, usage);
        return buffer;
    }

    function readAttributes(buffer, stride, attributes) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        for (const [location, size, offset] of attributes) {
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * FLOAT_BYTES, offset * FLOAT_BYTES);
        }
    }

    function addShape(points, twoSided) {
        gl.bindVertexArray(null);
        const glow = prepareGlow(points, fields.length > 0);
        shapes.push({
            ...glow,
            twofold: twoSided === false ? 0 : 1,
            points: createBuffer(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW),
            glow: createBuffer(gl.ELEMENT_ARRAY_BUFFER, glow.indices, gl.STATIC_DRAW),
        });
    }

    function attachShape(vertexArrays, { points, glow }) {
        for (const vertexArray of vertexArrays) {
            gl.bindVertexArray(vertexArray);
            readAttributes(points, POINT_STRIDE, [[4, 4, 0], [5, 4, 4], [6, 2, 8]]);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, glow);
        }
    }

    const initial = formed ? restingState(models[0]) : scatteredState(count);
    models.forEach((points, index) => addShape(points, twofold[index]));
    const states = [0, 1].map(() => createBuffer(gl.ARRAY_BUFFER, initial, gl.DYNAMIC_COPY));
    const departure = createBuffer(gl.ARRAY_BUFFER, initial, gl.DYNAMIC_COPY);
    const readState = state => {
        const vertexArray = gl.createVertexArray();
        gl.bindVertexArray(vertexArray);
        readAttributes(state, STATE_STRIDE, [[0, 4, 0], [1, 4, 4], [2, 4, 8]]);
        return vertexArray;
    };
    const motionArrays = states.map(state => {
        const vertexArray = readState(state);
        readAttributes(departure, STATE_STRIDE, [[3, 3, 0]]);
        return vertexArray;
    });
    const cloudArrays = states.map(readState);
    const feedback = gl.createTransformFeedback();
    const currents = fields.map(({ size, data }) => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return texture;
    });

    let front = 0;
    let shown = 0;
    let selected = 0;
    let style = FIRST;
    let started = formed ? -Infinity : Infinity;
    let spread = formed ? 0 : 1;
    let initialSpread = 0;
    let born = formed ? ALL_BORN : 0;
    let created = performance.now();
    let previous = created;
    let pulseStart = created;
    let warmUntil = 0;
    let spinStart = formed ? created + FIRST.duration : Infinity;
    let rotation = 0;
    let initialRotation = 0;
    let yaw = REST_YAW;
    let pitch = REST_PITCH;
    let facing = REST_YAW;
    let takeoff = REST_YAW;
    let landing = REST_YAW;
    let pointer = null;
    const trail = { x: 0, y: 0 };
    let visible = false;
    let frame = 0;
    let observer, revealThreshold, releaseTimer;

    gl.useProgram(programs.motion);
    gl.uniform1f(motion.pull, pull);
    gl.uniform1f(motion.gust, gust);
    gl.useProgram(programs.cloud);
    gl.uniform1f(cloud.copies, copies);
    gl.uniform1f(cloud.shine, shine);
    gl.uniform1f(cloud.warmth, warmth);
    gl.uniform1f(cloud.fade, fade);
    gl.uniform1f(cloud.haze, haze);
    gl.uniform1f(cloud.detail, detail);
    gl.enable(gl.BLEND);
    let glowLayer = programs.glow && createGlowLayer(gl, programs.glow);
    attachShape(motionArrays, shapes[0]);
    showShape(0);
    resize();

    function showShape(index) {
        shown = index;
        attachShape(cloudArrays, shapes[index]);
        gl.useProgram(programs.cloud);
        gl.uniform2f(cloud.aura, shapes[index].auraSize, shapes[index].auraStride);
        if (currents.length) gl.bindTexture(gl.TEXTURE_2D, currents[index]);
    }

    function resize() {
        const { clientWidth: width, clientHeight: height } = canvas;
        const scale = Math.min(stage.clientWidth, stage.clientHeight) / SIDE;
        if (!scale) return;
        const pixelWidth = Math.round(width * PIXEL_RATIO);
        const pixelHeight = Math.round(height * PIXEL_RATIO);
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
            if (glowLayer && !glowLayer.resize()) {
                glowLayer.destroy();
                glowLayer = null;
            }
        }
        extent.x = width / scale / 2;
        extent.y = height / scale / 2;
        extent.scale = scale;
        const radius = walled ? Math.min(OPEN_RADIUS, extent.x - MARGIN) : CAMERA;
        const halfHeight = walled ? Math.min(OPEN_HEIGHT, extent.y - MARGIN) : CAMERA;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(programs.motion);
        gl.uniform2f(motion.size, radius, halfHeight);
        gl.useProgram(programs.cloud);
        gl.uniform2f(cloud.size, radius, halfHeight);
        gl.uniform2f(cloud.extent, extent.x, extent.y);
        gl.uniform1f(cloud.scale, scale * PIXEL_RATIO);
    }

    function spinAngle(now) {
        const since = Math.max(0, now - spinStart);
        if (sway) return sway * Math.sin(since / swayPeriod * TAU);
        const spin = since / SPIN_PERIOD * TAU;
        return spin - .3 * Math.sin(spin * 2);
    }

    function form(nextStyle) {
        gl.bindBuffer(gl.COPY_READ_BUFFER, states[front]);
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, departure);
        gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, count * STATE_STRIDE * FLOAT_BYTES);
        gl.bindBuffer(gl.COPY_READ_BUFFER, null);
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
        const now = performance.now();
        style = nextStyle;
        started = now;
        initialRotation = (rotation + spinAngle(now)) % TAU;
        if (initialRotation > Math.PI) initialRotation -= TAU;
        initialSpread = spread;
        takeoff = facing;
        landing = yaw;
        spinStart = now + style.duration;
        schedule();
    }

    function select(index) {
        if (listeners.signal.aborted) return;
        if (!observer) activate();
        selected = index;
        form(morphStyle);
        attachShape(motionArrays, shapes[index]);
    }

    function followPointer(ease) {
        const sweep = { x: 0, y: 0, strength: 0, leanX: 0, leanY: 0, pushX: 0, pushY: 0 };
        if (!pointer) return sweep;
        sweep.x = (pointer.x - trail.x) * ease;
        sweep.y = (pointer.y - trail.y) * ease;
        trail.x += sweep.x;
        trail.y += sweep.y;
        const dx = pointer.x - trail.x, dy = pointer.y - trail.y;
        const reach = Math.hypot(26, dx, dy);
        const limit = Math.min(THROW, maxSpeed / Math.max(1, Math.hypot(dx, dy)));
        sweep.leanX = dx / reach;
        sweep.leanY = dy / reach;
        sweep.pushX = dx * limit;
        sweep.pushY = dy * limit;
        const strength = Math.hypot(sweep.leanX, sweep.leanY);
        if (strength > STIRRING) sweep.strength = strength;
        return sweep;
    }

    function advance(now, step) {
        const ease = 1 - Math.exp(-step / 110);
        const sweep = followPointer(ease);
        yaw += (REST_YAW + sweep.leanX * .2 - yaw) * ease;
        pitch += (REST_PITCH + sweep.leanY * .15 - pitch) * ease;

        const elapsed = clamp((now - started) / style.duration);
        rotation = initialRotation + (style.turns * TAU - initialRotation) * smooth(elapsed);
        if (style === FIRST) {
            spread = 1 - smooth((elapsed - .66) / .34);
            born = Math.max(born, avalanche(elapsed));
        } else {
            born = Math.min(ALL_BORN, born + step / CATCH_UP);
            const settled = smooth((elapsed - style.settling) / (1 - style.settling));
            spread = Math.max(initialSpread, smooth(elapsed / style.dissolved)) * (1 - settled);
            if (shown !== selected && elapsed >= style.swap) showShape(selected);
        }
        if (sweep.strength || (elapsed > 0 && elapsed < 1)) warmUntil = now + AFTERGLOW;

        const heading = rotation + yaw + spinAngle(now);
        const tilt = pitch + .115 * Math.sin((now - created) / 1000 * 1.14);
        const target = elapsed < 1 ? landing : heading;
        facing = elapsed < (style.swap ?? 0) ? takeoff : target;
        const pose = [Math.cos(heading), Math.sin(heading), Math.cos(tilt), Math.sin(tilt)];
        const time = now / 1000 % TIME_PERIOD;

        gl.useProgram(programs.motion);
        gl.uniform4fv(motion.rotation, pose);
        gl.uniform2f(motion.facing, Math.cos(target), Math.sin(target));
        gl.uniform1f(motion.twofold, shapes[selected].twofold);
        gl.uniform2f(motion.elapsed, elapsed, clamp((now - step - started) / style.duration));
        gl.uniform2fv(motion.front, style.front);
        gl.uniform1f(motion.stagger, style.stagger);
        gl.uniform1f(motion.swirl, style.swirl);
        gl.uniform1f(motion.ignition, style.ignition);
        gl.uniform1f(motion.dust, style === FIRST ? 1 : 0);
        gl.uniform1f(motion.step, step);
        gl.uniform1f(motion.time, time);
        gl.uniform3f(motion.cursor, trail.x, trail.y, sweep.strength);
        gl.uniform2f(motion.sweep, sweep.x, sweep.y);
        gl.uniform2f(motion.push, sweep.pushX, sweep.pushY);
        moveParticles();

        gl.useProgram(programs.cloud);
        gl.uniform4fv(cloud.rotation, pose);
        gl.uniform2f(cloud.facing, Math.cos(facing), Math.sin(facing));
        gl.uniform1f(cloud.twofold, shapes[shown].twofold);
        gl.uniform1f(cloud.heading, heading % TAU);
        gl.uniform1f(cloud.dust, style === FIRST ? 1 : 0);
        gl.uniform1f(cloud.born, born);
        gl.uniform1f(cloud.time, time);
    }

    function moveParticles() {
        const back = 1 - front;
        gl.bindVertexArray(motionArrays[front]);
        gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, states[back]);
        gl.enable(gl.RASTERIZER_DISCARD);
        gl.beginTransformFeedback(gl.POINTS);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.endTransformFeedback();
        gl.disable(gl.RASTERIZER_DISCARD);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
        gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
        front = back;
    }

    function drawCloud(now) {
        const current = currents.length ? 1 - spread : 0;
        if (spread > 0) pulseStart = now;
        const lit = now - pulseStart;
        const pulse = lit < PULSE_PERIOD / 2 ? lit : (lit - PULSE_PERIOD / 2) % PULSE_PERIOD;
        gl.uniform1f(cloud.solid, 1 - spread);
        gl.uniform1f(cloud.current, current);
        gl.uniform1f(cloud.pulse, pulse / 1000);
        gl.bindVertexArray(cloudArrays[front]);
        gl.blendEquation(gl.MAX);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArraysInstanced(gl.POINTS, 0, count, copies * (current > .02 ? STREAM_LAYERS : 2 + detail));
    }

    function drawGlow(now) {
        const { heatedCount, haloCount } = shapes[shown];
        const heated = now < warmUntil;
        if (!heated && (!haloCount || spread === 1)) return;
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE);
        if (glowLayer) gl.uniform1f(cloud.scale, extent.scale * PIXEL_RATIO * glowLayer.begin());
        gl.uniform1f(cloud.glow, GLOW);
        const offset = heated ? 0 : heatedCount * Uint32Array.BYTES_PER_ELEMENT;
        gl.drawElements(gl.POINTS, heated ? heatedCount : haloCount, gl.UNSIGNED_INT, offset);
        gl.uniform1f(cloud.glow, 0);
        if (glowLayer) {
            gl.uniform1f(cloud.scale, extent.scale * PIXEL_RATIO);
            glowLayer.composite();
        }
    }

    function draw(now) {
        frame = 0;
        if (!visible) return;
        const step = Math.max(1, Math.min(42, now - previous));
        previous = now;
        advance(now, step);
        drawCloud(now);
        drawGlow(now);
        schedule();
    }

    function schedule() {
        if (visible && !frame) frame = requestAnimationFrame(draw);
    }

    function observeVisibility(entries) {
        if (listeners.signal.aborted) return;
        const entry = entries[entries.length - 1];
        visible = entry.isIntersecting;
        if (visible && started === Infinity && entry.intersectionRatio >= revealThreshold) form(FIRST);
        schedule();
    }

    function observeStage() {
        if (observer && started !== Infinity) return;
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

    function move(event, area = canvas.getBoundingClientRect()) {
        clearTimeout(releaseTimer);
        const x = (event.clientX - area.left - area.width / 2) / extent.scale;
        const y = (event.clientY - area.top - area.height / 2) / extent.scale;
        if (!pointer) {
            trail.x = event.pointerType === 'touch' ? x - 24 : x;
            trail.y = y;
        }
        pointer = { x, y };
    }

    function release() {
        pointer = null;
    }

    function reset(event) {
        clearTimeout(releaseTimer);
        if (event.pointerType === 'touch') releaseTimer = setTimeout(release, 180);
        else release();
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

    const listeners = new AbortController();
    const listening = { signal: listeners.signal };

    function activate() {
        created = previous = pulseStart = performance.now();
        observeStage();
        sizeObserver.observe(stage);
        stage.addEventListener('pointermove', move, listening);
        stage.addEventListener('pointerdown', move, listening);
        stage.addEventListener('pointerup', releaseTouch, listening);
        stage.addEventListener('pointercancel', reset, listening);
        if (physics === 'scattered') {
            window.addEventListener('resize', observeStage, listening);
            window.addEventListener('pointermove', follow, listening);
            document.documentElement.addEventListener('pointerleave', reset, listening);
        } else {
            stage.addEventListener('pointerleave', reset, listening);
        }
        canvas.dataset.ready = 'true';
    }

    function stop() {
        clearTimeout(releaseTimer);
        cancelAnimationFrame(frame);
        observer?.disconnect();
        sizeObserver.disconnect();
        listeners.abort();
        visible = false;
        delete canvas.dataset.ready;
    }

    canvas.addEventListener('webglcontextlost', stop, listening);
    if (!dormant) activate();

    return {
        select,
        morphDuration: morphStyle.duration,
        add(model, twoSided) {
            addShape(decodeModel(model, count), twoSided);
        },
        destroy() {
            if (listeners.signal.aborted) return;
            stop();
            glowLayer?.destroy();
            buffers.forEach(buffer => gl.deleteBuffer(buffer));
            currents.forEach(texture => gl.deleteTexture(texture));
            [...motionArrays, ...cloudArrays].forEach(vertexArray => gl.deleteVertexArray(vertexArray));
            gl.deleteTransformFeedback(feedback);
            gl.deleteProgram(programs.motion);
            gl.deleteProgram(programs.cloud);
        },
    };
}
