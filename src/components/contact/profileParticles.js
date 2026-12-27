const COUNT = 2400;
const SIDE = 144;
const TAU = Math.PI * 2;
const palette = ['#007ce5', '#00baff', '#19dcff', '#68edff', '#d2fcff'];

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
        const contour = i % 5 === 0;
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

function sprite(color) {
    const dot = document.createElement('canvas');
    dot.width = dot.height = 24;
    const ctx = dot.getContext('2d');
    const light = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
    light.addColorStop(0, color);
    light.addColorStop(.28, color);
    light.addColorStop(.4, color + '42');
    light.addColorStop(1, color + '00');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 24, 24);
    return dot;
}

function seed() {
    const phase = Math.random() * TAU;
    const radius = 85 + Math.random() * 114;
    return {
        x: Math.cos(phase) * radius, y: Math.sin(phase) * radius * .5, z: 0,
        phase, radius, delay: Math.random() * .23,
        size: 2.8 + Math.random() * 2.8,
        dx: 0, dy: 0, brightness: 0,
    };
}

export function createProfileParticles(canvas, icons) {
    if (!window.Path2D || !window.CanvasRenderingContext2D) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const shapes = Array.from(icons, sampleVolume);
    if (!shapes.length || shapes.some(shape => !shape.length)) return null;
    const dots = palette.map(sprite);
    const points = Array.from({ length: COUNT }, seed);
    let frame = 0;
    let visible = false;
    let started = 0;
    let previous = 0;
    let pointer = null;
    let yaw = -.19;
    let pitch = -.09;
    let releaseTimer;

    function schedule() {
        if (visible && !frame) frame = requestAnimationFrame(draw);
    }

    function select(index) {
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
        const ease = 1 - Math.exp(-dt / 90);
        const turn = pointer ? pointer.x * .0024 : -.19;
        const tilt = pointer ? pointer.y * .002 : -.09;
        yaw += (turn - yaw) * ease;
        pitch += (tilt - pitch) * ease;
        const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
        const cosX = Math.cos(pitch), sinX = Math.sin(pitch);
        let moving = elapsed < 1 || Math.abs(turn - yaw) + Math.abs(tilt - pitch) > .001;

        ctx.setTransform(2, 0, 0, 2, 400, 210);
        ctx.clearRect(-200, -105, 400, 240);
        for (let i = 0; i < COUNT; i++) {
            const p = points[i];
            const t = Math.min(1, Math.max(0, (elapsed - p.delay) / .77));
            const travel = t * t * (3 - 2 * t);
            const swirl = t === 1 ? 0 : Math.sin(t * Math.PI);
            const angle = p.phase + travel * 3.8;
            const oldX = p.x + p.dx, oldY = p.y + p.dy;
            p.x = p.fromX + (p.target.x - p.fromX) * travel + swirl * Math.cos(angle) * p.radius * .61;
            p.y = p.fromY + (p.target.y - p.fromY) * travel + swirl * Math.sin(angle) * p.radius * .32;
            p.z = p.fromZ + (p.target.z - p.fromZ) * travel + swirl * Math.sin(angle) * 55;

            const depth = p.z * cosY - p.x * sinY;
            const zoom = 460 / (460 - depth * cosX - p.y * sinX);
            const x = (p.x * cosY + p.z * sinY) * zoom;
            const y = (p.y * cosX - depth * sinX) * zoom;
            let pushX = 0, pushY = 0;
            if (pointer) {
                const rx = x - pointer.x, ry = y - pointer.y;
                const distance = Math.sqrt(rx * rx + ry * ry) + 1;
                if (distance < 84) {
                    const force = (1 - distance / 84) ** 2 * p.radius * .83;
                    const spin = p.phase + now * .002;
                    pushX = ((rx - ry * .55) / distance + Math.cos(spin) * .84) * force;
                    pushY = ((ry + rx * .55) / distance + Math.sin(spin) * .84) * force;
                }
            }
            p.dx += (pushX - p.dx) * ease;
            p.dy += (pushY - p.dy) * ease;
            const speed = (Math.abs(p.x + p.dx - oldX) + Math.abs(p.y + p.dy - oldY)) / dt;
            p.brightness = Math.max(Math.min(1, speed * 3), p.brightness * (1 - ease));
            if (p.brightness > .012) moving = true;

            const size = p.size * zoom * (1 + p.brightness * .45);
            const color = Math.min(4, p.target.color + Math.round(2 * p.brightness));
            const px = x + p.dx, py = y + p.dy;
            const edge = Math.min(200 - Math.abs(px), 120 - Math.abs(py - 15));
            const alpha = Math.min(1, Math.max(.32, .68 + p.z * .018 + p.brightness * .2));
            ctx.globalAlpha = alpha * Math.min(1, Math.max(0, edge / 18));
            ctx.drawImage(dots[color], px - size / 2, py - size / 2, size, size);
            if (i % 7 === 0) {
                ctx.globalAlpha = .14;
                ctx.drawImage(dots[2], x * 1.5, 107 - y * .13, size, size * .5);
            }
        }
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
        pointer = {
            x: (event.clientX - box.left) * 400 / box.width - 200,
            y: (event.clientY - box.top) * 240 / box.height - 105,
        };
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
