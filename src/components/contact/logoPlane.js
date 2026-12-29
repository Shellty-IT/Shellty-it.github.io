import { smooth } from './profileParticles';

const PLATES = [
    [-22, 87, -3, 99, 0, 100, 32, 80, 33, 78, 24, 63, -2, 54, -7, 54, -12, 59, -12, 72, -21, 84],
    [82, 47, 66, 38, 64, 38, 30, 62, 29, 64, 37, 76, 38, 76, 81, 48],
    [-34, 27, -49, 43, -59, 45, -68, 55, -69, 56, -34, 79, -26, 84, -16, 71, -15, 56, -7, 47, 0, 35, -1, 34, -24, 34, -29, 32, -32, 28],
    [-57, 16, -59, 17, -83, 33, -83, 46, -81, 48, -73, 53, -71, 53, -59, 41, -52, 41, -50, 39, -42, 31, -42, 29],
    [81, -9, 69, -1, 67, 1, 67, 33, 69, 36, 82, 42, 83, 41, 83, -8],
    [-20, -21, -22, -19, -22, -10, -20, -7, 25, -7, 30, -4, 32, -3, 34, 3, 34, 23, 32, 29, 27, 33, 23, 34, 7, 34, 6, 35, -3, 49, -2, 51, 26, 60, 60, 36, 59, 35, 39, 25, 37, 23, 38, 21, 39, 21, 61, 32, 63, 30, 62, 0, 41, -21, 39, -21, 34, -17, 23, -17, 21, -19, 21, -21, 19, -23, -14, -22],
    [-82, -45, -83, -44, -83, 25, -82, 26, -81, 27, -59, 13, -50, -25, -53, -29, -80, -45],
    [82, -46, 80, -46, 59, -30, 48, -29, 44, -25, 44, -23, 65, -4, 68, -5, 83, -15],
    [-43, -28, -42, -27, -38, -24, -38, -21, -39, -20, -44, -23, -46, -22, -55, 12, -53, 14, -40, 26, -38, 26, -35, 22, -34, 18, -32, 16, -22, 16, -21, 18, -21, 20, -19, 21, 19, 21, 21, 20, 21, 8, 20, 6, -23, 5, -30, 2, -33, -1, -34, -4, -34, -22, -33, -26, -30, -30, -27, -32, -22, -33, 0, -34, 5, -39, 5, -41, -19, -46],
    [-21, -51, -33, -78, -35, -79, -79, -51, -80, -49, -47, -30, -22, -49],
    [33, -80, 17, -61, 16, -58, 16, -48, 7, -34, 8, -33, 25, -33, 31, -30, 33, -26, 34, -23, 35, -23, 46, -32, 49, -33, 56, -34, 78, -49, 79, -51, 75, -54],
    [-1, -100, -28, -83, -30, -81, -16, -50, 8, -44, 12, -50, 12, -61, 29, -83, 25, -86, 2, -100],
];
const HEXAGON = [[0, -100], [-83, -50], [-83, 50], [0, 100], [83, 50], [83, -50]];
const PLANE = [[0, -122], [-104, 74], [-40, 56], [0, 98], [40, 56], [104, 74]];
const FACETS = [
    { corners: [0, 1, 2], shade: '#f4feff', amount: .38 },
    { corners: [0, 2, 3], shade: '#032844', amount: .58 },
    { corners: [0, 3, 4], shade: '#032844', amount: .32 },
    { corners: [0, 4, 5], shade: '#f4feff', amount: .12 },
];
const DEPTH = 11;
const PLATE_DEPTH = 3.5;
const WIDTH = 520;
const HEIGHT = 240;
const CENTER_X = 112;
const CENTER_Y = 135;
const SCALE = .43;
const HEADING = .95;
const REACH = 340;
const FOLD = 450;
const FLIGHT = 750;
const TRAIL_FADE = 500;
const ASSEMBLY = 950;
const FLASH = 450;
const GLINT = 900;
const GLINT_PAUSE = 5000;

const mix = (from, to, share) => from + (to - from) * share;

function foldPoint(x, y) {
    let folded;
    let deepest = -Infinity;
    for (const { corners } of FACETS) {
        const [a, b, c] = corners.map(i => HEXAGON[i]);
        const area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / area;
        const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / area;
        const weights = [u, v, 1 - u - v];
        const depth = Math.min(...weights);
        if (depth <= deepest) continue;
        deepest = depth;
        folded = [0, 1].map(axis => corners.reduce((sum, corner, i) => sum + weights[i] * PLANE[corner][axis], 0));
    }
    return folded;
}

function buildPlate(outline, index) {
    const points = [];
    for (let i = 0; i < outline.length; i += 2) {
        const next = (i + 2) % outline.length;
        const [x, y, toX, toY] = [outline[i], outline[i + 1], outline[next], outline[next + 1]];
        const steps = Math.ceil(Math.hypot(toX - x, toY - y) / 9);
        for (let step = 0; step < steps; step++) {
            const from = [mix(x, toX, step / steps), mix(y, toY, step / steps)];
            points.push({ from, to: foldPoint(...from) });
        }
    }
    const [x, y] = [0, 1].map(axis => points.reduce((sum, { from }) => sum + from[axis], 0) / points.length);
    return { points, x, y, angle: Math.atan2(y, x), delay: (index * 7 % PLATES.length) / PLATES.length * .45 };
}

export function createLogoPlane(canvas, button, still) {
    const context = window.Path2D && canvas.getContext('2d');
    if (!context) return null;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = WIDTH * ratio;
    canvas.height = HEIGHT * ratio;
    const plates = PLATES.map(buildPlate);
    const metal = context.createLinearGradient(-60, -100, 50, 100);
    metal.addColorStop(0, '#d9faff');
    metal.addColorStop(.45, '#5fd0f8');
    metal.addColorStop(1, '#2f86e0');
    const side = context.createLinearGradient(-83, 0, 83, 0);
    side.addColorStop(0, '#2b9fd6');
    side.addColorStop(.5, '#0e5c92');
    side.addColorStop(1, '#073457');

    const hovers = window.matchMedia('(hover: hover)').matches;
    const listeners = new AbortController();
    let phase = 'rest';
    let phaseStart = 0;
    let launched = -Infinity;
    let foldedAtLaunch = 0;
    let result = null;
    let fold = 0;
    let glintStart = -Infinity;
    let previous = 0;
    let frame = 0;
    let glintTimer;

    const isAimed = () => (hovers && button.matches(':hover')) || button.matches(':focus-visible');

    function trace(corners, amount) {
        context.beginPath();
        for (const i of corners) {
            context.lineTo(mix(HEXAGON[i][0], PLANE[i][0], amount), mix(HEXAGON[i][1], PLANE[i][1], amount));
        }
        context.closePath();
    }

    function drawCraft({ x = CENTER_X, y = CENTER_Y, turn = 0, folded = 0, roll = 1, alpha = 1, built = 1, glow = 0 }) {
        const outline = HEXAGON.map((_, i) => i);
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        context.scale(SCALE * roll, SCALE);

        context.globalAlpha = alpha * smooth((built - .45) / .5);
        context.save();
        const depth = mix(DEPTH, 6, folded);
        context.translate(0, depth);
        trace(outline, folded);
        context.shadowColor = 'rgba(0, 5, 14, .85)';
        context.shadowBlur = 13 * ratio;
        context.shadowOffsetX = 3 * ratio;
        context.shadowOffsetY = 6 * ratio;
        context.fillStyle = '#052036';
        context.fill();
        context.shadowColor = 'transparent';
        context.fillStyle = side;
        for (let lift = depth - 2; lift > 0; lift -= 2) {
            context.translate(0, -2);
            trace(outline, folded);
            context.fill();
        }
        context.restore();
        trace(outline, folded);
        context.fillStyle = '#04111e';
        context.fill();
        context.strokeStyle = '#0d4d78';
        context.lineWidth = 3;
        context.stroke();

        const path = new Path2D();
        for (const plate of plates) {
            const arrived = built === 1 ? 1 : smooth((built - plate.delay) / .55);
            if (!arrived) continue;
            const distance = (1 - arrived) * 210;
            const size = mix(.35, 1, arrived);
            plate.points.forEach(({ from, to }, i) => {
                const px = mix(plate.x, mix(from[0], to[0], folded), size) + Math.cos(plate.angle) * distance;
                const py = mix(plate.y, mix(from[1], to[1], folded), size) + Math.sin(plate.angle) * distance;
                if (i) path.lineTo(px, py);
                else path.moveTo(px, py);
            });
            path.closePath();
        }
        context.globalAlpha = alpha;
        context.save();
        context.translate(1, PLATE_DEPTH);
        context.fillStyle = '#0f5583';
        context.fill(path);
        context.restore();
        context.fillStyle = metal;
        context.fill(path);
        if (folded) {
            for (const { corners, shade, amount } of FACETS) {
                context.save();
                trace(corners, folded);
                context.clip();
                context.globalAlpha = alpha * folded * amount;
                context.fillStyle = shade;
                context.fill(path);
                context.restore();
            }
        }
        context.globalAlpha = alpha * mix(.55, 1, glow);
        context.strokeStyle = '#d8f8ff';
        context.lineWidth = 2.2;
        context.stroke(path);
        if (glow) {
            context.globalAlpha = alpha * glow * .6;
            context.fillStyle = '#fff';
            context.fill(path);
        }
        context.restore();
    }

    function drawSocket(now, alpha) {
        context.save();
        context.translate(CENTER_X, CENTER_Y);
        context.scale(SCALE, SCALE);
        trace(HEXAGON.map((_, i) => i), 0);
        context.globalAlpha = alpha;
        context.fillStyle = '#07182a';
        context.fill();
        context.strokeStyle = '#1c87b8';
        context.lineWidth = 3.4;
        context.stroke();
        context.setLineDash([110, 480]);
        context.lineDashOffset = -now * .45;
        context.strokeStyle = '#c6f6ff';
        context.lineWidth = 5;
        context.stroke();
        context.restore();
    }

    const flightPoint = (share, offset = 0) => [
        CENTER_X + share * share * REACH,
        CENTER_Y + offset * (1 - share * .6) - Math.sin(share * 1.5) * 46 * share - share * share * 30,
    ];

    function drawTrail(flown, alpha) {
        const [endX] = flightPoint(flown);
        const light = context.createLinearGradient(CENTER_X, 0, endX, 0);
        light.addColorStop(0, '#25d6ff00');
        light.addColorStop(1, '#c6f6ff');
        context.save();
        context.globalAlpha = alpha;
        context.strokeStyle = light;
        context.lineCap = 'round';
        for (const [offset, width] of [[-9, 1], [0, 2.4], [9, 1]]) {
            context.lineWidth = width;
            context.beginPath();
            for (let i = 0; i <= 24; i++) context.lineTo(...flightPoint(flown * i / 24, offset));
            context.stroke();
        }
        context.restore();
    }

    function drawFlight(now) {
        const age = now - launched;
        const flown = smooth((age - FOLD) / FLIGHT);
        const recoil = smooth((age - 200) / 300) * (1 - smooth((age - FOLD - 50) / 200));
        const trail = .9 * (1 - smooth((age - FOLD - FLIGHT) / TRAIL_FADE));
        if (phase === 'flying') {
            fold = mix(foldedAtLaunch, 1, smooth(age / FOLD));
            const [x, y] = flightPoint(flown);
            drawSocket(now, smooth((age - 400) / 400));
            if (trail) drawTrail(flown, trail);
            drawCraft({
                x: x - 10 * recoil, y: y + 5 * recoil, folded: fold,
                turn: HEADING * fold + recoil * .1 - flown * .12,
                roll: 1 - .35 * Math.sin(flown * Math.PI),
                alpha: 1 - smooth((flown - .86) / .14),
                glow: .25 * recoil,
            });
            if (result !== null && flown === 1) {
                phase = 'landing';
                phaseStart = now;
                fold = 0;
            }
            return;
        }
        const built = Math.min(1, (now - phaseStart) / ASSEMBLY);
        const flash = (now - phaseStart - ASSEMBLY * .8) / FLASH;
        drawSocket(now, 1 - smooth((built - .6) / .4));
        if (trail) drawTrail(1, trail);
        drawCraft({ built, glow: result && flash > 0 ? Math.sin(Math.min(1, flash) * Math.PI) : 0 });
        if (flash >= 1) phase = 'rest';
    }

    function drawRest(now, elapsed) {
        const target = isAimed() ? 1 : 0;
        fold += (target - fold) * (1 - Math.exp(-elapsed / 140));
        if (Math.abs(target - fold) < .002) fold = target;
        const folded = smooth(fold);
        const glint = Math.max(0, Math.sin(Math.min(1, (now - glintStart) / GLINT) * Math.PI));
        drawCraft({
            x: CENTER_X + 4 * folded,
            y: CENTER_Y - 3 * folded + 2 * folded * Math.sin(now / 260),
            turn: HEADING * folded,
            roll: 1 + .06 * folded * Math.sin(now / 420),
            glow: .3 * glint * (1 - folded),
            folded,
        });
        return fold > 0 || target > 0 || now - glintStart < GLINT;
    }

    function draw(now) {
        frame = 0;
        const elapsed = Math.min(50, now - previous);
        previous = now;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, WIDTH, HEIGHT);
        let moving = true;
        if (phase === 'rest') moving = drawRest(now, elapsed);
        else drawFlight(now);
        if (moving) wake();
        else glintTimer = setTimeout(startGlint, GLINT_PAUSE);
    }

    function wake() {
        clearTimeout(glintTimer);
        frame ||= requestAnimationFrame(draw);
    }

    function startGlint() {
        glintStart = performance.now();
        wake();
    }

    if (still) {
        context.scale(ratio, ratio);
        drawCraft({});
        return { launch() {}, land() {}, destroy() {} };
    }

    ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach(type => {
        button.addEventListener(type, wake, { signal: listeners.signal });
    });
    wake();

    return {
        launch() {
            result = null;
            if (phase === 'flying') return;
            phase = 'flying';
            launched = performance.now();
            foldedAtLaunch = smooth(fold);
            wake();
        },
        land(success) {
            if (phase === 'flying') result ??= Boolean(success);
        },
        destroy() {
            listeners.abort();
            clearTimeout(glintTimer);
            cancelAnimationFrame(frame);
        },
    };
}
