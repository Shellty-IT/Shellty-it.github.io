import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FiArrowUpRight } from 'react-icons/fi';
import { profiles } from './profiles';
import './SocialLinks.css';

const HEXAGON = 'M25 0 50 14.5v29L25 58 0 43.5v-29Z';
const EDGE_DEPTHS = [-20, -13, -6, 0];
const MAX_TILT = 16;

function tilt(event) {
    if (event.pointerType !== 'mouse') return;
    const link = event.currentTarget;
    const area = link.getBoundingClientRect();
    const x = (event.clientX - area.left) / area.width;
    const y = (event.clientY - area.top) / area.height;
    link.style.setProperty('--turn', `${(x - .5) * 2 * MAX_TILT}deg`);
    link.style.setProperty('--tilt', `${(.5 - y) * 2 * MAX_TILT}deg`);
    link.style.setProperty('--light-x', `${x * 100}%`);
    link.style.setProperty('--light-y', `${y * 100}%`);
}

function level(event) {
    event.currentTarget.removeAttribute('style');
}

const Hexagon = ({ className, depth }) => (
    <svg className={className} style={{ '--depth': `${depth}px` }} viewBox="0 0 50 58" aria-hidden="true">
        <path d={HEXAGON} pathLength="100" />
    </svg>
);

export default function SocialLinks() {
    const { t } = useTranslation();

    useEffect(() => {
        if (window.location.hash === '#social') {
            document.getElementById('social').scrollIntoView({ block: 'center', behavior: 'instant' });
        }
    }, []);

    return (
        <ul className="social-links" id="social" aria-label={t('contact.profiles')}>
            {profiles.map(({ name, Icon, handle, href }) => (
                <li key={name}>
                    <a
                        className="social-hex"
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${t('contact.openProfile')} ${name} · ${handle}`}
                        onPointerMove={tilt}
                        onPointerLeave={level}
                    >
                        <span className="social-hex__body">
                            {EDGE_DEPTHS.map(depth => (
                                <Hexagon key={depth} className="social-hex__edge" depth={depth} />
                            ))}
                            <span className="social-hex__glass" />
                            <Hexagon className="social-hex__signal" depth={1} />
                            <span className="social-hex__content">
                                <Icon className="social-hex__icon" aria-hidden="true" />
                                <span className="social-hex__name">{name}</span>
                                <span className="social-hex__handle">{handle}</span>
                                <FiArrowUpRight className="social-hex__arrow" aria-hidden="true" />
                            </span>
                        </span>
                        <Hexagon className="social-hex__hit" depth={0} />
                    </a>
                </li>
            ))}
        </ul>
    );
}
