export function createMark(buffer) {
    const samples = new Uint8Array(buffer);
    let offset = 0;
    let side = -1;
    return (height, depth, centerX = 0, centerY = 0) => {
        const x = samples[offset] / 255 - .5;
        const y = samples[offset + 1] / 255 - .5;
        const light = samples[offset + 2] / 160;
        side = -side;
        if (side < 0) offset = (offset + 3) % samples.length;
        return [(centerX + height * x) * side, centerY + height * y, depth * side, light, 0, side];
    };
}
