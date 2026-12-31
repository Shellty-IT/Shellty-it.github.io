import { buildIcon, createIconMask, KIND } from './planetShapes';

test('samples the containing pixel up to the last row and column of the SVG mask', () => {
    const data = new Uint8ClampedArray(256 * 256 * 4);
    data[3] = 255;
    data[data.length - 1] = 255;
    const context = {
        setTransform: jest.fn(),
        getImageData: () => ({ data }),
    };
    const mock = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    try {
        const svg = { viewBox: { baseVal: { x: 10, y: 20, width: 128, height: 256 } }, querySelectorAll: () => [] };
        const inside = createIconMask(svg);
        expect(inside(-.994, -.994)).toBe(true);
        expect(inside(.999, .999)).toBe(true);
        expect(inside(-.99, -.99)).toBe(false);
        expect(inside(1, 1)).toBe(false);
        expect(inside(-1.001, -1)).toBe(false);
        expect(context.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, 54, -20);
    } finally {
        mock.mockRestore();
    }
});

test.each([74, 96])('keeps cutouts empty and extrudes only the contour at %i cells', cells => {
    const margin = Math.floor(cells / 8);
    const inner = 2 * margin / cells, outer = 1 - inner;
    const inside = (u, v) => Math.abs(u) < outer && Math.abs(v) < outer && Math.abs(u) > inner;
    const points = buildIcon(inside, cells);
    const front = points.filter(([, , z]) => z === 1);
    expect(front).toHaveLength((cells - 4 * margin) * (cells - 2 * margin));
    expect(points.length).toBeGreaterThan(front.length);
    expect(points.every(([u, v, z, kind]) => {
        if (kind !== KIND.icon || !inside(u, v) || z <= 0 || z > 1) return false;
        const edge = Math.min(outer - Math.abs(u), outer - Math.abs(v), Math.abs(u) - inner);
        return z === 1 || edge <= 2 / cells;
    })).toBe(true);
});
