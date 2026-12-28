import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaGithub, FaInstagram, FaLinkedin, FaFacebookF } from 'react-icons/fa';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { createProfileParticles } from './profileParticles';
import './SocialProfiles.css';

const profiles = [
    {
        name: 'LinkedIn', Icon: FaLinkedin, handle: 'Tomasz Skorupski',
        href: 'https://www.linkedin.com/in/tomasz-skorupski-shellty/',
    },
    {
        name: 'GitHub', Icon: FaGithub, handle: 'Shellty-IT',
        href: 'https://github.com/Shellty-IT',
    },
    {
        name: 'Instagram', Icon: FaInstagram, handle: '@skorupski.tomek',
        href: 'https://www.instagram.com/skorupski.tomek/',
    },
    {
        name: 'Facebook', Icon: FaFacebookF, handle: 'Shellty',
        href: 'https://www.facebook.com/profile.php?id=61591840655522',
    },
];

const ARROW_STEPS = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
const HEXAGON = 'M28 2 53 16.5v29L28 60 3 45.5v-29Z';

export default function SocialProfiles() {
    const { t } = useTranslation();
    const [active, setActive] = useState(0);
    const canvas = useRef(null);
    const controls = useRef(null);
    const particles = useRef(null);
    const hoverTimer = useRef(null);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const { Icon, name, handle } = profiles[active];

    useEffect(() => {
        if (window.location.hash === '#social') {
            document.getElementById('social').scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        return () => clearTimeout(hoverTimer.current);
    }, []);

    useEffect(() => {
        if (reduced || !window.IntersectionObserver) return;
        particles.current = createProfileParticles(canvas.current, controls.current.querySelectorAll('button svg'));
        return () => {
            particles.current?.destroy();
            particles.current = null;
        };
    }, [reduced]);

    useEffect(() => {
        particles.current?.select(active);
    }, [active, reduced]);

    function showNextProfile() {
        clearTimeout(hoverTimer.current);
        const next = (active + 1) % profiles.length;
        particles.current?.select(next, true);
        setActive(next);
    }

    function chooseWithArrow(event, index) {
        const step = ARROW_STEPS[event.key];
        if (!step) return;
        event.preventDefault();
        clearTimeout(hoverTimer.current);
        const next = (index + step + profiles.length) % profiles.length;
        controls.current.children[next].firstElementChild.focus();
        setActive(next);
    }

    return (
        <div className="profiles" id="social">
            <button
                type="button"
                className="profiles__stage"
                aria-label={t('contact.nextProfile', { name })}
                onClick={showNextProfile}
            >
                {!reduced && <canvas ref={canvas} aria-hidden="true" />}
                <Icon className="profiles__fallback" aria-hidden="true" />
            </button>
            <p className="profiles__handle" aria-live="polite" aria-atomic="true">{handle}</p>
            <div className="profiles__choices" ref={controls} role="group" aria-label={t('contact.profiles')}>
                {profiles.map(({ name: label, Icon: ProfileIcon, handle: account, href }, index) => (
                    <div
                        className="profiles__choice"
                        key={label}
                        onPointerEnter={event => {
                            if (event.pointerType === 'mouse') {
                                hoverTimer.current = setTimeout(() => setActive(index), 110);
                            }
                        }}
                        onPointerLeave={() => clearTimeout(hoverTimer.current)}
                    >
                        <button
                            type="button"
                            aria-pressed={active === index}
                            onKeyDown={event => chooseWithArrow(event, index)}
                            onClick={() => setActive(index)}
                        >
                            <ProfileIcon aria-hidden="true" />
                            {label}
                        </button>
                        {active === index && (
                            <a
                                className="profiles__link"
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${t('contact.openProfile')} ${label} · ${account}`}
                            >
                                <svg viewBox="0 0 56 62" aria-hidden="true">
                                    <path className="profiles__hex" d={HEXAGON} />
                                    <path className="profiles__signal" d={HEXAGON} pathLength="100" />
                                    <path className="profiles__arrow" d="M20 39 36 23M23 23h13v13" />
                                </svg>
                            </a>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
