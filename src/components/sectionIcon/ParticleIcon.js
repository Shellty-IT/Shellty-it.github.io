import React, { useEffect, useRef } from 'react';
import SectionIcon from './SectionIcon';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useWebGLCanvas } from '../../hooks/useWebGLCanvas';
import { createParticles } from './particleEngine';
import { loadModel } from './particleModel';
import './ParticleIcon.css';

export default function ParticleIcon({ className, nodes, icon, glow, size, models, label, sway, swayPeriod }) {
    const selected = useRef(0);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const { canvas, revision } = useWebGLCanvas(reduced);

    useEffect(() => {
        if (reduced || !window.IntersectionObserver || !window.ResizeObserver || !window.WebGL2RenderingContext) return;
        const stage = canvas.current.parentElement;
        const loading = new AbortController();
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
                    const points = await loadModel(model.url, loading.signal);
                    if (loading.signal.aborted) return;
                    if (particles) {
                        particles.add(points, model.twofold);
                    } else {
                        const engine = await createParticles(canvas.current, [points], {
                            density: .45, physics: 'scattered', twofold: [model.twofold], sway, swayPeriod,
                        }, loading.signal);
                        if (loading.signal.aborted) engine?.destroy();
                        else particles = engine;
                        if (!particles) return;
                    }
                    loaded.push(index);
                    if (index === selected.current && loaded.length > 1) particles.select(loaded.length - 1);
                } catch (error) {
                    if (loading.signal.aborted) return;
                    console.error(error);
                }
            }
            if (!loaded.includes(selected.current)) selected.current = loaded[0] ?? 0;
        };
        load();
        stage.addEventListener('click', showNext);
        return () => {
            loading.abort();
            stage.removeEventListener('click', showNext);
            particles?.destroy();
        };
    }, [canvas, reduced, revision, models, sway, swayPeriod]);

    return (
        <div className={`particle-icon ${className}`}>
            {!reduced && (
                <div className="particle-icon__stage">
                    <canvas ref={canvas} aria-hidden="true" />
                    <button className="particle-icon__trigger" type="button" aria-label={label} />
                </div>
            )}
            <SectionIcon className="particle-icon__fallback" nodes={nodes} icon={icon} glow={glow} size={size} />
        </div>
    );
}
