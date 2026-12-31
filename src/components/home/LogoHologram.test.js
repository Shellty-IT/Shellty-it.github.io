import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LogoHologram from './LogoHologram';
import { createHologram } from './hologram';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: key => key }) }));
jest.mock('../sectionIcon/particleModel', () => ({ loadField: jest.fn(), loadModel: jest.fn() }));
jest.mock('./hologram', () => ({ createHologram: jest.fn() }));

beforeEach(() => {
    window.matchMedia = () => ({ matches: false });
    window.IntersectionObserver = jest.fn();
    window.WebGL2RenderingContext = jest.fn();
    createHologram.mockImplementation(() => ({ select: jest.fn(), destroy: jest.fn(), morphDuration: 1000 }));
});

afterEach(() => {
    delete window.matchMedia;
    delete window.IntersectionObserver;
    delete window.WebGL2RenderingContext;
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
