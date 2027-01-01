import React, { useEffect, useRef, useState } from 'react';
import SectionIcon from './SectionIcon';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useWebGLCanvas } from '../../hooks/useWebGLCanvas';
import { createParticles } from './particleEngine';
import { loadModel } from './particleModel';
import './ParticleIcon.css';

export default function ParticleIcon({ className, icon, glow, size, models, label, sway, swayPeriod }) {
    const selected = useRef(0);
    const [loading, setLoading] = useState(true);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const { canvas, revision } = useWebGLCanvas(reduced);

    useEffect(() => {
        if (reduced || !window.IntersectionObserver || !window.ResizeObserver || !window.WebGL2RenderingContext) {
            setLoading(false);
            return;
        }
        const stage = canvas.current.parentElement;
        const request = new AbortController();
        let particles;
        const loaded = [];
        const showNext = () => {
            if (!particles) return;
            const current = (loaded.indexOf(selected.current) + 1) % loaded.length;
            selected.current = loaded[current];
            particles.select(current);
        };
        const load = async () => {
            for (const [index, model] of models.entries()) {
                try {
                    const points = loadModel(model.url, request.signal);
                    if (particles) {
                        const loadedPoints = await points;
                        if (request.signal.aborted) return;
                        particles.add(loadedPoints, model.twofold);
                    } else {
                        const [engine] = await Promise.all([createParticles(canvas.current, [points], {
                            density: .45, physics: 'scattered', twofold: [model.twofold], sway, swayPeriod,
                        }, request.signal), points]);
                        if (request.signal.aborted) {
                            engine?.destroy();
                            return;
                        }
                        if (!engine) break;
                        particles = engine;
                        setLoading(false);
                    }
                    loaded.push(index);
                    if (index === selected.current && loaded.length > 1) particles.select(loaded.length - 1);
                } catch (error) {
                    if (request.signal.aborted) return;
                    console.error(error);
                }
            }
            setLoading(false);
            if (!loaded.includes(selected.current)) selected.current = loaded[0] ?? 0;
        };
        load();
        stage.addEventListener('click', showNext);
        return () => {
            request.abort();
            stage.removeEventListener('click', showNext);
            particles?.destroy();
        };
    }, [canvas, reduced, revision, models, sway, swayPeriod]);

    return (
        <div className={`particle-icon ${!reduced && loading ? 'particle-icon--loading ' : ''}${className}`}>
            {!reduced && (
                <div className="particle-icon__stage">
                    <canvas ref={canvas} aria-hidden="true" />
                    <button className="particle-icon__trigger" type="button" aria-label={label} />
                </div>
            )}
            <SectionIcon className="particle-icon__fallback" icon={icon} glow={glow} size={size} />
        </div>
    );
}
