import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaGithub, FaInstagram, FaLinkedin, FaFacebookF } from 'react-icons/fa';
import { FiArrowUpRight } from 'react-icons/fi';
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

export default function SocialProfiles() {
    const { t } = useTranslation();
    const [preview, setPreview] = useState(null);
    const active = preview ?? 0;
    const canvas = useRef(null);
    const controls = useRef(null);
    const particles = useRef(null);
    const hoverTimer = useRef(null);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const { Icon, name, handle, href } = profiles[active];

    useEffect(() => {
        if (window.location.hash === '#social') {
            document.getElementById('social').scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        return () => clearTimeout(hoverTimer.current);
    }, []);

    useEffect(() => {
        if (reduced || !window.IntersectionObserver) return;
        particles.current = createProfileParticles(canvas.current, controls.current.querySelectorAll('svg'));
        return () => {
            particles.current?.destroy();
            particles.current = null;
        };
    }, [reduced]);

    useEffect(() => {
        particles.current?.select(preview);
    }, [preview, reduced]);

    return (
        <div className="profiles" id="social">
            <div className="profiles__stage" aria-hidden="true" onPointerEnter={() => setPreview(active)}>
                {!reduced && <canvas width="900" height="720" ref={canvas} />}
                <Icon className="profiles__fallback" />
            </div>
            <div className="profiles__choices" ref={controls} role="group" aria-label={t('contact.profiles')}>
                {profiles.map(({ name: label, Icon: Symbol }, index) => (
                    <button
                        type="button"
                        key={label}
                        aria-label={label}
                        aria-pressed={active === index}
                        onPointerEnter={event => {
                            if (event.pointerType === 'mouse') {
                                hoverTimer.current = setTimeout(() => setPreview(index), 85);
                            }
                        }}
                        onPointerLeave={() => clearTimeout(hoverTimer.current)}
                        onClick={() => setPreview(index)}
                    >
                        <Symbol aria-hidden="true" />
                    </button>
                ))}
            </div>
            <a className="profiles__link" href={href} target="_blank" rel="noopener noreferrer">
                <span aria-live="polite" aria-atomic="true">
                    <strong>{name}</strong>
                    <span>{handle}</span>
                </span>
                <span className="profiles__open">{t('contact.openProfile')} <FiArrowUpRight aria-hidden="true" /></span>
            </a>
        </div>
    );
}
