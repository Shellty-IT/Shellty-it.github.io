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

        if (reduced || !window.Path2D || !window.IntersectionObserver || !window.ResizeObserver || !window.WebGL2RenderingContext) {
            listen('click', toggleGlow);
            return () => listeners.abort();
        }

        let resources;
        let fields;
        let particles;
        const surface = canvas.current;
        let contextLost = false;
        let form = 0;
        let preparation;
        let opening;
        let previewTimer;
        let timer;

        const prepareFields = () => {
            fields ??= Promise.all(FIELDS.map(loadField)).catch(error => {
                fields = null;
                throw error;
            });
            return fields;
        };

        const prepare = () => {
            resources ??= Promise.all([
                import('./hologram'),
                prepareFields(),
                ...HOLOGRAMS.map(url => loadModel(url, signal)),
            ]).catch(error => {
                resources = null;
                throw error;
            });
            return resources;
        };

        const build = async (controller) => {
            try {
                const [{ createHologram }, fieldTextures, ...models] = await prepare();
                if (controller.signal.aborted) return;
                const result = await createHologram(surface, models, fieldTextures, controller.signal);
                if (controller.signal.aborted) result?.destroy();
                else particles = result;
            } catch (error) {
                if (!controller.signal.aborted) console.error(error);
            } finally {
                if (preparation?.controller === controller) preparation = null;
            }
        };

        const preload = () => {
            if (contextLost || particles) return;
            if (!preparation) {
                const controller = new AbortController();
                preparation = { controller, promise: build(controller) };
            }
            return preparation.promise;
        };

        const dispose = () => {
            preparation?.controller.abort();
            preparation = null;
            clearTimeout(previewTimer);
            previewTimer = null;
            opening = null;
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
            clearTimeout(previewTimer);
            previewTimer = null;
            if (!particles) {
                const pending = preload();
                opening = pending;
                await pending;
                if (opening !== pending) return;
                opening = null;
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

        const preview = () => {
            if (contextLost || particles || preparation) return;
            preload();
            clearTimeout(previewTimer);
            previewTimer = setTimeout(dispose, 5000);
        };
        window.addEventListener('resize', () => {
            if (previewTimer) dispose();
        }, { signal });
        listen('pointerenter', preview);
        listen('focus', preview);
        listen('click', () => project((form + 1) % (HOLOGRAMS.length + 1)));
        const warmWhenIdle = (callback, options) => {
            const idle = window.requestIdleCallback(() => {
                if (!contextLost && !particles && !document.hidden) callback();
            }, options);
            signal.addEventListener('abort', () => window.cancelIdleCallback(idle), { once: true });
        };
        if (window.requestIdleCallback) {
            warmWhenIdle(() => surface.getContext('webgl2', { antialias: false, depth: false }), { timeout: 200 });
            const warmAfterLoad = () => warmWhenIdle(() => {
                prepareFields().catch(error => {
                    if (!signal.aborted) console.error(error);
                });
            });
            if (document.readyState === 'complete') warmAfterLoad();
            else window.addEventListener('load', warmAfterLoad, { signal, once: true });
        }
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
