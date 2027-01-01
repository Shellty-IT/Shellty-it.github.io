import React, { useEffect, useState } from 'react';
import GlowIcon from '../glowIcon/GlowIcon';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useWebGLCanvas } from '../../hooks/useWebGLCanvas';
import { loadModel } from '../sectionIcon/particleModel';
import homeIcon from '../../assets/icons/home/home.webp';
import homeGlow from '../../assets/icons/home/home_glow.webp';
import logoModel from '../../assets/logo/particles/navbar.bin';
import './NavbarLogo.css';

export default function NavbarLogo() {
    const [imageFailed, setImageFailed] = useState(false);
    const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
    const { canvas, revision } = useWebGLCanvas(reduced);

    useEffect(() => {
        if (reduced || !window.IntersectionObserver || !window.ResizeObserver || !window.WebGL2RenderingContext) return;
        const loading = new AbortController();
        let particles;
        const load = async () => {
            const [{ createParticles }, model] = await Promise.all([
                import('../sectionIcon/particleEngine'),
                loadModel(logoModel, loading.signal),
            ]);
            if (loading.signal.aborted) return;
            const engine = await createParticles(canvas.current, [model], {
                density: 1.4, minCount: 1500, physics: 'walled', formed: true, sway: .32,
            }, loading.signal);
            if (loading.signal.aborted) engine?.destroy();
            else particles = engine;
        };
        load().catch(error => {
            if (!loading.signal.aborted) console.error(error);
        });
        return () => {
            loading.abort();
            particles?.destroy();
        };
    }, [canvas, reduced, revision]);

    return (
        <span className={`navbar-logo logo-glow-icon${imageFailed ? ' is-missing' : ''}`}>
            {!reduced && <canvas ref={canvas} aria-hidden="true" />}
            {!imageFailed && <GlowIcon src={homeIcon} srcGlow={homeGlow} className="navbar-logo__image" onBaseError={() => setImageFailed(true)} />}
        </span>
    );
}
