const RANGE = 96;
const BYTES = 9;
const UNFACED = -128;
const unpack = (value, bits) => ((value & (1 << bits) - 1) / ((1 << bits) - 1) * 2 - 1) * RANGE;

export async function loadModel(url, signal) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${url}: ${response.status} ${response.statusText}`);
    return response.arrayBuffer();
}

export async function loadField(url) {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth: size } = image;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const source = context.getImageData(0, 0, size, size).data;
    const data = new Uint8Array(size * size * 4);
    const depth = (x, y) => source[(Math.min(size - 1, Math.max(0, y)) * size + Math.min(size - 1, Math.max(0, x))) * 4];
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const at = (y * size + x) * 4;
            const dx = depth(x + 1, y) - depth(x - 1, y);
            const dy = depth(x, y + 1) - depth(x, y - 1);
            const length = Math.hypot(dx, dy) || 1;
            data[at] = source[at];
            data[at + 1] = Math.round((dx / length + 1) * 127.5);
            data[at + 2] = Math.round((dy / length + 1) * 127.5);
            data[at + 3] = source[at + 1];
        }
    }
    return { size, data };
}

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
