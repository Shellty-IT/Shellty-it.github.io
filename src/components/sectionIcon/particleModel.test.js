import { POINT_STRIDE, REACH, decodeModel } from './particleModel';

const model = new Uint8Array([
    0, 0, 0, 0, 255, 255, 255, 255,
    127, 64, 128, 0,
    175, 200,
    64, 100, 128, 200,
]).buffer;

const expectPoint = (points, index, expected) => {
    const point = points.subarray(index * POINT_STRIDE, (index + 1) * POINT_STRIDE);
    expected.forEach((value, at) => expect(point[at]).toBeCloseTo(value, 5));
};

test('keeps surface orientation and lighting when sampling a prefix of a model', () => {
    const points = decodeModel(model, 1);
    const length = Math.hypot(63, 64);
    expect(points).toHaveLength(POINT_STRIDE);
    expect(points[REACH]).toBe(1);
    expectPoint(points, 0, [-96, -96, -96, .875, 63 / length, 0, -64 / length, 1, Math.PI / 2, Math.PI / 2]);
});

test('keeps unfaced particles visible from every side', () => {
    const points = decodeModel(model, 2);
    expect(points).toHaveLength(2 * POINT_STRIDE);
    expectPoint(points, 1, [96, 96, 96, 1, 0, 0, 0, 0, Math.PI, Math.PI]);
});

test('rejects a model with fewer particles than the cloud needs', () => {
    expect(() => decodeModel(model, 3)).toThrow(/incomplete particle model/i);
});

test.each([0, 1, 8, 10, 17])('rejects a %i byte model before reading misaligned attributes', length => {
    expect(() => decodeModel(model.slice(0, length), 2)).toThrow(/invalid particle model/i);
});
