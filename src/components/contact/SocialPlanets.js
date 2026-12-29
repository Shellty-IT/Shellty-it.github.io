import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { createPlanetScene } from './planetScene';
import { profiles } from './profiles';
import './SocialPlanets.css';

function openProfile(href) {
    const tab = window.open(href, '_blank');
    if (tab) tab.opener = null;
    else window.location.assign(href);
}

export default function SocialPlanets() {
    const { t } = useTranslation();
    const canvas = useRef(null);
    const list = useRef(null);
    const scene = useRef(null);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');

    useEffect(() => {
        if (window.location.hash === '#social') {
            document.getElementById('social').scrollIntoView({ block: 'center', behavior: 'instant' });
        }
    }, []);

    useEffect(() => {
        if (!window.IntersectionObserver || !window.ResizeObserver) return;
        scene.current = createPlanetScene(
            canvas.current, [...list.current.querySelectorAll('.planet__globe')], { still: reduced },
        );
        return () => {
            scene.current?.destroy();
            scene.current = null;
        };
    }, [reduced]);

    function land(event, index) {
        const inNewTab = event.ctrlKey || event.metaKey || event.shiftKey;
        if (reduced || inNewTab) return;
        const landing = scene.current?.land(index, () => openProfile(profiles[index].href));
        if (landing) event.preventDefault();
    }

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
                            onClick={event => land(event, index)}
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
