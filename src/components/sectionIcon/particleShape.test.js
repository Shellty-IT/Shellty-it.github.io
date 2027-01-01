import { POINT_STRIDE, REACH } from './particleModel';
import { BEAM_SPRITES, HEAT_STRIDE } from './particleShaders';
import { prepareGlow } from './particleShape';

const cloud = (count, place) => {
    const points = new Float32Array(count * POINT_STRIDE);
    for (let i = 0; i < count; i++) {
        const { x = 0, y = 0, ring = 0 } = place(i);
        points.set([x, y], i * POINT_STRIDE);
        points[i * POINT_STRIDE + REACH] = ring;
    }
    return points;
};

test('measures the distance from the logo and keeps the rings of the logo itself', () => {
    const places = [{ x: 10, y: -20, ring: 1 }, { x: 30, y: 20, ring: .5 }, { x: 20, y: 60 }, { x: 20, y: 5 }];
    const points = cloud(places.length, i => places[i]);
    const { auraSize, auraStride, haloCount } = prepareGlow(points, false);
    const reach = places.map((_, i) => points[i * POINT_STRIDE + REACH]);
    expect(reach[0]).toBe(1);
    expect(reach[1]).toBe(.5);
    expect(reach[2]).toBeCloseTo(3);
    expect(reach[3]).toBeCloseTo(1.02);
    expect(auraStride).toBe(1);
    expect(auraSize).toBeCloseTo(42);
    expect(haloCount).toBe(2);
});

test('leaves a model without a logo dark at rest', () => {
    const points = cloud(50, i => ({ x: i }));
    const { indices, heatedCount, haloCount, auraSize } = prepareGlow(points, false);
    expect(haloCount).toBe(0);
    expect(auraSize).toBe(0);
    expect(points[REACH]).toBe(0);
    expect(heatedCount).toBe(Math.ceil(50 / HEAT_STRIDE));
    expect([...indices]).toEqual([0, 11, 22, 33, 44]);
});

test('lists glowing particles twice: among the heated ones and on their own', () => {
    const points = cloud(64, () => ({}));
    const { indices, heatedCount, haloCount } = prepareGlow(points, true);
    const halo = [0, 16, 32, 48];
    expect(BEAM_SPRITES).toBe(16);
    expect([...indices.slice(heatedCount)]).toEqual(halo);
    expect(haloCount).toBe(halo.length);
    expect([...indices.slice(0, heatedCount)]).toEqual([0, 11, 16, 22, 32, 33, 44, 48, 55]);
});
