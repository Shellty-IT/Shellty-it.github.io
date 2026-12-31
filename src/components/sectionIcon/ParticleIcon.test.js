import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import ParticleIcon from './ParticleIcon';
import { createProfileParticles } from '../contact/profileParticles';
import { loadModel } from './particleModel';

jest.mock('../contact/profileParticles', () => ({ createProfileParticles: jest.fn() }));
jest.mock('./particleModel', () => ({ loadModel: jest.fn() }));

const models = [{ url: 'a' }, { url: 'b' }, { url: 'c', twofold: false }];
const renderIcon = () => render(<ParticleIcon nodes={[]} models={models} label="Next" />);

beforeEach(() => {
    window.IntersectionObserver = class { observe() {} disconnect() {} };
    window.ResizeObserver = jest.fn();
    window.WebGL2RenderingContext = jest.fn();
    loadModel.mockImplementation(async url => url);
    createProfileParticles.mockImplementation(() => ({ add: jest.fn(), select: jest.fn(), destroy: jest.fn() }));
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
    const first = createProfileParticles.mock.results[0].value;
    expect(log).toHaveBeenCalledWith(error);
    expect(first.add).toHaveBeenCalledWith('c', false);
    fireEvent.click(getByRole('button'));
    expect(first.select).toHaveBeenLastCalledWith(1);

    const canvas = container.querySelector('canvas');
    const loss = new Event('webglcontextlost', { cancelable: true });
    fireEvent(canvas, loss);
    expect(loss.defaultPrevented).toBe(true);
    fireEvent(canvas, new Event('webglcontextrestored'));
    await waitFor(() => expect(createProfileParticles).toHaveBeenCalledTimes(2));
    expect(first.destroy).toHaveBeenCalledTimes(1);
    const restored = createProfileParticles.mock.results[1].value;
    expect(restored.select).toHaveBeenLastCalledWith(1);
    fireEvent.click(getByRole('button'));
    expect(restored.select).toHaveBeenLastCalledWith(0);
    unmount();
    expect(restored.destroy).toHaveBeenCalledTimes(1);
});

test('keeps the image fallback without downloading models when WebGL is unavailable', () => {
    delete window.WebGL2RenderingContext;
    const { container } = renderIcon();
    expect(container.querySelector('.section-icon__img--base')).not.toBeNull();
    expect(loadModel).not.toHaveBeenCalled();
});
