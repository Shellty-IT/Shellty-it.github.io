import { programsReady } from './particleWebGL';

const makeContext = parallel => ({
    LINK_STATUS: 1,
    getExtension: () => parallel ? { COMPLETION_STATUS_KHR: 2 } : null,
    isContextLost: () => false,
    getProgramParameter: jest.fn(),
});

test('waits for both programs before checking link status', async () => {
    const gl = makeContext(true);
    gl.getProgramParameter.mockReturnValueOnce(true).mockReturnValueOnce(false).mockReturnValue(true);
    const ready = programsReady(gl, ['points', 'bodies'], new AbortController().signal);
    expect(gl.getProgramParameter.mock.calls).toEqual([['points', 2], ['bodies', 2]]);
    await expect(ready).resolves.toBe(true);
    expect(gl.getProgramParameter.mock.calls.slice(-2)).toEqual([['points', 1], ['bodies', 1]]);
});

test('stops polling an abandoned program before its link status is read', async () => {
    const gl = makeContext(true);
    gl.getProgramParameter.mockReturnValue(false);
    const controller = new AbortController();
    const ready = programsReady(gl, ['points'], controller.signal);
    controller.abort();
    await expect(ready).resolves.toBe(false);
    expect(gl.getProgramParameter).toHaveBeenCalledTimes(1);
});

test('rejects a failed link without parallel compilation support', async () => {
    const gl = makeContext(false);
    gl.getProgramParameter.mockReturnValueOnce(true).mockReturnValueOnce(false);
    await expect(programsReady(gl, ['points', 'bodies'], new AbortController().signal)).resolves.toBe(false);
    expect(gl.getProgramParameter.mock.calls).toEqual([['points', 1], ['bodies', 1]]);
});
