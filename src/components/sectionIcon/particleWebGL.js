const GLOW_DOWNSAMPLE = 4;

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
    uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
    gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D glow;
in vec2 uv;
out vec4 color;
void main() {
    color = texture(glow, uv);
}`;

export function linkProgram(gl, vertex, fragment, captured) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
    }
    if (captured) gl.transformFeedbackVaryings(program, captured, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    return program;
}

export async function programsReady(gl, programs, signal) {
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    while (!signal.aborted && !gl.isContextLost()) {
        if (!parallel || programs.every(program => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) {
            return programs.every(program => gl.getProgramParameter(program, gl.LINK_STATUS));
        }
        await new Promise(resolve => setTimeout(resolve, 4));
    }
    return false;
}

export function createProgram(gl, vertex, fragment) {
    const program = linkProgram(gl, vertex, fragment);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    return null;
}

export function linkGlowProgram(gl) {
    return linkProgram(gl, VERTEX, FRAGMENT);
}

export function createGlowLayer(gl, program = createProgram(gl, VERTEX, FRAGMENT)) {
    if (!program) return null;
    const target = gl.createFramebuffer();
    const texture = gl.createTexture();
    function destroy() {
        gl.deleteFramebuffer(target);
        gl.deleteTexture(texture);
        gl.deleteProgram(program);
    }
    if (!target || !texture) {
        destroy();
        return null;
    }
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'glow'), 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    let width, height, fullWidth, fullHeight;

    const layer = {
        resize() {
            fullWidth = gl.drawingBufferWidth;
            fullHeight = gl.drawingBufferHeight;
            width = Math.ceil(fullWidth / GLOW_DOWNSAMPLE);
            height = Math.ceil(fullHeight / GLOW_DOWNSAMPLE);
            gl.activeTexture(gl.TEXTURE1);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, target);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
            const ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            return ready;
        },
        begin() {
            gl.bindFramebuffer(gl.FRAMEBUFFER, target);
            gl.viewport(0, 0, width, height);
            gl.clear(gl.COLOR_BUFFER_BIT);
            return width / fullWidth;
        },
        composite() {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, fullWidth, fullHeight);
            gl.useProgram(program);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        destroy,
    };
    if (layer.resize()) return layer;
    destroy();
    return null;
}
