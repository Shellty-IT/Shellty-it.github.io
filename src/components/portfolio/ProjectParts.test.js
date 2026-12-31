import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ProjectCover } from './ProjectParts';

const project = { image: 'poster.webp', coverVideo: 'loop.mp4' };
let intersect;

beforeEach(() => {
    jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    global.IntersectionObserver = jest.fn(function (callback) {
        intersect = (...ratios) => callback(ratios.map(ratio => ({ isIntersecting: ratio > 0, intersectionRatio: ratio })));
        this.observe = jest.fn();
        this.disconnect = jest.fn();
    });
});

afterEach(() => {
    jest.restoreAllMocks();
    delete global.IntersectionObserver;
    delete window.matchMedia;
});

test('loads the poster first, plays inline when visible and resumes after scrolling back', () => {
    const { container } = render(<ProjectCover project={project} alt="" image="poster.card.webp" />);
    const video = container.querySelector('video');
    expect(video).toHaveAttribute('poster', 'poster.card.webp');
    intersect(0.08);
    expect(video).not.toHaveAttribute('src');
    expect(video.play).not.toHaveBeenCalled();
    intersect(0.25);
    expect(video).toHaveAttribute('src', project.coverVideo);
    expect(video.muted && video.loop && video.playsInline).toBe(true);
    expect(video.play).toHaveBeenCalledTimes(1);
    intersect(0.08);
    expect(video.pause).not.toHaveBeenCalled();
    intersect(0);
    expect(video.pause).toHaveBeenCalledTimes(1);
    intersect(1);
    expect(video.play).toHaveBeenCalledTimes(2);
});

test('keeps the cover paused when it enters and exits in a single observer callback', () => {
    const { container } = render(<ProjectCover project={project} alt="" />);
    const video = container.querySelector('video');
    intersect(0.5, 0);
    expect(video.play).not.toHaveBeenCalled();
    expect(video).not.toHaveAttribute('src');
    intersect(0, 0.6, 0.08);
    expect(video.play).toHaveBeenCalledTimes(1);
    intersect(0.5, 0, 0.08);
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(video.pause).toHaveBeenCalledTimes(2);
});

test('keeps the localized image if an overlay fails', () => {
    const overlay = { image: 'en.webp', videoOverlay: { src: 'rotate.mp4', className: 'rotation' } };
    const { container } = render(<ProjectCover project={overlay} alt="SmartQuote" />);
    const video = container.querySelector('video');
    intersect(1);
    expect(video).toHaveAttribute('src', 'rotate.mp4');
    fireEvent.error(video);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('src', 'en.webp');
});

test('shows only the poster when reduced motion is enabled', () => {
    window.matchMedia = () => ({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() });
    const { container } = render(<ProjectCover project={project} alt="" />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('src', project.image);
});

test('stops the current cover and keeps subsequent covers still when paused', () => {
    const { container, rerender } = render(<ProjectCover project={project} alt="" />);
    const video = container.querySelector('video');
    intersect(1);
    expect(video.play).toHaveBeenCalled();

    rerender(<ProjectCover project={project} alt="" paused />);
    expect(video.pause).toHaveBeenCalled();
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('src', project.image);

    rerender(<ProjectCover project={{ ...project, coverVideo: 'other.mp4' }} alt="" paused />);
    expect(container.querySelector('video')).toBeNull();
});

test.each([
    [{ title: 'Projekt', image: 'cover.webp' }, false],
    [{ ...project, title: 'Projekt' }, true],
])('replaces an unavailable cover with the project title', (entry, paused) => {
    const { container, getByText } = render(<ProjectCover project={entry} alt={entry.title} paused={paused} />);
    fireEvent.error(container.querySelector('img'));
    expect(getByText(entry.title)).toBeVisible();
    expect(container.querySelector('.project-img-placeholder')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
});
