import React, { useEffect, useRef } from 'react';
import SectionIcon from './SectionIcon';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { createProfileParticles } from '../contact/profileParticles';
import { decodeModel, loadModel } from './particleModel';
import './ParticleIcon.css';

export default function ParticleIcon({ className, nodes, icon, glow, size, models, label, sway, swayPeriod }) {
    const canvas = useRef(null);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');

    useEffect(() => {
        if (reduced || !window.IntersectionObserver) return;
        const stage = canvas.current.parentElement;
        const loading = new AbortController();
        let particles;
        let loaded = 0;
        let current = 0;
        const showNext = () => {
            if (!particles) return;
            current = (current + 1) % loaded;
            particles.select(current);
        };
        const load = async () => {
            for (const { url } of models) {
                const points = await loadModel(url, loading.signal);
                if (loading.signal.aborted) return;
                if (particles) {
                    particles.add(points);
                } else {
                    particles = createProfileParticles(canvas.current, [points], {
                        glass: false, fill: 1, density: .45, glow: .035, sample: decodeModel,
                        twofold: models.map(model => model.twofold), sway, swayPeriod,
                        physics: 'scattered',
                    });
                    if (!particles) return;
                }
                loaded++;
            }
        };
        load().catch(error => {
            if (!loading.signal.aborted) console.error(error);
        });
        stage.addEventListener('click', showNext);
        return () => {
            loading.abort();
            stage.removeEventListener('click', showNext);
            particles?.destroy();
        };
    }, [reduced, models, sway, swayPeriod]);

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
