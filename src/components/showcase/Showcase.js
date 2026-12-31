import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowRight, FiArrowUpRight, FiRefreshCw } from 'react-icons/fi';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import SocialProfiles from '../contact/SocialProfiles';
import metadata from '../../seo/metadata.json';
import burrata from '../../assets/showcase/burrata.webp';
import pepperoni from '../../assets/showcase/pepperoni.webp';
import margherita from '../../assets/showcase/margherita.webp';
import basil from '../../assets/showcase/basil.webp';
import tomatoes from '../../assets/showcase/tomatoes.webp';
import ab34 from '../../assets/showcase/ab34.webp';
import ag34 from '../../assets/showcase/ag34.webp';
import c33 from '../../assets/showcase/c33.webp';
import house from '../../assets/showcase/house.webp';
import room from '../../assets/showcase/room.webp';
import globe from '../../assets/showcase/globe.webp';
import plane from '../../assets/showcase/plane.webp';
import ship from '../../assets/showcase/ship.webp';
import summer from '../../assets/showcase/summer.webp';
import winter from '../../assets/showcase/winter.webp';
import './Showcase.css';

const projects = [
    {
        id: 'tomiForno', name: 'Tomi Forno', images: [burrata, pepperoni, margherita],
        views: ['Burrata e pesto', 'Pepperoni', 'Margherita'],
    },
    {
        id: 'ppFasteners', name: 'P&P Fasteners', images: [ab34, ag34, c33],
        views: ['AB34-90-D1', 'AG34-100', 'C33-83'],
    },
    { id: 'budmaxTheme', name: 'BudMax', images: [house, room] },
    { id: 'shelltyCMS', name: 'TransEuro Logistics', images: [plane, ship] },
    { id: 'domera', name: 'Domera', images: [summer, winter], updating: true },
];

const projectPaths = new Map(Object.entries(metadata.routes).map(([path, page]) => [page.project, path]));
const last = projects.length - 1;

function Orbit() {
    return (
        <svg className="scene__orbit" viewBox="0 0 200 200" fill="none">
            <defs>
                <linearGradient id="showcase-orbit" gradientUnits="userSpaceOnUse" x1="8.92" y1="57.53" x2="100" y2="-.5">
                    <stop stopColor="currentColor" stopOpacity="0" />
                    <stop offset="98.5%" stopColor="currentColor" />
                    <stop offset="100%" stopColor="white" />
                </linearGradient>
            </defs>
            <circle cx="100" cy="100" r="109" transform="rotate(-90 100 100)" pathLength="360"
                    stroke="currentColor" strokeDasharray=".45 3.55" strokeWidth="2.06" opacity=".46" />
            <path d="M8.92 57.53 A100.5 100.5 0 0 1 100 -.5" stroke="url(#showcase-orbit)" />
        </svg>
    );
}

function Scene({ project }) {
    const { t } = useTranslation();
    const [view, setView] = useState(0);
    const { id, images, views } = project;

    return (
        <div className="scene">
            <div className="scene__art" aria-hidden="true">
                <Orbit />
                {id === 'shelltyCMS' && <img className="scene__globe" src={globe} alt="" loading="lazy" />}
                <img key={view} className="scene__object" src={images[view]} alt="" loading="lazy" />
                {id === 'tomiForno' && <>
                    <img className="scene__basil" src={basil} alt="" loading="lazy" />
                    <img className="scene__tomatoes" src={tomatoes} alt="" loading="lazy" />
                </>}
            </div>
            <div className="scene__controls">
                <span aria-live="polite">{views?.[view] ?? t(`showcase.${id}.views.${view}`)}</span>
                <button type="button" onClick={() => setView((view + 1) % images.length)}>
                    <FiRefreshCw aria-hidden="true" /> {t(`showcase.${id}.switch`)}
                </button>
            </div>
        </div>
    );
}

export default function Showcase() {
    const { t } = useTranslation();
    const [index, setIndex] = useState(0);
    const track = useRef(null);
    const stage = useRef(null);
    const allowScroll = useMediaQuery('(min-height: 660px) and (prefers-reduced-motion: no-preference)');
    const [pinned, setPinned] = useState(false);
    const project = projects[index];
    const path = projectPaths.get(project.id);

    useEffect(() => {
        if (!allowScroll || !window.ResizeObserver) {
            setPinned(false);
            return;
        }
        const panel = stage.current;
        const measure = () => setPinned(panel.offsetHeight + 94 <= window.innerHeight + 1);
        const observer = new ResizeObserver(measure);
        observer.observe(panel);
        window.addEventListener('resize', measure);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [allowScroll]);

    useEffect(() => {
        if (!pinned) return;
        const section = track.current;
        const panel = stage.current;
        const update = () => {
            const distance = section.offsetHeight - panel.offsetHeight;
            const top = section.getBoundingClientRect().top;
            const progress = Math.max(0, Math.min(last, (94 - top) / distance * last));
            const current = Math.round(progress);
            setIndex(current);
            panel.style.setProperty('--shift', progress - current);
        };
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
            panel.style.removeProperty('--shift');
        };
    }, [pinned]);

    const select = next => {
        if (!pinned) {
            setIndex(next);
            return;
        }
        const section = track.current;
        const distance = section.offsetHeight - stage.current.offsetHeight;
        const top = window.scrollY + section.getBoundingClientRect().top - 94 + distance * next / last;
        window.scrollTo({ top, behavior: 'instant' });
    };

    return (
        <>
            <section id="realizacje" className="showcase" ref={track} aria-label={t('showcase.title')}
                     style={{ '--steps': last }} data-pinned={pinned}>
                <div className="showcase__stage" ref={stage} data-project={project.id}>
                    <div className="showcase__frame">
                        <div className="showcase__header">
                            <h2>{t('showcase.title')}</h2>
                            <Link to="/portfolio/">{t('showcase.all')} <FiArrowUpRight aria-hidden="true" /></Link>
                        </div>
                        <div className="showcase__main">
                            <div className="showcase__content">
                                <div key={project.id} className="showcase__intro" aria-live="polite">
                                    <div className="showcase__category">
                                        {t(`showcase.${project.id}.category`)}
                                        {project.updating && <span>{t('showcase.progress')}</span>}
                                    </div>
                                    <h3>{project.name}</h3>
                                    <p>{t(`showcase.${project.id}.description`)}</p>
                                </div>
                                <div className="showcase__actions">
                                    <Link className="showcase__ask" to="/contact/" state={{ project: project.name }}>
                                        {t('showcase.ask')} <FiArrowRight aria-hidden="true" />
                                    </Link>
                                    {path && <Link className="showcase__details" to={path}>
                                        {t('showcase.open')} <FiArrowUpRight aria-hidden="true" />
                                    </Link>}
                                </div>
                            </div>
                            <Scene key={project.id} project={project} />
                        </div>
                        <div className="showcase__rail" role="group" aria-label={t('showcase.title')}>
                            {projects.map(({ id, name }, i) => (
                                <button type="button" key={id} onClick={() => select(i)} aria-pressed={i === index}>
                                    {name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
            <section className="showcase-end">
                <div>
                    <h2>{t('showcase.closing')}</h2>
                    <p>{t('showcase.invitation')}</p>
                    <Link to="/contact/" className="showcase__ask">
                        {t('services.ctaBtn')} <FiArrowRight aria-hidden="true" />
                    </Link>
                </div>
                <SocialProfiles />
            </section>
        </>
    );
}
