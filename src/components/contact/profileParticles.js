const COUNT = 6200;
const SIDE = 164;
const WIDTH = 300;
const HEIGHT = 240;
const REST_YAW = -.16;
const REST_PITCH = -.08;
const TAU = Math.PI * 2;
const palette = [
    [0, 124, 229],
    [0, 186, 255],
    [25, 220, 255],
    [104, 237, 255],
    [210, 252, 255],
];

function sampleVolume(svg) {
    const mask = document.createElement('canvas');
    mask.width = mask.height = SIDE;
    const ctx = mask.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    const { width, height } = svg.viewBox.baseVal;
    const scale = SIDE / Math.max(width, height);
    ctx.translate((SIDE - width * scale) / 2, (SIDE - height * scale) / 2);
    ctx.scale(scale, scale);
    for (const path of svg.querySelectorAll('path')) ctx.fill(new Path2D(path.getAttribute('d')));

    const data = ctx.getImageData(0, 0, SIDE, SIDE).data;
    const pixels = [];
    const edges = [];
    const inside = i => data[i * 4 + 3] > 128;
    for (let i = 0; i < SIDE * SIDE; i++) {
        if (!inside(i)) continue;
        pixels.push(i);
        if (i % SIDE === 0 || i % SIDE === SIDE - 1 ||
            !inside(i - 1) || !inside(i + 1) || !inside(i - SIDE) || !inside(i + SIDE)) {
            edges.push(i);
        }
    }
    if (!pixels.length) return [];
    return Array.from({ length: COUNT }, (_, i) => {
        const contour = i % 9 === 0;
        const pixel = contour
            ? edges[Math.floor(Math.random() * edges.length)]
            : pixels[Math.floor((i + Math.random()) * pixels.length / COUNT)];
        const x = pixel % SIDE - SIDE / 2 + Math.random();
        const y = Math.floor(pixel / SIDE) - SIDE / 2 + Math.random();
        const z = contour ? Math.random() * 24 - 12 : 12 - Math.random() ** 2 * 24;
        const light = (z - y * .44 - x * .2 + Math.random() * 19) / 16;
        return { x, y, z, color: Math.max(0, Math.min(4, Math.floor(1.7 + light))) };
    });
}

function drawDot(frame, x, y, size, color, alpha) {
    const { data, width, height } = frame;
    const scale = width / WIDTH;
    const cx = x * scale + width / 2;
    const cy = y * scale + height / 2;
    const radius = size * scale / 2;
    const left = Math.max(0, Math.ceil(cx - radius));
    const right = Math.min(width - 1, cx + radius);
    const top = Math.max(0, Math.ceil(cy - radius));
    const bottom = Math.min(height - 1, cy + radius);
    const [red, green, blue] = palette[color];

    for (let row = top; row <= bottom; row++) {
        const dy = (row - cy) / radius;
        for (let col = left; col <= right; col++) {
            const dx = (col - cx) / radius;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance >= 1) continue;
            const glow = distance < .4
                ? Math.min(1, (.44 - distance) * 6.25)
                : (1 - distance) * .42;
            const offset = (row * width + col) * 4;
            const opacity = 255 * alpha * glow;
            if (opacity <= data[offset + 3]) continue;
            data[offset] = red;
            data[offset + 1] = green;
            data[offset + 2] = blue;
            data[offset + 3] = opacity;
        }
    }
}

function seed() {
    const phase = Math.random() * TAU;
    const x = (Math.random() - .5) * WIDTH;
    const spread = 3 + Math.random() ** 3 * 62;
    const wave = Math.sin(x / 42 + Math.floor(phase) * .32);
    const y = wave * 30 - x * .24 + Math.cos(phase) * spread;
    return {
        x, y, z: 0, opacity: .64 * (1 - Math.abs(x) / (WIDTH / 2)),
        phase, delay: Math.random() * .23, drift: Math.random() ** 3,
        size: 1.35 + Math.random() ** 2 * 2.3,
        dx: 0, dy: 0, brightness: 0,
    };
}

export function createProfileParticles(canvas, icons) {
    if (!window.Path2D || !window.CanvasRenderingContext2D) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const shapes = Array.from(icons, sampleVolume);
    if (!shapes.length || shapes.some(shape => !shape.length)) return null;
    const pixels = ctx.createImageData(canvas.width, canvas.height);
    const points = Array.from({ length: COUNT }, seed);
    let frame = 0;
    let visible = false;
    let started = 0;
    let previous = 0;
    let pointer = null;
    let trailX = 0, trailY = 0;
    let forming = false;
    let yaw = REST_YAW;
    let pitch = REST_PITCH;
    let releaseTimer;

    function schedule() {
        if (visible && !frame) frame = requestAnimationFrame(draw);
    }

    function select(index) {
        if (index === null) return;
        forming = !points[0].target;
        points.forEach((p, i) => {
            p.fromX = p.x;
            p.fromY = p.y;
            p.fromZ = p.z;
            p.target = shapes[index][i];
        });
        started = performance.now();
        schedule();
    }

    function draw(now) {
        frame = 0;
        if (!visible) return;
        const dt = Math.max(1, Math.min(42, now - previous));
        previous = now;
        const elapsed = (now - started) / 1050;
        const ease = 1 - Math.exp(-dt / 110);
        let dragX = 0, dragY = 0;
        if (pointer) {
            trailX += (pointer.x - trailX) * ease;
            trailY += (pointer.y - trailY) * ease;
            const dx = pointer.x - trailX, dy = pointer.y - trailY;
            const scale = 17 / Math.hypot(26, dx, dy);
            dragX = dx * scale;
            dragY = dy * scale;
        }
        const motion = Math.hypot(dragX, dragY) / 17;
        const turn = REST_YAW + dragX * .012;
        const tilt = REST_PITCH + dragY * .009;
        yaw += (turn - yaw) * ease;
        pitch += (tilt - pitch) * ease;
        const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
        const cosX = Math.cos(pitch), sinX = Math.sin(pitch);
        let moving = motion > .003 || Math.abs(turn - yaw) + Math.abs(tilt - pitch) > .001;

        pixels.data.fill(0);
        for (const p of points) {
            if (!p.target) {
                drawDot(pixels, p.x, p.y, p.size, 2, p.opacity);
                continue;
            }
            const t = Math.min(1, Math.max(0, (elapsed - p.delay) / .77));
            const travel = t * t * (3 - 2 * t);
            const swirl = t === 1 ? 0 : Math.sin(t * Math.PI);
            const angle = p.phase + travel * 2.5;
            const oldX = p.x + p.dx, oldY = p.y + p.dy;
            p.x = p.fromX + (p.target.x - p.fromX) * travel + swirl * Math.cos(angle) * 32;
            p.y = p.fromY + (p.target.y - p.fromY) * travel + swirl * Math.sin(angle) * 26;
            p.z = p.fromZ + (p.target.z - p.fromZ) * travel + swirl * Math.sin(angle) * 34;

            const depth = p.z * cosY - p.x * sinY;
            const zoom = 460 / (460 - depth * cosX - p.y * sinX);
            const x = (p.x * cosY + p.z * sinY) * zoom;
            const y = (p.y * cosX - depth * sinX) * zoom;
            let pullX = 0, pullY = 0;
            if (motion > .003) {
                const rx = trailX - x, ry = trailY - y;
                const falloff = Math.max(0, 1 - (rx * rx + ry * ry) / (82 * 82));
                const weight = falloff * falloff * (.85 + p.target.z * .02);
                const spin = p.phase + now * .004;
                const scatter = motion * p.drift * 17;
                const follow = 1 - .7 * p.drift;
                pullX = (dragX * follow + Math.cos(spin) * scatter - ry * .25 * motion) * weight;
                pullY = (dragY * follow + Math.sin(spin) * scatter + rx * .25 * motion) * weight;
            }
            const response = ease * (1.35 - p.drift * .62);
            p.dx += (pullX - p.dx) * response;
            p.dy += (pullY - p.dy) * response;
            const speed = (Math.abs(p.x + p.dx - oldX) + Math.abs(p.y + p.dy - oldY)) / dt;
            p.brightness = Math.max(Math.min(1, speed * 5), p.brightness * (1 - ease));
            if (t < 1 || p.brightness > .012) moving = true;

            const size = p.size * zoom * (1 + p.brightness * .28);
            const color = Math.min(4, p.target.color + Math.round(3 * p.brightness));
            const px = x + p.dx, py = y + p.dy;
            const edge = Math.min(WIDTH / 2 - Math.abs(px), HEIGHT / 2 - Math.abs(py));
            const alpha = Math.min(1, Math.max(.32, .68 + p.z * .018 + p.brightness * .2));
            const opacity = forming ? p.opacity + (alpha - p.opacity) * travel : alpha;
            drawDot(pixels, px, py, size, color, opacity * Math.min(1, Math.max(0, edge / 18)));
        }
        ctx.putImageData(pixels, 0, 0);
        if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
        if (moving) schedule();
    }

    const observer = new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        if (!canvas.dataset.ready) started = performance.now();
        schedule();
    });
    observer.observe(canvas);

    function move(event) {
        clearTimeout(releaseTimer);
        const box = canvas.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width - .5) * WIDTH;
        const y = ((event.clientY - box.top) / box.height - .5) * HEIGHT;
        if (!pointer) {
            trailX = event.pointerType === 'touch' ? x - 24 : x;
            trailY = y;
        }
        pointer = { x, y };
        schedule();
    }

    function reset(event) {
        clearTimeout(releaseTimer);
        const release = () => {
            pointer = null;
            schedule();
        };
        if (event.pointerType === 'touch') releaseTimer = setTimeout(release, 180);
        else release();
    }

    function releaseTouch(event) {
        if (event.pointerType === 'touch') reset(event);
    }

    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', move);
    canvas.addEventListener('pointerup', releaseTouch);
    canvas.addEventListener('pointerleave', reset);
    canvas.addEventListener('pointercancel', reset);
    return {
        select,
        destroy() {
            clearTimeout(releaseTimer);
            cancelAnimationFrame(frame);
            observer.disconnect();
            canvas.removeEventListener('pointermove', move);
            canvas.removeEventListener('pointerdown', move);
            canvas.removeEventListener('pointerup', releaseTouch);
            canvas.removeEventListener('pointerleave', reset);
            canvas.removeEventListener('pointercancel', reset);
            delete canvas.dataset.ready;
        },
    };
}
