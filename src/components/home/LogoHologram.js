import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GlowIcon from '../glowIcon/GlowIcon';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { loadField, loadModel } from '../sectionIcon/particleModel';
import logo3d from '../../assets/logo/logo_3d.webp';
import logo3dGlow from '../../assets/logo/logo_3d_glow.webp';
import circuitModel from '../../assets/logo/particles/circuit.bin';
import emblemModel from '../../assets/logo/particles/emblem.bin';
import circuitField from '../../assets/logo/particles/circuit_field.png';
import emblemField from '../../assets/logo/particles/emblem_field.png';
import './LogoHologram.css';

const HOLOGRAMS = [circuitModel, emblemModel];
const FIELDS = [circuitField, emblemField];
const FADE_MS = 500;

export default function LogoHologram() {
    const { t } = useTranslation();
    const [shouldLoadGlow, setShouldLoadGlow] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [isLit, setIsLit] = useState(false);
    const [isProjected, setIsProjected] = useState(false);
    const stage = useRef(null);
    const canvas = useRef(null);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        if (window.matchMedia('(any-hover: none)').matches) {
            setShouldLoadGlow(true);
            return;
        }

        const idleGlow = setTimeout(() => setShouldLoadGlow(true), 5000);
        return () => clearTimeout(idleGlow);
    }, []);

    useEffect(() => {
        const button = stage.current.querySelector('button');
        const listeners = new AbortController();
        const { signal } = listeners;
        const listen = (type, handler) => button.addEventListener(type, handler, { signal });
        const toggleGlow = () => {
            setShouldLoadGlow(true);
            setIsLit(lit => !lit);
        };

        if (reduced || !window.IntersectionObserver || !window.WebGL2RenderingContext) {
            listen('click', toggleGlow);
            return () => listeners.abort();
        }

        let resources;
        let particles;
        const surface = canvas.current;
        let contextLost = false;
        let form = 0;
        let opening = false;
        let timer;

        const prepare = () => {
            resources ??= Promise.all([
                import('./hologram'),
                Promise.all(FIELDS.map(loadField)),
                ...HOLOGRAMS.map(url => loadModel(url, signal)),
            ]).catch(error => {
                resources = null;
                throw error;
            });
            return resources;
        };

        const preload = () => prepare().catch(error => {
            if (!signal.aborted) console.error(error);
        });

        const open = async () => {
            const [{ createHologram }, fields, ...models] = await prepare();
            if (signal.aborted) return;
            if (!contextLost) particles = createHologram(surface, models, fields);
        };

        const dispose = () => {
            particles?.destroy();
            particles = null;
        };

        const close = () => {
            setIsProjected(false);
            timer = setTimeout(dispose, FADE_MS);
        };

        const project = async (next) => {
            if (opening) return;
            if (contextLost) {
                toggleGlow();
                return;
            }
            clearTimeout(timer);
            if (!particles) {
                opening = true;
                try {
                    await open();
                } catch (error) {
                    if (!signal.aborted) console.error(error);
                } finally {
                    opening = false;
                }
                if (signal.aborted) return;
                if (!particles) {
                    toggleGlow();
                    return;
                }
            }
            form = next;
            if (form === 0) {
                particles.select(0);
                timer = setTimeout(close, particles.morphDuration);
            } else {
                setIsProjected(true);
                particles.select(form - 1);
            }
        };

        surface.addEventListener('webglcontextlost', event => {
            event.preventDefault();
            contextLost = true;
            clearTimeout(timer);
            setIsProjected(false);
            dispose();
        }, { signal });
        surface.addEventListener('webglcontextrestored', () => {
            contextLost = false;
            if (form) project(form);
        }, { signal });

        listen('pointerenter', preload);
        listen('focus', preload);
        listen('click', () => project((form + 1) % (HOLOGRAMS.length + 1)));
        return () => {
            listeners.abort();
            clearTimeout(timer);
            dispose();
            setIsProjected(false);
        };
    }, [reduced]);

    const handlePointerEnter = (event) => {
        if (event.pointerType !== 'mouse') return;
        setShouldLoadGlow(true);
        setIsHovered(true);
    };

    return (
        <div className={`logo-hologram${isProjected ? ' logo-hologram--projected' : ''}`} ref={stage}>
            <GlowIcon
                as="button"
                type="button"
                aria-label={t('home.logoFormLabel')}
                src={logo3d}
                srcGlow={shouldLoadGlow ? logo3dGlow : undefined}
                onPointerEnter={handlePointerEnter}
                onPointerLeave={() => setIsHovered(false)}
                priority
                className={isHovered || isLit ? 'hero-logo hero-logo--lit' : 'hero-logo'}
            />
            {!reduced && <canvas ref={canvas} aria-hidden="true" />}
        </div>
    );
}
