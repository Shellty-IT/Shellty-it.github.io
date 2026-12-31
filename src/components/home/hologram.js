import { createHologramParticles } from '../contact/profileParticles';
import { decodeModel } from '../sectionIcon/particleModel';

export function createHologram(canvas, models, fields, signal = new AbortController().signal) {
    return createHologramParticles(canvas, models, {
        glass: false, fill: 1, density: .6, maxCount: 60000, glow: .035, sample: decodeModel,
        formed: true, fields, physics: 'hologram',
    }, signal);
}
