const RANGE = 96;
const BYTES = 9;
const UNFACED = -128;
const unpack = (value, bits) => ((value & (1 << bits) - 1) / ((1 << bits) - 1) * 2 - 1) * RANGE;

export function decodeModel(buffer, count) {
    const total = buffer.byteLength / BYTES;
    const positions = new Uint32Array(buffer, 0, total);
    const normals = new Int8Array(buffer, total * 4, total * 2);
    const lights = new Uint8Array(buffer, total * 6, total);
    const views = new Uint8Array(buffer, total * 7, total * 2);
    return Array.from({ length: Math.min(count, total) }, (_, i) => {
        let nx = normals[i * 2] / 127;
        let ny = normals[i * 2 + 1] / 127;
        const nz = 1 - Math.abs(nx) - Math.abs(ny);
        if (nz < 0) {
            [nx, ny] = [
                (1 - Math.abs(ny)) * (nx < 0 ? -1 : 1),
                (1 - Math.abs(nx)) * (ny < 0 ? -1 : 1),
            ];
        }
        const length = Math.hypot(nx, ny, nz);
        const faced = normals[i * 2] !== UNFACED;
        return {
            x: unpack(positions[i], 11), y: unpack(positions[i] >>> 11, 11), z: unpack(positions[i] >>> 22, 10),
            normal: faced ? [nx / length, ny / length, nz / length] : [0, 0, 0],
            view: [views[i * 2] / 128 * Math.PI, views[i * 2 + 1] / 200 * Math.PI],
            light: lights[i] / 200, logo: (lights[i] & 7) / 7, size: .62, flow: .08,
        };
    });
}
