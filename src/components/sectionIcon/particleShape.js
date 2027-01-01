import { POINT_STRIDE, REACH } from './particleModel';
import { AURA_SPRITES, BEAM_SPRITES, HEAT_STRIDE } from './particleShaders';

const AURA_SIZE = 4.2;
const AURA_LIMIT = 140;

export function prepareGlow(points, hasBeams) {
    const count = points.length / POINT_STRIDE;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let logoCount = 0;
    for (let at = 0; at < points.length; at += POINT_STRIDE) {
        if (!points[at + REACH]) continue;
        logoCount++;
        minX = Math.min(minX, points[at]);
        maxX = Math.max(maxX, points[at]);
        minY = Math.min(minY, points[at + 1]);
        maxY = Math.max(maxY, points[at + 1]);
    }

    const centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
    const logoRadius = Math.max(.001, (maxY - minY) / 2);
    const auraStride = Math.max(1, Math.ceil(logoCount / AURA_SPRITES));
    const halo = [], heated = [];
    for (let i = 0; i < count; i++) {
        const at = i * POINT_STRIDE;
        const inLogo = points[at + REACH] > 0;
        if (logoCount && !inLogo) {
            points[at + REACH] = Math.max(1.02, Math.hypot(points[at] - centerX, points[at + 1] - centerY) / logoRadius);
        }
        const shines = (inLogo && i % auraStride === 0) || (hasBeams && i % BEAM_SPRITES === 0);
        if (shines) halo.push(i);
        if (shines || i % HEAT_STRIDE === 0) heated.push(i);
    }
    return {
        indices: Uint32Array.from([...heated, ...halo]),
        heatedCount: heated.length,
        haloCount: halo.length,
        auraStride,
        auraSize: logoCount ? Math.min(AURA_LIMIT, (maxX - minX) / 2 * AURA_SIZE) : 0,
    };
}
