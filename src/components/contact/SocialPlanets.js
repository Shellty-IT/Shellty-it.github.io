import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useWebGLCanvas } from '../../hooks/useWebGLCanvas';
import { createPlanetScene } from './planetScene';
import { profiles } from './profiles';
import './SocialPlanets.css';

export default function SocialPlanets() {
    const { t } = useTranslation();
    const list = useRef(null);
    const scene = useRef(null);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const { canvas, revision } = useWebGLCanvas(reduced);

    useEffect(() => {
        if (window.location.hash === '#social') {
            document.getElementById('social').scrollIntoView({ block: 'center', behavior: 'instant' });
        }
    }, []);

    useEffect(() => {
        if (!window.IntersectionObserver || !window.ResizeObserver) return;
        const controller = new AbortController();
        const { signal } = controller;
        const surface = canvas.current;
        surface.addEventListener('webglcontextlost', () => controller.abort(), { signal });
        const globes = [...list.current.querySelectorAll('.planet__globe')];
        createPlanetScene(surface, globes, { still: reduced, signal }).then(result => {
            if (signal.aborted) result?.destroy();
            else scene.current = result;
        }).catch(error => {
            if (!signal.aborted) console.error(error);
        });
        return () => {
            controller.abort();
            scene.current?.destroy();
            scene.current = null;
        };
    }, [canvas, reduced, revision]);

    return (
        <div className="planets" id="social">
            <canvas key={reduced} ref={canvas} className="planets__sky" aria-hidden="true" />
            <ul ref={list} className="planets__list" aria-label={t('contact.profiles')}>
                {profiles.map(({ name, Icon, handle, href }, index) => (
                    <li key={name}>
                        <a
                            className="planet"
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${t('contact.openProfile')} ${name} · ${handle}`}
                            onPointerEnter={() => scene.current?.hover(index)}
                            onPointerLeave={() => scene.current?.hover(-1)}
                            onFocus={() => scene.current?.hover(index)}
                            onBlur={() => scene.current?.hover(-1)}
                        >
                            <span className="planet__globe"><Icon aria-hidden="true" /></span>
                            <span className="planet__name">{name}</span>
                            <span className="planet__handle">{handle}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
