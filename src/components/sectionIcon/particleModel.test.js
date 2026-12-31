import { decodeModel } from './particleModel';

const model = new Uint8Array([
    0, 0, 0, 0, 255, 255, 255, 255,
    127, 64, 128, 0,
    175, 200,
    64, 100, 128, 200,
]).buffer;

test('keeps surface orientation and lighting when sampling a prefix of a model', () => {
    const points = decodeModel(model, 1);
    expect(points).toHaveLength(1);
    expect(points[0]).toMatchObject({
        x: -96, y: -96, z: -96, light: .875, logo: 1,
        viewCenter: Math.PI / 2, viewRange: Math.PI / 2,
    });
    const length = Math.hypot(63, 64);
    expect(points[0].normalX).toBeCloseTo(63 / length, 12);
    expect(points[0].normalY).toBe(0);
    expect(points[0].normalZ).toBeCloseTo(-64 / length, 12);
});

test('keeps unfaced particles and limits the sample to the available points', () => {
    const points = decodeModel(model, 10);
    expect(points).toHaveLength(2);
    expect(points[1]).toMatchObject({
        x: 96, y: 96, z: 96, light: 1, logo: 0,
        normalX: 0, normalY: 0, normalZ: 0,
        viewCenter: Math.PI, viewRange: Math.PI,
    });
});

test('decodes consecutive batches in the same order as the complete model', () => {
    expect([...decodeModel(model, 1), ...decodeModel(model, 4, 1)]).toEqual(decodeModel(model, 2));
    expect(decodeModel(model, 1, 2)).toEqual([]);
});

test.each([0, 1, 8, 10, 17])('rejects a %i byte model before reading misaligned attributes', length => {
    expect(() => decodeModel(model.slice(0, length), 2)).toThrow(/invalid particle model/i);
});
