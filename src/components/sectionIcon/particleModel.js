const RANGE = 96;
const BYTES = 9;
const UNFACED = -128;
export const POINT_STRIDE = 10;
export const REACH = 7;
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
    const pixels = context.getImageData(0, 0, size, size).data;
    const data = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
    const stride = size * 4;
    for (let y = 0; y < size; y++) {
        const above = y > 0 ? stride : 0;
        const below = y < size - 1 ? stride : 0;
        for (let x = 0; x < size; x++) {
            const at = y * stride + x * 4;
            const dx = data[x < size - 1 ? at + 4 : at] - data[x > 0 ? at - 4 : at];
            const dy = data[at + below] - data[at - above];
            const length = Math.sqrt(dx * dx + dy * dy) || 1;
            data[at + 3] = data[at + 1];
            data[at + 1] = Math.round((dx / length + 1) * 127.5);
            data[at + 2] = Math.round((dy / length + 1) * 127.5);
        }
    }
    return { size, data };
}

export function decodeModel(buffer, count) {
    const total = buffer.byteLength / BYTES;
    if (!total || !Number.isInteger(total)) throw new Error('Invalid particle model length');
    if (total < count) throw new Error('Incomplete particle model');
    const positions = new Uint32Array(buffer, 0, total);
    const normals = new Int8Array(buffer, total * 4, total * 2);
    const lights = new Uint8Array(buffer, total * 6, total);
    const views = new Uint8Array(buffer, total * 7, total * 2);
    const points = new Float32Array(count * POINT_STRIDE);
    for (let i = 0; i < count; i++) {
        let nx = normals[i * 2] / 127;
        let ny = normals[i * 2 + 1] / 127;
        const nz = 1 - Math.abs(nx) - Math.abs(ny);
        if (nz < 0) {
            const originalX = nx;
            nx = (1 - Math.abs(ny)) * (nx < 0 ? -1 : 1);
            ny = (1 - Math.abs(originalX)) * (ny < 0 ? -1 : 1);
        }
        const at = i * POINT_STRIDE;
        points[at] = unpack(positions[i], 11);
        points[at + 1] = unpack(positions[i] >>> 11, 11);
        points[at + 2] = unpack(positions[i] >>> 22, 10);
        points[at + 3] = lights[i] / 200;
        if (normals[i * 2] !== UNFACED) {
            const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
            points[at + 4] = nx / length;
            points[at + 5] = ny / length;
            points[at + 6] = nz / length;
        }
        points[at + REACH] = (lights[i] & 7) / 7;
        points[at + 8] = views[i * 2] / 128 * Math.PI;
        points[at + 9] = views[i * 2 + 1] / 200 * Math.PI;
    }
    return points;
}
