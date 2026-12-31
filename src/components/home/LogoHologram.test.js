import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LogoHologram from './LogoHologram';
import { createHologram } from './hologram';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: key => key }) }));
jest.mock('../sectionIcon/particleModel', () => ({ loadField: jest.fn(), loadModel: jest.fn() }));
jest.mock('./hologram', () => ({ createHologram: jest.fn() }));

beforeEach(() => {
    window.matchMedia = () => ({ matches: false });
    window.Path2D = jest.fn();
    window.IntersectionObserver = jest.fn();
    window.ResizeObserver = jest.fn();
    window.WebGL2RenderingContext = jest.fn();
    createHologram.mockImplementation(() => ({ select: jest.fn(), destroy: jest.fn(), morphDuration: 1000 }));
});

afterEach(() => {
    delete window.matchMedia;
    delete window.Path2D;
    delete window.IntersectionObserver;
    delete window.ResizeObserver;
    delete window.WebGL2RenderingContext;
});

test('warms WebGL in idle time without preparing or projecting the model', () => {
    const callbacks = [];
    window.requestIdleCallback = jest.fn(callback => callbacks.push(callback));
    window.cancelIdleCallback = jest.fn();
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({});
    try {
        const { container, unmount } = render(<LogoHologram />);
        expect(window.requestIdleCallback).toHaveBeenNthCalledWith(1, expect.any(Function), { timeout: 200 });
        expect(getContext).not.toHaveBeenCalled();
        callbacks[0]();
        fireEvent.load(window);
        expect(window.requestIdleCallback).toHaveBeenCalledTimes(2);
        expect(getContext).toHaveBeenCalledWith('webgl2', { antialias: false, depth: false });
        expect(createHologram).not.toHaveBeenCalled();
        expect(container.firstChild).not.toHaveClass('logo-hologram--projected');
        unmount();
        expect(window.cancelIdleCallback).toHaveBeenCalledWith(1);
    } finally {
        getContext.mockRestore();
        delete window.requestIdleCallback;
        delete window.cancelIdleCallback;
    }
});

test('prepares on focus without projecting and reuses the result on click', async () => {
    const { getByRole, container } = render(<LogoHologram />);
    const button = getByRole('button');
    fireEvent.focus(button);
    await waitFor(() => expect(createHologram).toHaveBeenCalledTimes(1));
    const engine = createHologram.mock.results[0].value;
    expect(engine.select).not.toHaveBeenCalled();
    expect(container.firstChild).not.toHaveClass('logo-hologram--projected');
    fireEvent.click(button);
    await waitFor(() => expect(engine.select).toHaveBeenCalledWith(0));
    expect(createHologram).toHaveBeenCalledTimes(1);
    expect(container.firstChild).toHaveClass('logo-hologram--projected');
});

test('discards an unused preview when the viewport changes', async () => {
    const { getByRole } = render(<LogoHologram />);
    const button = getByRole('button');
    fireEvent.focus(button);
    await waitFor(() => expect(createHologram).toHaveBeenCalledTimes(1));
    const preview = createHologram.mock.results[0].value;
    fireEvent.resize(window);
    expect(preview.destroy).toHaveBeenCalledTimes(1);
    fireEvent.click(button);
    await waitFor(() => expect(createHologram).toHaveBeenCalledTimes(2));
    expect(preview.select).not.toHaveBeenCalled();
});

test('shares one opening across rapid clicks and cancels it on unmount', async () => {
    let finish;
    createHologram.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const { getByRole, unmount } = render(<LogoHologram />);
    const button = getByRole('button');
    fireEvent.click(button);
    await waitFor(() => expect(createHologram).toHaveBeenCalledTimes(1));
    const signal = createHologram.mock.calls[0][3];
    fireEvent.click(button);
    expect(createHologram).toHaveBeenCalledTimes(1);
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
    const engine = { select: jest.fn(), destroy: jest.fn() };
    await act(async () => finish(engine));
    expect(engine.select).not.toHaveBeenCalled();
    expect(engine.destroy).toHaveBeenCalledTimes(1);
});

test('restores the selected model after context loss and leaves a closing hologram closed', async () => {
    const { container, getByRole, unmount } = render(<LogoHologram />);
    const button = getByRole('button');
    const canvas = container.querySelector('canvas');
    const stage = canvas.parentElement;
    fireEvent.click(button);
    await waitFor(() => expect(stage).toHaveClass('logo-hologram--projected'));
    fireEvent.click(button);
    const first = createHologram.mock.results[0].value;
    expect(first.select).toHaveBeenLastCalledWith(1);

    const loss = new Event('webglcontextlost', { cancelable: true });
    fireEvent(canvas, loss);
    expect(loss.defaultPrevented).toBe(true);
    expect(first.destroy).toHaveBeenCalledTimes(1);
    expect(stage).not.toHaveClass('logo-hologram--projected');
    fireEvent(canvas, new Event('webglcontextrestored'));
    await waitFor(() => expect(stage).toHaveClass('logo-hologram--projected'));
    const restored = createHologram.mock.results[1].value;
    expect(restored.select).toHaveBeenCalledWith(1);

    fireEvent.click(button);
    expect(restored.select).toHaveBeenLastCalledWith(0);
    fireEvent(canvas, new Event('webglcontextlost', { cancelable: true }));
    fireEvent(canvas, new Event('webglcontextrestored'));
    expect(stage).not.toHaveClass('logo-hologram--projected');
    unmount();
    expect(createHologram).toHaveBeenCalledTimes(2);
    expect(restored.destroy).toHaveBeenCalledTimes(1);
});
