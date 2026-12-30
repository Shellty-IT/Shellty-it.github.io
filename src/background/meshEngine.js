function makeCanvas(w, h) {
    const c = typeof document === 'undefined'
        ? new OffscreenCanvas(w, h)
        : document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}

function sprite(size, stops) {
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const r = size / 2;
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    for (const [pos, color] of stops) g.addColorStop(pos, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return c;
}

const NODE = sprite(64, [
    [0, 'rgba(214,243,255,1)'],
    [0.14, 'rgba(12,192,255,.42)'],
    [0.42, 'rgba(0,98,176,.10)'],
    [1, 'rgba(0,40,90,0)'],
]);
const PULSE = sprite(40, [
    [0, 'rgba(232,250,255,1)'],
    [0.22, 'rgba(12,192,255,.55)'],
    [1, 'rgba(0,60,130,0)'],
]);
const TAIL = (() => {
    const c = makeCanvas(256, 6);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(12,192,255,0)');
    g.addColorStop(0.75, 'rgba(120,215,255,.45)');
    g.addColorStop(1, 'rgba(232,250,255,.95)');
    ctx.fillStyle = g;
    [0.12, 0.45, 1, 1, 0.45, 0.12].forEach((a, y) => {
        ctx.globalAlpha = a;
        ctx.fillRect(0, y, 256, 1);
    });
    return c;
})();

const nextFrame = typeof requestAnimationFrame === 'function'
    ? (cb) => requestAnimationFrame(cb)
    : (cb) => setTimeout(() => cb(performance.now()), 1000 / 60);
const cancelFrame = typeof cancelAnimationFrame === 'function'
    ? (id) => cancelAnimationFrame(id)
    : (id) => clearTimeout(id);

const GRID_STEP = 104, GRID_INSET = 120, GRID_PERIOD = 80;
const FLARE_TIME = 0.4, FLARE_SIZE = 0.35, FLARE_GLOW = 1.2;
const FUSE_SIZE = 0.4, FUSE_GLOW = 0.55, FUSE_EASE = 4;
const POP_TIME = 0.6, POP_SIZE = 0.5, POP_GLOW = 1;

const TIER_A = [0.032, 0.068, 0.12];
const NB = [1, 0, -1, 1, 0, 1, 1, 1];
const R_MAX = 5.6, R_MIN = 1.25;

/* Zasięg wpływu kursora (px²) - porównujemy kwadraty odległości, bez sqrt. */
const NEAR_D2 = 22000;

/* Fuzja/rozpad to proces wolnozmienny - liczony co N klatek z sumarycznym dt,
   dzięki czemu prawdopodobieństwa pozostają poprawne w czasie. */
const FUSE_EVERY = 4;

class MeshEngine {
    constructor(canvas, reduced, onHoverChange, onGridChange) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: true });
        this.reduced = reduced;
        this.onHoverChange = onHoverChange;
        this.onGridChange = onGridChange;
        this.gridOn = false;
        this.gridT = 0;
        this.gridFill = this.ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        this.gridFill.addColorStop(0, 'rgba(12,192,255,.05)');
        this.gridFill.addColorStop(0.55, 'rgba(12,192,255,.0225)');
        this.gridFill.addColorStop(0.82, 'rgba(12,192,255,0)');
        this.small = false;
        this.dpr = 1;
        this.W = 0; this.H = 0;
        this.nodes = [];
        this.pulses = [];
        this.comets = [];
        this.cometIn = 3 + Math.random() * 5;
        this.faller = null;
        this.respawns = [];
        this.tiers = [[], [], []];
        this.tierLengths = [0, 0, 0];
        this.mouse = { x: -9000, y: -9000, on: false };
        this.hover = null;
        this.drag = null;
        this.dragPX = 0; this.dragPY = 0;
        this.raf = 0;
        this.last = 0;
        this.visible = true;
        this.hidden = false;
        this.cells = [];
        this.fusionCells = [];
        this.candidates = [];
        this.gridCount = 0;
        this._spawn = [];
        this._fuseTick = 0;
        this._fuseDt = 0;
        this._cost = 0;          // EMA kosztu klatki (ms)
        this._checkTick = 0;
        this._degraded = 0;
        this._dprCap = Infinity;
        this._countScale = 1;
        this.P = {};
        this._profile();
    }

    _profile() {
        const s = this.small;
        this.P = {
            /* Brak sztucznego limitu FPS - pętla biegnie w rytmie ekranu.
               Praca na klatkę jest liniowa względem liczby węzłów, więc
               płynność kursora zyskuje więcej niż kosztuje CPU.
               _dprCap / _countScale niosą decyzje samoregulacji, dlatego
               przeżywają odbudowę profilu przy zmianie rozmiaru okna. */
            dpr: Math.min(this.dpr, s ? 1 : 1.25, this._dprCap),
            count: Math.max(16, ((s ? 26 : 55) * this._countScale) | 0),
            linkDist: s ? 130 : 165,
            maxPulse: s ? 2 : 3,
            speed: 5.5,
            grab: s ? 44 : 34,
            pull: s ? 8 : 26,
        };
        this._linkTiers();
    }

    /* Progi przynależności do warstw wyrażone w kwadratach odległości:
       t = 1 - d/L, więc t < .34 ⟺ d² > (.66L)², t < .68 ⟺ d² > (.32L)².
       Pozwala to wyeliminować sqrt z najgorętszej pętli. */
    _linkTiers() {
        const L = this.P.linkDist;
        this.L2 = L * L;
        this.T0 = (0.66 * L) * (0.66 * L);
        this.T1 = (0.32 * L) * (0.32 * L);
    }

    _mkNode(x, y, r, a) {
        const ang = a === undefined ? Math.random() * 6.283 : a;
        return {
            x, y, cell: -1,
            vx: Math.cos(ang) * this.P.speed,
            vy: Math.sin(ang) * this.P.speed * 0.6,
            r, ph: Math.random() * 6.283, sp: 0.35 + Math.random() * 0.5,
            near: 0, cd: 0.6 + Math.random() * 0.8, born: 0, dead: 0,
            fused: 0, fz: 0, pop: 0,
        };
    }

    _build() {
        this.nodes = [];
        const m = 40;
        for (let i = 0; i < this.P.count; i++) {
            this.nodes.push(this._mkNode(
                m + Math.random() * (this.W - m * 2),
                m + Math.random() * (this.H - m * 2),
                1.5 + Math.random() * 2.2,
            ));
        }
        this.pulses = [];
        this.faller = null;
        this.gW = Math.max(1, Math.ceil((this.W + 240) / this.P.linkDist));
        this.gH = Math.max(1, Math.ceil((this.H + 240) / this.P.linkDist));
        this.cells = Array.from({ length: this.gW * this.gH }, () => []);
        this.fusionCells.length = 0;
        this.gridCount = 0;
        this.candidates.length = 0;
    }

    resize(w, h, small, dpr) {
        this.small = small;
        this.dpr = dpr;
        this.W = Math.round(w); this.H = Math.round(h);
        this._profile();
        this.canvas.width = Math.round(this.W * this.P.dpr);
        this.canvas.height = Math.round(this.H * this.P.dpr);
        this.ctx.setTransform(this.P.dpr, 0, 0, this.P.dpr, 0, 0);
        this._syncGrid();
        this._build();
    }

    _syncGrid() {
        const on = this.dpr === 1;
        if (on === this.gridOn) return;
        this.gridOn = on;
        this.onGridChange(on);
    }

    _drawGrid() {
        const { ctx, W, H } = this;
        const start = this.gridT / GRID_PERIOD * GRID_STEP - GRID_INSET;
        const cx = W * 0.5, cy = H * 0.42, rx = W * 0.62, ry = H * 0.58;
        ctx.save();
        ctx.transform(rx, 0, 0, ry, cx, cy);
        ctx.fillStyle = this.gridFill;
        ctx.beginPath();
        for (let x = start; x < W; x += GRID_STEP) ctx.rect((x - cx) / rx, -cy / ry, 1 / rx, H / ry);
        ctx.fill();
        ctx.beginPath();
        for (let y = start; y < H; y += GRID_STEP) ctx.rect(-cx / rx, (y - cy) / ry, W / rx, 1 / ry);
        ctx.fill();
        ctx.restore();
    }

    _grid() {
        const { nodes, cells, gW, gH, candidates, fusionCells } = this;
        const size = this.P.linkDist;
        let changed = nodes.length !== this.gridCount;
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            const x = Math.max(0, Math.min(gW - 1, Math.floor((node.x + 120) / size)));
            const y = Math.max(0, Math.min(gH - 1, Math.floor((node.y + 120) / size)));
            const cell = y * gW + x;
            if (cell !== node.cell) {
                node.cell = cell;
                changed = true;
            }
        }
        if (!changed) return;

        this.gridCount = nodes.length;
        for (const cell of cells) cell.length = 0;
        for (const node of nodes) cells[node.cell].push(node);
        candidates.length = 0;
        fusionCells.length = 0;
        for (let ci = 0; ci < cells.length; ci++) {
            const current = cells[ci];
            if (!current.length) continue;
            if (current.length > 1) fusionCells.push(current);
            const cx = ci % gW, cy = (ci / gW) | 0;
            for (let i = 0; i < current.length; i++) {
                const node = current[i];
                for (let j = i + 1; j < current.length; j++) {
                    candidates.push(node, current[j]);
                }
                for (let k = 0; k < 4; k++) {
                    const nx = cx + NB[k * 2], ny = cy + NB[k * 2 + 1];
                    if (nx < 0 || nx >= gW || ny >= gH) continue;
                    const neighbor = cells[ny * gW + nx];
                    for (let j = 0; j < neighbor.length; j++) candidates.push(node, neighbor[j]);
                }
            }
        }
    }

    _links() {
        const { candidates, tiers, tierLengths, L2, T0, T1 } = this;
        tierLengths.fill(0);
        for (let i = 0; i < candidates.length; i += 2) {
            const a = candidates[i], b = candidates[i + 1];
            const dx = a.x - b.x, dy = a.y - b.y;
            const distance = dx * dx + dy * dy;
            if (distance > L2) continue;
            const tier = distance > T0 ? 0 : distance > T1 ? 1 : 2;
            tiers[tier][tierLengths[tier]++] = a;
            tiers[tier][tierLengths[tier]++] = b;
        }
        for (let i = 0; i < tiers.length; i++) tiers[i].length = tierLengths[i];
    }

    _fuse(dt) {
        for (const A of this.fusionCells) {
            for (let i = 0; i < A.length; i++) {
                const a = A[i]; if (a.dead || a.cd > 0 || a === this.drag) continue;
                for (let j = i + 1; j < A.length; j++) {
                    const b = A[j]; if (b.dead || b.cd > 0 || b === this.drag) continue;
                    const dx = a.x - b.x, dy = a.y - b.y, t = (a.r + b.r) * 1.9;
                    if (dx * dx + dy * dy > t * t) continue;
                    const ma = a.r * a.r, mb = b.r * b.r, m = ma + mb;
                    if (m > R_MAX * R_MAX) continue;
                    a.x = (a.x * ma + b.x * mb) / m; a.y = (a.y * ma + b.y * mb) / m;
                    a.vx = (a.vx * ma + b.vx * mb) / m; a.vy = (a.vy * ma + b.vy * mb) / m;
                    a.r = Math.sqrt(m); a.cd = 1.4 + Math.random() * 1.6;
                    a.fused = 1; a.pop = 1;
                    b.dead = 1;
                    break;
                }
            }
        }

        const spawn = this._spawn;
        spawn.length = 0;
        const nodes = this.nodes;
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (n.dead || n === this.drag || n.cd > 0 || n.r < 2.9) continue;
            const p = (n.r - 2.9) / (R_MAX - 2.9);
            if (Math.random() > p * p * 0.5 * dt) continue;
            const m = n.r * n.r, k = 0.38 + Math.random() * 0.24;
            const r1 = Math.sqrt(m * k), r2 = Math.sqrt(m * (1 - k));
            if (r1 < R_MIN || r2 < R_MIN) continue;
            const a = Math.random() * 6.283, sp = 11 + Math.random() * 9, off = n.r * 1.6;
            const c = Math.cos(a), si = Math.sin(a);
            n.r = r1; n.x += c * off; n.y += si * off;
            n.vx += c * sp; n.vy += si * sp; n.cd = 2 + Math.random() * 2; n.born = 0.5;
            n.fused = 0; n.pop = 0;
            const q = this._mkNode(n.x - c * off * 2, n.y - si * off * 2, r2);
            q.vx = n.vx - c * sp * 2; q.vy = n.vy - si * sp * 2;
            q.cd = n.cd; q.born = 0.5;
            spawn.push(q);
        }

        /* Kompaktowanie w miejscu - tańsze niż splice() dla każdego trupa. */
        let w = 0;
        for (let i = 0; i < nodes.length; i++) if (!nodes[i].dead) nodes[w++] = nodes[i];
        nodes.length = w;
        for (let i = 0; i < spawn.length; i++) nodes.push(spawn[i]);

        /* Impulsy trzymają referencje do węzłów - porzucamy te, których
           koniec właśnie zniknął, żeby nie lecieć do zamrożonej pozycji. */
        for (let i = this.pulses.length - 1; i >= 0; i--) {
            const p = this.pulses[i];
            if (p.a.dead || p.b.dead) this.pulses.splice(i, 1);
        }
    }

    _step(dt) {
        const P = this.P, nodes = this.nodes;
        const mOn = this.mouse.on, mx = this.mouse.x, my = this.mouse.y;
        let best = null, bestD = P.grab * P.grab;
        const ease = Math.min(1, dt * FUSE_EASE);
        const popDecay = dt / POP_TIME;
        const growth = dt * 1.6;

        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            n.fz += (n.fused - n.fz) * ease;
            if (n.pop > 0) n.pop = Math.max(0, n.pop - popDecay);
            if (n === this.drag) {
                n.x = mx; n.y = my; n.near = 1;
                continue;
            }
            n.x += n.vx * dt; n.y += n.vy * dt;
            if (n.cd > 0) n.cd -= dt;
            if (n.born < 1) n.born = Math.min(1, n.born + growth);
            if (mOn) {
                const dx = n.x - mx, dy = n.y - my, d2 = dx * dx + dy * dy;
                if (d2 < NEAR_D2) {
                    n.near = 1 - d2 / NEAR_D2;
                    if (P.pull) {
                        const d = Math.sqrt(d2) || 1, f = n.near * n.near * P.pull * dt;
                        n.x -= (dx / d) * f; n.y -= (dy / d) * f;
                    }
                    if (!this.drag && d2 < bestD) { bestD = d2; best = n; }
                } else n.near = 0;
            } else n.near = 0;
            if (n.x < -60) n.x = this.W + 60; else if (n.x > this.W + 60) n.x = -60;
            if (n.y < -60) n.y = this.H + 60; else if (n.y > this.H + 60) n.y = -60;
        }
        if ((best === null) !== (this.hover === null)) this.onHoverChange(best !== null);
        this.hover = best;

        this._shootingStars(dt);
        this._grid();
        this._links();

        this._fuseDt += dt;
        if (++this._fuseTick >= FUSE_EVERY) {
            this._fuseTick = 0;
            this._fuse(this._fuseDt);
            this._fuseDt = 0;
        }

        const t2 = this.tiers[2];
        if (this.pulses.length < P.maxPulse && t2.length && Math.random() < 0.022) {
            const k = (Math.random() * (t2.length / 2) | 0) * 2;
            this.pulses.push({ a: t2[k], b: t2[k + 1], t: 0, s: 0.28 + Math.random() * 0.3 });
        }
        for (let i = this.pulses.length - 1; i >= 0; i--) {
            const p = this.pulses[i]; p.t += p.s * dt;
            if (p.t >= 1) this.pulses.splice(i, 1);
        }

    }

    _shootingStars(dt) {
        this.cometIn -= dt;
        if (this.cometIn <= 0 && !this.faller) {
            this.faller = this._pickFaller();
            this.cometIn = this.faller ? 6 + Math.random() * 8 : 1;
            if (this.faller) this.faller.flare = 0;
        }

        const f = this.faller;
        if (f && (f.dead || f === this.drag || f === this.hover)) {
            f.flare = 0;
            this.faller = null;
        } else if (f && (f.flare += dt) >= FLARE_TIME) {
            this.faller = null;
            this._dropNode(f);
            this.comets.push(this._mkComet(f));
            this.respawns.push(1.5 + Math.random() * 2.5);
        }

        for (let i = this.respawns.length - 1; i >= 0; i--) {
            if ((this.respawns[i] -= dt) > 0) continue;
            this.respawns.splice(i, 1);
            this.nodes.push(this._mkNode(
                40 + Math.random() * (this.W - 80),
                40 + Math.random() * (this.H - 80),
                1.5 + Math.random() * 2.2,
            ));
        }

        for (let i = this.comets.length - 1; i >= 0; i--) {
            const c = this.comets[i];
            c.t += dt;
            const step = (c.v0 + c.acc * c.t) * dt;
            c.x += Math.cos(c.ang) * step;
            c.y += Math.sin(c.ang) * step;
            if (c.t >= c.life) this.comets.splice(i, 1);
        }
    }

    _pickFaller() {
        const pool = this.nodes.filter((n) => n !== this.drag && n !== this.hover && !n.dead && n.born >= 1
            && n.x > 0 && n.x < this.W && n.y > 0 && n.y < this.H * 0.7);
        return pool.length ? pool[(Math.random() * pool.length) | 0] : null;
    }

    _dropNode(n) {
        const i = this.nodes.indexOf(n);
        if (i >= 0) this.nodes.splice(i, 1);
        this.pulses = this.pulses.filter((p) => p.a !== n && p.b !== n);
    }

    _mkComet(n) {
        return {
            x: n.x,
            y: n.y,
            ang: (0.62 + Math.random() * 0.14) * Math.PI,
            v0: 120,
            acc: 700 + Math.random() * 400,
            t: 0,
            life: 1.3 + Math.random() * 0.5,
            glow: n.r * 7 * (1 + FLARE_SIZE),
        };
    }

    _draw(time) {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.W, this.H);
        if (this.gridOn) this._drawGrid();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgb(12,176,240)';
        for (let t = 0; t < 3; t++) {
            const arr = this.tiers[t]; if (!arr.length) continue;
            ctx.globalAlpha = TIER_A[t];
            ctx.beginPath();
            for (let i = 0; i < arr.length; i += 2) {
                ctx.moveTo(arr[i].x, arr[i].y);
                ctx.lineTo(arr[i + 1].x, arr[i + 1].y);
            }
            ctx.stroke();
        }
        for (const p of this.pulses) {
            const e = Math.min(p.t * 5, 1) * Math.min((1 - p.t) * 5, 1);
            ctx.globalAlpha = e * 0.34;
            const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
            ctx.drawImage(PULSE, x - 9, y - 9, 18, 18);
        }

        for (const c of this.comets) {
            const e = Math.min((c.life - c.t) / 0.45, 1);
            const len = Math.min(240, 20 + (c.v0 + c.acc * c.t) * 0.18);
            ctx.globalAlpha = e * 0.7;
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(c.ang);
            ctx.drawImage(TAIL, -len, -3, len, 6);
            ctx.restore();
            const g = 1 - c.t / 0.35;
            if (g > 0) {
                ctx.globalAlpha = g * 0.7;
                ctx.drawImage(NODE, c.x - c.glow, c.y - c.glow, c.glow * 2, c.glow * 2);
            }
            ctx.globalAlpha = e * 0.8;
            ctx.drawImage(PULSE, c.x - 7, c.y - 7, 14, 14);
        }

        const act = this.drag || this.hover;
        if (act) {
            const L = this.P.linkDist * 1.25, L2 = L * L;
            ctx.globalAlpha = this.drag ? 0.30 : 0.20;
            ctx.beginPath();
            for (const n of this.nodes) {
                if (n === act) continue;
                const dx = n.x - act.x, dy = n.y - act.y;
                if (dx * dx + dy * dy > L2) continue;
                ctx.moveTo(act.x, act.y); ctx.lineTo(n.x, n.y);
            }
            ctx.stroke();
        }

        const nodes = this.nodes;
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const fl = n.flare ? n.flare / FLARE_TIME : 0;
            const s = n.r * 7 * (1 + n.near * 0.18) * (n === act ? 1.22 : 1) * (0.55 + 0.45 * n.born) * (1 + FLARE_SIZE * fl)
                * (1 + FUSE_SIZE * n.fz + POP_SIZE * n.pop);
            if (n.x + s < -1 || n.y + s < -1 || n.x - s > this.W + 1 || n.y - s > this.H + 1) continue;
            const tw = 0.62 + 0.38 * Math.sin(n.ph + time * n.sp);
            const boost = n === act ? (this.drag ? 2.6 : 1.9) : 1;
            const a = (0.25 + 0.2 * tw) * (1 + n.near * 1.5) * boost * (0.3 + 0.7 * n.born) * (1 + FLARE_GLOW * fl)
                * (1 + FUSE_GLOW * n.fz + POP_GLOW * n.pop);
            ctx.globalAlpha = a > 1 ? 1 : a;
            ctx.drawImage(NODE, n.x - s, n.y - s, s * 2, s * 2);
        }
        ctx.globalAlpha = 1;
    }

    /* Samoregulacja: mierzymy realny koszt klatki (nie interwał, który zawiera
       bezczynność przeglądarki). Przy trwale drogich klatkach redukujemy scenę.
       Degradacja jest jednokierunkowa - unika oscylacji tam i z powrotem. */
    _monitor(cost) {
        this._cost += (cost - this._cost) * 0.05;
        if (++this._checkTick < 90) return;
        this._checkTick = 0;
        if (this._cost < 6 || this._degraded >= 2) return;
        this._degraded++;
        if (this._degraded === 1 && this.P.dpr > 1) {
            this._dprCap = 1;
            this.P.dpr = 1;
            this.canvas.width = Math.round(this.W * this.P.dpr);
            this.canvas.height = Math.round(this.H * this.P.dpr);
            this.ctx.setTransform(this.P.dpr, 0, 0, this.P.dpr, 0, 0);
        } else {
            this._countScale *= 0.7;
            this.P.count = Math.max(16, (this.P.count * 0.7) | 0);
            if (this.nodes.length > this.P.count) this.nodes.length = this.P.count;
        }
        this._cost = 0;
    }

    _loop = (now) => {
        this.raf = nextFrame(this._loop);
        let dt = (now - this.last) / 1000;
        this.last = now;
        if (dt > 0.06) dt = 0.06;      // po powrocie z tła nie „teleportujemy” sceny
        else if (dt <= 0) return;
        this.gridT = (this.gridT + dt) % GRID_PERIOD;
        const t0 = performance.now();
        this._step(dt);
        this._draw(now / 1000);
        this._monitor(performance.now() - t0);
    };

    play() {
        if (!this.raf && this.visible && !this.hidden && !this.reduced) {
            this.last = performance.now();
            this.raf = nextFrame(this._loop);
        }
    }

    pause() {
        if (this.raf) { cancelFrame(this.raf); this.raf = 0; }
    }

    renderStatic() { this._step(0.016); this._draw(0); }

    setMouse(x, y) {
        this.mouse.x = x; this.mouse.y = y; this.mouse.on = true;
        if (this.drag) {
            this.drag.vx = (x - this.dragPX) * 6;
            this.drag.vy = (y - this.dragPY) * 6;
            this.dragPX = x; this.dragPY = y;
        }
    }

    clearMouse() { if (!this.drag) this.mouse.on = false; }

    tryGrab(x, y) {
        this.mouse.x = x; this.mouse.y = y; this.mouse.on = true;
        let best = null, bestD = this.P.grab * this.P.grab;
        for (const n of this.nodes) {
            const dx = n.x - x, dy = n.y - y, d2 = dx * dx + dy * dy;
            if (d2 < bestD) { bestD = d2; best = n; }
        }
        if (!best) return false;
        this.drag = best; this.dragPX = x; this.dragPY = y;
        return true;
    }

    release() {
        if (!this.drag) return;
        const d = this.drag;
        const v = Math.sqrt(d.vx * d.vx + d.vy * d.vy), cap = 55;
        if (v > cap) { d.vx *= cap / v; d.vy *= cap / v; }
        if (v < 1) {
            const a = Math.random() * 6.283;
            d.vx = Math.cos(a) * this.P.speed;
            d.vy = Math.sin(a) * this.P.speed * 0.6;
        }
        this.drag = null;
    }

    settleSpeeds() {
        if (this.hidden) return;
        const base = this.P.speed, lim = base * 1.05, lim2 = lim * lim;
        for (const n of this.nodes) {
            if (n === this.drag) continue;
            const v2 = n.vx * n.vx + n.vy * n.vy;
            if (v2 <= lim2) continue;
            const k = Math.max(base / Math.sqrt(v2), 0.93);
            n.vx *= k; n.vy *= k;
        }
    }
}

export function createMeshHost(reply) {
    let engine = null;
    let settleTimer = 0;

    return (msg) => {
        switch (msg.type) {
            case 'init':
                engine = new MeshEngine(
                    msg.canvas,
                    msg.reduced,
                    (canGrab) => reply({ type: 'hover', canGrab }),
                    (on) => reply({ type: 'grid', on }),
                );
                engine.visible = msg.visible;
                engine.hidden = msg.hidden;
                engine.resize(msg.width, msg.height, msg.small, msg.dpr);
                if (msg.reduced) engine.renderStatic();
                else engine.play();
                if (!msg.reduced) settleTimer = setInterval(() => engine.settleSpeeds(), 200);
                break;
            case 'resize':
                engine.resize(msg.width, msg.height, msg.small, msg.dpr);
                if (engine.reduced) engine.renderStatic();
                break;
            case 'visible':
                engine.visible = msg.value;
                if (msg.value) engine.play(); else engine.pause();
                break;
            case 'hidden':
                engine.hidden = msg.value;
                if (msg.value) engine.pause(); else engine.play();
                break;
            case 'move':
                engine.setMouse(msg.x, msg.y);
                break;
            case 'down': {
                const grabbed = engine.tryGrab(msg.x, msg.y);
                if (grabbed) engine.play();
                reply({ type: 'grab', grabbed });
                break;
            }
            case 'up':
                engine.release();
                break;
            case 'leave':
                engine.clearMouse();
                break;
            case 'dispose':
                clearInterval(settleTimer);
                engine.pause();
                break;
            default:
        }
    };
}
