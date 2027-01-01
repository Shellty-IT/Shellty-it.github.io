import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ParticleIcon from './ParticleIcon';
import { createParticles } from './particleEngine';
import { loadModel } from './particleModel';

jest.mock('./particleEngine', () => ({ createParticles: jest.fn() }));
jest.mock('./particleModel', () => ({ loadModel: jest.fn() }));

const models = [{ url: 'a' }, { url: 'b' }, { url: 'c', twofold: false }];
const renderIcon = () => render(<ParticleIcon models={models} label="Next" />);

beforeEach(() => {
    window.IntersectionObserver = class { observe() {} disconnect() {} };
    window.ResizeObserver = jest.fn();
    window.WebGL2RenderingContext = jest.fn();
    loadModel.mockImplementation(async url => url);
    createParticles.mockImplementation(async (canvas, [points]) => await points && ({ add: jest.fn(), select: jest.fn(), destroy: jest.fn() }));
});

afterEach(() => {
    jest.restoreAllMocks();
    delete window.IntersectionObserver;
    delete window.ResizeObserver;
    delete window.WebGL2RenderingContext;
});

test('skips an unavailable model and restores the selected shape after WebGL recovery', async () => {
    const error = new Error('Missing model');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    loadModel.mockImplementation(async url => {
        if (url === 'b') throw error;
        return url;
    });
    const { container, getByRole, unmount } = renderIcon();
    await waitFor(() => expect(loadModel).toHaveBeenCalledTimes(3));
    const first = await createParticles.mock.results[0].value;
    expect(log).toHaveBeenCalledWith(error);
    expect(first.add).toHaveBeenCalledWith('c', false);
    fireEvent.click(getByRole('button'));
    expect(first.select).toHaveBeenLastCalledWith(1);

    const canvas = container.querySelector('canvas');
    const loss = new Event('webglcontextlost', { cancelable: true });
    fireEvent(canvas, loss);
    expect(loss.defaultPrevented).toBe(true);
    fireEvent(canvas, new Event('webglcontextrestored'));
    await waitFor(() => expect(createParticles).toHaveBeenCalledTimes(2));
    expect(first.destroy).toHaveBeenCalledTimes(1);
    const restored = await createParticles.mock.results[1].value;
    await waitFor(() => expect(restored.select).toHaveBeenLastCalledWith(1));
    fireEvent.click(getByRole('button'));
    expect(restored.select).toHaveBeenLastCalledWith(0);
    unmount();
    expect(restored.destroy).toHaveBeenCalledTimes(1);
});

test('releases an engine that becomes ready after the icon has been removed', async () => {
    let finish;
    createParticles.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const { unmount } = renderIcon();
    await waitFor(() => expect(createParticles).toHaveBeenCalledTimes(1));
    unmount();
    expect(createParticles.mock.calls[0][3].aborted).toBe(true);
    const late = { add: jest.fn(), select: jest.fn(), destroy: jest.fn() };
    await act(async () => finish(late));
    expect(late.destroy).toHaveBeenCalledTimes(1);
    expect(loadModel).toHaveBeenCalledTimes(1);
});

test('shows the image only when the particles cannot be drawn', async () => {
    let finish;
    createParticles.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const { container } = renderIcon();
    expect(container.firstChild).toHaveClass('particle-icon--loading');
    await act(async () => finish(null));
    expect(container.firstChild).not.toHaveClass('particle-icon--loading');
    expect(loadModel).toHaveBeenCalledTimes(1);
});

test('keeps the image fallback without downloading models when WebGL is unavailable', () => {
    delete window.WebGL2RenderingContext;
    const { container } = renderIcon();
    expect(container.firstChild).not.toHaveClass('particle-icon--loading');
    expect(container.querySelector('.section-icon__img--base')).not.toBeNull();
    expect(loadModel).not.toHaveBeenCalled();
});
