import React from 'react';
import { act, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import SectionIcon from './SectionIcon';

const props = {
    className: 'exp-icon',
    icon: 'base.webp',
    glow: 'glow.webp',
};
let observers;
const advance = (ms) => act(() => jest.advanceTimersByTime(ms));
const enterViewport = () => act(() => observers[0].callback([{ isIntersecting: true }]));

beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    observers = [];
    global.IntersectionObserver = jest.fn(function (callback) {
        this.callback = callback;
        this.observe = jest.fn();
        this.disconnect = jest.fn();
        observers.push(this);
    });
});

afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    delete global.IntersectionObserver;
});

test('appears on entering the viewport and keeps the pulse timing', () => {
    const { container } = render(<SectionIcon {...props} />);
    const icon = container.firstChild;
    expect(icon).toHaveClass('section-icon--hidden');
    enterViewport();
    expect(icon).toHaveClass('section-icon--visible');
    advance(599);
    expect(icon).not.toHaveClass('section-icon--pulse');
    advance(1);
    expect(icon).toHaveClass('section-icon--pulse');
    advance(1600);
    expect(icon).not.toHaveClass('section-icon--pulse');
    advance(7799);
    expect(icon).not.toHaveClass('section-icon--pulse');
    advance(1);
    expect(icon).toHaveClass('section-icon--pulse');
    advance(1600);
    expect(icon).not.toHaveClass('section-icon--pulse');
    advance(5400);
    expect(icon).toHaveClass('section-icon--pulse');
});

test('keeps animation updates inside the icon and preserves its images', () => {
    const renderContent = jest.fn(() => <p>Section content</p>);
    function Section() {
        return <><SectionIcon {...props} size="200" />{renderContent()}</>;
    }
    const { container, rerender } = render(<Section />);
    enterViewport();
    advance(600);
    expect(renderContent).toHaveBeenCalledTimes(1);
    const images = container.querySelectorAll('img');
    expect([...images].map(img => img.getAttribute('src'))).toEqual(['base.webp', 'glow.webp']);
    for (const img of images) {
        expect(img).toHaveAttribute('width', '200');
        expect(img).toHaveAttribute('height', '200');
        expect(img).toHaveAttribute('aria-hidden', 'true');
        expect(img).toHaveAttribute('draggable', 'false');
    }
    const count = observers.length;
    rerender(<Section />);
    expect(observers).toHaveLength(count);
    expect(container.firstChild).toHaveClass('section-icon--visible');
});

test.each([0, 600, 2200, 10000])('unmount at %i ms clears animation work', elapsed => {
    const { unmount } = render(<SectionIcon {...props} />);
    enterViewport();
    advance(elapsed);
    unmount();
    expect(jest.getTimerCount()).toBe(0);
    expect(observers.every(observer => observer.disconnect.mock.calls.length > 0)).toBe(true);
});
