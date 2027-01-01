import { CITIES, SHORES } from './earthMap';

const TAU = Math.PI * 2;
const MASK = 256;
export const LAND_FIT = .68;

export const KIND = { surface: 0, aloft: 1, ring: 2, moon: 3, orbit: 4, icon: 5, route: 6 };

const random = Math.random;
const around = () => (random() + random() + random() - 1.5) / 1.5;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function direction() {
    const y = 2 * random() - 1;
    const angle = random() * TAU;
    const reach = Math.sqrt(1 - y * y);
    return [reach * Math.cos(angle), y, reach * Math.sin(angle)];
}

function near(center, spread) {
    const x = center[0] + around() * spread;
    const y = center[1] + around() * spread;
    const z = center[2] + around() * spread;
    const length = Math.sqrt(x * x + y * y + z * z);
    return [x / length, y / length, z / length];
}

const onGlobe = (latitude, longitude) => [
    Math.cos(latitude) * Math.cos(longitude), Math.sin(latitude), Math.cos(latitude) * Math.sin(longitude),
];

const separation = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));

function arch(from, to, t, height) {
    const angle = separation(from, to) || .01;
    const start = Math.sin((1 - t) * angle) / Math.sin(angle);
    const end = Math.sin(t * angle) / Math.sin(angle);
    const lift = 1 + height * Math.sin(Math.PI * t);
    return from.map((value, axis) => (value * start + to[axis] * end) * lift);
}

const point = (kind, [x, y, z], light, { size = 1, flow = -1 } = {}) => [x, y, z, kind, light, size, flow];
const pick = list => list[Math.floor(random() * list.length)];

const waves = Array.from({ length: 5 }, (_, i) => {
    const pace = 2.6 * 1.85 ** i;
    return { place: direction().map(value => value * pace), bend: direction().map(value => value * pace), shift: random() * TAU, share: .62 ** i };
});

function relief(place) {
    let sum = 0;
    for (const { place: way, bend, shift, share } of waves) {
        sum += share * Math.sin(dot(place, way) + shift + 1.4 * Math.sin(dot(place, bend)));
    }
    return sum;
}

function ringed() {
    const pole = 1.12;
    const bands = place => {
        const [x, y, z] = place;
        const longitude = Math.atan2(z, x);
        const stir = .16 * Math.sin(longitude * 5 + y * 11) + .09 * Math.sin(longitude * 13 - y * 27) + .1 * relief(place);
        return .5 + .32 * Math.sin(y * 17 + stir * 2) + .18 * Math.sin(y * 47 + stir * 7);
    };
    const hexagon = () => {
        const angle = random() * TAU;
        const side = Math.cos(Math.PI / 6) / Math.cos(angle % (TAU / 6) - TAU / 12);
        const reach = (Math.PI / 2 - pole) * (random() < .7 ? 1 : .55) * side;
        return point(KIND.surface, near(onGlobe(Math.PI / 2 - reach, angle), .008), 1.15);
    };
    const ring = () => {
        const share = random();
        if (share > .96) return point(KIND.ring, [1.6 + around() * .004, random() * TAU, 0], .95, { size: .8 });
        const outer = share > .66;
        const radius = outer ? 1.45 + random() * .1 : 1.17 + random() * .22;
        const ringlets = .5 + .3 * Math.sin(radius * 118) + .2 * Math.sin(radius * 271 + 1);
        if (random() > ringlets + .2) return ring();
        return point(KIND.ring, [radius, random() * TAU, around() * .006], (outer ? .3 : .4) + ringlets * .55, {
            size: .7 + random() ** 3 * .8,
        });
    };
    return () => {
        const share = random();
        if (share > .62) return ring();
        if (share > .6) return hexagon();
        let place, band;
        do {
            place = direction();
            band = Math.max(0, bands(place));
        } while (random() > band * band + .05);
        return point(KIND.surface, place, .16 + band * .8, { size: .9 });
    };
}

function circuit() {
    const step = .085;
    const tracks = Array.from({ length: 84 }, () => {
        const turn = (random() < .5 ? -1 : 1) * step * (1 + Math.floor(random() * 3));
        const latitude = Math.round((random() * 2 - 1) * 14) * step, longitude = Math.round(random() * 60) / 60 * TAU;
        const lead = .2 + random() * .6, tail = .12 + random() * .45;
        return Array.from({ length: 1 + Math.floor(random() * 4) }, (_, lane) => ({
            latitude: latitude + lane * step * .55, longitude: longitude + lane * .03,
            lead: lead - lane * step * .24 * Math.sign(turn), turn, tail: tail + random() * .1, phase: random(),
        }));
    }).flat();
    const chips = Array.from({ length: 16 }, () => ({
        latitude: random() * 2.2 - 1.1, longitude: random() * TAU, half: .07 + random() * .06, pins: 5 + Math.floor(random() * 3),
    }));
    const onChip = ({ latitude, longitude, half }, down, across) => (
        onGlobe(latitude + down * half, longitude + across * half / Math.cos(latitude))
    );
    const chip = () => {
        const body = pick(chips), share = random();
        const side = random() < .5 ? -1 : 1, along = random() * 2 - 1, upright = random() < .5;
        const at = (offset, run) => (upright ? onChip(body, offset, run) : onChip(body, run, offset));
        if (share < .38) return point(KIND.surface, at(side, along), 1.25, { size: .9 });
        if (share < .72) {
            const pin = (Math.floor(random() * body.pins) + .5) / body.pins * 2 - 1;
            return point(KIND.surface, at(side * (1.06 + random() * .3), pin), .95, { size: .85 });
        }
        if (share < .86) return point(KIND.surface, at(side * .55, along * .55), .95, { size: .85 });
        return point(KIND.surface, at(random() * 2 - 1, along), .34);
    };
    return () => {
        const share = random();
        if (share < .1) return point(KIND.surface, direction(), .16);
        if (share < .24) return chip();
        const track = pick(tracks);
        const slope = Math.abs(track.turn);
        const end = track.lead + slope + track.tail;
        if (share > .87) {
            const angle = random() * TAU, reach = random() < .75 ? .024 : .008;
            const middle = track.latitude + track.turn;
            return point(KIND.surface, onGlobe(
                middle + Math.sin(angle) * reach, track.longitude + end + (reach + Math.cos(angle) * reach) / Math.cos(middle),
            ), 1.3, { size: .85 });
        }
        const at = random() * end;
        const climbed = Math.max(0, Math.min(1, (at - track.lead) / slope));
        return point(KIND.surface, onGlobe(track.latitude + track.turn * climbed + around() * .004, track.longitude + at), .8, {
            size: .85, flow: at / end + track.phase,
        });
    };
}

function banded() {
    const storm = { latitude: .66, longitude: 1.2, height: .15, width: .3 };
    const fromStorm = (latitude, longitude) => {
        const across = Math.atan2(Math.sin(longitude - storm.longitude), Math.cos(longitude - storm.longitude));
        return [across * Math.cos(storm.latitude) / storm.width, (latitude - storm.latitude) / storm.height];
    };
    const bands = (latitude, longitude, across, down) => {
        const bulge = .1 * down * Math.exp(-(across * across + down * down) * .4);
        const wave = .022 * Math.sin(longitude * 7 + latitude * 9) + .012 * Math.sin(longitude * 17 - latitude * 23);
        const level = latitude - bulge + wave;
        const belt = .5 + .5 * Math.sin(level * 11.5 + .8);
        const threads = .5 + .5 * Math.sin(level * 74 + 1.5 * Math.sin(longitude * 5));
        return belt * belt * (3 - 2 * belt) * (.62 + .38 * threads);
    };
    const swirl = () => {
        const reach = Math.sqrt(random());
        const angle = random() * TAU;
        const curl = .5 + .5 * Math.sin(reach * 19 - angle);
        const place = onGlobe(
            storm.latitude + Math.sin(angle) * reach * storm.height,
            storm.longitude + Math.cos(angle) * reach * storm.width / Math.cos(storm.latitude),
        );
        return point(KIND.surface, place, reach > .88 ? 1.15 : .35 + .6 * curl, { size: .9 });
    };
    return () => {
        if (random() < .05) return swirl();
        for (;;) {
            const place = direction();
            const latitude = Math.asin(place[1]), longitude = Math.atan2(place[2], place[0]);
            const [across, down] = fromStorm(latitude, longitude);
            if (Math.hypot(across, down) < 1.2) continue;
            const band = bands(latitude, longitude, across, down);
            if (random() < band + .06) return point(KIND.surface, place, .14 + band * .62, { size: .9 });
        }
    };
}

const DEGREE = Math.PI / 180;
const onEarth = ([longitude, latitude]) => onGlobe(-latitude * DEGREE, -longitude * DEGREE);

function drawEarth() {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 360;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(2, 0, 0, -2, 360, 180);
    const land = new Path2D();
    for (const shore of SHORES) {
        shore.forEach(([longitude, latitude], i) => (i ? land.lineTo(longitude, latitude) : land.moveTo(longitude, latitude)));
        land.closePath();
    }
    ctx.fill(land, 'evenodd');
    const { data } = ctx.getImageData(0, 0, 720, 360);
    return ([x, y, z]) => {
        const column = Math.floor((.5 - Math.atan2(z, x) / TAU) * 720) % 720;
        const row = Math.min(359, Math.floor((.5 + Math.asin(y) / Math.PI) * 360));
        return data[(row * 720 + column) * 4 + 3] > 127;
    };
}

function traceShores() {
    const onSeam = ([longitude, latitude]) => Math.abs(longitude) === 180 || latitude === -90;
    let length = 0;
    const edges = [];
    for (const shore of SHORES) {
        let start = onEarth(shore[0]);
        for (let i = 0; i < shore.length; i++) {
            const from = shore[i], to = shore[(i + 1) % shore.length];
            const end = onEarth(to);
            if (!onSeam(from) || !onSeam(to)) {
                length += separation(start, end);
                edges.push({ from, to, until: length });
            }
            start = end;
        }
    }
    return () => {
        const at = random() * length, t = random();
        let low = 0, high = edges.length - 1;
        while (low < high) {
            const middle = (low + high) >>> 1;
            if (edges[middle].until < at) low = middle + 1;
            else high = middle;
        }
        const { from, to } = edges[low];
        return near(onEarth(from.map((value, axis) => value + (to[axis] - value) * t)), .008);
    };
}

const MOON_SHARE = .07;

function earth() {
    const isLand = drawEarth();
    const shore = traceShores();
    const cities = CITIES.map(onEarth);
    const links = cities.flatMap((from, i) => cities.slice(i + 1).map(to => ({ from, to, angle: separation(from, to), phase: random() })))
        .filter(({ angle }) => angle > .35 && angle < 1.3).sort(() => random() - .5).slice(0, 26);
    const inland = () => {
        let place;
        do place = direction(); while (!isLand(place));
        return point(KIND.surface, place, Math.abs(relief(place)) < .12 ? .8 : .42 + .2 * random(), { size: .9 });
    };
    const grid = () => {
        const parallel = random() < .5;
        const line = (Math.floor(random() * (parallel ? 9 : 18)) + 1) / (parallel ? 10 : 18);
        return point(KIND.surface, parallel
            ? onGlobe((line - .5) * Math.PI, random() * TAU)
            : onGlobe((random() - .5) * Math.PI, line * TAU), .3, { size: .75 });
    };
    return () => {
        const share = random() * (1 - MOON_SHARE);
        if (share < .47) return inland();
        if (share < .67) return point(KIND.surface, shore(), 1.2, { size: .9 });
        if (share < .74) return point(KIND.surface, direction(), .2);
        if (share < .78) return grid();
        if (share < .82) return point(KIND.surface, near(pick(cities), .012 + random() ** 2 * .06), 1.55, { size: .9 });
        const { from, to, angle, phase } = pick(links);
        const t = random();
        return point(KIND.aloft, arch(from, to, t, angle * .19), .5, { size: .85, flow: t + phase });
    };
}

function buildMoon(total) {
    const count = Math.round(total * MOON_SHARE);
    return Array.from({ length: count }, (_, i) => {
        if (i < count * .3) return point(KIND.orbit, [random() * TAU, 0, 0], .3, { size: .7 });
        const place = direction();
        const crater = Math.sin(7 * place[0] + 3) * Math.sin(8 * place[1]) * Math.sin(7 * place[2] + 1) > .3;
        return point(KIND.moon, place, crater ? .45 : 1, { size: .8 });
    });
}

export const WORLDS = [
    { create: ringed, size: .86, tilt: .5, roll: -.3, spin: .2, clearing: 58 },
    { create: circuit, size: 1, tilt: .22, roll: .16, spin: .2, clearing: 58, plate: 'disc' },
    { create: banded, size: .94, tilt: .16, roll: .12, spin: .2, clearing: 58, plate: 'square' },
    { create: earth, moon: buildMoon, size: .97, tilt: -.3, roll: .41, spin: .2, clearing: 58 },
];

function maskContext(height) {
    const canvas = document.createElement('canvas');
    canvas.width = MASK;
    canvas.height = height;
    return canvas.getContext('2d', { willReadFrequently: true });
}

function drawIcon(ctx, svg, fit, { clearing, plate } = {}) {
    const { x, y, width, height } = svg.viewBox.baseVal;
    const scale = MASK / Math.max(width, height) * fit;
    const centerY = clearing ? MASK * 1.5 : MASK / 2;
    ctx.setTransform(scale, 0, 0, scale, MASK / 2 - (x + width / 2) * scale, centerY - (y + height / 2) * scale);
    if (clearing) {
        ctx.filter = 'blur(3px)';
        ctx.lineWidth = clearing;
        ctx.lineJoin = 'round';
    }
    for (const path of svg.querySelectorAll('path')) {
        const outline = new Path2D(path.getAttribute('d'));
        ctx.fill(outline);
        if (clearing) ctx.stroke(outline);
    }
    if (plate) {
        ctx.beginPath();
        if (plate === 'disc') ctx.arc(x + width / 2, y + height / 2, width / 2, 0, TAU);
        else ctx.roundRect(x, y + (height - width) / 2, width, width, width * .28);
        ctx.fill();
    }
}

export async function drawLands(icons, signal) {
    const height = MASK * 2;
    const ctx = maskContext(height);
    const lands = new Uint8Array(MASK * height * 4);
    for (const [channel, svg] of icons.entries()) {
        if (window.scheduler?.yield) await window.scheduler.yield();
        else await new Promise(resolve => setTimeout(resolve, 0));
        if (signal.aborted) return null;
        ctx.clearRect(0, 0, MASK, height);
        ctx.save();
        drawIcon(ctx, svg, LAND_FIT);
        drawIcon(ctx, svg, LAND_FIT, WORLDS[channel]);
        ctx.restore();
        const { data } = ctx.getImageData(0, 0, MASK, height);
        for (let i = 0; i < data.length; i += 4) lands[i + channel] = data[i + 3];
    }
    return { data: lands, width: MASK, height };
}

export function createIconMask(svg) {
    const ctx = maskContext(MASK);
    drawIcon(ctx, svg, 1);
    const { data } = ctx.getImageData(0, 0, MASK, MASK);
    return (u, v) => {
        const x = Math.floor((u + 1) / 2 * MASK), y = Math.floor((v + 1) / 2 * MASK);
        return x >= 0 && y >= 0 && x < MASK && y < MASK && data[(y * MASK + x) * 4 + 3] > 127;
    };
}

export function buildIcon(inside, cells) {
    const step = 2 / cells;
    const points = [];
    for (let row = 0; row < cells; row++) {
        const stagger = row % 2 ? .75 : .25;
        const v = (row + .5) * step - 1;
        for (let column = 0; column < cells; column++) {
            const u = (column + stagger) * step - 1;
            if (!inside(u, v)) continue;
            const dx = !inside(u + step, v) ? step : !inside(u - step, v) ? -step : 0;
            const dy = !inside(u, v + step) ? step : !inside(u, v - step) ? -step : 0;
            const edge = dx !== 0 || dy !== 0;
            let x, y;
            if (edge) {
                const offset = inside(u + dx * .5, v + dy * .5) ? .25 : -.25;
                x = u + dx * offset;
                y = v + dy * offset;
            } else {
                x = u + (random() - .5) * step * .36;
                y = v + (random() - .5) * step * .36;
            }
            if (!inside(x, y)) {
                x = u;
                y = v;
            }
            if (edge) points.push(point(KIND.icon, [x, y, .12 + random() * .66], .55));
            points.push(point(KIND.icon, [x, y, 1], edge ? 1.55 : .74 + random() * .2, { size: 1.1 }));
        }
    }
    return points;
}

export const buildRoute = to => Array.from({ length: 90 }, (_, i) => (
    point(KIND.route, [(i + .5) / 90, 0, 0], .55, { size: .9, flow: to })
));
