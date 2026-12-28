const TAU = Math.PI * 2;
const between = (low, high) => low + Math.random() * (high - low);
const jitter = amount => (Math.random() - .5) * 2 * amount;
const choose = list => list[Math.floor(Math.random() * list.length)];

function sphere([x, y, z], radius, light) {
    const height = jitter(1);
    const angle = Math.random() * TAU;
    const across = Math.sqrt(1 - height * height);
    const reach = radius * Math.cbrt(Math.random());
    return [x + Math.cos(angle) * across * reach, y + height * reach, z + Math.sin(angle) * across * reach, light];
}

function link(a, b, thickness, light) {
    const t = Math.random();
    return [0, 1, 2].map(axis => a[axis] + (b[axis] - a[axis]) * t + jitter(thickness)).concat(light);
}

function orbit(angle, radius, tilt, turn) {
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * Math.sin(tilt);
    return [
        x * Math.cos(turn) - y * Math.sin(turn),
        x * Math.sin(turn) + y * Math.cos(turn),
        Math.sin(angle) * radius * Math.cos(tilt),
    ];
}

function networkRing(count, radius) {
    return Array.from({ length: count }, (_, i) => {
        const depth = .6 * (1 - 2 * (i + .5) / count);
        const across = Math.sqrt(1 - depth * depth);
        const angle = i * 2.39996 + jitter(.35);
        const reach = radius * between(.9, 1);
        return [Math.cos(angle) * across * reach, Math.sin(angle) * across * reach, depth * reach * .6];
    });
}

const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));

function connect(nodes, neighbours, others = nodes) {
    return nodes.flatMap(node => others
        .filter(other => other !== node)
        .map(other => [distance(node, other), other])
        .sort((a, b) => a[0] - b[0])
        .slice(0, neighbours)
        .map(([, other]) => [node, other]));
}

const byLength = lines => lines
    .flatMap(line => Array(Math.ceil(distance(line.from, line.to) * line.weight)).fill(line));

const alongLine = lines => {
    const { from, to, thickness, light } = choose(lines);
    return link(from, to, thickness, light);
};

const HEXAGON = Array.from({ length: 6 }, (_, k) => [Math.sin(k * TAU / 6), Math.cos(k * TAU / 6)]);
const SLOW = { duration: 8500, turns: 1, faceForward: true, leaveEnd: .16, returnStart: .72 };

function hexagonEdge(reach) {
    const k = Math.floor(Math.random() * 6), t = Math.random();
    return [0, 1].map(axis => (HEXAGON[k][axis] * (1 - t) + HEXAGON[(k + 1) % 6][axis] * t) * reach);
}

export function helix(shelltyMark) {
    const lines = [], nodes = [];
    const strand = (side, level, offset = 0) => {
        const angle = level * 4.7 + side * Math.PI;
        const weave = offset + level * 9;
        const reach = 31 + (offset === 0 ? 0 : Math.cos(weave) * 4.5);
        return [Math.cos(angle) * reach, level * 66 + (offset === 0 ? 0 : Math.sin(weave) * 4.5), Math.sin(angle) * reach];
    };
    for (const side of [0, 1]) {
        for (let step = 0; step < 72; step++) {
            for (const offset of [0, 1.3, 2.6, 3.9, 5.2]) {
                lines.push({
                    from: strand(side, step / 36 - 1, offset), to: strand(side, (step + 1) / 36 - 1, offset),
                    thickness: offset ? .3 : .9, light: offset ? .5 : 1, weight: offset ? 1 : 3,
                });
            }
        }
    }
    for (let rung = 0; rung < 17; rung++) {
        const level = rung / 8.5 - .94;
        if (Math.abs(level) < .36) continue;
        const from = strand(0, level), to = strand(1, level);
        nodes.push([from, 2.3], [to, 2.3], [[0, from[1], 0], 1.8]);
        for (const shift of [-.7, .7]) {
            const raise = ([x, y, z]) => [x, y + shift, z];
            lines.push({ from: raise(from), to: raise(to), thickness: .22, light: .65, weight: 2 });
        }
        for (const place of [-.66, -.4, .4, .66]) {
            const centre = [from[0] * place, from[1] + 3.9, from[2] * place];
            const at = (across, y) => [centre[0] + from[0] / 31 * across, centre[1] + y, centre[2] + from[2] / 31 * across];
            const width = Math.random() < .5 ? 1.1 : 0;
            for (const across of width ? [-width, width] : [0]) {
                lines.push({ from: at(across, -1.7), to: at(across, 1.7), thickness: .12, light: .25, weight: 3 });
            }
            if (width) {
                for (const y of [-1.7, 1.7]) {
                    lines.push({ from: at(-width, y), to: at(width, y), thickness: .12, light: .25, weight: 3 });
                }
            }
        }
    }
    const pool = byLength(lines);
    return i => {
        if (i % 5 === 0) return shelltyMark(43, 4);
        if (i % 6) return alongLine(pool);
        const [centre, size] = choose(nodes);
        return sphere(centre, size, 1.35);
    };
}

helix.motion = SLOW;

export function network(shelltyMark) {
    const markHeight = 66;
    const markDepth = 3.5;
    const corners = HEXAGON.map(([x, y]) => [x * markHeight * .48, y * markHeight * .49, 0]);
    const nodes = networkRing(72, 64);
    const outer = networkRing(64, 88);
    const coreLinks = connect(corners, 3, nodes);
    const links = connect(nodes, 4);
    const outerLinks = [...connect(outer, 5), ...connect(outer, 3, nodes)];
    return i => {
        const part = i % 24;
        if (part < 2) return sphere(choose(nodes), 1.8, .9);
        if (part < 4) return sphere(choose(outer), 2.1, 1.2);
        if (part < 10) return link(...choose(outerLinks), .2, .35);
        if (part < 13) return link(...choose(links), .2, .15);
        if (part < 15) {
            const [corner, node] = choose(coreLinks);
            if (i % 5 === 0) return sphere([corner[0], corner[1], jitter(markDepth)], 1.45, 1.5);
            return link(corner, node, .28, .85);
        }
        return shelltyMark(markHeight, markDepth);
    };
}

network.motion = SLOW;

export function atom(shelltyMark) {
    const orbitalPoint = (ring, angle) => orbit(angle, 78, .78, ring * TAU / 6);
    const electrons = [0, 1, 2].flatMap(ring => [0, 1].map(k => orbitalPoint(ring, ring * 1.3 + k * Math.PI)));
    return i => {
        const part = i % 10;
        if (part < 3) return shelltyMark(63, 3.5);
        if (part < 6) return sphere(choose(electrons), 4.2, 1.05);
        const point = orbitalPoint(i % 3, Math.random() * TAU);
        return [point[0] + jitter(.7), point[1] + jitter(.7), point[2] + jitter(.7), .5];
    };
}

atom.motion = SLOW;

export function rankBadge(shelltyMark) {
    const lines = [], nodes = [];
    const add = (from, to, light, weight, thickness = .3) => lines.push({ from: [...from, 6], to: [...to, 6], light, weight, thickness });
    const chevrons = [[9, 31], [23, 26], [37, 20]];
    for (const [y, half] of chevrons) {
        const outline = [[0, y], [half, y + half * .4], [half, y + half * .4 + 8], [0, y + 8]];
        for (const mirror of [-1, 1]) {
            outline.slice(0, 3).forEach((point, k) => add(
                [point[0] * mirror, point[1]], [outline[k + 1][0] * mirror, outline[k + 1][1]], 1.15, 3,
            ));
        }
    }
    for (const mirror of [-1, 1]) {
        for (const [y, bend, end] of [[-25, -17, 34], [-13, -7, 39], [-1, 1, 36], [11, 6, 41], [23, 30, 37]]) {
            add([mirror * 50, y], [mirror * 46, y], .5, 2.5);
            add([mirror * 46, y], [mirror * (end + 2), bend], .5, 2.5);
            add([mirror * (end + 2), bend], [mirror * end, bend], .5, 2.5);
            nodes.push([mirror * end, bend, 6]);
        }
    }
    const pool = byLength(lines);
    const chevron = () => {
        const [y, half] = choose(chevrons);
        const x = jitter(half);
        return [x, y + Math.abs(x) * .4 + between(1, 7), 6, .45];
    };
    const face = part => {
        if (part < 7) return chevron();
        if (part < 11) return alongLine(pool);
        if (part < 12) return sphere(choose(nodes), 1.6, 1.2);
        if (part < 16) return [...hexagonEdge(64 + jitter(.7)), 6, 1.15];
        return [...hexagonEdge(part < 18 ? 58 : Math.random() * 57), 6, part < 18 ? .6 : .02];
    };
    return i => {
        if (i % 9 === 0) return [...hexagonEdge(64), jitter(6), .6];
        if (i % 20 < 7) return shelltyMark(57, 9, 0, -22);
        const part = 5 + Math.floor(Math.random() * 14);
        const side = i % 2 ? 1 : -1;
        const [x, y, z, light] = face(part);
        return [x * side, y, z * side, light, 0, side];
    };
}
rankBadge.motion = SLOW;

function relief(strokes) {
    const lines = strokes.flatMap(({ path, light, thickness }) => path.slice(1).map((end, i) => ({
        from: [...path[i], 6], to: [...end, 6], light, thickness, weight: 2,
    })));
    const pool = byLength(lines);
    return () => {
        const [x, y, z, light] = alongLine(pool);
        const side = Math.random() < .5 ? -1 : 1;
        return [x * side, y, z * side, light, 0, side];
    };
}

export function diagnosticPanel(shelltyMark) {
    const frame = relief([
        { path: [[-68, -39], [-60, -47], [60, -47], [68, -39], [68, 39], [60, 47], [-60, 47], [-68, 39], [-68, -39]], light: .85, thickness: 1.1 },
        { path: [[-68, -30], [68, -30]], light: .52, thickness: .7 },
        { path: [[6, 8], [16, 8], [24, -4], [32, 25], [41, -11], [48, 8], [59, 8]], light: 1.35, thickness: 1.4 },
        ...[-54, -46, -38].map(x => ({ path: [[x, -39], [x + 1, -39]], light: 1.1, thickness: 1.45 })),
    ]);
    return i => i % 5 < 2 ? shelltyMark(60, 8, -31, 8) : frame();
}
diagnosticPanel.motion = SLOW;

export function projectMonitor(shelltyMark) {
    const bezel = [
        [-72, -58], [72, -58], [76, -56], [78, -52], [78, 35], [76, 39], [72, 41],
        [-72, 41], [-76, 39], [-78, 35], [-78, -52], [-76, -56], [-72, -58],
    ];
    const front = relief([
        { path: bezel, light: 1.1, thickness: .85 },
        { path: [[-74, 27], [-74, -53], [74, -53], [74, 27], [-74, 27]], light: .55, thickness: .52 },
        { path: [[-78, 30], [78, 30]], light: .42, thickness: .52 },
        { path: [[-4, 35], [4, 35]], light: 1.4, thickness: 1 },
        { path: [[-29, 61], [-26, 58], [26, 58], [29, 61], [29, 63], [-29, 63], [-29, 61]], light: .94, thickness: .8 },
        ...[-1, 1].flatMap(side => [
            { path: [[side * 11, 41], [side * 14, 58]], light: .9, thickness: .9 },
            { path: [[side * 44, -26], [side * 58, -13], [side * 44, 0]], light: 1.22, thickness: 1.5 },
        ]),
    ]);
    const edges = byLength(bezel.slice(1).map((end, i) => ({
        from: [...bezel[i], 0], to: [...end, 0], light: .26, thickness: .25, weight: 1,
    })));
    return i => {
        if (i % 10 < 5) return shelltyMark(72, 6, 0, -13);
        if (i % 10 < 9) return front();
        const [x, y, , light] = alongLine(edges);
        return [x, y, jitter(6), light];
    };
}
projectMonitor.motion = SLOW;

export function conversation(shelltyMark) {
    const outline = [
        [-83, -51], [-80, -58], [-74, -61], [-16, -61], [-9, -58], [-6, -51],
        [-6, -15], [-9, -8], [-16, -5], [-51, -5], [-68, 9], [-66, -5],
        [-74, -5], [-80, -8], [-83, -15], [-83, -51],
    ];
    const bubbles = relief([1, -1].map(side => ({
        path: outline.map(([x, y]) => [x * side, y * side]), light: .86, thickness: 1.15,
    })));
    return i => {
        if (i % 10 < 3) return shelltyMark(46, 8, -45, -33);
        if (i % 10 < 7) return bubbles();
        const side = Math.random() < .5 ? 1 : -1;
        if (i % 10 < 9) {
            const [x, y, z, light] = sphere([choose([28, 45, 62]), 33, 6], 4.1, 1.15);
            return [x * side, y, z * side, light, 0, side];
        }
        const t = Math.random();
        const x = -26 + t * 52;
        const y = -5 + t * 10 + Math.sin(t * TAU) * 11;
        return [(x + jitter(.9)) * side, y + jitter(.9), 6 * side, .27, 0, side, t];
    };
}
conversation.motion = { ...SLOW, pulse: true };

