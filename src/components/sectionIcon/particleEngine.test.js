import { createParticles } from './particleEngine';

const MODEL_POINTS = 9000;
const model = new ArrayBuffer(MODEL_POINTS * 9);
const scattered = { density: .45, physics: 'scattered' };

const createGL = linked => {
    const living = new Set();
    const calls = {};
    const gl = new Proxy({ canvas: null }, {
        get(target, name) {
            if (name in target) return target[name];
            if (/^[A-Z][A-Z0-9_]*$/.test(name)) return name;
            calls[name] ??= jest.fn((...args) => {
                if (name.startsWith('create')) {
                    const resource = { kind: name.slice(6) };
                    living.add(resource);
                    return resource;
                }
                if (name.startsWith('delete')) living.delete(args[0]);
                if (name === 'getProgramParameter') return linked;
                if (name === 'getExtension') return null;
                if (name === 'isContextLost') return false;
                if (name === 'checkFramebufferStatus') return 'FRAMEBUFFER_COMPLETE';
                if (name === 'getUniformLocation') return args[1];
                return undefined;
            });
            return calls[name];
        },
    });
    return { gl, calls, living };
};

let context, canvas, observe, frames;

const mountStage = (linked = true) => {
    context = createGL(linked);
    const stage = document.createElement('div');
    canvas = document.createElement('canvas');
    stage.append(canvas);
    document.body.append(stage);
    for (const [element, size] of [[stage, 100], [canvas, 200]]) {
        Object.defineProperties(element, { clientWidth: { value: size }, clientHeight: { value: size } });
    }
    canvas.getContext = () => context.gl;
};
const show = (isIntersecting, intersectionRatio) => observe([{ isIntersecting, intersectionRatio }]);
const runFrame = time => frames.splice(0).forEach(frame => frame(time));
const uniform = name => context.calls.uniform2f.mock.calls.filter(([location]) => location === name).pop()?.slice(1);

beforeEach(() => {
    jest.useFakeTimers();
    frames = [];
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation(frame => frames.push(frame));
    jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => { frames = []; });
    window.IntersectionObserver = class {
        constructor(callback) { observe = callback; }
        observe() {}
        disconnect() {}
    };
    window.ResizeObserver = class { observe() {} disconnect() {} };
    mountStage();
});

afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    document.body.innerHTML = '';
    delete window.IntersectionObserver;
    delete window.ResizeObserver;
});

test('releases every WebGL resource and stops drawing when destroyed', async () => {
    const engine = await createParticles(canvas, [model], scattered, new AbortController().signal);
    engine.add(model, false);
    show(true, 1);
    runFrame(performance.now());
    expect(context.calls.drawArraysInstanced).toHaveBeenCalledTimes(1);
    expect(canvas.dataset.ready).toBe('true');
    engine.destroy();
    engine.destroy();
    expect([...context.living]).toEqual([]);
    expect(frames).toEqual([]);
    expect(canvas.dataset.ready).toBeUndefined();
    engine.select(1);
    expect(frames).toEqual([]);
});

test('starts as soon as the icon is in view and multiplies the particles until all are present', async () => {
    const engine = await createParticles(canvas, [model], scattered, new AbortController().signal);
    const born = () => context.calls.uniform1f.mock.calls.filter(([location]) => location === 'u_born').pop()[1];
    show(true, .2);
    runFrame(performance.now() + 5000);
    expect(uniform('u_elapsed')).toEqual([0, 0]);
    expect(born()).toBe(0);
    show(true, 1);
    const start = performance.now();
    const population = [300, 600, 900, 1200, 5000].map(time => {
        runFrame(start + time);
        return born();
    });
    const growth = population.slice(0, 4).map((value, i) => value - (population[i - 1] ?? 0));
    expect(growth).toEqual([...growth].sort((a, b) => a - b));
    expect(growth[0]).toBeGreaterThan(0);
    expect(population[4]).toBeGreaterThan(1);
    expect(uniform('u_elapsed')[0]).toBe(1);
    engine.destroy();
});

test('completes the particles when the next model is chosen before the first one has formed', async () => {
    const engine = await createParticles(canvas, [model, model], scattered, new AbortController().signal);
    const born = () => context.calls.uniform1f.mock.calls.filter(([location]) => location === 'u_born').pop()[1];
    show(true, 1);
    runFrame(performance.now() + 100);
    expect(born()).toBeLessThan(.1);
    engine.select(1);
    for (let time = 200; time < 1200; time += 40) runFrame(performance.now() + time);
    expect(born()).toBeGreaterThan(1);
    engine.destroy();
});

test('keeps a dormant hologram asleep until a model is selected', async () => {
    const options = { density: .6, physics: 'hologram', formed: true, dormant: true };
    observe = null;
    const engine = await createParticles(canvas, [model, model], options, new AbortController().signal);
    expect(observe).toBeNull();
    expect(canvas.dataset.ready).toBeUndefined();
    engine.select(1);
    show(true, 1);
    runFrame(performance.now());
    expect(canvas.dataset.ready).toBe('true');
    expect(context.calls.copyBufferSubData).toHaveBeenCalledTimes(1);
    engine.destroy();
});

test('frees the programs when a model is incomplete, fails to link or is no longer needed', async () => {
    const { signal } = new AbortController();
    await expect(createParticles(canvas, [model.slice(9)], scattered, signal)).rejects.toThrow(/incomplete/i);
    expect([...context.living]).toEqual([]);

    const missing = Promise.reject(new Error('Missing model'));
    await expect(createParticles(canvas, [missing], scattered, signal)).rejects.toThrow(/missing model/i);
    expect([...context.living]).toEqual([]);

    mountStage(false);
    expect(await createParticles(canvas, [model], scattered, signal)).toBeNull();
    expect([...context.living]).toEqual([]);

    mountStage();
    const controller = new AbortController();
    const pending = createParticles(canvas, [model], scattered, controller.signal);
    controller.abort();
    await pending.then(engine => engine?.destroy());
    expect([...context.living]).toEqual([]);
});

test('stops drawing when the WebGL context is lost', async () => {
    const engine = await createParticles(canvas, [model], scattered, new AbortController().signal);
    show(true, 1);
    expect(frames).toHaveLength(1);
    canvas.dispatchEvent(new Event('webglcontextlost'));
    expect(frames).toEqual([]);
    expect(canvas.dataset.ready).toBeUndefined();
    engine.destroy();
});
