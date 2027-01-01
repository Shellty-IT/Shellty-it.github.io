import { createParticles } from '../sectionIcon/particleEngine';

export function createHologram(canvas, models, fields, signal = new AbortController().signal) {
    return createParticles(canvas, models, {
        density: .6, physics: 'hologram', fields, formed: true, dormant: true,
    }, signal);
}
